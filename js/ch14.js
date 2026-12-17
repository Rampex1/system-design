// Chapter 14 — Doing the Right Thing
(() => {
  const A = Atlas;
  const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shuffle = (arr, r) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

  // ---------- 14.1 Feedback loops ----------
  A.viz('c14-feedback', (fig) => {
    const W = 900, H = 340, HOMES = 60, T = 40, COLS = 10, CELL = 21;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Run 1 year', () => step(1), true);
    A.button(bar, 'Run 10 years', () => step(10));
    A.button(bar, 'Reset', () => reset());
    const bar2 = A.toolbar(fig);
    const k = A.slider(bar2, { label: 'chase hot spots', min: 1, max: 2, step: 0.1, value: 1.5, fmt: (v) => v.toFixed(1), oninput: () => reset() });
    const s0 = A.slider(bar2, { label: 'starting bias toward A', min: 50, max: 65, value: 55, fmt: (v) => v + '%', oninput: () => reset() });
    const out = A.readout(bar2);
    // Same true rate everywhere: every 10th home in inspection order has a real case.
    const r = rng(7);
    const layouts = [0, 1].map(() => shuffle([...Array(HOMES).keys()], r)); // order index -> grid cell
    let hist, busy = false;

    const counts = (s) => { const nA = Math.min(HOMES, Math.round(s * T)), nB = Math.min(HOMES, T - nA); return { nA, nB, rA: Math.floor(nA / 10), rB: Math.floor(nB / 10) }; };
    const next = (s) => { const p = k.value; return s ** p / (s ** p + (1 - s) ** p); };
    function reset() { hist = [s0.value / 100]; render(); }
    async function step(n) {
      if (busy) return; busy = true;
      for (let i = 0; i < n && hist.length <= 20; i++) { hist.push(next(hist[hist.length - 1])); render(); await A.sleep(n > 1 ? 260 : 0); }
      busy = false;
    }
    function district(d, x, n, rec) {
      A.text(svg, x, 30, d ? 'NEIGHBOURHOOD B' : 'NEIGHBOURHOOD A', 'lbl ink');
      A.text(svg, x, 46, 'true rate: 10%', 'lbl sm');
      layouts[d].forEach((cell, order) => {
        const cx = x + (cell % COLS) * CELL + 8, cy = 62 + Math.floor(cell / COLS) * CELL + 8;
        const real = order % 10 === 9, inspected = order < n;
        A.el('rect', { x: cx - 7, y: cy - 7, width: 14, height: 14, rx: 3, fill: inspected ? (real ? 'var(--c4)' : 'var(--accent)') : 'var(--surface2)', 'fill-opacity': inspected ? (real ? '.9' : '.5') : '1', stroke: real ? 'var(--c4)' : 'var(--line2)', 'stroke-width': real ? 1.5 : 1 }, svg);
      });
      const y = 206;
      A.text(svg, x, y + 12, 'inspections', 'lbl sm');
      A.el('rect', { x: x + 86, y: y + 2, width: n * 3, height: 12, rx: 3, fill: 'var(--accent)', 'fill-opacity': '.6', class: 'mv' }, svg);
      A.text(svg, x + 92 + n * 3, y + 12, n, 'lbl sm ink');
      A.text(svg, x, y + 36, 'recorded', 'lbl sm');
      A.el('rect', { x: x + 86, y: y + 26, width: rec * 12, height: 12, rx: 3, fill: 'var(--c4)', 'fill-opacity': '.8' }, svg);
      A.text(svg, x + 92 + rec * 12, y + 36, rec, 'lbl sm ink');
    }
    function render() {
      A.clear(svg);
      const s = hist[hist.length - 1], c = counts(s);
      district(0, 20, c.nA, c.rA);
      district(1, 260, c.nB, c.rB);
      A.text(svg, 20, 290, `Next year's inspections follow this year's recorded cases (${c.rA} vs ${c.rB}).`, 'lbl', { fill: 'var(--c3)' });
      // chart
      const X = (yr) => 560 + yr * 16, Y = (v) => 250 - v * 200;
      A.text(svg, 540, 30, 'SHARE OF INSPECTIONS SENT TO A', 'lbl');
      [0, 0.5, 1].forEach((v) => { A.el('line', { x1: 560, x2: 880, y1: Y(v), y2: Y(v), stroke: 'var(--line)', 'stroke-dasharray': v === 0.5 ? '4 4' : null }, svg); A.text(svg, 552, Y(v) + 4, `${v * 100}%`, 'lbl sm end'); });
      A.text(svg, 880, Y(0.5) - 6, 'fair share', 'lbl sm end');
      for (let yr = 0; yr <= 20; yr += 5) A.text(svg, X(yr), 270, `yr ${yr}`, 'lbl sm mid');
      A.el('polyline', { points: hist.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 }, svg);
      hist.forEach((v, i) => A.el('circle', { cx: X(i), cy: Y(v), r: i === hist.length - 1 ? 5 : 2.5, fill: 'var(--accent)', class: i === hist.length - 1 ? 'pop' : '' }, svg));
      A.el('rect', { x: 20, y: 300, width: 12, height: 12, rx: 3, fill: 'var(--accent)', 'fill-opacity': '.5' }, svg); A.text(svg, 38, 310, 'inspected', 'lbl sm');
      A.el('rect', { x: 120, y: 300, width: 12, height: 12, rx: 3, fill: 'none', stroke: 'var(--c4)', 'stroke-width': 1.5 }, svg); A.text(svg, 138, 310, 'real case (unseen)', 'lbl sm');
      A.el('rect', { x: 270, y: 300, width: 12, height: 12, rx: 3, fill: 'var(--c4)' }, svg); A.text(svg, 288, 310, 'real case, recorded', 'lbl sm');
      out.set({ year: hist.length - 1, 'share to A': `${Math.round(s * 100)}%` });
    }
    reset();
    for (let i = 0; i < 3; i++) hist.push(next(hist[hist.length - 1]));
    render();
  });

  // ---------- 14.2 Re-identification ----------
  A.viz('c14-reid', (fig) => {
    const W = 900, H = 340, N = 600, COLS = 40, SP = 21;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const r = rng(42);
    const FIELDS = [
      { key: 'zip', label: 'Postcode', gen: () => Math.floor(r() * 12) },
      { key: 'gender', label: 'Gender', gen: () => (r() < 0.5 ? 0 : 1) },
      { key: 'year', label: 'Birth year', gen: () => 1945 + Math.floor(r() * 60) },
      { key: 'month', label: 'Birth month', gen: () => Math.floor(r() * 12) },
      { key: 'job', label: 'Job title', gen: () => Math.floor(r() ** 2 * 25) },
    ];
    const people = Array.from({ length: N }, () => Object.fromEntries(FIELDS.map((f) => [f.key, f.gen()])));
    const on = new Set(['zip', 'gender', 'year']);
    A.h('span', { class: 'slider', text: 'fields kept:' }, bar);
    const btns = FIELDS.map((f) => A.button(bar, f.label, () => { on.has(f.key) ? on.delete(f.key) : on.add(f.key); render(); }));
    const out = A.readout(bar);
    let prev = new Map();

    function render() {
      btns.forEach((b, i) => { const v = on.has(FIELDS[i].key); b.classList.toggle('primary', v); b.setAttribute('aria-pressed', v); });
      const key = (p) => [...on].sort().map((k) => p[k]).join('|');
      const size = new Map();
      people.forEach((p) => size.set(key(p), (size.get(key(p)) || 0) + 1));
      A.clear(svg);
      let uniq = 0, small = 0;
      const now = new Map();
      people.forEach((p, i) => {
        const n = on.size ? size.get(key(p)) : N;
        const cls = n === 1 ? 'u' : n <= 5 ? 's' : 'c';
        if (cls === 'u') uniq++; else if (cls === 's') small++;
        now.set(i, cls);
        A.el('circle', { cx: 30 + (i % COLS) * SP, cy: 22 + Math.floor(i / COLS) * SP, r: 7, fill: cls === 'u' ? 'var(--c4)' : cls === 's' ? 'var(--c3)' : 'var(--line2)', class: prev.size && prev.get(i) !== cls ? 'pop' : '' }, svg);
      });
      prev = now;
      A.text(svg, 30, 336, on.size ? `Linking on: ${[...on].map((k) => FIELDS.find((f) => f.key === k).label).join(' + ')}` : 'No fields kept: nothing to link on.', 'lbl sm');
      out.set({ unique: `${Math.round((uniq / N) * 100)}%`, 'in tiny groups': `${Math.round((small / N) * 100)}%` });
    }
    render();
  });

  // ---------- 14.3 Retention and minimisation ----------
  A.viz('c14-retention', (fig) => {
    const W = 900, H = 320, RATE = 30, DAYS = 365;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Play the year', () => play(), true);
    A.button(bar, 'Breach now!', () => breach());
    const ret = A.seg(bar, [{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 9999, label: 'Forever' }], 90, () => render());
    const fields = A.seg(bar, [{ value: 9, label: 'Collect 9 fields' }, { value: 3, label: 'Only 3 needed' }], 9, () => render());
    const out = A.readout(bar);
    let day = DAYS, hit = 300, runId = 0;
    const held = (d, R) => Math.min(d, R) * RATE;
    const X = (d) => 70 + (d / DAYS) * 800, Y = (n) => 250 - (n / (DAYS * RATE)) * 200;

    async function play() {
      const id = ++runId; hit = null;
      for (day = 0; day <= DAYS; day += 5) { render(); await A.sleep(45); if (id !== runId) return; }
      day = DAYS; render();
    }
    function breach() { runId++; if (day === 0) day = 200; hit = day; render(); }
    function render() {
      A.clear(svg);
      const R = ret.value;
      A.text(svg, 70, 24, 'RECORDS HELD');
      [0, 0.5, 1].forEach((f) => { A.el('line', { x1: 70, x2: 870, y1: Y(f * DAYS * RATE), y2: Y(f * DAYS * RATE), stroke: 'var(--line)' }, svg); A.text(svg, 62, Y(f * DAYS * RATE) + 4, Math.round(f * DAYS * RATE).toLocaleString(), 'lbl sm end'); });
      for (let m = 0; m <= 12; m += 3) A.text(svg, X((m / 12) * DAYS), 270, m ? `month ${m}` : 'start', 'lbl sm mid');
      A.el('line', { x1: X(0), y1: Y(0), x2: X(DAYS), y2: Y(DAYS * RATE), stroke: 'var(--muted)', 'stroke-dasharray': '5 5' }, svg);
      A.text(svg, X(DAYS) - 6, Y(DAYS * RATE) - 10, 'kept forever', 'lbl sm end');
      const pts = [];
      for (let d = 0; d <= day; d += 1) pts.push(`${X(d)},${Y(held(d, R))}`);
      A.el('path', { d: `M${X(0)},${Y(0)} L${pts.join(' L')} L${X(day)},${Y(0)} Z`, fill: 'var(--accent)', 'fill-opacity': '.18', stroke: 'none' }, svg);
      A.el('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 }, svg);
      A.el('line', { x1: X(day), x2: X(day), y1: 40, y2: 250, stroke: 'var(--line2)' }, svg);
      const stats = { day, 'records held': held(day, R).toLocaleString() };
      if (hit != null) {
        const n = held(hit, R), all = held(hit, 9999);
        const g = A.el('g', { class: 'flash' }, svg);
        A.el('line', { x1: X(hit), x2: X(hit), y1: 40, y2: 250, stroke: 'var(--c4)', 'stroke-width': 2 }, g);
        A.el('circle', { cx: X(hit), cy: Y(n), r: 6, fill: 'var(--c4)' }, g);
        const left = X(hit) > 600, bx = left ? X(hit) - 284 : X(hit) + 10;
        A.el('rect', { x: bx, y: 42, width: 274, height: 66, rx: 8, class: 'box' }, g);
        A.text(g, X(hit) + (left ? -10 : 10) + (left ? -10 : 10), 60, `BREACH · day ${hit}`, 'lbl ' + (left ? 'end' : ''), { fill: 'var(--c4)' });
        A.text(g, X(hit) + (left ? -20 : 20), 78, `${(n * fields.value).toLocaleString()} data points exposed`, 'lbl ink ' + (left ? 'end' : ''));
        A.text(g, X(hit) + (left ? -20 : 20), 96, `vs ${(all * 9).toLocaleString()} keeping everything forever`, 'lbl sm ' + (left ? 'end' : ''));
        stats.exposed = (n * fields.value).toLocaleString();
      }
      A.text(svg, 70, 300, `Policy: delete after ${R > 999 ? 'never' : R + ' days'}, ${fields.value} fields per record.`, 'lbl', { fill: 'var(--c3)' });
      out.set(stats);
    }
    render();
  });
})();
