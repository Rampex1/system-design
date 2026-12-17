// Chapter 11 — Batch Processing
(() => {
  const A = Atlas;

  // ---------- 11.1 Composable pipelines ----------
  A.viz('c11-pipeline', (fig) => {
    const W = 900, H = 400;
    const LOG = [
      '09:01 GET /cart 200', '09:01 GET /home 200', '09:02 POST /pay 500', '09:02 GET /cart 500',
      '09:03 GET /home 200', '09:03 POST /pay 500', '09:04 GET /search 200', '09:04 GET /cart 500',
      '09:05 POST /pay 500', '09:05 GET /home 500', '09:06 GET /cart 200', '09:06 POST /pay 200',
      '09:07 GET /search 500', '09:07 POST /pay 500', '09:08 GET /home 200', '09:08 GET /cart 500',
    ];
    const uniqC = (xs) => xs.reduce((acc, x) => { const l = acc[acc.length - 1]; if (l && l.v === x) l.n++; else acc.push({ v: x, n: 1 }); return acc; }, []).map((r) => `${String(r.n).padStart(3)} ${r.v}`);
    const STAGES = [
      { cmd: 'cat access.log', fn: () => LOG },
      { cmd: "grep ' 500'", fn: (xs) => xs.filter((l) => l.endsWith(' 500')) },
      { cmd: "awk '{print $3}'", fn: (xs) => xs.map((l) => l.split(' ')[2]) },
      { cmd: 'sort', fn: (xs) => [...xs].sort() },
      { cmd: 'uniq -c', fn: uniqC },
      { cmd: 'sort -rn', fn: (xs) => [...xs].sort((a, b) => parseInt(b) - parseInt(a)) },
      { cmd: 'head -3', fn: (xs) => xs.slice(0, 3) },
    ];
    const outs = [];
    STAGES.forEach((s, i) => outs.push(s.fn(outs[i - 1])));

    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const next = A.button(bar, 'Run next stage', () => step(), true);
    A.button(bar, 'Run all', () => runAll());
    A.button(bar, 'Reset', () => { ran = 0; sel = 0; fresh = 0; render(); });
    const out = A.readout(bar);
    let ran = 0, sel = 0, fresh = -1, busy = false;

    function step() { if (ran >= STAGES.length - 1) return; ran++; sel = ran; fresh = ran; render(); }
    async function runAll() { if (busy) return; busy = true; while (ran < STAGES.length - 1) { step(); await A.sleep(450); } busy = false; }

    const bx = (i) => 12 + i * 126;
    function render() {
      A.clear(svg);
      A.text(svg, 12, 20, '$ ' + STAGES.slice(0, ran + 1).map((s) => s.cmd).join(' | '), 'lbl ink');
      STAGES.forEach((s, i) => {
        const done = i <= ran, x = bx(i), y = 40;
        if (i) A.el('line', { x1: x - 14, x2: x, y1: y + 28, y2: y + 28, class: 'wire' + (done ? ' flow' : ''), stroke: done ? 'var(--accent)' : null }, svg);
        const g = A.el('g', { class: (done ? '' : 'fade ') + (i === fresh ? 'pop' : ''), style: { cursor: done ? 'pointer' : 'default' }, onclick: () => { if (done) { sel = i; fresh = -1; render(); } } }, svg);
        A.el('rect', { x, y, width: 112, height: 56, rx: 10, class: 'box', stroke: i === sel ? 'var(--accent)' : null, 'stroke-width': i === sel ? 2 : 1 }, g);
        A.text(g, x + 56, y + 24, s.cmd, 'lbl sm mid ink');
        A.text(g, x + 56, y + 42, done ? `${outs[i].length} lines` : '…', 'lbl sm mid');
        // bar showing data volume
        if (done) A.el('rect', { x: x + 8, y: y + 64, width: Math.max(3, (96 * outs[i].length) / LOG.length), height: 4, rx: 2, fill: 'var(--accent)' }, svg);
      });
      // output panel
      const py = 132;
      A.el('rect', { x: 12, y: py, width: W - 24, height: H - py - 8, rx: 12, class: 'box soft' }, svg);
      A.text(svg, 30, py + 26, `stdout of stage ${sel + 1} · ${STAGES[sel].cmd}`, 'lbl');
      const lines = outs[sel];
      const g = A.el('g', { class: 'pop' }, svg);
      lines.slice(0, 16).forEach((l, i) => {
        const col = Math.floor(i / 8), row = i % 8;
        A.text(g, 30 + col * 420, py + 56 + row * 25, l, 'lbl ink', { style: { whiteSpace: 'pre' } });
      });
      if (sel === STAGES.length - 1) A.text(svg, W - 30, H - 26, 'answer: /pay fails most often', 'lbl end', { fill: 'var(--accent)' });
      next.disabled = ran >= STAGES.length - 1;
      out.set({ 'lines in': LOG.length, 'lines out': outs[ran].length });
    }
    render();
  });

  // ---------- 11.2 Map, shuffle, reduce ----------
  A.viz('c11-mapreduce', (fig) => {
    const W = 900, H = 400;
    const KEYS = ['red', 'blue', 'green', 'gold', 'plum'];
    const KC = { red: 'var(--c4)', blue: 'var(--c1)', green: 'var(--c6)', gold: 'var(--c3)', plum: 'var(--c5)' };
    const DATA = {
      even: [['red', 'blue', 'plum', 'red', 'gold', 'blue'], ['green', 'red', 'blue', 'plum', 'green', 'gold'], ['gold', 'blue', 'red', 'green', 'plum', 'green']],
      hot: [['red', 'red', 'blue', 'red', 'red', 'gold'], ['red', 'red', 'green', 'red', 'plum', 'red'], ['red', 'blue', 'red', 'red', 'red', 'green']],
    };
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Play job', () => play(), true);
    A.button(bar, 'Step', () => { if (phase < 3) { phase++; place(); } });
    const skew = A.seg(bar, [{ value: 'even', label: 'Uniform keys' }, { value: 'hot', label: 'Hot key' }], 'even', () => build());
    const R = A.slider(bar, { label: 'reducers', min: 1, max: 3, value: 3, oninput: () => build() });
    const out = A.readout(bar);
    const PH = ['input', 'map', 'shuffle', 'reduce'];
    let phase, chips, frame, outLayer, busy;
    const hash = (k) => [...k].reduce((h, c) => h * 31 + c.charCodeAt(0), 7);
    const red = (k) => hash(k) % R.value;

    function build() {
      A.clear(svg); phase = 0;
      A.text(svg, 20, 20, 'INPUT SPLITS'); A.text(svg, 240, 20, 'MAPPERS · emit (word, 1)'); A.text(svg, 450, 20, 'REDUCERS · sorted by key'); A.text(svg, 770, 20, 'OUTPUT');
      frame = A.el('g', {}, svg);
      for (let s = 0; s < 3; s++) {
        A.el('rect', { x: 14, y: 34 + s * 120, width: 172, height: 106, rx: 10, class: 'box soft' }, frame);
        A.text(frame, 24, 54 + s * 120, `split ${s + 1}`, 'lbl sm');
        A.el('rect', { x: 234, y: 34 + s * 120, width: 172, height: 106, rx: 10, class: 'box soft' }, frame);
        A.text(frame, 244, 54 + s * 120, `map task ${s + 1}`, 'lbl sm');
      }
      const r = R.value, h = 346 / r - 10;
      for (let i = 0; i < r; i++) {
        A.el('rect', { x: 444, y: 34 + i * (h + 10), width: 300, height: h, rx: 10, class: 'box soft' }, frame);
        A.text(frame, 454, 54 + i * (h + 10), `reduce task ${i + 1}`, 'lbl sm');
      }
      chips = [];
      DATA[skew.value].forEach((split, s) => split.forEach((k, i) => {
        const g = A.el('g', { class: 'mv' }, svg);
        A.el('rect', { width: 50, height: 22, rx: 6, fill: KC[k], 'fill-opacity': '.22', stroke: KC[k] }, g);
        A.text(g, 25, 15, k, 'lbl sm mid ink');
        chips.push({ k, s, i, g });
      }));
      outLayer = A.el('g', {}, svg);
      place(true);
    }
    function place(instant) {
      const r = R.value, h = 346 / r - 10;
      const slots = Array.from({ length: r }, () => []);
      if (phase >= 2) [...chips].sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0)).forEach((c) => slots[red(c.k)].push(c));
      chips.forEach((c, n) => {
        c.g.style.transitionDelay = instant ? '0s' : `${(n % 18) * 0.025}s`;
        if (phase < 2) A.move(c.g, (phase ? 244 : 24) + (c.i % 3) * 54, 66 + c.s * 120 + Math.floor(c.i / 3) * 30);
        else {
          const ri = red(c.k), j = slots[ri].indexOf(c);
          A.move(c.g, 454 + (j % 5) * 56, 34 + ri * (h + 10) + 30 + Math.floor(j / 5) * 28);
        }
        c.g.classList.toggle('fade', phase === 3);
      });
      A.clear(outLayer);
      const loads = slots.map((s) => s.length);
      if (phase === 3) slots.forEach((s, ri) => {
        const counts = {};
        s.forEach((c) => (counts[c.k] = (counts[c.k] || 0) + 1));
        Object.keys(counts).sort().forEach((k, j) => {
          const g = A.el('g', { class: 'pop' }, outLayer);
          A.el('circle', { cx: 776, cy: 34 + ri * (h + 10) + 22 + j * 20, r: 4, fill: KC[k] }, g);
          A.text(g, 788, 34 + ri * (h + 10) + 26 + j * 20, `${k}: ${counts[k]}`, 'lbl ink');
        });
      });
      const stats = { phase: PH[phase] };
      if (phase >= 2) { stats['records per reducer'] = loads.join(' / '); stats['slowest ÷ average'] = (Math.max(...loads) / (18 / r)).toFixed(1) + '×'; }
      out.set(stats);
    }
    async function play() {
      if (busy) return; busy = true;
      if (phase > 0) { phase = 0; place(true); await A.sleep(400); }
      while (phase < 3) { phase++; place(); await A.sleep(1100); }
      busy = false;
    }
    build();
    phase = 2; place(true);
  });

  // ---------- 11.3 Sort-merge vs broadcast join ----------
  A.viz('c11-joins', (fig) => {
    const W = 900, H = 410, NW = 4, EPW = 12;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const strat = A.seg(bar, [{ value: 'merge', label: 'Sort-merge join' }, { value: 'bcast', label: 'Broadcast hash join' }], 'merge', () => build());
    A.button(bar, 'Run join', () => run(), true);
    const U = A.slider(bar, { label: 'users rows', min: 2, max: 36, value: 6, oninput: () => build() });
    const out = A.readout(bar);
    let events, users, done;
    const wx = (w) => 190 + w * 172;
    const cell = (x0, y0, i, cols = 6) => [x0 + 10 + (i % cols) * 21, y0 + Math.floor(i / cols) * 21];

    const chip = (uid, parent, kind) => {
      const g = A.el('g', { class: 'mv' }, parent);
      if (kind === 'user') A.el('rect', { width: 16, height: 16, rx: 8, fill: A.color(uid), stroke: 'var(--ink)', 'stroke-opacity': '.5' }, g);
      else A.el('rect', { width: 16, height: 16, rx: 4, fill: A.color(uid), 'fill-opacity': '.55' }, g);
      return g;
    };
    function costs() {
      const u = U.value;
      return { merge: events.filter((e) => e.uid % NW !== e.w).length + u, bcast: u * NW };
    }
    function build() {
      A.clear(svg); done = false;
      const u = U.value;
      A.el('rect', { x: 14, y: 40, width: 148, height: 330, rx: 10, class: 'box soft' }, svg);
      A.text(svg, 24, 30, 'USERS (small table)');
      for (let w = 0; w < NW; w++) {
        A.el('rect', { x: wx(w), y: 40, width: 150, height: 330, rx: 10, class: 'box' }, svg);
        A.text(svg, wx(w), 30, `WORKER ${w + 1}`);
        A.text(svg, wx(w) + 10, 62, 'events', 'lbl sm');
        A.text(svg, wx(w) + 10, 196, 'users here', 'lbl sm');
      }
      events = [];
      let seed = 3;
      const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      for (let w = 0; w < NW; w++) for (let i = 0; i < EPW; i++) {
        const e = { uid: Math.floor(rnd() * u), w, g: null };
        e.g = chip(e.uid, svg, 'event');
        A.move(e.g, ...cell(wx(w), 72, i));
        events.push(e);
      }
      users = [];
      for (let i = 0; i < u; i++) { const g = chip(i, svg, 'user'); A.move(g, ...cell(14, 54, i)); users.push({ uid: i, g }); }
      const c = costs();
      out.set({ 'sort-merge': `${c.merge} moved`, broadcast: `${c.bcast} moved` });
      A.text(svg, 20, 398, c.bcast < c.merge ? 'At this size, broadcasting the users table is cheaper.' : 'Users table too big to copy everywhere: sort-merge wins.', 'lbl', { fill: 'var(--c3)' });
    }
    async function run() {
      if (done) build();
      done = true;
      const c = costs();
      if (strat.value === 'merge') {
        const slots = Array(NW).fill(0);
        [...events].sort((a, b) => a.uid - b.uid).forEach((e, n) => {
          const p = e.uid % NW;
          e.g.style.transitionDelay = `${n * 0.012}s`;
          A.move(e.g, ...cell(wx(p), 72, slots[p]++));
          if (p !== e.w) e.g.querySelector('rect').setAttribute('stroke', 'var(--c3)');
        });
        const us = Array(NW).fill(0);
        users.forEach((x) => { const p = x.uid % NW; x.g.style.transitionDelay = '.3s'; A.move(x.g, ...cell(wx(p), 206, us[p]++)); });
        out.set({ 'events moved': c.merge - U.value, 'users moved': U.value, network: c.merge });
      } else {
        for (let w = 0; w < NW; w++) {
          users.forEach((x, i) => {
            const g = chip(x.uid, svg, 'user');
            A.move(g, ...cell(14, 54, i));
            g.getBoundingClientRect();
            g.style.transitionDelay = `${w * 0.15}s`;
            A.move(g, ...cell(wx(w), 206, i));
          });
        }
        out.set({ 'events moved': 0, 'users copied': `${U.value} × ${NW}`, network: c.bcast });
      }
    }
    build();
  });

  // ---------- 11.4 Fault tolerance by re-running ----------
  A.viz('c11-faults', (fig) => {
    const W = 900, H = 330, NWK = 3, X0 = 110, SC = 20;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Start job', () => run(), true);
    const killBtn = A.button(bar, 'Kill worker 2', () => kill(1));
    const out = A.readout(bar);
    let t, tasks, workers, segs, rerun, runId = 0;

    function reset() {
      t = 0; rerun = 0; segs = [];
      tasks = [6, 5, 7, 5, 6, 6].map((d, i) => ({ id: 'M' + (i + 1), stage: 'M', dur: d, state: 'wait' }))
        .concat([5, 6, 5].map((d, i) => ({ id: 'R' + (i + 1), stage: 'R', dur: d, state: 'wait' })));
      workers = Array.from({ length: NWK }, () => ({ task: null, dead: false }));
    }
    const finished = () => tasks.every((k) => k.state === 'done');
    function assign() {
      const mapsDone = tasks.every((k) => k.stage === 'R' || k.state === 'done');
      workers.forEach((w, i) => {
        if (w.dead || w.task) return;
        const k = tasks.find((x) => x.state === 'wait' && (x.stage === 'M' || mapsDone));
        if (!k) return;
        Object.assign(k, { state: 'run', left: k.dur, w: i, seg: { w: i, id: k.id, stage: k.stage, start: t, end: null } });
        segs.push(k.seg); w.task = k;
      });
    }
    function advance() {
      t++;
      workers.forEach((w) => { const k = w.task; if (k && --k.left === 0) { k.state = 'done'; k.seg.end = t; w.task = null; } });
    }
    function kill(i) {
      const w = workers[i];
      if (w.dead || finished() || !t) return;
      w.dead = true;
      if (w.task) { Object.assign(w.task.seg, { end: t, lost: true }); w.task.state = 'wait'; w.task = null; rerun++; }
      const needed = tasks.some((k) => k.stage === 'R' && k.state !== 'done');
      if (needed) tasks.forEach((k) => { if (k.stage === 'M' && k.state === 'done' && k.w === i) { k.seg.lost = true; k.state = 'wait'; rerun++; } });
      assign(); render();
    }
    async function run() {
      const id = ++runId; reset();
      while (!finished() && t < 38) { assign(); render(); await A.sleep(170); if (id !== runId) return; advance(); }
      render();
    }
    function render() {
      A.clear(svg);
      A.text(svg, X0, 20, 'time →');
      for (let s = 0; s <= 36; s += 4) {
        A.el('line', { x1: X0 + s * SC, x2: X0 + s * SC, y1: 30, y2: 268, stroke: 'var(--line)' }, svg);
        A.text(svg, X0 + s * SC, 286, s, 'lbl sm mid');
      }
      workers.forEach((w, i) => {
        const y = 40 + i * 76;
        A.text(svg, 16, y + 26, `worker ${i + 1}`, 'lbl ink', w.dead ? { fill: 'var(--c4)' } : {});
        if (w.dead) A.text(svg, 16, y + 42, 'crashed', 'lbl sm', { fill: 'var(--c4)' });
      });
      segs.forEach((s) => {
        const end = s.end ?? t, y = 40 + s.w * 76;
        const col = s.lost ? 'var(--c4)' : s.stage === 'M' ? 'var(--c1)' : 'var(--c2)';
        const g = A.el('g', { class: s.lost ? 'fade' : '' }, svg);
        A.el('rect', { x: X0 + s.start * SC + 1, y, width: Math.max(2, (end - s.start) * SC - 2), height: 40, rx: 7, fill: col, 'fill-opacity': '.25', stroke: col, 'stroke-dasharray': s.lost ? '4 3' : null }, g);
        if ((end - s.start) * SC > 26) A.text(g, X0 + s.start * SC + 9, y + 25, s.id, 'lbl ink');
      });
      if (!finished()) A.el('line', { x1: X0 + t * SC, x2: X0 + t * SC, y1: 30, y2: 268, stroke: 'var(--c3)', 'stroke-width': 2 }, svg);
      const legend = [['map task', 'var(--c1)'], ['reduce task', 'var(--c2)'], ['lost work', 'var(--c4)']];
      legend.forEach(([l, c], i) => { A.el('rect', { x: X0 + i * 130, y: 304, width: 12, height: 12, rx: 3, fill: c, 'fill-opacity': '.5' }, svg); A.text(svg, X0 + 18 + i * 130, 314, l, 'lbl sm'); });
      killBtn.disabled = workers[1].dead || finished() || !t;
      out.set({ 'job time': finished() ? t : `${t}…`, 'tasks rerun': rerun });
    }
    reset();
    while (!finished()) { assign(); advance(); }
    render();
  });
})();
