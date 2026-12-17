// Chapter 8 — Transactions
(() => {
  const A = Atlas;

  // ---------- 8.1 Atomicity: crash in the middle of a transfer ----------
  A.viz('c8-atomic', (fig) => {
    const W = 900, H = 360;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'none', label: 'No transaction' }, { value: 'tx', label: 'Atomic transaction' }], 'tx', () => reset());
    A.button(bar, 'Transfer $50', () => run(false), true);
    A.button(bar, 'Transfer + crash midway', () => run(true));
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    let bal, wal, msg, busy, txid, crashed;

    function reset() { bal = { Alice: 300, Bob: 100 }; wal = []; msg = 'Total money in the bank should always be $400.'; txid = 7; crashed = false; render(); }
    async function run(crash) {
      if (busy) return;
      busy = true; crashed = false; wal = []; txid++;
      const tx = mode.value === 'tx';
      if (tx) { wal.push({ t: `BEGIN tx${txid}`, k: 'c1' }); }
      bal.Alice -= 50; wal.push({ t: 'Alice −50', k: 'c3' }); msg = 'Debited Alice…'; render(); await A.sleep(650);
      if (crash) {
        crashed = true; msg = '💥 Server crashed before crediting Bob. Restarting…'; render(); await A.sleep(1100);
        if (tx) { bal.Alice += 50; wal.push({ t: 'ROLLBACK', k: 'c4' }); msg = 'Recovery: no COMMIT in the log, so the debit is undone. All or nothing.'; }
        else msg = 'No transaction: the half-finished transfer stays. $50 vanished.';
        crashed = false; busy = false; render(); return;
      }
      bal.Bob += 50; wal.push({ t: 'Bob +50', k: 'c3' }); msg = 'Credited Bob…'; render(); await A.sleep(550);
      if (tx) wal.push({ t: 'COMMIT', k: 'c6' });
      msg = 'Transfer complete.'; busy = false; render();
    }
    function card(x, name) {
      A.el('rect', { x, y: 50, width: 220, height: 120, rx: 14, class: 'box' }, svg);
      A.text(svg, x + 20, 80, name.toUpperCase(), 'lbl');
      A.text(svg, x + 20, 134, `$${bal[name]}`, 'lbl', { style: { font: '400 40px var(--serif)', fill: 'var(--ink)' } });
    }
    function render() {
      A.clear(svg);
      card(40, 'Alice'); card(640, 'Bob');
      const g = A.el('g', {}, svg);
      A.el('path', { d: 'M270 110 L 630 110', class: 'wire' + (busy ? ' flow' : ''), stroke: busy ? 'var(--c3)' : null }, g);
      A.el('rect', { x: 380, y: 82, width: 140, height: 56, rx: 12, class: 'box soft', stroke: crashed ? 'var(--c4)' : null, 'stroke-width': crashed ? 2 : 1 }, svg);
      A.text(svg, 450, 108, crashed ? 'CRASHED' : 'database', 'lbl mid ink', crashed ? { fill: 'var(--c4)' } : {});
      A.text(svg, 450, 125, crashed ? 'restarting…' : 'server', 'lbl sm mid');
      A.text(svg, 40, 222, mode.value === 'tx' ? 'WRITE-AHEAD LOG' : 'WRITES (no log of intent)');
      wal.forEach((e, i) => {
        const cg = A.el('g', { class: 'pop' }, svg);
        A.el('rect', { x: 40 + i * 150, y: 236, width: 138, height: 40, rx: 8, class: 'box soft', stroke: `var(--${e.k})` }, cg);
        A.text(cg, 40 + i * 150 + 69, 261, e.t, 'lbl mid ink');
      });
      if (!wal.length) A.el('rect', { x: 40, y: 236, width: 138, height: 40, rx: 8, class: 'zone' }, svg);
      const total = bal.Alice + bal.Bob;
      A.text(svg, 40, 326, msg, 'lbl', { fill: total === 400 ? 'var(--c3)' : 'var(--c4)' });
      out.set({ total: `$${total}`, invariant: total === 400 ? 'holds' : 'BROKEN' });
    }
    reset();
    bal = { Alice: 250, Bob: 150 }; msg = 'Last transfer committed. Total money in the bank should always be $400.';
    wal = [{ t: 'BEGIN tx7', k: 'c1' }, { t: 'Alice −50', k: 'c3' }, { t: 'Bob +50', k: 'c3' }, { t: 'COMMIT', k: 'c6' }];
    render();
  });

  // ---------- 8.2 Isolation anomalies ----------
  // step: [tx, line1, line2, kind, dbAfter?]   kind: r read, w write, c commit, a abort
  const SC = {
    dirty: {
      label: 'Dirty read', init: ['stock', '5'], prevent: { ru: 0, rc: 1, si: 1, ser: 1 },
      bad: [[1, 'write', 'stock ← 0', 'w', ['stock', '0 (uncommitted)']], [2, 'read stock', '→ 0', 'r'], [2, 'commit:', '"sold out"', 'c'], [1, 'abort', '', 'a', ['stock', '5']]],
      good: [[1, 'write', 'stock ← 0', 'w', ['stock', '0 (uncommitted)']], [2, 'read stock', '→ 5', 'r'], [2, 'commit:', '"in stock"', 'c'], [1, 'abort', '', 'a', ['stock', '5']]],
      badMsg: 'T2 acted on a value that never existed: the shop said "sold out" with 5 in stock.',
      goodMsg: 'T2 only sees committed data, so T1\'s abandoned write can\'t mislead it.',
    },
    lost: {
      label: 'Lost update', init: ['likes', '10'], prevent: { ru: 0, rc: 0, si: 1, ser: 1 },
      bad: [[1, 'read likes', '→ 10', 'r'], [2, 'read likes', '→ 10', 'r'], [1, 'write', 'likes ← 11', 'w'], [1, 'commit', '', 'c', ['likes', '11']], [2, 'write', 'likes ← 11', 'w'], [2, 'commit', '', 'c', ['likes', '11']]],
      good: [[1, 'read likes', '→ 10', 'r'], [2, 'read likes', '→ 10', 'r'], [1, 'write', 'likes ← 11', 'w'], [1, 'commit', '', 'c', ['likes', '11']], [2, 'write', 'likes ← 11', 'w'], [2, 'abort:', 'stale read', 'a'], [2, 'retry: 11', '→ write 12', 'c', ['likes', '12']]],
      badMsg: 'Two people liked the post but the counter went up by one: T2 overwrote T1\'s update.',
      goodMsg: 'The database spots that T2 read a value that changed, aborts it, and the retry counts correctly.',
    },
    skew: {
      label: 'Read skew', init: ['sav / chk', '500 / 500'], prevent: { ru: 0, rc: 0, si: 1, ser: 1 },
      bad: [[1, 'read savings', '→ 500', 'r'], [2, 'write', 'savings ← 400', 'w'], [2, 'write', 'checking ← 600', 'w'], [2, 'commit', '', 'c', ['sav / chk', '400 / 600']], [1, 'read checking', '→ 600', 'r'], [1, 'report:', 'total 1100', 'c']],
      good: [[1, 'read savings', '→ 500', 'r'], [2, 'write', 'savings ← 400', 'w'], [2, 'write', 'checking ← 600', 'w'], [2, 'commit', '', 'c', ['sav / chk', '400 / 600']], [1, 'read checking', '→ 500 (snap)', 'r'], [1, 'report:', 'total 1000', 'c']],
      badMsg: 'The report caught half of a transfer, so $100 appears out of nowhere.',
      goodMsg: 'T1 reads from a snapshot taken when it began, so it never sees half of T2.',
    },
    wskew: {
      label: 'Write skew', init: ['Friday crew', 'Ana, Ben'], prevent: { ru: 0, rc: 0, si: 0, ser: 1 },
      bad: [[1, 'count crew', '→ 2, ok', 'r'], [2, 'count crew', '→ 2, ok', 'r'], [1, 'remove', 'Ana', 'w'], [2, 'remove', 'Ben', 'w'], [1, 'commit', '', 'c', ['Friday crew', 'Ben']], [2, 'commit', '', 'c', ['Friday crew', 'nobody!']]],
      good: [[1, 'count crew', '→ 2, ok', 'r'], [2, 'count crew', '→ 2, ok', 'r'], [1, 'remove', 'Ana', 'w'], [2, 'remove', 'Ben', 'w'], [1, 'commit', '', 'c', ['Friday crew', 'Ben']], [2, 'abort:', 'premise changed', 'a']],
      badMsg: 'Rule: someone must work Friday. Each check passed alone; together they left nobody.',
      goodMsg: 'Serializable isolation sees T2\'s check depended on rows T1 changed, so T2 aborts.',
    },
  };
  const LEVELS = [{ value: 'ru', label: 'Read uncommitted' }, { value: 'rc', label: 'Read committed' }, { value: 'si', label: 'Snapshot' }, { value: 'ser', label: 'Serializable' }];

  A.viz('c8-anomaly', (fig) => {
    const W = 900, H = 400, X0 = 110, DX = 112;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const which = A.seg(bar, Object.entries(SC).map(([value, s]) => ({ value, label: s.label })), 'lost', () => { shown = 0; render(); });
    const level = A.seg(bar, LEVELS, 'rc', () => { shown = 0; render(); });
    const bar2 = A.toolbar(fig);
    A.button(bar2, 'Step', () => { shown = Math.min(shown + 1, steps().length); render(); }, true);
    A.button(bar2, 'Play', () => play());
    A.button(bar2, 'Reset', () => { shown = 0; render(); });
    const out = A.readout(bar2);
    let shown = 99, playing = false;
    const sc = () => SC[which.value];
    const ok = () => !!sc().prevent[level.value];
    const steps = () => (ok() ? sc().good : sc().bad);
    async function play() {
      if (playing) return;
      playing = true; shown = 0;
      while (shown < steps().length) { shown++; render(); await A.sleep(600); }
      playing = false;
    }
    const kc = { r: 'var(--c1)', w: 'var(--c3)', c: 'var(--c6)', a: 'var(--c4)' };
    function render() {
      A.clear(svg);
      const st = steps(), s = sc();
      [['T1', 40], ['T2', 120], ['DB', 214]].forEach(([t, y]) => {
        A.text(svg, 20, y + 33, t, 'lbl ink');
        A.el('line', { x1: X0 - 10, x2: W - 10, y1: y + 28, y2: y + 28, stroke: 'var(--line)' }, svg);
      });
      // initial DB state
      let db = s.init;
      const dbChip = (x, d, cls) => {
        const g = A.el('g', { class: cls }, svg);
        A.el('rect', { x, y: 214, width: DX - 8, height: 56, rx: 9, class: 'box soft' }, g);
        A.text(g, x + 10, 236, d[0], 'lbl sm');
        A.text(g, x + 10, 256, d[1], 'lbl ink', d[1].length > 12 ? { style: { fontSize: '10px' } } : {});
      };
      st.forEach((step, i) => {
        const x = X0 + i * DX, y = step[0] === 1 ? 40 : 120;
        if (i >= shown) { A.el('rect', { x, y, width: DX - 8, height: 56, rx: 9, class: 'zone' }, svg); return; }
        const g = A.el('g', { class: i === shown - 1 ? 'pop' : '' }, svg);
        A.el('rect', { x, y, width: DX - 8, height: 56, rx: 9, class: 'box' }, g);
        A.el('rect', { x, y: y + 10, width: 3, height: 36, rx: 1.5, fill: kc[step[3]] }, g);
        A.text(g, x + 12, y + 24, step[1], 'lbl ink');
        A.text(g, x + 12, y + 42, step[2], 'lbl sm', step[3] === 'a' ? { fill: 'var(--c4)' } : {});
        if (step[4]) { db = step[4]; dbChip(x, db, i === shown - 1 ? 'pop' : ''); }
      });
      A.text(svg, 20, 300, `start: ${s.init[0]} = ${s.init[1]}`, 'lbl sm');
      A.el('path', { d: `M${X0} 300 L ${W - 20} 300`, class: 'wire' }, svg);
      A.text(svg, W - 20, 318, 'time →', 'lbl sm end');
      if (shown >= st.length) A.text(svg, 20, 344, ok() ? '✓ ' + s.goodMsg : '✗ ' + s.badMsg, 'lbl', { fill: ok() ? 'var(--c6)' : 'var(--c4)' });
      // prevention matrix
      LEVELS.forEach((l, i) => {
        const x = 20 + i * 218, on = l.value === level.value, p = s.prevent[l.value];
        A.el('rect', { x, y: 362, width: 206, height: 28, rx: 7, class: 'box soft', stroke: on ? 'var(--accent)' : null, 'stroke-width': on ? 2 : 1 }, svg);
        A.text(svg, x + 12, 381, `${p ? '✓' : '✗'}  ${l.label}`, 'lbl', { fill: p ? 'var(--c6)' : 'var(--muted)' });
      });
      out.set({ step: `${Math.min(shown, st.length)}/${st.length}`, [level.value === 'ser' ? 'serializable' : 'this level']: ok() ? 'prevents it' : 'allows it' });
    }
    render();
  });

  // ---------- 8.3 MVCC ----------
  A.viz('c8-mvcc', (fig) => {
    const W = 900, H = 330, MAXV = 5;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const snap = A.slider(bar, { label: 'reader snapshot at tx', min: 1, max: 10, value: 7, oninput: () => render() });
    const snapInput = bar.querySelector('input');
    const wBtn = A.button(bar, 'Commit an update', () => update(), true);
    A.button(bar, 'Vacuum', () => vacuum());
    const out = A.readout(bar);
    let versions, next, fresh, gone;

    function reset() {
      versions = [{ v: 100, xmin: 2, xmax: 4 }, { v: 120, xmin: 4, xmax: 8 }, { v: 999, xmin: 6, aborted: true }, { v: 150, xmin: 8, xmax: null }];
      next = 10; fresh = null; gone = 0; render();
    }
    function update() {
      if (versions.length >= MAXV) return;
      const live = versions.find((x) => !x.aborted && x.xmax == null);
      live.xmax = next;
      versions.push((fresh = { v: live.v + 10 * (1 + Math.floor(Math.random() * 4)), xmin: next, xmax: null }));
      next += 2; snapInput.max = next; render();
    }
    function vacuum() {
      const S = snap.value, before = versions.length;
      versions = versions.filter((x) => !x.aborted && !(x.xmax != null && x.xmax <= S));
      gone += before - versions.length; fresh = null; render();
    }
    const visible = (x, S) => !x.aborted && x.xmin < S && (x.xmax == null || x.xmax >= S);
    function render() {
      A.clear(svg);
      const S = snap.value;
      // txid timeline
      A.text(svg, 20, 24, 'TRANSACTION IDS');
      const tx = (i) => 40 + (i - 1) * ((W - 80) / (next - 1));
      A.el('line', { x1: 40, x2: W - 40, y1: 50, y2: 50, stroke: 'var(--line2)' }, svg);
      for (let i = 1; i <= next; i++) {
        A.el('line', { x1: tx(i), x2: tx(i), y1: 45, y2: 55, stroke: 'var(--line2)' }, svg);
        A.text(svg, tx(i), 72, i, 'lbl sm mid', i === 6 ? { fill: 'var(--c4)' } : {});
      }
      A.el('rect', { x: tx(1) - 6, y: 38, width: Math.max(0, tx(S) - tx(1)), height: 24, rx: 6, fill: 'var(--c2)', 'fill-opacity': '.12' }, svg);
      const m = A.el('g', {}, svg);
      A.el('path', { d: `M${tx(S)} 34 L ${tx(S)} 66`, stroke: 'var(--c2)', 'stroke-width': 2 }, m);
      A.text(m, tx(S), 30, `snapshot @ ${S}`, 'lbl sm mid', { fill: 'var(--c2)' });
      // versions
      A.text(svg, 20, 118, 'ROW VERSIONS OF  account.balance');
      let seen = null;
      versions.forEach((x, i) => {
        const bx = 20 + i * 176, by = 134, vis = visible(x, S);
        if (vis) seen = x.v;
        if (i) A.el('path', { d: `M${bx - 16} ${by + 50} L ${bx - 4} ${by + 50}`, class: 'wire' }, svg);
        const g = A.el('g', { class: (vis ? '' : 'fade ') + (x === fresh ? 'pop' : '') }, svg);
        A.el('rect', { x: bx, y: by, width: 160, height: 100, rx: 12, class: 'box', stroke: vis ? 'var(--c2)' : x.aborted ? 'var(--c4)' : null, 'stroke-width': vis ? 2 : 1, 'stroke-dasharray': x.aborted ? '4 4' : null }, g);
        A.text(g, bx + 16, by + 38, `$${x.v}`, 'lbl', { style: { font: '400 26px var(--serif)', fill: 'var(--ink)' } });
        A.text(g, bx + 16, by + 62, `created by tx ${x.xmin}`, 'lbl sm');
        A.text(g, bx + 16, by + 80, x.aborted ? 'tx aborted: ignored' : x.xmax != null ? `deleted by tx ${x.xmax}` : 'current', 'lbl sm', x.aborted ? { fill: 'var(--c4)' } : {});
        if (vis) A.text(g, bx + 144, by + 24, 'visible', 'lbl sm end', { fill: 'var(--c2)' });
      });
      A.text(svg, 20, 274, seen == null ? `Reader at tx ${S} sees no row: it didn't exist yet.` : `Reader at tx ${S} sees $${seen}: the version created before its snapshot and not yet replaced then.`, 'lbl', { fill: 'var(--c3)' });
      A.text(svg, 20, 298, 'Writers never block readers: an update adds a version, and each reader picks the one its snapshot can see.', 'lbl sm');
      if (gone) A.text(svg, 20, 318, `Vacuum removed ${gone} version(s) that no snapshot ≥ tx ${S} can see.`, 'lbl sm', { fill: 'var(--c6)' });
      wBtn.disabled = versions.length >= MAXV;
      out.set({ versions: versions.length, ...(versions.length >= MAXV ? { '': 'vacuum to make room' } : {}) });
    }
    reset();
  });

  // ---------- 8.4 2PL vs SSI ----------
  A.viz('c8-2plssi', (fig) => {
    const W = 900, H = 360, N = 8, ROW = 32;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const algo = A.seg(bar, [{ value: '2pl', label: 'Two-phase locking' }, { value: 'ssi', label: 'Serializable snapshot (SSI)' }], '2pl', () => render());
    const keys = A.slider(bar, { label: 'rows in play', min: 2, max: 16, value: 6, oninput: () => { gen(); render(); } });
    A.button(bar, 'Reshuffle', () => { gen(); render(); });
    const out = A.readout(bar);
    let txs;
    function gen() {
      const K = keys.value;
      txs = Array.from({ length: N }, (_, i) => {
        const a = Math.floor(Math.random() * K); let b; do b = Math.floor(Math.random() * K); while (K > 1 && b === a);
        return { i, start: i * 26, dur: 70 + Math.random() * 50, keys: [a, b] };
      });
    }
    const clash = (a, b) => a.keys.some((k) => b.keys.includes(k));
    // ponytail: simplified schedulers — 2PL waits for earlier conflicting txs; SSI aborts if a conflicting tx committed during its run. Not a real lock manager.
    function schedule() {
      const segs = [];
      if (algo.value === '2pl') {
        const done = [];
        for (const t of txs) {
          let s = t.start;
          for (const d of done) if (clash(t, d) && d.end > s) s = d.end;
          if (s > t.start) segs.push({ i: t.i, a: t.start, b: s, k: 'wait' });
          segs.push({ i: t.i, a: s, b: s + t.dur, k: 'run' });
          done.push({ ...t, end: s + t.dur });
        }
      } else {
        const committed = [];
        for (const t of txs) {
          let s = t.start, tries = 0;
          for (;;) {
            const e = s + t.dur;
            if (tries < 4 && committed.some((c) => clash(t, c) && c.end > s && c.end < e)) { segs.push({ i: t.i, a: s, b: e, k: 'abort' }); s = e; tries++; continue; }
            segs.push({ i: t.i, a: s, b: e, k: 'run' }); committed.push({ ...t, end: e }); break;
          }
        }
      }
      return segs;
    }
    function render() {
      A.clear(svg);
      const segs = schedule();
      const end = Math.max(...segs.map((s) => s.b));
      const sx = (t) => 70 + (t / Math.max(end, 400)) * (W - 100);
      txs.forEach((t, i) => {
        const y = 20 + i * ROW;
        A.text(svg, 20, y + 18, `T${i + 1}`, 'lbl ink');
        A.text(svg, 46, y + 18, `${String.fromCharCode(97 + t.keys[0])}${String.fromCharCode(97 + t.keys[1])}`, 'lbl sm');
        A.el('line', { x1: 70, x2: W - 30, y1: y + 13, y2: y + 13, stroke: 'var(--line)' }, svg);
      });
      const col = { run: 'var(--c1)', wait: 'var(--c3)', abort: 'var(--c4)' };
      segs.forEach((s) => {
        const y = 20 + s.i * ROW;
        const g = A.el('g', { class: 'pop' }, svg);
        A.el('rect', { x: sx(s.a), y: y + 2, width: Math.max(2, sx(s.b) - sx(s.a) - 2), height: 22, rx: 5, fill: col[s.k], 'fill-opacity': s.k === 'run' ? '.75' : '.3', stroke: col[s.k], 'stroke-dasharray': s.k === 'run' ? null : '3 3' }, g);
        if (sx(s.b) - sx(s.a) > 50) A.text(g, sx(s.a) + 8, y + 17, s.k === 'run' ? 'commit' : s.k === 'wait' ? 'blocked' : 'abort', 'lbl sm', { fill: 'var(--ink)' });
      });
      const y = 20 + N * ROW + 20;
      [['run', 'running → commit'], ['wait', 'waiting for a lock'], ['abort', 'wasted work (aborted, retried)']].forEach(([k, l], i) => {
        A.el('rect', { x: 70 + i * 230, y, width: 14, height: 14, rx: 3, fill: col[k], 'fill-opacity': '.6' }, svg);
        A.text(svg, 92 + i * 230, y + 12, l, 'lbl sm');
      });
      A.text(svg, 70, y + 42, algo.value === '2pl' ? 'Pessimistic: a transaction that touches a locked row waits. No wasted work, but queues build up behind hot rows.' : 'Optimistic: everyone runs; at commit, a transaction whose reads went stale aborts and retries.', 'lbl', { fill: 'var(--c3)' });
      const waits = segs.filter((s) => s.k === 'wait').reduce((a, s) => a + s.b - s.a, 0);
      out.set({ 'finish time': Math.round(end), blocked: Math.round(waits), aborts: segs.filter((s) => s.k === 'abort').length });
    }
    gen(); render();
  });
})();
