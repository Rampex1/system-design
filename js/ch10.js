// Chapter 10 — Consistency and Consensus
(() => {
  const A = Atlas;

  // ---------- 10.1 Linearizability ----------
  A.viz('c10-linear', (fig) => {
    const W = 900, H = 340, WS = 30, WE = 62;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const wp = A.slider(bar, { label: 'write takes effect at t =', min: WS, max: WE, value: 45, oninput: () => render() });
    A.button(bar, 'Find a valid point', () => { const w = valid(); if (w != null) wp.set(w); render(); });
    A.button(bar, 'Reset', () => { reads.forEach((r, i) => (r.v = [0, 1, 1][i])); render(); });
    const out = A.readout(bar);
    const reads = [{ name: 'reader A', s: 8, e: 34, v: 0 }, { name: 'reader B', s: 40, e: 54, v: 1 }, { name: 'reader C', s: 58, e: 80, v: 1 }];
    const okAt = (r, w) => (r.v === 1 ? r.e >= w : r.s < w);
    const valid = () => { for (let w = WS; w <= WE; w++) if (reads.every((r) => okAt(r, w))) return w; return null; };
    const sx = (t) => 150 + (t / 100) * 700;
    function render() {
      A.clear(svg);
      const w = wp.value;
      A.el('rect', { x: sx(w), y: 20, width: sx(100) - sx(w), height: 250, fill: 'var(--c2)', 'fill-opacity': '.05' }, svg);
      A.text(svg, sx(w) - 8, 34, 'x = 0', 'lbl sm end');
      A.text(svg, sx(w) + 8, 34, 'x = 1', 'lbl sm', { fill: 'var(--c2)' });
      A.el('line', { x1: sx(w), x2: sx(w), y1: 20, y2: 270, stroke: 'var(--c2)', 'stroke-dasharray': '4 4' }, svg);
      const lane = (i, name, s, e, label, col, onclick, mark) => {
        const y = 56 + i * 54;
        A.text(svg, 20, y + 20, name, 'lbl ink');
        A.el('line', { x1: 150, x2: W - 40, y1: y + 15, y2: y + 15, stroke: 'var(--line)' }, svg);
        const g = A.el('g', { style: { cursor: onclick ? 'pointer' : 'default' }, onclick }, svg);
        A.el('rect', { x: sx(s), y, width: sx(e) - sx(s), height: 30, rx: 8, fill: col, 'fill-opacity': '.18', stroke: col }, g);
        A.text(g, sx(s) + 10, y + 20, label, 'lbl ink');
        if (mark) A.el('circle', { cx: sx(mark.t), cy: y + 30, r: 5, fill: mark.ok ? 'var(--c6)' : 'var(--c4)', class: 'pop' }, svg);
        if (mark && !mark.ok) A.text(svg, sx(e) + 10, y + 20, '✗ impossible', 'lbl sm', { fill: 'var(--c4)' });
      };
      lane(0, 'writer', WS, WE, 'write x ← 1', 'var(--c3)', null, null);
      A.el('path', { d: `M${sx(w)} 63 l 8 8 l -8 8 l -8 -8 z`, fill: 'var(--c2)' }, svg);
      reads.forEach((r, i) => {
        const ok = okAt(r, w);
        const t = r.v === 1 ? Math.max(r.s, w) : Math.min(r.e, w - 1);
        lane(i + 1, r.name, r.s, r.e, `read x → ${r.v}`, 'var(--c1)', () => { r.v ^= 1; render(); }, { t: ok ? t : (r.s + r.e) / 2, ok });
      });
      A.el('line', { x1: 150, x2: W - 40, y1: 280, y2: 280, stroke: 'var(--line2)' }, svg);
      A.text(svg, W - 40, 296, 'real time →', 'lbl sm end');
      const all = reads.every((r) => okAt(r, w)), any = valid();
      A.text(svg, 20, 324, any == null ? '✗ Not linearizable: no single moment for the write explains what every reader saw.'
        : all ? '✓ Every read fits around one instant when x flipped from 0 to 1.' : 'This instant doesn\'t work, but another one does. Try "Find a valid point".', 'lbl', { fill: any == null ? 'var(--c4)' : all ? 'var(--c6)' : 'var(--c3)' });
      out.set({ 'this point': all ? 'works' : 'fails', linearizable: any == null ? 'no' : 'yes' });
    }
    render();
  });

  // ---------- 10.2 Lamport clocks ----------
  A.viz('c10-lamport', (fig) => {
    const W = 900, H = 330, COLS = 14, X0 = 90, DX = 56;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Local event', () => act('local'), true);
    A.button(bar, 'Send message', () => act('send'));
    A.button(bar, 'Reset', () => { reset(); render(); });
    const order = A.seg(bar, [{ value: false, label: 'Hide order' }, { value: true, label: 'Show total order' }], true, () => render());
    const out = A.readout(bar);
    let ev, clock, col, last;
    function reset() { ev = []; clock = [0, 0, 0]; col = 0; last = 0; }
    function act(kind) {
      if (col >= COLS - 1) { reset(); }
      if (kind === 'local') {
        const p = Math.floor(Math.random() * 3);
        ev.push({ p, ts: ++clock[p], col: col++, kind });
      } else {
        const p = Math.floor(Math.random() * 3), q = (p + 1 + Math.floor(Math.random() * 2)) % 3;
        const s = { p, ts: ++clock[p], col, kind: 'send' };
        clock[q] = Math.max(clock[q], s.ts) + 1;
        const r = { p: q, ts: clock[q], col: col + 1, kind: 'recv', from: s };
        ev.push(s, r); col += 2;
      }
      last = ev.length;
      render();
    }
    const ly = (p) => 46 + p * 66;
    const ex = (c) => X0 + 20 + c * DX;
    function render() {
      A.clear(svg);
      [0, 1, 2].forEach((p) => {
        A.text(svg, 20, ly(p) + 5, `P${p + 1}`, 'lbl ink');
        A.text(svg, 46, ly(p) + 5, `clock ${clock[p]}`, 'lbl sm');
        A.el('line', { x1: X0 + 10, x2: W - 20, y1: ly(p), y2: ly(p), stroke: 'var(--line2)' }, svg);
      });
      ev.filter((e) => e.from).forEach((e) => {
        A.el('path', { d: `M${ex(e.from.col)} ${ly(e.from.p)} L ${ex(e.col)} ${ly(e.p)}`, class: 'wire', stroke: 'var(--c1)', 'stroke-width': 1.5 }, svg);
      });
      ev.forEach((e, i) => {
        const g = A.el('g', { class: i >= last - 2 ? 'pop' : '' }, svg);
        const c = e.kind === 'local' ? 'var(--c5)' : e.kind === 'send' ? 'var(--c1)' : 'var(--c2)';
        A.el('circle', { cx: ex(e.col), cy: ly(e.p), r: 13, class: 'box', stroke: c, 'stroke-width': 2 }, g);
        A.text(g, ex(e.col), ly(e.p) + 4, e.ts, 'lbl mid ink');
      });
      if (order.value) {
        A.text(svg, 20, 250, 'TOTAL ORDER  (timestamp, then process id to break ties)');
        [...ev].sort((a, b) => a.ts - b.ts || a.p - b.p).forEach((e, i) => {
          const x = 20 + i * 61;
          if (x > W - 60) return;
          A.el('rect', { x, y: 262, width: 55, height: 26, rx: 6, class: 'box soft' }, svg);
          A.text(svg, x + 27, 279, `${e.ts}·P${e.p + 1}`, 'lbl sm mid', { fill: 'var(--ink)' });
        });
      }
      A.text(svg, 20, 318, 'If A could have caused B, then A gets the smaller number. The reverse is not guaranteed: equal or smaller numbers can be concurrent.', 'lbl sm');
      out.set({ events: ev.length, messages: ev.filter((e) => e.from).length });
    }
    reset();
    ['local', 'send', 'local', 'send', 'send', 'local'].forEach((k) => act(k));
    last = 0; render();
  });

  // ---------- 10.3 Raft-style consensus ----------
  A.viz('c10-raft', (fig) => {
    const W = 900, H = 360, CX = 180, CY = 175, R = 118;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const wBtn = A.button(bar, 'Client write', () => write(), true);
    A.button(bar, 'Kill leader', () => { const l = leader(); if (l) toggle(l); });
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    const pos = (i) => [CX + R * Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5), CY + R * Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5)];
    let nodes, commit, term, msg, busy, nextV;
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const leader = () => nodes.find((n) => n.alive && n.role === 'leader');
    const alive = () => nodes.filter((n) => n.alive);

    function reset() {
      nodes = Array.from({ length: 5 }, (_, i) => ({ i, alive: true, role: i === 0 ? 'leader' : 'follower', term: 1, log: [] }));
      term = 1; commit = 0; nextV = 1; busy = false; msg = 'S1 is leader for term 1. Click any server to crash or revive it.';
      for (let k = 0; k < 3; k++) { const e = { term: 1, v: nextV++ }; nodes.forEach((n) => n.log.push(e)); }
      commit = 3; render();
    }
    async function fly(from, to, color) {
      const [x1, y1] = pos(from.i), [x2, y2] = pos(to.i);
      const d = A.el('circle', { r: 5, fill: color }, fx);
      d.style.transition = 'transform .45s ease-in-out';
      A.move(d, x1, y1);
      await A.sleep(20); A.move(d, x2, y2); await A.sleep(470); d.remove();
    }
    async function write() {
      if (busy) return;
      const l = leader();
      if (!l) { msg = 'No leader right now: writes are refused until one is elected.'; render(); return; }
      busy = true;
      const e = { term, v: nextV++ };
      l.log.push(e); msg = `Leader appends entry ${e.v} and replicates it…`; render();
      const peers = alive().filter((n) => n !== l);
      await Promise.all(peers.map((n) => fly(l, n, 'var(--c3)')));
      peers.forEach((n) => { n.log = l.log.slice(); n.term = term; });
      render();
      await Promise.all(peers.map((n) => fly(n, l, 'var(--c2)')));
      const acks = peers.length + 1;
      if (acks >= 3) { commit = l.log.length; msg = `${acks} of 5 have it: a majority, so entry ${e.v} is committed.`; }
      else msg = `Only ${acks} of 5 have entry ${e.v}. Without a majority it stays uncommitted.`;
      busy = false; render();
    }
    async function elect() {
      busy = true;
      const live = alive();
      if (live.length < 3) { msg = `Only ${live.length} servers alive: no one can win a majority, so the cluster stops accepting writes.`; busy = false; render(); return; }
      msg = 'Followers stop hearing heartbeats… election timeout.'; render();
      await A.sleep(700);
      const longest = Math.max(...live.map((n) => n.log.length));
      const cand = A.pick(live.filter((n) => n.log.length === longest));
      term++; cand.term = term; cand.role = 'candidate';
      msg = `S${cand.i + 1} times out first, becomes candidate for term ${term} and asks for votes.`; render();
      const voters = live.filter((n) => n !== cand);
      await Promise.all(voters.map((n) => fly(cand, n, 'var(--c5)')));
      voters.forEach((n) => { n.term = term; n.role = 'follower'; });
      await Promise.all(voters.map((n) => fly(n, cand, 'var(--c2)')));
      cand.role = 'leader';
      msg = `S${cand.i + 1} won ${voters.length + 1} votes and leads term ${term}. Only servers with an up-to-date log can win.`;
      busy = false; render();
    }
    function toggle(n) {
      if (busy) return;
      n.alive = !n.alive;
      if (!n.alive && n.role === 'leader') { n.role = 'follower'; msg = `S${n.i + 1} (leader) crashed.`; render(); elect(); return; }
      if (n.alive) { n.role = 'follower'; msg = `S${n.i + 1} is back. It catches up on the next replication.`; if (!leader()) { render(); elect(); return; } }
      else msg = `S${n.i + 1} crashed.`;
      render();
    }
    function render() {
      A.clear(base);
      nodes.forEach((n, i) => nodes.forEach((m, j) => { if (j > i) { const [a, b] = pos(i), [c, d] = pos(j); A.el('line', { x1: a, y1: b, x2: c, y2: d, stroke: 'var(--line)' }, base); } }));
      nodes.forEach((n) => {
        const [x, y] = pos(n.i), col = n.role === 'leader' ? 'var(--c1)' : n.role === 'candidate' ? 'var(--c5)' : 'var(--line2)';
        const g = A.el('g', { class: n.alive ? '' : 'fade', style: { cursor: 'pointer' }, onclick: () => toggle(n) }, base);
        if (n.role === 'leader' && n.alive) A.el('circle', { cx: x, cy: y, r: 40, fill: 'var(--c1)', 'fill-opacity': '.1' }, g);
        A.el('circle', { cx: x, cy: y, r: 30, class: 'box', stroke: col, 'stroke-width': n.role === 'follower' ? 1 : 2 }, g);
        A.text(g, x, y - 2, `S${n.i + 1}`, 'lbl mid ink');
        A.text(g, x, y + 13, n.alive ? (n.role === 'follower' ? `term ${n.term}` : n.role) : 'down', 'lbl sm mid', n.alive ? {} : { fill: 'var(--c4)' });
      });
      // logs
      A.text(base, 400, 30, 'REPLICATED LOGS');
      A.text(base, W - 20, 30, 'filled = committed', 'lbl sm end');
      nodes.forEach((n) => {
        const y = 48 + n.i * 52;
        A.text(base, 400, y + 22, `S${n.i + 1}`, 'lbl ink', n.alive ? {} : { fill: 'var(--muted)' });
        const g = A.el('g', { class: n.alive ? '' : 'fade' }, base);
        n.log.slice(-11).forEach((e, k) => {
          const idx = n.log.length - Math.min(11, n.log.length) + k, x = 440 + k * 40;
          const committed = idx < commit;
          A.el('rect', { x, y, width: 34, height: 34, rx: 6, fill: A.color(e.term - 1), 'fill-opacity': committed ? '.55' : '.08', stroke: A.color(e.term - 1) }, g);
          A.text(g, x + 17, y + 16, e.v, 'lbl mid', { fill: 'var(--ink)' });
          A.text(g, x + 17, y + 28, `t${e.term}`, 'lbl sm mid', { style: { fontSize: '8.5px' } });
        });
      });
      A.text(base, 20, H - 12, msg, 'lbl', { fill: 'var(--c3)' });
      wBtn.disabled = busy;
      out.set({ term, alive: `${alive().length}/5`, committed: commit });
    }
    reset();
  });

  // ---------- 10.4 Partitions: consistent or available ----------
  A.viz('c10-cap', (fig) => {
    const W = 900, H = 340;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const net = A.seg(bar, [{ value: 'ok', label: 'Network healthy' }, { value: 'split', label: 'Partitioned' }], 'split', () => { if (net.value === 'ok') heal(); render(); });
    const mode = A.seg(bar, [{ value: 'cp', label: 'Prefer consistency' }, { value: 'ap', label: 'Prefer availability' }], 'cp', () => render());
    const bar2 = A.toolbar(fig);
    A.button(bar2, 'West writes', () => write('W'), true);
    A.button(bar2, 'East writes', () => write('E'), true);
    A.button(bar2, 'East reads', () => read());
    const out = A.readout(bar2);
    const reps = [{ n: 'R1', dc: 'W', x: 130 }, { n: 'R2', dc: 'W', x: 300 }, { n: 'R3', dc: 'E', x: 720 }];
    let ver, msg, msgOk, flash, eastDiverged = false;
    function init() { reps.forEach((r) => (r.val = ['v1'])); ver = 1; msg = 'Two data centres. West holds 2 of the 3 replicas, so it has the majority.'; msgOk = null; flash = null; }
    function heal() {
      const w = reps[0].val, e = reps[2].val;
      if (w.join() === e.join()) { msg = 'Network healthy: every write reaches all three replicas.'; msgOk = true; }
      else if (eastDiverged) { const m = [...new Set([...w, ...e])]; reps.forEach((r) => (r.val = m)); msg = `Healed. Both sides accepted writes, so siblings ${m.join(' / ')} now need merging.`; msgOk = false; }
      else { reps[2].val = w.slice(); msg = 'Healed. R3 catches up from the majority.'; msgOk = true; }
      eastDiverged = false;
    }
    function write(side) {
      const split = net.value === 'split', v = 'v' + ++ver;
      flash = side;
      if (!split) { reps.forEach((r) => (r.val = [v])); msg = `${side === 'W' ? 'West' : 'East'} wrote ${v}; replicated everywhere.`; msgOk = true; }
      else if (side === 'W') { reps.filter((r) => r.dc === 'W').forEach((r) => (r.val = [v])); msg = `West wrote ${v} to its 2 replicas: a majority, so it succeeds. R3 can't hear about it.`; msgOk = true; }
      else if (mode.value === 'cp') { ver--; msg = 'East can reach only 1 of 3 replicas: no majority, so the write is refused (unavailable).'; msgOk = false; }
      else { reps[2].val = [v]; eastDiverged = true; msg = `East accepted ${v} locally. Now the two sides disagree, and that has to be merged later.`; msgOk = false; }
      render();
    }
    function read() {
      const split = net.value === 'split';
      flash = 'E';
      if (split && mode.value === 'cp') { msg = 'East refuses to answer: it can\'t confirm it has the latest value.'; msgOk = false; }
      else {
        const stale = reps[2].val.join() !== reps[0].val.join();
        msg = `East returns ${reps[2].val.join(' / ')}${stale ? `, but West already has ${reps[0].val.join(' / ')}. A stale read.` : ', which is up to date.'}`;
        msgOk = !stale;
      }
      render();
    }
    function render() {
      A.clear(svg);
      const split = net.value === 'split';
      [['WEST', 40, 380, 'W'], ['EAST', 600, 240, 'E']].forEach(([n, x, w, side]) => {
        A.el('rect', { x, y: 70, width: w, height: 150, rx: 16, class: 'zone' }, svg);
        A.text(svg, x + 16, 92, `${n} DATA CENTRE`);
        const cx = x + w / 2;
        const g = A.el('g', { class: flash === side ? 'flash' : '' }, svg);
        A.el('rect', { x: cx - 46, y: 10, width: 92, height: 30, rx: 15, class: 'box soft' }, g);
        A.text(g, cx, 30, `${n.toLowerCase()} client`, 'lbl mid ink');
        A.el('line', { x1: cx, x2: cx, y1: 40, y2: 70, class: 'wire' }, svg);
      });
      const unavailable = split && mode.value === 'cp';
      reps.forEach((r) => {
        const conflict = r.val.length > 1;
        A.el('circle', { cx: r.x + 30, cy: 160, r: 40, class: 'box', stroke: conflict ? 'var(--c4)' : r.dc === 'E' && unavailable ? 'var(--c4)' : 'var(--c2)', 'stroke-width': 2, 'stroke-dasharray': r.dc === 'E' && unavailable ? '4 4' : null }, svg);
        A.text(svg, r.x + 30, 150, r.n, 'lbl sm mid');
        A.text(svg, r.x + 30, 172, r.val.join('/'), 'lbl mid ink', { style: { font: '400 20px var(--serif)', fill: 'var(--ink)' } });
      });
      A.el('path', { d: 'M420 160 L 600 160', class: 'wire' + (split ? '' : ' flow'), stroke: split ? 'var(--c4)' : 'var(--c2)', 'stroke-width': 2, 'stroke-dasharray': split ? '6 6' : null }, svg);
      if (split) A.text(svg, 510, 150, '✕ partition', 'lbl mid', { fill: 'var(--c4)' });
      else A.text(svg, 510, 150, 'replicating', 'lbl sm mid');
      A.text(svg, 20, 268, msg, 'lbl', { fill: msgOk == null ? 'var(--c3)' : msgOk ? 'var(--c6)' : 'var(--c4)' });
      A.text(svg, 20, 300, split ? (mode.value === 'cp' ? 'Consistency first: the minority side stops serving rather than risk a wrong answer.' : 'Availability first: every side keeps serving, and replicas may disagree until the partition heals.') : 'No partition: you get both consistency and availability. The choice only bites when the network splits.', 'lbl sm');
      const agree = new Set(reps.map((r) => r.val.join())).size === 1;
      out.set({ replicas: agree ? 'agree' : 'diverged', east: unavailable ? 'unavailable' : 'available' });
    }
    init(); write('W'); flash = null; render();
  });
})();
