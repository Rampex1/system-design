// Chapter 2 — Defining Nonfunctional Requirements
(() => {
  const A = Atlas;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];

  // ---------- 2.1 Percentiles ----------
  A.viz('c2-percentiles', (fig) => {
    const W = 900, H = 330, X0 = 50, X1 = 870, Y0 = 280, Y1 = 50, BIN = 12.5, NB = 40, N = 2000;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const tail = A.slider(bar, { label: 'tail', min: 0.2, max: 1.2, step: 0.05, value: 0.55, fmt: (v) => v.toFixed(2), oninput: () => sample() });
    const gc = A.seg(bar, [{ value: false, label: 'No pauses' }, { value: true, label: 'GC pauses (2%)' }], false, () => sample());
    A.button(bar, 'Resample', () => sample());
    const out = A.readout(bar);
    let data = [];

    function sample() {
      data = Array.from({ length: N }, () => {
        let t = 70 * Math.exp(tail.value * gauss());
        if (gc.value && Math.random() < 0.02) t += A.rand(500, 900);
        return t;
      }).sort((a, b) => a - b);
      render();
    }
    const sx = (ms) => X0 + (Math.min(ms, NB * BIN) / (NB * BIN)) * (X1 - X0);
    function render() {
      A.clear(svg);
      const bins = new Array(NB + 1).fill(0);
      data.forEach((t) => bins[Math.min(NB, Math.floor(t / BIN))]++);
      const max = Math.max(...bins);
      const bw = (X1 - X0) / (NB + 1);
      bins.forEach((c, i) => {
        const h = (c / max) * (Y0 - Y1);
        A.el('rect', { x: X0 + i * bw + 1, y: Y0 - h, width: bw - 2, height: h, rx: 2, fill: i === NB ? 'var(--c4)' : 'var(--c1)', 'fill-opacity': i === NB ? '.7' : '.55' }, svg);
      });
      A.el('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, stroke: 'var(--line2)' }, svg);
      for (let ms = 0; ms <= 500; ms += 100) A.text(svg, X0 + (ms / BIN) * bw, Y0 + 18, ms === 500 ? '500ms+' : ms + 'ms', 'lbl sm mid');
      const mean = data.reduce((s, t) => s + t, 0) / data.length;
      const marks = [['p50', pct(data, 0.5), 'var(--c2)'], ['p95', pct(data, 0.95), 'var(--c3)'], ['p99', pct(data, 0.99), 'var(--c4)']];
      const xs = (ms) => X0 + (Math.min(ms, NB * BIN + BIN / 2) / BIN) * bw;
      marks.forEach(([name, v, c], i) => {
        const x = xs(v);
        A.el('line', { x1: x, x2: x, y1: Y1 - 10 + i * 0, y2: Y0, stroke: c, 'stroke-width': 2, class: 'mv' }, svg);
        A.text(svg, x + 5, Y1 - 24 + i * 14, `${name} ${Math.round(v)}ms`, 'lbl', { fill: c });
      });
      const mx = xs(mean);
      A.el('line', { x1: mx, x2: mx, y1: Y1 + 30, y2: Y0, stroke: 'var(--ink2)', 'stroke-dasharray': '4 4' }, svg);
      A.text(svg, mx + 5, Y1 + 44, `mean ${Math.round(mean)}ms`, 'lbl sm', { fill: 'var(--ink2)' });
      out.set({ p50: Math.round(pct(data, 0.5)) + 'ms', p99: Math.round(pct(data, 0.99)) + 'ms', 'p99 / p50': (pct(data, 0.99) / pct(data, 0.5)).toFixed(1) + '×' });
    }
    sample();
  });

  // ---------- 2.2 Tail-latency amplification ----------
  A.viz('c2-amplify', (fig) => {
    const W = 900, H = 330, CX0 = 500, CX1 = 870, CY0 = 270, CY1 = 40;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Send a request', () => send(), true);
    const n = A.slider(bar, { label: 'fan-out N', min: 1, max: 100, value: 20, oninput: () => send() });
    const p = A.slider(bar, { label: 'slow p', min: 0.2, max: 10, step: 0.2, value: 1, fmt: (v) => v.toFixed(1) + '%', oninput: () => send() });
    const out = A.readout(bar);
    let slow = [], sent = 0, slowCount = 0;
    const P = (N) => 1 - Math.pow(1 - p.value / 100, N);

    function send() { slow = Array.from({ length: n.value }, () => Math.random() < p.value / 100); sent++; if (slow.some(Boolean)) slowCount++; render(); }
    function render() {
      A.clear(svg);
      // diagram
      const anySlow = slow.some(Boolean);
      A.el('circle', { cx: 50, cy: 160, r: 22, class: 'box', stroke: anySlow ? 'var(--c4)' : 'var(--c2)', 'stroke-width': 2 }, svg);
      A.text(svg, 50, 164, 'user', 'lbl sm mid ink');
      A.el('rect', { x: 110, y: 135, width: 90, height: 50, rx: 10, class: 'box' }, svg);
      A.text(svg, 155, 164, 'frontend', 'lbl sm mid ink');
      A.el('line', { x1: 72, x2: 110, y1: 160, y2: 160, class: 'wire' }, svg);
      const cols = 10, size = 22;
      slow.forEach((s, i) => {
        const x = 250 + (i % cols) * size, y = 50 + Math.floor(i / cols) * size;
        if (n.value <= 20) A.el('line', { x1: 200, y1: 160, x2: x + 8, y2: y + 8, class: 'wire', 'stroke-opacity': '.4' }, svg);
        A.el('rect', { x, y, width: size - 5, height: size - 5, rx: 4, fill: s ? 'var(--c4)' : 'var(--c2)', 'fill-opacity': s ? 1 : 0.35, class: s ? 'pop' : '' }, svg);
      });
      A.text(svg, 250, 30, `${n.value} backend call${n.value > 1 ? 's' : ''}`, 'lbl');
      A.text(svg, 50, 300, anySlow ? `Slow: waited on ${slow.filter(Boolean).length} slow backend(s)` : 'Fast: every backend answered quickly', 'lbl', { fill: anySlow ? 'var(--c4)' : 'var(--c2)' });
      // chart
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        const y = CY0 - v * (CY0 - CY1);
        A.el('line', { x1: CX0, x2: CX1, y1: y, y2: y, stroke: 'var(--line)' }, svg);
        A.text(svg, CX0 - 8, y + 4, v * 100 + '%', 'lbl sm end');
      });
      A.text(svg, CX0, CY1 - 16, 'P(request slow)', 'lbl sm');
      A.text(svg, CX1, CY0 + 20, 'fan-out N →  100', 'lbl sm end');
      let d = '';
      for (let N = 1; N <= 100; N++) d += (N > 1 ? 'L' : 'M') + (CX0 + ((N - 1) / 99) * (CX1 - CX0)) + ' ' + (CY0 - P(N) * (CY0 - CY1));
      A.el('path', { d, class: 'wire', stroke: 'var(--accent)', 'stroke-width': 2.5 }, svg);
      const mx = CX0 + ((n.value - 1) / 99) * (CX1 - CX0), my = CY0 - P(n.value) * (CY0 - CY1);
      A.el('line', { x1: mx, x2: mx, y1: my, y2: CY0, stroke: 'var(--ink2)', 'stroke-dasharray': '2 4' }, svg);
      A.el('circle', { cx: mx, cy: my, r: 6, fill: 'var(--accent)' }, svg);
      A.text(svg, mx + (mx > 780 ? -10 : 10), my - 10, (P(n.value) * 100).toFixed(1) + '%', 'lbl ink' + (mx > 780 ? ' end' : ''));
      out.set({ 'P(slow)': (P(n.value) * 100).toFixed(1) + '%', 'observed slow': `${slowCount}/${sent}` });
    }
    send();
  });

  // ---------- 2.3 Fan-out on write vs read ----------
  A.viz('c2-fanout', (fig) => {
    const W = 900, H = 350, FOLLOWING = 300, CELEBS_FOLLOWED = 4;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const postBtn = A.button(bar, 'Post', () => post(), true);
    A.button(bar, 'Load a feed', () => load());
    const mode = A.seg(bar, [{ value: 'write', label: 'Fan-out on write' }, { value: 'read', label: 'On read' }, { value: 'hybrid', label: 'Hybrid' }], 'write', () => { last = null; render(); });
    const acct = A.seg(bar, [{ value: 200, label: 'Regular · 200' }, { value: 30e6, label: 'Celebrity · 30M' }], 200, () => { last = null; render(); });
    const out = A.readout(bar);
    const BX = (i) => (i < 4 ? 560 : 730), BY = (i) => 30 + (i % 4) * 76;
    let feeds = new Array(8).fill(2), posts = 3, total = 0, last = null, reading = -1, busy = false, layer;

    const pushes = () => mode.value === 'write' || (mode.value === 'hybrid' && acct.value < 1e6);
    const readCost = () => (mode.value === 'write' ? 1 : mode.value === 'read' ? FOLLOWING : 1 + CELEBS_FOLLOWED);
    function render() {
      A.clear(svg);
      const celeb = acct.value > 1e6;
      A.el('circle', { cx: 90, cy: 170, r: 34, class: 'box', stroke: celeb ? 'var(--c3)' : 'var(--c1)', 'stroke-width': 2 }, svg);
      A.text(svg, 90, 174, celeb ? '@star' : '@you', 'lbl ink mid');
      A.text(svg, 90, 226, celeb ? '30M followers' : '200 followers', 'lbl sm mid');
      A.el('line', { x1: 124, x2: 250, y1: 170, y2: 170, class: 'wire' }, svg);
      A.el('rect', { x: 250, y: 135, width: 160, height: 70, rx: 12, class: 'box' }, svg);
      A.text(svg, 266, 160, 'posts table', 'lbl ink');
      A.text(svg, 266, 178, `${posts} posts by author`, 'lbl sm');
      for (let k = 0; k < Math.min(posts, 10); k++) A.el('rect', { x: 266 + k * 13, y: 186, width: 9, height: 9, rx: 2, fill: 'var(--c1)', 'fill-opacity': '.6' }, svg);
      for (let i = 0; i < 8; i++) {
        const x = BX(i), y = BY(i), on = reading === i;
        const stored = pushes() || mode.value === 'hybrid';
        A.el('path', { d: `M410 170 C 480 170, 480 ${y + 26}, ${x} ${y + 26}`, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null, 'stroke-opacity': on ? 1 : 0.35 }, svg);
        A.el('rect', { x, y, width: 150, height: 52, rx: 10, class: 'box', stroke: on ? 'var(--c3)' : null, 'stroke-dasharray': !stored ? '4 4' : null }, svg);
        A.text(svg, x + 12, y + 20, `feed · follower ${i + 1}`, 'lbl sm');
        if (stored) for (let k = 0; k < Math.min(feeds[i], 9); k++) A.el('rect', { x: x + 12 + k * 14, y: y + 30, width: 10, height: 10, rx: 2, fill: 'var(--c2)', 'fill-opacity': '.6' }, svg);
        else A.text(svg, x + 12, y + 40, on ? 'merging 300 accounts…' : 'built on read', 'lbl sm', on ? { fill: 'var(--c3)' } : {});
      }
      if (celeb) A.text(svg, 645, 340, '+ 29,999,992 more followers not drawn', 'lbl sm mid');
      layer = A.el('g', {}, svg);
      const lw = last ?? (pushes() ? acct.value : 1);
      out.set({ 'writes / post': lw.toLocaleString(), 'reads / feed load': readCost(), 'total writes': total.toLocaleString() });
    }
    async function post() {
      if (busy) return;
      busy = true; postBtn.disabled = true;
      const push = pushes();
      const dots = (push ? [...Array(8).keys()] : [-1]).map(() => A.el('circle', { r: 6, class: 'mv', fill: 'var(--c2)', style: { transform: 'translate(124px, 170px)' } }, layer));
      await A.sleep(30);
      dots.forEach((d, j) => (push ? A.move(d, BX(j) + 75, BY(j) + 26) : A.move(d, 330, 170)));
      await A.sleep(600);
      posts++;
      if (push) feeds = feeds.map((f) => f + 1);
      last = push ? acct.value : 1;
      total += last;
      busy = false; postBtn.disabled = false;
      render();
    }
    async function load() {
      if (busy) return;
      reading = Math.floor(Math.random() * 8); render();
      await A.sleep(mode.value === 'read' ? 1100 : mode.value === 'hybrid' ? 600 : 300);
      reading = -1; render();
    }
    render();
  });

  // ---------- 2.4 Utilization vs queueing delay ----------
  A.viz('c2-queue', (fig) => {
    const W = 900, H = 320, CX0 = 500, CX1 = 870, CY0 = 270, CY1 = 40, YMAX = 20, MU = 0.2;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const util = A.slider(bar, { label: 'utilization', min: 10, max: 97, value: 60, fmt: (v) => v + '%', oninput: () => chart() });
    A.button(bar, 'Clear queue', () => { queue = 0; });
    const out = A.readout(bar);
    const live = A.el('g', {}, svg), plot = A.el('g', {}, svg);
    let queue = 0, busy = false, area = 0, ticks = 0;
    const R = (r) => 1 / (1 - r);

    A.text(svg, 20, 30, 'LIVE QUEUE', 'lbl');
    A.el('line', { x1: 20, x2: 70, y1: 160, y2: 160, class: 'wire flow', stroke: 'var(--c1)' }, svg);
    A.text(svg, 20, 150, 'arrivals', 'lbl sm');
    A.el('line', { x1: 410, x2: 455, y1: 160, y2: 160, class: 'wire flow', stroke: 'var(--c2)' }, svg);
    A.text(svg, 455, 150, 'done', 'lbl sm end');

    function chart() {
      A.clear(plot);
      [0, 5, 10, 15, 20].forEach((v) => {
        const y = CY0 - (v / YMAX) * (CY0 - CY1);
        A.el('line', { x1: CX0, x2: CX1, y1: y, y2: y, stroke: 'var(--line)' }, plot);
        A.text(plot, CX0 - 8, y + 4, v + '×', 'lbl sm end');
      });
      A.text(plot, CX0, CY1 - 16, 'response time ÷ service time', 'lbl sm');
      A.text(plot, CX1, CY0 + 20, 'utilization →  100%', 'lbl sm end');
      let d = '';
      for (let r = 0; r <= 0.975; r += 0.005) d += (d ? 'L' : 'M') + (CX0 + r * (CX1 - CX0)) + ' ' + (CY0 - (Math.min(R(r), YMAX) / YMAX) * (CY0 - CY1));
      A.el('path', { d, class: 'wire', stroke: 'var(--accent)', 'stroke-width': 2.5 }, plot);
      const r = util.value / 100, mx = CX0 + r * (CX1 - CX0), my = CY0 - (Math.min(R(r), YMAX) / YMAX) * (CY0 - CY1);
      A.el('line', { x1: mx, x2: mx, y1: my, y2: CY0, stroke: 'var(--ink2)', 'stroke-dasharray': '2 4' }, plot);
      A.el('circle', { cx: mx, cy: my, r: 6, fill: 'var(--accent)' }, plot);
      A.text(plot, mx - 10, my - 10, R(r).toFixed(1) + '×', 'lbl ink end');
      area = 0; ticks = 0;
    }
    function tick() {
      if (Math.random() < (util.value / 100) * MU) queue++;
      if (busy && Math.random() < MU) busy = false;
      if (!busy && queue > 0) { queue--; busy = true; }
      area += queue + (busy ? 1 : 0); ticks++;
      A.clear(live);
      A.el('circle', { cx: 380, cy: 160, r: 28, class: 'box', stroke: busy ? 'var(--c3)' : 'var(--line2)', 'stroke-width': 2 }, live);
      A.text(live, 380, 164, busy ? 'busy' : 'idle', 'lbl sm mid ink');
      const shown = Math.min(queue, 16);
      for (let i = 0; i < shown; i++) A.el('circle', { cx: 335 - (i % 8) * 30, cy: 160 + (i >= 8 ? 30 : 0), r: 10, fill: 'var(--c1)', 'fill-opacity': '.65' }, live);
      if (queue > 16) A.text(live, 100, 220, `+${queue - 16} more waiting`, 'lbl', { fill: 'var(--c4)' });
      A.text(live, 20, 290, `waiting now: ${queue}`, 'lbl ink');
      out.set({ 'avg in system': (area / Math.max(1, ticks)).toFixed(1), 'M/M/1 predicts': (util.value / 100 / (1 - util.value / 100)).toFixed(1) });
    }
    chart();
    setInterval(() => A.onscreen(fig) && tick(), 90);
  });
})();
