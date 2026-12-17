// Chapter 9 — The Trouble with Distributed Systems
(() => {
  const A = Atlas;
  const big = (px) => ({ style: { font: `400 ${px}px var(--serif)`, fill: 'var(--ink)' } });

  // ---------- 9.1 Unreliable network ----------
  A.viz('c9-network', (fig) => {
    const W = 900, H = 330, CX = 110, SX = 790, Y = 110, TIMEOUT = 2400;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const FAULTS = [
      { value: 'ok', label: 'All fine', truth: 'Request delivered, processed, response delivered.' },
      { value: 'lostReq', label: 'Request lost', truth: 'The request was dropped by the network. The server never saw it.' },
      { value: 'crash', label: 'Server crashed', truth: 'The server received it and crashed. Did the write happen? Maybe.' },
      { value: 'slow', label: 'Server slow', truth: 'The server is alive but paused. It replies after the client gave up.' },
      { value: 'lostResp', label: 'Response lost', truth: 'The server did the work, but the reply was dropped on the way back.' },
    ];
    const fault = A.seg(bar, FAULTS, 'lostResp');
    const sendBtn = A.button(bar, 'Send request', () => run(), true);
    const out = A.readout(bar);
    let busy = false, sent = 0, timeouts = 0;

    const base = A.el('g', {}, svg);
    const layer = A.el('g', {}, svg);
    function node(x, name) {
      A.el('circle', { cx: x, cy: Y, r: 42, class: 'box' }, base);
      A.text(base, x, Y + 5, name, 'lbl mid ink');
    }
    A.el('path', { d: `M${CX + 50} ${Y - 14} L ${SX - 50} ${Y - 14}`, class: 'wire' }, base);
    A.el('path', { d: `M${SX - 50} ${Y + 14} L ${CX + 50} ${Y + 14}`, class: 'wire' }, base);
    A.el('rect', { x: 340, y: Y - 44, width: 220, height: 88, rx: 44, class: 'zone' }, base);
    A.text(base, 450, Y - 52, 'the network', 'lbl sm mid');
    node(CX, 'client'); node(SX, 'server');

    function panel(y, title, text, color) {
      A.text(layer, 20, y, title);
      A.text(layer, 20, y + 22, text, 'lbl ink', color ? { fill: color } : {});
    }
    async function travel(x1, x2, y, stopAt) {
      const p = A.el('circle', { r: 7, fill: 'var(--c3)' }, layer);
      p.style.transition = 'transform .45s linear';
      A.move(p, x1, y);
      await A.sleep(30);
      const end = stopAt ?? x2;
      A.move(p, end, y);
      await A.sleep(470);
      if (stopAt != null) { p.style.fill = 'var(--c4)'; p.classList.add('fade'); A.text(layer, end, y - 14, '✕ dropped', 'lbl sm mid', { fill: 'var(--c4)' }); }
      else p.remove();
      return stopAt == null;
    }
    async function run() {
      if (busy) return;
      busy = true; sendBtn.disabled = true; sent++;
      A.clear(layer);
      const f = fault.value;
      const t0 = performance.now();
      // client timeout bar
      A.el('rect', { x: CX - 60, y: Y + 60, width: 120, height: 6, rx: 3, fill: 'var(--line2)' }, layer);
      const tb = A.el('rect', { x: CX - 60, y: Y + 60, width: 120, height: 6, rx: 3, fill: 'var(--c1)' }, layer);
      Object.assign(tb.style, { transformBox: 'fill-box', transformOrigin: 'left', transform: 'scaleX(1)', transition: `transform ${TIMEOUT}ms linear` });
      A.text(layer, CX, Y + 84, 'waiting…', 'lbl sm mid');
      requestAnimationFrame(() => requestAnimationFrame(() => { tb.style.transform = 'scaleX(0)'; }));
      let replied = false;
      const flow = (async () => {
        if (!(await travel(CX + 50, SX - 50, Y - 14, f === 'lostReq' ? 450 : null))) return;
        if (f === 'crash') { A.text(layer, SX, Y - 56, '✕ crashed', 'lbl mid', { fill: 'var(--c4)' }); return; }
        A.text(layer, SX, Y - 56, f === 'slow' ? 'paused…' : 'processing', 'lbl sm mid', { fill: 'var(--c3)' });
        await A.sleep(f === 'slow' ? 2600 : 250);
        if (!(await travel(SX - 50, CX + 50, Y + 14, f === 'lostResp' ? 450 : null))) return;
        replied = true;
      })();
      while (!replied && performance.now() - t0 < TIMEOUT) await A.sleep(50);
      const late = !replied;
      if (late) timeouts++;
      panel(220, 'WHAT THE CLIENT SEES', late ? 'No reply within the timeout. That is all it knows.' : 'A reply arrived: success.', late ? 'var(--c4)' : 'var(--c6)');
      if (late) {
        await flow;
        if (replied) A.text(layer, CX, Y - 56, 'late reply!', 'lbl sm mid', { fill: 'var(--c3)' });
      }
      panel(280, 'WHAT ACTUALLY HAPPENED', FAULTS.find((x) => x.value === f).truth);
      out.set({ sent, timeouts });
      busy = false; sendBtn.disabled = false;
    }
    out.set({ sent, timeouts });
    run();
  });

  // ---------- 9.2 Choosing a timeout ----------
  A.viz('c9-timeout', (fig) => {
    const W = 900, H = 330, MAXMS = 800, BIN = 10, X0 = 60, X1 = 870, BASE = 250;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const net = A.seg(bar, [{ value: 'calm', label: 'Quiet network' }, { value: 'busy', label: 'Congested network' }], 'calm', () => { gen(); render(); });
    const to = A.slider(bar, { label: 'timeout', min: 20, max: MAXMS, step: 10, value: 150, fmt: (v) => v + 'ms', oninput: () => render() });
    const out = A.readout(bar);
    let samples;
    function gen() {
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const [med, sig, tail] = net.value === 'calm' ? [35, 0.45, 0.02] : [75, 0.7, 0.07];
      samples = Array.from({ length: 5000 }, () => {
        if (rnd() < tail) return 150 + rnd() * 600; // GC pauses, retransmits, queueing spikes
        const z = Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
        return med * Math.exp(sig * z);
      });
    }
    const sx = (ms) => X0 + (ms / MAXMS) * (X1 - X0);
    function render() {
      A.clear(svg);
      const T = to.value, bins = new Array(MAXMS / BIN).fill(0);
      samples.forEach((s) => { if (s < MAXMS) bins[Math.floor(s / BIN)]++; });
      const max = Math.max(...bins);
      bins.forEach((c, i) => {
        if (!c) return;
        const h = Math.max(2, (c / max) * 200), late = i * BIN >= T;
        A.el('rect', { x: sx(i * BIN) + 0.5, y: BASE - h, width: sx(BIN) - X0 - 1.5, height: h, rx: 1.5, fill: late ? 'var(--c4)' : 'var(--c1)', 'fill-opacity': late ? '.85' : '.6' }, svg);
      });
      A.el('line', { x1: X0, x2: X1, y1: BASE, y2: BASE, stroke: 'var(--line2)' }, svg);
      for (let ms = 0; ms <= MAXMS; ms += 100) A.text(svg, sx(ms), BASE + 18, ms + 'ms', 'lbl sm mid');
      A.text(svg, X0, 24, 'RESPONSE TIMES OF HEALTHY NODES', 'lbl');
      const g = A.el('g', {}, svg);
      A.el('line', { x1: sx(T), x2: sx(T), y1: 30, y2: BASE + 4, stroke: 'var(--c3)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, g);
      A.text(g, sx(T) + 8, 44, `timeout ${T}ms`, 'lbl', { fill: 'var(--c3)' });
      const fp = samples.filter((s) => s >= T).length / samples.length;
      A.text(svg, X0, 292, fp > 0.05 ? `Too aggressive: ${(fp * 100).toFixed(1)}% of healthy requests would be declared dead, triggering needless failovers.`
        : T > 400 ? `Safe from false alarms, but a node that really crashed goes unnoticed for ${T}ms.`
          : 'A reasonable spot: few false alarms, and a real crash is caught fairly quickly.', 'lbl', { fill: fp > 0.05 ? 'var(--c4)' : 'var(--c3)' });
      A.text(svg, X0, 314, 'There is no correct value: networks have no upper bound on delay, so a timeout is always a guess.', 'lbl sm');
      out.set({ 'false alarms': (fp * 100).toFixed(1) + '%', 'detects a crash after': T + 'ms' });
    }
    gen(); render();
  });

  // ---------- 9.3 Clock skew vs last-write-wins ----------
  A.viz('c9-clocks', (fig) => {
    const W = 900, H = 330, T1 = 100, T2 = 160;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const skew = A.slider(bar, { label: "node B's clock is off by", min: -150, max: 150, step: 5, value: -90, fmt: (v) => (v > 0 ? '+' : '') + v + 'ms', oninput: () => render() });
    const out = A.readout(bar);
    const sx = (t) => 230 + ((t + 100) / 450) * 630;
    function render() {
      A.clear(svg);
      const ts1 = T1, ts2 = T2 + skew.value;
      const winner = ts2 > ts1 ? 2 : 1;
      [[70, 'REAL TIME', 'what actually happened'], [220, 'TIMESTAMPS', 'what the database compares']].forEach(([y, t, s]) => {
        A.text(svg, 20, y + 4, t, 'lbl ink');
        A.text(svg, 20, y + 20, s, 'lbl sm');
        A.el('line', { x1: 220, x2: W - 30, y1: y, y2: y, stroke: 'var(--line2)' }, svg);
        for (let t = -100; t <= 350; t += 50) { A.el('line', { x1: sx(t), x2: sx(t), y1: y - 4, y2: y + 4, stroke: 'var(--line2)' }, svg); A.text(svg, sx(t), y + 20, t, 'lbl sm mid'); }
      });
      const writes = [
        { real: T1, ts: ts1, label: 'x = "blue"', who: 'via node A', c: 'var(--c1)', n: 1 },
        { real: T2, ts: ts2, label: 'x = "green"', who: 'via node B', c: 'var(--c2)', n: 2 },
      ];
      writes.forEach((w, i) => {
        const lost = w.n !== winner;
        const g = A.el('g', { class: lost ? 'fade' : '' }, svg);
        A.el('path', { d: `M${sx(w.real)} 70 C ${sx(w.real)} 150, ${sx(w.ts)} 140, ${sx(w.ts)} 216`, class: 'wire', stroke: w.c, 'stroke-width': 2 }, g);
        A.el('circle', { cx: sx(w.real), cy: 70, r: 7, fill: w.c }, g);
        A.el('circle', { cx: sx(w.ts), cy: 220, r: 7, fill: w.c }, g);
        A.text(g, sx(w.real), i ? 44 : 30, `${w.label}  ${w.who}`, 'lbl sm mid', { fill: w.c });
        A.text(g, sx(w.ts), 256, `ts ${w.ts}`, 'lbl sm mid', { fill: w.c });
      });
      const ok = winner === 2;
      A.text(svg, 20, 296, ok ? '✓ Last-write-wins kept "green", which really was the later write.' : '✗ Last-write-wins kept "blue". The later write was silently thrown away: no error, no conflict.', 'lbl', { fill: ok ? 'var(--c6)' : 'var(--c4)' });
      A.text(svg, 20, 318, `The writes were ${T2 - T1}ms apart. Any skew bigger than that flips their order.`, 'lbl sm');
      out.set({ 'kept': ok ? 'green ✓' : 'blue ✗' });
    }
    render();
  });

  // ---------- 9.4 Process pauses, leases and fencing tokens ----------
  A.viz('c9-fencing', (fig) => {
    const W = 900, H = 370, LEASE = 100, PSTART = 55;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const fence = A.seg(bar, [{ value: false, label: 'No fencing' }, { value: true, label: 'Fencing tokens' }], true, () => { shown = 99; render(); });
    const pause = A.slider(bar, { label: 'GC pause', min: 20, max: 200, step: 5, value: 140, fmt: (v) => v + 'ms', oninput: () => { shown = 99; render(); } });
    const bar2 = A.toolbar(fig);
    A.button(bar2, 'Play', () => play(), true);
    A.button(bar2, 'Step', () => { shown++; render(); });
    const out = A.readout(bar2);
    let shown = 99, playing = false;
    const LANES = ['lock service', 'client 1', 'client 2', 'storage'];
    const ly = (l) => 30 + l * 72;
    const sx = (t) => 140 + (t / 300) * 730;

    function events() {
      const wake = PSTART + pause.value, expired = wake > LEASE;
      const ev = [
        { t: 0, l: 1, txt: 'get lease', sub: 'token 33', c: 'c1' },
        { t: PSTART, l: 1, txt: 'GC pause…', sub: `${pause.value}ms`, c: 'c3' },
      ];
      if (!expired) {
        ev.push({ t: wake + 5, l: 3, txt: 'write (33)', sub: 'accepted', c: 'c6' });
        ev.push({ t: LEASE + 10, l: 2, txt: 'get lease', sub: 'token 34', c: 'c2' });
        ev.push({ t: LEASE + 80, l: 3, txt: 'write (34)', sub: 'accepted', c: 'c6' });
      } else {
        ev.push({ t: LEASE, l: 0, txt: 'lease 33', sub: 'expired', c: 'c4' });
        ev.push({ t: LEASE + 10, l: 2, txt: 'get lease', sub: 'token 34', c: 'c2' });
        ev.push({ t: LEASE + 30, l: 3, txt: 'write (34)', sub: 'accepted', c: 'c6' });
        ev.push(fence.value
          ? { t: Math.max(wake + 5, LEASE + 90), l: 3, txt: 'write (33)', sub: 'rejected: 33 < 34', c: 'c4', bad: false }
          : { t: Math.max(wake + 5, LEASE + 90), l: 3, txt: 'write (33)', sub: 'accepted!', c: 'c4', bad: true });
      }
      return ev.sort((a, b) => a.t - b.t);
    }
    async function play() {
      if (playing) return;
      playing = true; shown = 0; render();
      const n = events().length;
      while (shown < n) { await A.sleep(650); shown++; render(); }
      playing = false;
    }
    function render() {
      A.clear(svg);
      const ev = events(), wake = PSTART + pause.value, expired = wake > LEASE;
      LANES.forEach((l, i) => {
        A.text(svg, 20, ly(i) + 22, l, 'lbl ink');
        A.el('line', { x1: 140, x2: W - 20, y1: ly(i) + 18, y2: ly(i) + 18, stroke: 'var(--line)' }, svg);
      });
      // lease bars and pause bar
      A.el('rect', { x: sx(0), y: ly(0) + 46, width: sx(LEASE) - sx(0), height: 14, rx: 4, fill: 'var(--c1)', 'fill-opacity': '.18', stroke: 'var(--c1)' }, svg);
      A.text(svg, sx(3), ly(0) + 57, "client 1's lease (token 33)", 'lbl sm', { fill: 'var(--c1)' });
      A.el('rect', { x: sx(LEASE + 10), y: ly(0) + 46, width: sx(LEASE * 2 + 10) - sx(LEASE + 10), height: 14, rx: 4, fill: 'var(--c2)', 'fill-opacity': '.18', stroke: 'var(--c2)' }, svg);
      A.text(svg, sx(LEASE + 13), ly(0) + 57, "client 2's lease (token 34)", 'lbl sm', { fill: 'var(--c2)' });
      A.el('rect', { x: sx(PSTART), y: ly(1) + 46, width: sx(wake) - sx(PSTART), height: 8, rx: 4, fill: 'var(--c3)', 'fill-opacity': '.5' }, svg);
      A.el('line', { x1: sx(LEASE), x2: sx(LEASE), y1: ly(0), y2: ly(3) + 44, stroke: 'var(--c4)', 'stroke-dasharray': '3 5', 'stroke-opacity': '.6' }, svg);
      ev.forEach((e, i) => {
        if (i >= shown) return;
        const x = Math.min(sx(e.t), W - 146), y = ly(e.l) - 4;
        const g = A.el('g', { class: i === shown - 1 ? 'pop' : '' }, svg);
        A.el('rect', { x, y, width: 128, height: 42, rx: 8, class: 'box', stroke: `var(--${e.c})`, 'stroke-width': e.l === 3 ? 2 : 1 }, g);
        A.text(g, x + 10, y + 17, e.txt, 'lbl ink');
        A.text(g, x + 10, y + 33, e.sub, 'lbl sm', { fill: `var(--${e.c})` });
      });
      const done = shown >= ev.length;
      const bad = ev.some((e) => e.bad);
      const msg = !expired ? '✓ The pause ended before the lease expired, so no harm done this time.'
        : bad ? '✗ Client 1 woke up still believing it held the lease. Its stale write clobbered client 2\'s data.'
          : '✓ Storage remembers the highest token it has seen, so the stale write with token 33 bounces.';
      if (done) A.text(svg, 20, 330, msg, 'lbl', { fill: msg[0] === '✓' ? 'var(--c6)' : 'var(--c4)' });
      A.text(svg, 20, 352, 'A paused process can\'t notice that it was paused. The resource being protected has to check.', 'lbl sm');
      out.set({ 'lease expired': expired ? 'yes' : 'no', storage: !done ? '…' : bad ? 'corrupted' : 'safe' });
    }
    render();
  });
})();
