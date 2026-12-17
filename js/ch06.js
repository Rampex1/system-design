// Chapter 6 — Replication
(() => {
  const A = Atlas;

  function packet(parent, x1, y1, x2, y2, fill, ms = 600) {
    const c = A.el('circle', { r: 6, fill }, parent);
    c.style.transform = `translate(${x1}px, ${y1}px)`;
    c.getBoundingClientRect();
    c.style.transition = `transform ${ms}ms cubic-bezier(.4,0,.2,1)`;
    c.style.transform = `translate(${x2}px, ${y2}px)`;
    return A.sleep(ms).then(() => c.remove());
  }
  const big = (px, weight) => ({ style: { fontSize: px + 'px', fontWeight: weight || 600 } });

  // ---------- 6.1 Leader, followers, lag and failover ----------
  A.viz('c6-leader', (fig) => {
    const W = 900, H = 380;
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    const wBtn = A.button(bar, 'Write', () => write(), true);
    const fBtn = A.button(bar, 'Crash the leader', () => fail());
    A.button(bar, 'Reset', () => reset());
    const mode = A.seg(bar, [{ value: 'async', label: 'Async' }, { value: 'semi', label: 'Semi-sync' }, { value: 'sync', label: 'Sync' }], 'async');
    const delay = A.slider(bar, { label: 'follower 2 delay', min: 300, max: 4000, step: 100, value: 2500, fmt: (v) => (v / 1000).toFixed(1) + 's' });
    const out = A.readout(bar);
    const C = { x: 110, y: 190 };
    let L, F1, F2, seq, acked, epoch, dead, leader, lost;

    function reset() {
      epoch = (epoch || 0) + 1; A.clear(fx);
      const seed = [1, 2, 3, 4];
      L = { x: 400, y: 190, name: 'leader', log: [...seed] };
      F1 = { x: 740, y: 95, name: 'follower 1', log: [...seed], d: 600 };
      F2 = { x: 740, y: 285, name: 'follower 2', log: [...seed] };
      seq = 4; acked = [...seed]; dead = false; leader = L; lost = [];
      render();
    }
    async function write() {
      if (dead) return;
      const id = ++seq, ep = epoch;
      render();
      await packet(fx, C.x, C.y, L.x, L.y, 'var(--c3)', 350);
      if (ep !== epoch) return;
      L.log.push(id); render();
      const reps = [F1, F2].map((f) => packet(fx, L.x, L.y, f.x, f.y, 'var(--c1)', f === F1 ? F1.d : delay.value)
        .then(() => { if (ep === epoch) { f.log.push(id); render(); } }));
      await Promise.all(mode.value === 'async' ? [] : mode.value === 'semi' ? [reps[0]] : reps);
      if (ep !== epoch) return;
      await packet(fx, L.x, L.y, C.x, C.y, 'var(--c2)', 350);
      if (ep !== epoch) return;
      acked.push(id); render();
    }
    function fail() {
      if (dead) return;
      dead = true; epoch++; A.clear(fx); // in-flight replication dies with the leader
      leader = F2.log.length > F1.log.length ? F2 : F1;
      lost = acked.filter((id) => !leader.log.includes(id));
      render();
    }
    function node(n) {
      const isDead = dead && n === L, isLeader = n === leader;
      const g = A.el('g', { class: isDead ? 'fade' : dead && isLeader ? 'pop' : '' }, base);
      A.el('rect', { x: n.x - 110, y: n.y - 42, width: 220, height: 84, rx: 12, class: 'box', stroke: isLeader ? 'var(--accent)' : null, 'stroke-width': isLeader ? 2 : 1 }, g);
      A.text(g, n.x - 96, n.y - 18, isDead ? 'old leader ✕ crashed' : isLeader && n !== L ? 'follower 1 → LEADER' : n.name, 'lbl ink');
      if (n !== L && !isDead) A.text(g, n.x + 96, n.y - 18, `lag ${Math.max(0, L.log.length - n.log.length)}`, 'lbl sm end', L.log.length > n.log.length && !dead ? { fill: 'var(--c3)' } : {});
      n.log.slice(-7).forEach((id, i) => {
        const x = n.x - 96 + i * 28, isLost = lost.includes(id);
        A.el('rect', { x, y: n.y - 4, width: 24, height: 30, rx: 5, class: 'box soft', stroke: isLost ? 'var(--c4)' : null }, g);
        A.text(g, x + 12, n.y + 15, id, 'lbl mid ink');
      });
    }
    function render() {
      A.clear(base);
      [F1, F2].forEach((f) => A.el('line', { x1: L.x + 110, y1: L.y, x2: f.x - 110, y2: f.y, class: 'wire' + (dead ? '' : ' flow') }, base));
      A.el('line', { x1: C.x + 50, y1: C.y, x2: L.x - 110, y2: L.y, class: 'wire' }, base);
      // client
      A.el('rect', { x: C.x - 70, y: C.y - 70, width: 140, height: 140, rx: 12, class: 'box' }, base);
      A.text(base, C.x - 56, C.y - 46, 'client', 'lbl ink');
      A.text(base, C.x - 56, C.y - 28, 'acknowledged:', 'lbl sm');
      acked.slice(-8).forEach((id, i) => {
        const x = C.x - 56 + (i % 4) * 28, y = C.y - 16 + Math.floor(i / 4) * 34, bad = lost.includes(id);
        A.el('rect', { x, y, width: 24, height: 28, rx: 5, fill: bad ? 'var(--c4)' : 'var(--c2)', 'fill-opacity': '.2', stroke: bad ? 'var(--c4)' : 'var(--c2)' }, base);
        A.text(base, x + 12, y + 18, id, 'lbl mid ink');
      });
      [L, F1, F2].forEach(node);
      const msg = dead
        ? lost.length ? `Failover lost ${lost.length} acknowledged write(s): ${lost.join(', ')}. The client was told they were saved.` : 'Failover lost nothing: the new leader had every acknowledged write.'
        : mode.value === 'async' ? 'Async: the client gets its ack before any follower has the write.'
        : mode.value === 'semi' ? 'Semi-sync: the ack waits for follower 1 only.' : 'Sync: the ack waits for the slowest follower.';
      A.text(base, 20, 366, msg, 'lbl', { fill: dead && lost.length ? 'var(--c4)' : 'var(--c3)' });
      wBtn.disabled = dead; fBtn.disabled = dead;
      out.set({ acked: acked.length, 'f1 lag': L.log.length - F1.log.length, 'f2 lag': L.log.length - F2.log.length, lost: lost.length });
    }
    mode.set('async'); reset();
    fig.querySelector('.seg').addEventListener('click', () => render());
  });

  // ---------- 6.2 Replication-lag anomalies (sequence diagram) ----------
  A.viz('c6-lag', (fig) => {
    const W = 900, H = 360;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const LANES = { C: ['you', 50], L: ['leader', 130], A: ['replica A', 210], B: ['replica B (lagging)', 290] };
    const S = {
      ryw: { label: 'Read your writes ✕', bad: true,
        verdict: 'You saved a new bio, then read it from a lagging replica and got the old one.',
        ev: [['C', 'L', 0, 1, 'write bio = "v2"', 'c3'], ['L', 'A', 1, 2.5, 'replicate', 'c1'], ['L', 'B', 1, 8.5, 'replicate (slow)', 'c1'], ['C', 'B', 3, 4, 'read bio', 'c3'], ['B', 'C', 4, 5, '"v1", old!', 'c4']] },
      rywFix: { label: 'Fix: own data from leader',
        verdict: 'Reads of things the user may have just changed go to the leader, so they always see their own edits.',
        ev: [['C', 'L', 0, 1, 'write bio = "v2"', 'c3'], ['L', 'A', 1, 2.5, 'replicate', 'c1'], ['L', 'B', 1, 8.5, 'replicate (slow)', 'c1'], ['C', 'L', 3, 4, 'read own bio', 'c3'], ['L', 'C', 4, 5, '"v2"', 'c2']] },
      mono: { label: 'Monotonic reads ✕', bad: true,
        verdict: 'The first read saw comment #7 and the second read didn\'t. Time seemed to run backwards.',
        ev: [['L', 'A', 0, 1.5, 'comment #7', 'c1'], ['L', 'B', 0, 8.5, 'comment #7 (slow)', 'c1'], ['C', 'A', 2, 3, 'load comments', 'c3'], ['A', 'C', 3, 4, 'sees #7', 'c2'], ['C', 'B', 5, 6, 'refresh', 'c3'], ['B', 'C', 6, 7, '#7 is gone!', 'c4']] },
      monoFix: { label: 'Fix: sticky replica',
        verdict: 'Each user is pinned to one replica (by hashing their id), so their reads never go back in time.',
        ev: [['L', 'A', 0, 1.5, 'comment #7', 'c1'], ['L', 'B', 0, 8.5, 'comment #7 (slow)', 'c1'], ['C', 'A', 2, 3, 'load comments', 'c3'], ['A', 'C', 3, 4, 'sees #7', 'c2'], ['C', 'A', 5, 6, 'refresh (same replica)', 'c3'], ['A', 'C', 6, 7, 'still sees #7', 'c2']] },
    };
    const scen = A.seg(bar, Object.keys(S).map((k) => ({ value: k, label: S[k].label })), 'ryw', () => { step = 0; play(); });
    A.button(bar, 'Step', () => { if (step < S[scen.value].ev.length) { step++; render(); } });
    A.button(bar, 'Replay', () => { step = 0; play(); }, true);
    const out = A.readout(bar);
    let step = 0, run = 0;
    const X = (t) => 190 + t * 74;

    async function play() {
      const my = ++run;
      for (step = 0; step <= S[scen.value].ev.length; step++) { if (my !== run) return; render(); await A.sleep(650); }
      step = S[scen.value].ev.length;
    }
    function render() {
      A.clear(svg);
      const s = S[scen.value];
      A.text(svg, X(0), 20, 'time →', 'lbl sm');
      for (const k in LANES) {
        const [name, y] = LANES[k];
        A.text(svg, 20, y + 4, name, 'lbl ink');
        A.el('line', { x1: 170, x2: W - 20, y1: y, y2: y, stroke: 'var(--line2)' }, svg);
      }
      s.ev.slice(0, step).forEach(([f, t, t0, t1, label, c], i) => {
        const x1 = X(t0), y1 = LANES[f][1], x2 = X(t1), y2 = LANES[t][1], col = `var(--${c})`;
        const g = A.el('g', { class: i === step - 1 ? 'pop' : '' }, svg);
        const ang = Math.atan2(y2 - y1, x2 - x1);
        A.el('line', { x1, y1, x2: x2 - 8 * Math.cos(ang), y2: y2 - 8 * Math.sin(ang), stroke: col, 'stroke-width': 2, 'stroke-dasharray': f === 'L' && t !== 'C' ? '5 4' : null }, g);
        A.el('path', { d: `M${x2} ${y2} L${x2 - 11 * Math.cos(ang - 0.4)} ${y2 - 11 * Math.sin(ang - 0.4)} L${x2 - 11 * Math.cos(ang + 0.4)} ${y2 - 11 * Math.sin(ang + 0.4)} Z`, fill: col }, g);
        A.el('circle', { cx: x1, cy: y1, r: 3.5, fill: col }, g);
        const up = y2 < y1; // label sits at the arrow head, on the side away from the lane
        A.text(g, x2 + (up ? 8 : -8), y2 + (up ? -8 : -10), label, 'lbl ' + (up ? '' : 'end'), { fill: c === 'c4' || c === 'c2' ? col : 'var(--ink2)' });
      });
      const done = step >= s.ev.length;
      if (done) A.text(svg, 20, 340, s.verdict, 'lbl', { fill: s.bad ? 'var(--c4)' : 'var(--c2)' });
      out.set({ step: `${Math.min(step, s.ev.length)}/${s.ev.length}` });
    }
    step = S.ryw.ev.length; render();
  });

  // ---------- 6.3 Multi-leader conflict ----------
  A.viz('c6-conflict', (fig) => {
    const W = 900, H = 300;
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    A.button(bar, 'Next step', () => next(), true);
    A.button(bar, 'Replay', () => { step = 0; A.clear(fx); render(); });
    const strat = A.seg(bar, [{ value: 'lww', label: 'Last write wins' }, { value: 'sib', label: 'Keep both versions' }, { value: 'merge', label: 'Merge (set union)' }], 'lww', () => render());
    const out = A.readout(bar);
    const EU = { x: 60, name: 'Leader · Europe', user: 'Ana adds "milk"', item: 'milk', ts: '09:14:07.210' };
    const US = { x: 540, name: 'Leader · Americas', user: 'Ben adds "eggs"', item: 'eggs', ts: '09:14:07.180' };
    let step = 0, busy = false;

    async function next() {
      if (busy || step >= 3) return;
      step++;
      if (step === 2) {
        busy = true; render();
        await Promise.all([packet(fx, 360, 170, 540, 170, 'var(--c1)', 900), packet(fx, 540, 200, 360, 200, 'var(--c2)', 900)]);
        busy = false;
      }
      render();
    }
    function chips(x, y, items, lostItem) {
      items.forEach((it, i) => {
        const cx = x + i * 82, bad = it === lostItem;
        A.el('rect', { x: cx, y, width: 74, height: 30, rx: 7, class: 'box soft', stroke: bad ? 'var(--c4)' : it === 'bread' ? null : 'var(--c3)', 'stroke-dasharray': bad ? '3 3' : null }, base);
        const t = A.text(base, cx + 37, y + 20, it, 'lbl mid ' + (bad ? '' : 'ink'));
        if (bad) t.setAttribute('text-decoration', 'line-through');
      });
    }
    function local(dc) { return step >= 1 ? ['bread', dc.item] : ['bread']; }
    function render() {
      A.clear(base);
      const final = {
        lww: { rows: [['bread', 'milk', 'eggs']], lost: 'eggs', note: `Ana's timestamp (…${EU.ts.slice(-3)}) is later than Ben's (…${US.ts.slice(-3)}), so Ben's write is silently discarded.` },
        sib: { rows: [['bread', 'milk'], ['bread', 'eggs']], note: 'Both versions are stored as siblings. The next reader (your code) must merge them.' },
        merge: { rows: [['bread', 'milk', 'eggs']], note: 'Adds to a set commute, so merging both lists keeps everything. CRDTs build on this idea.' },
      }[strat.value];
      [EU, US].forEach((dc) => {
        A.text(base, dc.x, 32, dc.user, 'lbl', { fill: step >= 1 ? 'var(--c3)' : 'var(--muted)' });
        A.text(base, dc.x + 300, 32, step >= 1 ? `t = ${dc.ts}` : '', 'lbl sm end');
        A.el('rect', { x: dc.x, y: 50, width: 300, height: step >= 3 && strat.value === 'sib' ? 190 : 150, rx: 14, class: 'box' }, base);
        A.text(base, dc.x + 18, 78, dc.name, 'lbl lg');
        A.text(base, dc.x + 18, 100, 'shopping list', 'lbl sm');
        if (step < 3) chips(dc.x + 18, 114, local(dc));
        else final.rows.forEach((r, i) => chips(dc.x + 18, 114 + i * 40, r, strat.value === 'lww' ? final.lost : null));
      });
      if (step >= 2) {
        const g = A.el('g', { class: step === 2 ? 'pop' : '' }, base);
        A.el('rect', { x: 384, y: 112, width: 132, height: 34, rx: 17, fill: 'var(--c3)', 'fill-opacity': '.15', stroke: 'var(--c3)' }, g);
        A.text(g, 450, 134, '⚡ concurrent', 'lbl mid', { fill: 'var(--c3)' });
      }
      const caption = ['Both leaders start with the same list. Each accepts writes locally.', 'Ana and Ben edit at almost the same moment, each on their nearest leader.', 'Each leader sends its change to the other, and each finds a write it didn\'t expect.', final.note][step];
      A.text(base, 60, 278, `${step}/3`, 'lbl', { fill: 'var(--accent)' });
      A.text(base, 100, 278, caption, 'lbl', { fill: step === 3 && strat.value === 'lww' ? 'var(--c4)' : 'var(--ink2)' });
      out.set({ step: `${step}/3`, 'items lost': step === 3 && strat.value === 'lww' ? 1 : 0 });
    }
    step = 3; render();
  });

  // ---------- 6.4 Leaderless quorums ----------
  A.viz('c6-quorum', (fig) => {
    const W = 900, H = 360;
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    A.button(bar, 'Write new version', () => write(), true);
    A.button(bar, 'Read', () => read());
    const pickMode = A.seg(bar, [{ value: 'rand', label: 'Random replicas' }, { value: 'worst', label: 'Unluckiest replicas' }], 'rand');
    const repair = A.seg(bar, [{ value: false, label: 'No read repair' }, { value: true, label: 'Read repair' }], true);
    const bar2 = A.toolbar(fig);
    const nS = A.slider(bar2, { label: 'n', min: 3, max: 7, value: 5, oninput: () => clampAndReset() });
    const wS = A.slider(bar2, { label: 'w', min: 1, max: 5, value: 3, oninput: () => render() });
    const rS = A.slider(bar2, { label: 'r', min: 1, max: 5, value: 3, oninput: () => render() });
    const out = A.readout(bar2);
    const [, wIn, rIn] = bar2.querySelectorAll('input');
    const CL = { x: 450, y: 46 };
    let nodes, latest, msg, busy, hl;

    const nx = (i) => 450 + (i - (nodes.length - 1) / 2) * 118;
    function clampAndReset() {
      const n = nS.value;
      wIn.max = rIn.max = n;
      if (wS.value > n) wS.set(n);
      if (rS.value > n) rS.set(n);
      reset();
    }
    function reset() { nodes = Array.from({ length: nS.value }, () => ({ v: 1, down: false })); latest = 1; msg = 'All replicas hold v1. Click a replica to take it offline.'; hl = {}; render(); }
    function choose(k, preferOld) {
      const up = nodes.map((n, i) => i).filter((i) => !nodes[i].down);
      if (preferOld) up.sort((a, b) => nodes[a].v - nodes[b].v);
      else up.sort(() => Math.random() - 0.5);
      return up.slice(0, k);
    }
    async function write() {
      if (busy) return;
      const up = nodes.filter((n) => !n.down).length, w = wS.value;
      const v = latest + 1;
      const targets = choose(Math.min(w, up)); // writes go wherever they can; only reads can be unlucky
      busy = true; hl = { w: targets };
      await Promise.all(targets.map((i) => packet(fx, CL.x, CL.y + 20, nx(i), 200, 'var(--c3)', 600)));
      busy = false;
      if (up < w) { msg = `Write failed: only ${up} replicas up, but w = ${w}.`; hl = {}; render(); return; }
      targets.forEach((i) => (nodes[i].v = v));
      latest = v; msg = `v${v} written to ${w} replica(s). The others still hold older versions.`;
      render();
    }
    async function read() {
      if (busy) return;
      const r = rS.value, up = nodes.filter((n) => !n.down).length;
      if (up < r) { msg = `Read failed: only ${up} replicas up, but r = ${r}.`; render(); return; }
      const from = choose(r, pickMode.value === 'worst');
      busy = true; hl = { r: from };  render();
      await Promise.all(from.map((i) => packet(fx, nx(i), 200, CL.x, CL.y + 20, 'var(--c1)', 600)));
      busy = false;
      const best = Math.max(...from.map((i) => nodes[i].v));
      const stale = best < latest;
      const fixed = repair.value ? from.filter((i) => nodes[i].v < best) : [];
      fixed.forEach((i) => (nodes[i].v = best));
      hl = { r: from, fixed };
      msg = stale ? `Stale read! Got v${best}, but v${latest} exists on replicas this read never asked.` : `Read v${best}: at least one of the ${r} replicas had the newest write.` + (fixed.length ? ` Repaired ${fixed.length} stale replica(s).` : '');
      render();
    }
    function render() {
      A.clear(base);
      const n = nodes.length, w = wS.value, r = rS.value, ok = w + r > n;
      A.el('rect', { x: CL.x - 60, y: CL.y - 22, width: 120, height: 44, rx: 12, class: 'box' }, base);
      A.text(base, CL.x, CL.y + 5, 'client', 'lbl mid ink');
      nodes.forEach((nd, i) => {
        const x = nx(i), y = 200;
        A.el('line', { x1: CL.x, y1: CL.y + 22, x2: x, y2: y - 38, class: 'wire', stroke: hl.w?.includes(i) ? 'var(--c3)' : hl.r?.includes(i) ? 'var(--c1)' : null, opacity: nd.down ? 0.3 : 1 }, base);
        const g = A.el('g', { class: (nd.down ? 'fade ' : '') + (hl.fixed?.includes(i) ? 'flash' : ''), style: { cursor: 'pointer' }, onclick: () => { if (!busy) { nd.down = !nd.down; hl = {}; msg = nd.down ? `Replica ${i + 1} is offline.` : `Replica ${i + 1} is back.`; render(); } } }, base);
        const fresh = nd.v === latest;
        A.el('circle', { cx: x, cy: y, r: 38, class: 'box', stroke: fresh ? 'var(--c2)' : 'var(--c4)', 'stroke-width': 2 }, g);
        A.text(g, x, y + 7, nd.down ? '✕' : 'v' + nd.v, 'lbl mid', { fill: nd.down ? 'var(--muted)' : fresh ? 'var(--c2)' : 'var(--c4)', ...big(20) });
        A.text(g, x, y + 58, `replica ${i + 1}`, 'lbl sm mid');
      });
      const g = A.el('g', {}, base);
      A.text(g, 450, 298, `w + r = ${w + r} ${ok ? '>' : '≤'} n = ${n}`, 'lbl mid', { fill: ok ? 'var(--c2)' : 'var(--c4)', ...big(16) });
      A.text(g, 450, 320, ok ? 'Every read set overlaps every write set, so a read always reaches the newest value.' : 'A read can miss every replica that took the last write.', 'lbl mid');
      A.text(base, 450, 348, msg, 'lbl mid', { fill: /Stale|failed/.test(msg) ? 'var(--c4)' : 'var(--c3)' });
      out.set({ 'writes survive': `${n - w} down`, 'reads survive': `${n - r} down` });
    }
    reset();
    nodes.forEach((nd, i) => { if (i < 3) nd.v = 2; }); latest = 2; msg = 'v2 reached 3 of 5 replicas (w = 3).'; render();
  });
})();
