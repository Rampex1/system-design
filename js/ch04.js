// Chapter 4 — Storage and Retrieval
(() => {
  const A = Atlas;

  // ---------- 4.1 Append-only log + hash index ----------
  A.viz('logHash', (fig) => {
    const W = 900, H = 390, CAP = 6, MAXSEG = 4, KEYS = ['cat', 'dog', 'owl', 'fox', 'bee'];
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const wBtn = A.button(bar, 'Write random key', () => write(), true);
    A.button(bar, 'Compact segments', () => compact());
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    let segs, index, ver, sel, fresh;

    function reset() { segs = [[]]; index = {}; ver = {}; sel = null; fresh = null; render(); }
    function write() {
      let cur = segs[segs.length - 1];
      if (cur.length === CAP) { if (segs.length === MAXSEG) return; segs.push((cur = [])); }
      const k = A.pick(KEYS);
      ver[k] = (ver[k] || 0) + 1;
      cur.push({ k, v: ver[k] });
      index[k] = { s: segs.length - 1, i: cur.length - 1 };
      fresh = index[k]; sel = null;
      render();
    }
    function compact() {
      const live = KEYS.filter((k) => index[k]).map((k) => segs[index[k].s][index[k].i]);
      segs = [[]]; index = {};
      for (const r of live) {
        let cur = segs[segs.length - 1];
        if (cur.length === CAP) segs.push((cur = []));
        cur.push(r);
        index[r.k] = { s: segs.length - 1, i: cur.length - 1 };
      }
      fresh = 'all'; sel = null;
      render();
    }

    const recX = (i) => 120 + i * 128, segY = (s) => 150 + s * 58;
    function render() {
      A.clear(svg);
      A.text(svg, 20, 24, 'IN-MEMORY HASH INDEX');
      A.text(svg, W - 20, 24, 'RAM', 'lbl end');
      A.el('line', { x1: 20, x2: W - 20, y1: 116, y2: 116, class: 'zone' }, svg);
      A.text(svg, W - 20, 136, 'DISK', 'lbl end');

      KEYS.forEach((k, i) => {
        const p = index[k];
        const x = 20 + i * 176, y = 40;
        const g = A.el('g', { style: { cursor: p ? 'pointer' : 'default' }, onclick: () => { if (p) { sel = k; fresh = null; render(); } } }, svg);
        A.el('rect', { x, y, width: 164, height: 54, rx: 10, class: 'box', stroke: sel === k ? 'var(--c1)' : null, 'stroke-width': sel === k ? 2 : 1, opacity: p ? 1 : 0.35 }, g);
        A.el('circle', { cx: x + 18, cy: y + 20, r: 5, fill: A.color(i) }, g);
        A.text(g, x + 32, y + 24, k, 'lbl ink');
        A.text(g, x + 14, y + 42, p ? `→ seg ${p.s + 1} @ byte ${p.i * 16}` : 'not written', 'lbl sm');
      });

      let total = 0, stale = 0;
      segs.forEach((seg, s) => {
        const y = segY(s), closed = s < segs.length - 1 || seg.length === CAP;
        A.text(svg, 20, y + 20, `segment ${s + 1}`, 'lbl ink');
        A.text(svg, 20, y + 36, closed ? 'closed' : 'active', 'lbl sm');
        for (let i = 0; i < CAP; i++) {
          const r = seg[i];
          if (!r) { A.el('rect', { x: recX(i), y, width: 118, height: 44, rx: 8, class: 'zone' }, svg); continue; }
          total++;
          const live = index[r.k] && index[r.k].s === s && index[r.k].i === i;
          if (!live) stale++;
          const isNew = fresh === 'all' || (fresh && fresh.s === s && fresh.i === i);
          const g = A.el('g', { class: (live ? '' : 'fade ') + (isNew ? 'pop' : '') }, svg);
          A.el('rect', { x: recX(i), y, width: 118, height: 44, rx: 8, class: 'box soft', stroke: sel === r.k && live ? 'var(--c1)' : null, 'stroke-width': sel === r.k && live ? 2 : 1 }, g);
          A.el('rect', { x: recX(i), y: y + 8, width: 3, height: 28, rx: 1.5, fill: A.color(KEYS.indexOf(r.k)) }, g);
          A.text(g, recX(i) + 14, y + 27, `${r.k}: v${r.v}`, 'lbl ink');
        }
      });
      if (sel) {
        const p = index[sel], x1 = 20 + KEYS.indexOf(sel) * 176 + 82, x2 = recX(p.i) + 59;
        A.el('path', { d: `M${x1} 94 C ${x1} 130, ${x2} ${segY(p.s) - 40}, ${x2} ${segY(p.s)}`, class: 'wire flow', stroke: 'var(--c1)', 'stroke-width': 2 }, svg);
      }
      const full = segs.length === MAXSEG && segs[MAXSEG - 1].length === CAP;
      wBtn.disabled = full;
      out.set({ records: total, stale: stale, ...(full ? { disk: 'full: compact!' } : {}) });
    }
    reset();
    for (let i = 0; i < 8; i++) write();
    fresh = null; render();
  });

  // ---------- 4.2 LSM-tree ----------
  A.viz('lsm', (fig) => {
    const W = 900, H = 390, MEMCAP = 4, L0MAX = 4, KEYS = 'ABCDEFGHJKLM'.split('');
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Write', () => write(false), true);
    A.button(bar, 'Delete', () => write(true));
    A.button(bar, 'Read random key', () => read());
    A.button(bar, 'Compact', () => { compact(); render(); });
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    let mem, L0, L1, ver, user, disk, probe, fresh, busy, msg;

    function reset() { mem = new Map(); L0 = []; L1 = []; ver = {}; user = 0; disk = 0; probe = null; fresh = null; msg = ''; render(); }
    function write(del) {
      if (busy) return;
      const k = del ? A.pick(Object.keys(ver)) : A.pick(KEYS);
      if (!k) return;
      ver[k] = (ver[k] || 0) + 1;
      mem.set(k, { k, v: ver[k], del });
      user++; probe = null; fresh = { t: 'mem', k }; msg = del ? `tombstone for ${k}` : '';
      if (mem.size >= MEMCAP) flush();
      render();
    }
    function flush() {
      const t = [...mem.values()].sort((a, b) => (a.k < b.k ? -1 : 1));
      L0.unshift(t); disk += t.length; mem.clear(); fresh = { t };
      msg = 'memtable full → flushed to a new SSTable';
      if (L0.length >= L0MAX) { compact(); msg = 'L0 full → compacted into L1'; }
    }
    function compact() {
      if (!L0.length) return;
      const m = new Map();
      for (const r of L1) m.set(r.k, r);
      for (const t of [...L0].reverse()) for (const r of t) m.set(r.k, r);
      L1 = [...m.values()].filter((r) => !r.del).sort((a, b) => (a.k < b.k ? -1 : 1));
      disk += L1.length; L0 = []; fresh = { t: L1 }; probe = null;
      msg = 'merged: overwritten values and tombstones dropped';
    }
    async function read() {
      if (busy) return;
      busy = true; fresh = null;
      const k = A.pick(Object.keys(ver).length ? Object.keys(ver) : KEYS);
      const order = [{ t: 'mem', rows: [...mem.values()] }, ...L0.map((t) => ({ t, rows: t })), { t: L1, rows: L1 }];
      probe = { k, checked: [], hit: null };
      for (const step of order) {
        probe.checked.push(step.t); msg = `GET ${k}: checking ${step.t === 'mem' ? 'memtable' : step.t === L1 ? 'L1' : 'L0 SSTable'}…`;
        render(); await A.sleep(420);
        const r = step.rows.find((x) => x.k === k);
        if (r) { probe.hit = { t: step.t, k }; msg = r.del ? `GET ${k} → deleted (tombstone)` : `GET ${k} → v${r.v}, after ${probe.checked.length} table(s)`; break; }
      }
      if (!probe.hit) msg = `GET ${k} → not found, after ${probe.checked.length} table(s)`;
      busy = false; render();
    }

    function row(t, rows, x, y, label, sub, slots) {
      const on = probe && probe.checked.includes(t);
      if (on) A.el('rect', { x: x - 10, y: y - 6, width: W - x - 10, height: 46, rx: 10, fill: 'var(--c1)', 'fill-opacity': '.08', stroke: 'var(--c1)', 'stroke-opacity': '.6' }, svg);
      A.text(svg, 20, y + 18, label, 'lbl ink');
      A.text(svg, 20, y + 32, sub, 'lbl sm');
      const g = A.el('g', { class: fresh && fresh.t === t && !fresh.k ? 'pop' : '' }, svg);
      for (let i = 0; i < Math.max(rows.length, slots || 0); i++) {
        const r = rows[i], cx = x + i * 62;
        if (!r) { A.el('rect', { x: cx, y, width: 54, height: 34, rx: 7, class: 'zone' }, g); continue; }
        const hit = probe && probe.hit && probe.hit.t === t && probe.k === r.k;
        const cg = A.el('g', { class: (fresh && fresh.k === r.k && t === 'mem' ? 'pop ' : '') + (hit ? 'flash' : '') }, g);
        A.el('rect', { x: cx, y, width: 54, height: 34, rx: 7, class: 'box soft', stroke: hit ? 'var(--c2)' : r.del ? 'var(--c4)' : null, 'stroke-width': hit ? 2 : 1, 'stroke-dasharray': r.del ? '3 3' : null }, cg);
        A.text(cg, cx + 10, y + 22, r.k, 'lbl ink');
        A.text(cg, cx + 24, y + 22, r.del ? '✕' : `v${r.v}`, 'lbl sm', r.del ? { fill: 'var(--c4)' } : {});
      }
    }
    function render() {
      A.clear(svg);
      A.text(svg, W - 20, 22, 'RAM', 'lbl end');
      row('mem', [...mem.values()].sort((a, b) => (a.k < b.k ? -1 : 1)), 130, 34, 'memtable', `sorted · ${mem.size}/${MEMCAP}`, MEMCAP);
      A.el('line', { x1: 20, x2: W - 20, y1: 92, y2: 92, class: 'zone' }, svg);
      A.text(svg, W - 20, 112, 'DISK', 'lbl end');
      for (let i = 0; i < L0MAX - 1; i++) {
        if (L0[i]) row(L0[i], L0[i], 130, 122 + i * 52, `L0 · sst ${L0.length - i}`, i === 0 ? 'newest' : 'older', 0);
        else A.text(svg, 20, 122 + i * 52 + 22, i === 0 && !L0.length ? 'L0 · empty' : '', 'lbl sm');
      }
      A.el('line', { x1: 130, x2: W - 20, y1: 284, y2: 284, stroke: 'var(--line)' }, svg);
      row(L1, L1, 130, 300, 'L1', `${L1.length} keys, merged`, 0);
      if (msg) A.text(svg, 130, 370, msg, 'lbl', { fill: 'var(--c3)' });
      out.set({ 'user writes': user, 'disk writes': disk, 'write amp': user ? (disk / user).toFixed(2) + '×' : '—' });
    }
    reset();
    for (let i = 0; i < 10; i++) write(false);
    fresh = null; msg = ''; render();
  });

  // ---------- 4.3 B-tree ----------
  A.viz('btree', (fig) => {
    const MAXK = 3, KW = 30, LH = 84, CAPKEYS = 28;
    const svg = A.stage(fig, 900, 360);
    const bar = A.toolbar(fig);
    const insBtn = A.button(bar, 'Insert random', () => insert(randKey()), true);
    const seqBtn = A.button(bar, 'Insert next in order', () => insert(nextSeq()));
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    let root, keys, touched, created, seq, last;

    const randKey = () => { let k; do k = 1 + Math.floor(Math.random() * 99); while (keys.has(k)); return k; };
    const nextSeq = () => { do seq++; while (keys.has(seq)); return seq; };
    function reset() { root = { keys: [], kids: [] }; keys = new Set(); touched = new Set(); created = new Set(); seq = 0; last = null; render(); }
    function insert(k) {
      if (keys.size >= CAPKEYS || k > 99) return;
      keys.add(k); last = k;
      const path = [];
      let n = root;
      while (n.kids.length) { path.push(n); let i = 0; while (i < n.keys.length && k > n.keys[i]) i++; n = n.kids[i]; }
      n.keys.push(k); n.keys.sort((a, b) => a - b);
      touched = new Set([n]); created = new Set();
      while (n.keys.length > MAXK) {
        const mid = Math.floor(n.keys.length / 2), up = n.keys[mid];
        const right = { keys: n.keys.slice(mid + 1), kids: n.kids.slice(mid + 1) };
        n.keys = n.keys.slice(0, mid); n.kids = n.kids.slice(0, mid + 1);
        created.add(right);
        let p = path.pop();
        if (!p) { p = { keys: [], kids: [n] }; root = p; created.add(p); }
        const i = p.kids.indexOf(n);
        p.keys.splice(i, 0, up); p.kids.splice(i + 1, 0, right);
        touched.add(p); n = p;
      }
      render();
    }
    const width = (n) => Math.max(1, n.keys.length) * KW + 10;
    function render() {
      A.clear(svg);
      // layout: leaves left→right, parents centered over children
      let cursor = 0, depth = 0;
      const place = (n, d) => {
        depth = Math.max(depth, d);
        n.d = d;
        if (!n.kids.length) { n.x = cursor; cursor += width(n) + 16; return; }
        n.kids.forEach((c) => place(c, d + 1));
        const a = n.kids[0], b = n.kids[n.kids.length - 1];
        n.x = (a.x + width(a) / 2 + b.x + width(b) / 2) / 2 - width(n) / 2;
      };
      place(root, 0);
      const vw = Math.max(900, cursor + 24), off = (vw - cursor + 16) / 2;
      svg.setAttribute('viewBox', `0 0 ${vw} 360`);
      const all = [];
      const walk = (n) => { all.push(n); n.kids.forEach(walk); };
      walk(root);
      const top = (360 - (depth + 1) * LH) / 2 + 10;
      const X = (n) => n.x + off, Y = (n) => top + n.d * LH;
      for (const n of all) n.kids.forEach((c, i) => {
        A.el('path', { d: `M${X(n) + 5 + i * KW} ${Y(n) + 34} L${X(c) + width(c) / 2} ${Y(c)}`, class: 'wire', stroke: touched.has(c) && touched.has(n) ? 'var(--c3)' : null }, svg);
      });
      for (const n of all) {
        const hot = touched.has(n), isNew = created.has(n);
        const g = A.el('g', { class: isNew ? 'pop' : hot ? 'flash' : '' }, svg);
        A.el('rect', { x: X(n), y: Y(n), width: width(n), height: 34, rx: 8, class: 'box', stroke: hot ? 'var(--c3)' : null, 'stroke-width': hot ? 2 : 1 }, g);
        n.keys.forEach((k, i) => {
          if (i) A.el('line', { x1: X(n) + 5 + i * KW, x2: X(n) + 5 + i * KW, y1: Y(n) + 7, y2: Y(n) + 27, stroke: 'var(--line2)' }, g);
          A.text(g, X(n) + 5 + i * KW + KW / 2, Y(n) + 22, k, 'lbl mid ' + (k === last ? 'ink' : ''), k === last ? { fill: 'var(--c3)', style: { fontWeight: 700 } } : {});
        });
        if (!n.keys.length) A.text(g, X(n) + width(n) / 2, Y(n) + 22, '∅', 'lbl mid');
      }
      A.text(svg, 16, 22, depth ? 'root' : '', 'lbl sm');
      const full = keys.size >= CAPKEYS;
      insBtn.disabled = seqBtn.disabled = full;
      out.set({ keys: keys.size, depth: depth + 1, 'pages written': keys.size ? touched.size : 0, ...(full ? { '': 'max reached, reset' } : {}) });
    }
    reset();
    [42, 17, 73, 8, 29, 55, 91].forEach(insert);
    touched = new Set(); created = new Set(); last = null; render();
  });

  // ---------- 4.4 Row vs column storage ----------
  A.viz('columns', (fig) => {
    const W = 900, H = 400;
    const COLS = ['date', 'product', 'store', 'qty', 'price'];
    const ROWS = [
      ['01-03', 'apple', 'S2', 4, '1.20'], ['01-07', 'apple', 'S1', 9, '1.10'], ['01-02', 'apple', 'S3', 2, '1.20'],
      ['01-05', 'kiwi', 'S1', 6, '0.80'], ['01-04', 'kiwi', 'S2', 1, '0.85'],
      ['01-01', 'pear', 'S1', 3, '0.95'], ['01-06', 'pear', 'S3', 7, '0.90'], ['01-08', 'pear', 'S2', 5, '0.95'],
    ];
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const layout = A.seg(bar, [{ value: 'row', label: 'Row-oriented' }, { value: 'col', label: 'Column-oriented' }], 'row', render);
    const query = A.seg(bar, [{ value: 'agg', label: 'SELECT SUM(qty)' }, { value: 'point', label: 'SELECT * WHERE id = 5' }], 'agg', render);
    const rle = A.seg(bar, [{ value: false, label: 'Raw' }, { value: true, label: 'RLE compress' }], false, render);
    const out = A.readout(bar);
    const colColor = (c) => A.color([0, 4, 1, 2, 3][c]);

    function cellsOnDisk() {
      // returns pages: arrays of {r, c, text, run}
      const pages = [];
      if (layout.value === 'row') {
        const flat = ROWS.flatMap((row, r) => row.map((v, c) => ({ r, c, text: String(v) })));
        for (let i = 0; i < flat.length; i += 8) pages.push(flat.slice(i, i + 8));
      } else {
        COLS.forEach((_, c) => {
          let cells = ROWS.map((row, r) => ({ r, c, text: String(row[c]) }));
          if (rle.value && c === 1) {
            cells = [];
            ROWS.forEach((row, r) => { const prev = cells[cells.length - 1]; if (prev && prev.val === row[c]) { prev.rs.push(r); prev.text = `${prev.val}×${prev.rs.length}`; } else cells.push({ val: row[c], rs: [r], r, c, text: row[c] }); });
          }
          pages.push(cells);
        });
      }
      return pages;
    }
    function render() {
      A.clear(svg);
      const need = (r, c) => (query.value === 'agg' ? c === 3 : r === 4);
      // logical table
      A.text(svg, 20, 22, 'LOGICAL TABLE');
      COLS.forEach((name, c) => {
        const x = 20 + c * 120;
        A.el('circle', { cx: x + 5, cy: 44, r: 4, fill: colColor(c) }, svg);
        A.text(svg, x + 16, 48, name, 'lbl ink');
        ROWS.forEach((row, r) => {
          const y = 58 + r * 19;
          if (need(r, c)) A.el('rect', { x: x - 4, y, width: 112, height: 18, rx: 4, fill: colColor(c), 'fill-opacity': '.16' }, svg);
          A.text(svg, x + 4, y + 13, String(row[c]), 'lbl sm', need(r, c) ? { fill: 'var(--ink)' } : {});
        });
      });
      const sql = query.value === 'agg' ? ['SELECT SUM(qty)', 'FROM sales'] : ['SELECT *', 'FROM sales', 'WHERE id = 5'];
      A.text(svg, 640, 48, 'QUERY', 'lbl');
      sql.forEach((line, i) => A.text(svg, 640, 70 + i * 18, line, 'lbl ink'));
      A.text(svg, 640, 140, query.value === 'agg' ? 'analytic: 1 column, all rows' : 'transactional: 1 row, all columns', 'lbl sm');

      // disk pages
      A.text(svg, 20, 236, layout.value === 'row' ? 'ON DISK · rows stored one after another' : 'ON DISK · one file per column', 'lbl');
      const pages = cellsOnDisk();
      let read = 0, cellsStored = 0;
      pages.forEach((cells, p) => {
        const px = 20 + p * 174, py = 250;
        const hit = cells.some((cell) => (cell.rs || [cell.r]).some((r) => need(r, cell.c)));
        if (hit) read++;
        cellsStored += cells.length;
        const g = A.el('g', { class: hit ? 'pop' : 'fade' }, svg);
        A.el('rect', { x: px, y: py, width: 164, height: 66, rx: 9, class: 'box', stroke: hit ? 'var(--accent)' : null, 'stroke-width': hit ? 2 : 1 }, g);
        cells.forEach((cell, i) => {
          const cx = px + 6 + (i % 4) * 39, cy = py + 6 + Math.floor(i / 4) * 28;
          const n = (cell.rs || [cell.r]).some((r) => need(r, cell.c));
          A.el('rect', { x: cx, y: cy, width: 36, height: 25, rx: 4, fill: colColor(cell.c), 'fill-opacity': n ? '.55' : '.16' }, g);
          A.text(g, cx + 18, cy + 16, cell.text.length > 6 ? cell.text.slice(0, 6) : cell.text, 'lbl sm mid', { fill: 'var(--ink)', style: { fontSize: (cell.text.length > 5 ? 8.5 : 10) + 'px' } });
        });
        A.text(svg, px + 82, py + 84, `page ${p + 1}${hit ? ' · read' : ''}`, 'lbl sm mid', hit ? { fill: 'var(--ink)' } : {});
      });
      const note = layout.value === 'row'
        ? (query.value === 'agg' ? 'Every page holds some qty values, so all pages must be read.' : 'Row 5 sits in one or two pages: a cheap read.')
        : (query.value === 'agg' ? 'Only the qty file is read; the other columns are never touched.' : 'One row means five column files, each needing a page read.');
      A.text(svg, 20, 370, note, 'lbl', { fill: 'var(--c3)' });
      if (rle.value && layout.value === 'row') A.text(svg, 20, 390, 'RLE pays off on sorted columns: switch to column-oriented.', 'lbl sm');
      out.set({ 'pages read': `${read}/${pages.length}`, 'values stored': cellsStored });
    }
    render();
  });
})();
