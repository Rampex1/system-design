// Chapter 13 — A Philosophy of Streaming Systems
(() => {
  const A = Atlas;

  async function fly(layer, [x1, y1], [x2, y2], color, ms, lose) {
    const g = A.el('g', {}, layer);
    A.el('circle', { r: 6, fill: color }, g);
    A.move(g, x1, y1);
    g.getBoundingClientRect();
    g.style.transition = `transform ${ms}ms linear`;
    A.move(g, lose ? (x1 + x2) / 2 : x2, lose ? (y1 + y2) / 2 : y2);
    await A.sleep(lose ? ms / 2 : ms);
    if (lose) { A.clear(g); A.text(g, 0, 5, '✕', 'lbl lg mid', { fill: 'var(--c4)' }); await A.sleep(500); }
    g.remove();
  }

  // ---------- 13.1 Unbundling the database ----------
  A.viz('c13-unbundled', (fig) => {
    const W = 900, H = 380, MAX = 18;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const appendBtn = A.button(bar, 'Append event', () => append(), true);
    const addBtn = A.button(bar, 'Add view: price alerts (replay from 0)', () => { views[3].on = true; views[3].off = 0; addBtn.disabled = true; render(); });
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    const SEED = [['list', 'lamp', 'home', 40], ['list', 'kettle', 'kitchen', 25], ['list', 'rug', 'home', 90], ['price', 'lamp', null, 32],
      ['list', 'pan', 'kitchen', 30], ['price', 'rug', null, 75], ['list', 'vase', 'home', 18], ['price', 'kettle', null, 28]];
    const POOL = [['desk', 'office'], ['chair', 'office'], ['mug', 'kitchen'], ['clock', 'home'], ['pen', 'office']];
    let events, fresh = -1;
    const views = [
      { name: 'product cache', col: 'var(--c1)', on: true, fold: (es) => { const m = {}; es.forEach((e) => (m[e.item] = e.price)); return Object.entries(m).map(([k, v]) => `${k.padEnd(7)} $${v}`); } },
      { name: 'search by category', col: 'var(--c2)', on: true, fold: (es) => { const m = {}; es.filter((e) => e.t === 'list').forEach((e) => (m[e.cat] = (m[e.cat] || []).concat(e.item))); return Object.entries(m).map(([k, v]) => `${k}: ${v.join(', ')}`); } },
      { name: 'analytics: listings', col: 'var(--c3)', on: true, bars: true, fold: (es) => { const m = {}; es.filter((e) => e.t === 'list').forEach((e) => (m[e.cat] = (m[e.cat] || 0) + 1)); return Object.entries(m); } },
      { name: 'price alerts (new)', col: 'var(--c5)', on: false, fold: (es) => { const last = {}, out = []; es.forEach((e) => { if (e.t === 'price' && last[e.item] > e.price) out.push(`${e.item} ${last[e.item]} → ${e.price}`); last[e.item] = e.price; }); return out; } },
    ];
    function reset() {
      events = SEED.map(([t, item, cat, price]) => ({ t, item, cat, price }));
      views.forEach((v, i) => { v.off = events.length; if (i === 3) v.on = false; });
      addBtn.disabled = false; fresh = -1; render();
    }
    function append() {
      if (events.length >= MAX) return;
      const items = [...new Set(events.map((e) => e.item))];
      const cur = (it) => events.filter((e) => e.item === it).pop().price;
      if (Math.random() < 0.5) {
        const it = A.pick(items), p = cur(it);
        events.push({ t: 'price', item: it, price: Math.max(5, p + (Math.random() < 0.65 ? -1 : 1) * (2 + Math.floor(Math.random() * 10))) });
      } else {
        const fresh = POOL.filter(([n]) => !items.includes(n));
        const [n, c] = fresh.length ? A.pick(fresh) : A.pick(POOL);
        events.push({ t: 'list', item: n, cat: c, price: 10 + Math.floor(Math.random() * 60) });
      }
      fresh = events.length - 1;
      render();
    }
    const cx = (i) => 20 + i * 48;
    function render() {
      A.clear(svg);
      A.text(svg, 20, 20, 'EVENT LOG · source of truth');
      events.forEach((e, i) => {
        const g = A.el('g', { class: i === fresh ? 'pop' : '' }, svg);
        A.el('rect', { x: cx(i), y: 30, width: 42, height: 46, rx: 7, class: 'box soft' }, g);
        A.text(g, cx(i) + 21, 49, e.item, 'lbl sm mid ink');
        A.text(g, cx(i) + 21, 66, e.t === 'list' ? `+$${e.price}` : `→$${e.price}`, 'lbl sm mid', e.t === 'price' ? { fill: 'var(--c3)' } : {});
      });
      views.forEach((v, j) => {
        if (!v.on) return;
        const x = cx(v.off) - 3, y = 86 + j * 9;
        A.el('path', { d: `M${x} ${y} l-5 8 h10 z`, fill: v.col }, svg);
      });
      views.forEach((v, j) => {
        const x = 20 + j * 218, y = 140;
        const g = A.el('g', { class: v.on ? '' : 'fade' }, svg);
        A.el('path', { d: `M${x + 100} ${y} V 122`, class: 'wire' + (v.on && v.off < events.length ? ' flow' : ''), stroke: v.col }, g);
        A.el('rect', { x, y, width: 204, height: 220, rx: 12, class: 'box', stroke: v.on && v.off < events.length ? v.col : null }, g);
        A.el('circle', { cx: x + 16, cy: y + 20, r: 5, fill: v.col }, g);
        A.text(g, x + 28, y + 24, v.name, 'lbl ink');
        if (!v.on) { A.text(g, x + 102, y + 120, 'not built yet', 'lbl mid'); return; }
        A.text(g, x + 14, y + 44, v.off < events.length ? `catching up · lag ${events.length - v.off}` : `up to date · offset ${v.off}`, 'lbl sm', v.off < events.length ? { fill: 'var(--c3)' } : {});
        const rows = v.fold(events.slice(0, v.off));
        if (v.bars) rows.forEach(([k, n], i) => {
          A.text(g, x + 14, y + 76 + i * 30, k, 'lbl sm ink');
          A.el('rect', { x: x + 76, y: y + 66 + i * 30, width: n * 24, height: 14, rx: 4, fill: v.col, 'fill-opacity': '.45' }, g);
          A.text(g, x + 82 + n * 24, y + 77 + i * 30, n, 'lbl sm');
        });
        else rows.slice(-8).forEach((r, i) => A.text(g, x + 14, y + 72 + i * 19, r.length > 28 ? r.slice(0, 27) + '…' : r, 'lbl sm ink', { style: { whiteSpace: 'pre' } }));
        if (!rows.length) A.text(g, x + 14, y + 72, '(nothing yet)', 'lbl sm');
      });
      appendBtn.disabled = events.length >= MAX;
      out.set({ events: events.length, views: views.filter((v) => v.on).length });
    }
    reset();
    setInterval(() => {
      if (!A.onscreen(fig)) return;
      let moved = false;
      views.forEach((v) => { if (v.on && v.off < events.length) { v.off++; moved = true; } });
      if (moved) { fresh = -1; render(); }
    }, 380);
  });

  // ---------- 13.2 Idempotence with request IDs ----------
  A.viz('c13-idempotence', (fig) => {
    const W = 900, H = 320;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const payBtn = A.button(bar, 'Pay $10', () => pay(), true);
    const ids = A.seg(bar, [{ value: false, label: 'No request ID' }, { value: true, label: 'With request ID' }], false, () => reset());
    const loss = A.slider(bar, { label: 'reply loss', min: 0, max: 80, step: 10, value: 50, fmt: (v) => v + '%' });
    const out = A.readout(bar);
    let balance, ledger, seen, payments, charges, clientMsg, busy = false, nextId = 101;
    const scene = A.el('g', {}, svg), layer = A.el('g', {}, svg);
    const C = [200, 150], S = [600, 150];

    function reset() { balance = 100; ledger = []; seen = new Set(); payments = 0; charges = 0; clientMsg = 'ready'; render(); }
    async function pay() {
      if (busy) return; busy = true; payBtn.disabled = true; A.lock(fig, true);
      payments++;
      const id = nextId++;
      for (let attempt = 1; attempt <= 6; attempt++) {
        clientMsg = attempt === 1 ? 'sending…' : `retry #${attempt - 1}`; render();
        await fly(layer, [C[0], 130], [S[0], 130], 'var(--c1)', 650);
        if (ids.value && seen.has(id)) ledger.push({ t: `req ${id}: duplicate, ignored`, dup: true });
        else { balance -= 10; charges++; seen.add(id); ledger.push({ t: ids.value ? `req ${id}: charged $10` : 'charged $10', dup: false, fresh: true }); }
        render();
        const lost = Math.random() * 100 < loss.value && attempt < 6;
        await fly(layer, [S[0], 172], [C[0], 172], 'var(--c2)', 650, lost);
        if (!lost) { clientMsg = 'confirmed ✓'; break; }
        clientMsg = 'timed out…'; render(); await A.sleep(250);
      }
      render(); busy = false; payBtn.disabled = false; A.lock(fig, false);
    }
    function render() {
      const svg = A.clear(scene);
      A.el('rect', { x: 40, y: 100, width: 160, height: 100, rx: 12, class: 'box' }, svg);
      A.text(svg, 120, 130, 'client', 'lbl lg mid');
      A.text(svg, 120, 152, ids.value ? `request id ${busy ? nextId - 1 : nextId}` : 'no request id', 'lbl sm mid');
      A.text(svg, 120, 180, clientMsg, 'lbl sm mid', { fill: clientMsg.startsWith('confirmed') ? 'var(--c2)' : 'var(--c3)' });
      A.el('line', { x1: C[0], x2: S[0], y1: 130, y2: 130, class: 'wire' }, svg);
      A.el('line', { x1: C[0], x2: S[0], y1: 172, y2: 172, class: 'wire', 'stroke-dasharray': '4 4' }, svg);
      A.text(svg, 400, 120, 'request (always arrives)', 'lbl sm mid');
      A.text(svg, 400, 192, `reply (lost ${loss.value}% of the time)`, 'lbl sm mid');
      A.el('rect', { x: S[0], y: 20, width: 280, height: 280, rx: 12, class: 'box' }, svg);
      A.text(svg, S[0] + 18, 46, 'payment service', 'lbl lg');
      A.text(svg, S[0] + 18, 80, `balance $${balance}`, 'lbl lg', { fill: charges > payments ? 'var(--c4)' : 'var(--ink)' });
      A.text(svg, S[0] + 18, 104, ids.value ? `seen ids: {${[...seen].slice(-4).join(', ')}}` : 'remembers nothing', 'lbl sm');
      ledger.slice(-7).forEach((l, i) => A.text(svg, S[0] + 18, 136 + i * 22, (l.dup ? '↺ ' : '− ') + l.t, 'lbl sm', { fill: l.dup ? 'var(--c2)' : charges > payments ? 'var(--c4)' : 'var(--ink)' }));
      out.set({ payments, 'times charged': charges, overcharged: `$${(charges - payments) * 10}` });
    }
    reset();
    // seed: one payment whose reply was lost once, without ids
    payments = 1; charges = 2; balance = 80; ledger = [{ t: 'charged $10' }, { t: 'charged $10' }]; clientMsg = 'confirmed after 1 retry'; render();
  });

  // ---------- 13.3 Uniqueness through a log partition ----------
  A.viz('c13-unique', (fig) => {
    const W = 900, H = 330;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'check', label: 'Check, then write' }, { value: 'log', label: 'Partition by key' }], 'check', () => build());
    const go = A.button(bar, 'Two sign-ups at once', () => fire(), true);
    const out = A.readout(bar);
    const U = { ana: [90, 80], ben: [90, 250] };
    let t, layer, dupes = 0, tries = 0, busy = false;

    function box(x, y, w, h, title) {
      const r = A.el('rect', { x, y, width: w, height: h, rx: 12, class: 'box' }, svg);
      A.text(svg, x + 14, y + 22, title, 'lbl sm');
      return { r, line: A.text(svg, x + 14, y + 46, '', 'lbl ink'), line2: A.text(svg, x + 14, y + 66, '', 'lbl sm') };
    }
    function build() {
      A.clear(svg); t = {};
      const log = mode.value === 'log';
      const wires = log ? [[U.ana, [420, 165]], [U.ben, [420, 165]], [[520, 165], [640, 165]]] : [[U.ana, [420, 80]], [U.ben, [420, 250]], [[480, 115], [480, 215]]];
      wires.forEach(([a, b]) => A.el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'wire' }, svg));
      t.ana = box(30, 45, 140, 76, 'Ana'); t.ben = box(30, 215, 140, 76, 'Ben');
      if (log) { t.p = box(340, 120, 180, 90, 'partition for this name'); t.proc = box(640, 120, 220, 90, 'single consumer'); }
      else { t.n1 = box(360, 45, 240, 76, 'node 1 (own replica)'); t.n2 = box(360, 215, 240, 76, 'node 2 (own replica)'); }
      layer = A.el('g', {}, svg);
      t.note = A.text(svg, 30, 318, '', 'lbl', { fill: 'var(--c3)' });
      dupes = 0; tries = 0; out.set({ attempts: 0, 'duplicate accounts': 0 });
    }
    const set = (b, a, c, bad) => { b.line.textContent = a; b.line2.textContent = c || ''; b.r.style.stroke = bad ? 'var(--c4)' : ''; b.r.style.strokeWidth = bad ? 2 : ''; };
    async function fire(seedOnly) {
      if (busy) return; busy = true; go.disabled = true; A.lock(fig, true);
      const name = A.pick(['nova', 'pixel', 'orbit', 'fern', 'quill']);
      set(t.ana, `wants "${name}"`); set(t.ben, `wants "${name}"`); t.note.textContent = '';
      tries++;
      if (mode.value === 'check') {
        set(t.n1, '…'); set(t.n2, '…');
        await Promise.all([fly(layer, U.ana, [420, 80], 'var(--c1)', 600), fly(layer, U.ben, [420, 250], 'var(--c3)', 650)]);
        set(t.n1, `"${name}" free? yes`, 'created for Ana'); set(t.n2, `"${name}" free? yes`, 'created for Ben');
        set(t.ana, 'account created ✓'); set(t.ben, 'account created ✓');
        await A.sleep(500);
        await Promise.all([fly(layer, [480, 121], [480, 215], 'var(--c5)', 600), fly(layer, [500, 215], [500, 121], 'var(--c5)', 600)]);
        set(t.n1, `2 users named "${name}"`, 'constraint violated', true); set(t.n2, `2 users named "${name}"`, 'constraint violated', true);
        t.note.textContent = 'Both checks were correct locally. Replication reveals the conflict too late.';
        dupes++;
      } else {
        set(t.p, ''); set(t.proc, 'waiting');
        const order = [];
        const da = 400 + Math.random() * 500, db = 400 + Math.random() * 500;
        await Promise.all([
          fly(layer, U.ana, [420, 165], 'var(--c1)', da).then(() => { order.push('Ana'); set(t.p, order.join(' → ')); }),
          fly(layer, U.ben, [420, 165], 'var(--c3)', db).then(() => { order.push('Ben'); set(t.p, order.join(' → ')); }),
        ]);
        for (const [i, who] of order.entries()) {
          await fly(layer, [520, 165], [640, 165], who === 'Ana' ? 'var(--c1)' : 'var(--c3)', 450);
          set(t.proc, i ? `${who}: "${name}" taken ✗` : `${who}: "${name}" is yours ✓`, i ? 'rejected; nothing to clean up' : 'first in the log wins');
          set(t[who.toLowerCase()], i ? 'name taken, pick another' : 'account created ✓');
          await A.sleep(350);
        }
        t.note.textContent = 'One partition, one consumer, one order: the constraint holds.';
      }
      out.set({ attempts: tries, 'duplicate accounts': dupes });
      busy = false; go.disabled = false; A.lock(fig, false);
    }
    build();
    fire();
  });
})();
