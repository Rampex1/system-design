// Chapter 1 — Trade-offs in Data Systems Architecture
(() => {
  const A = Atlas;

  // ---------- 1.1 OLTP vs OLAP access patterns ----------
  A.viz('c1-access', (fig) => {
    const W = 900, H = 350, ROWS = 12, COLS = ['id', 'user', 'item', 'qty', 'price', 'status', 'created', 'region', 'channel', 'score'];
    const gx = 40, gy = 44, cw = 82, chh = 20;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'oltp', label: 'Operational (OLTP)' }, { value: 'olap', label: 'Analytical (OLAP)' }], 'oltp', () => { q = 0; sweep = 0; });
    const out = A.readout(bar);
    let q = 0, sweep = 0;

    A.text(svg, gx, 22, 'TABLE · orders   (each row stands for ~100k rows)');
    COLS.forEach((c, j) => A.text(svg, gx + j * cw + 6, gy - 6, c, 'lbl sm'));
    const cells = [];
    for (let r = 0; r < ROWS; r++) {
      cells.push(COLS.map((_, j) => A.el('rect', { x: gx + j * cw, y: gy + r * chh, width: cw - 4, height: chh - 4, rx: 3, fill: 'var(--surface2)', stroke: 'var(--line)' }, svg)));
      A.text(svg, gx + 6, gy + r * chh + 12, String(1041 + r), 'lbl sm');
    }
    const qText = A.text(svg, gx, 320, '', 'lbl ink');
    const note = A.text(svg, gx, 340, '', 'lbl sm');

    const paint = (r, j, c) => { cells[r][j].style.fill = c; cells[r][j].style.fillOpacity = c === 'var(--surface2)' ? 1 : 0.7; };
    function tick() {
      for (let r = 0; r < ROWS; r++) for (let j = 0; j < COLS.length; j++) paint(r, j, 'var(--surface2)');
      if (mode.value === 'oltp') {
        const r = Math.floor(Math.random() * ROWS), write = Math.random() < 0.4;
        COLS.forEach((_, j) => paint(r, j, write ? 'var(--c3)' : 'var(--c2)'));
        qText.textContent = write ? `UPDATE orders SET status = 'shipped' WHERE id = ${1041 + r}` : `SELECT * FROM orders WHERE id = ${1041 + r}`;
        note.textContent = 'Many tiny queries, each touching one row by key. A user is waiting on every one.';
        q++;
        out.set({ queries: q, 'rows / query': '1', 'columns / query': 'all 10' });
      } else {
        sweep = Math.min(ROWS, sweep + 1);
        for (let r = 0; r < sweep; r++) [3, 4, 7].forEach((j) => paint(r, j, 'var(--c2)'));
        qText.textContent = 'SELECT region, SUM(qty * price) FROM orders GROUP BY region';
        note.textContent = 'One huge scan over every row, using only 3 of the 10 columns. Throughput is what matters.';
        if (sweep === ROWS) { q++; sweep = 0; }
        out.set({ queries: q, 'rows / query': '≈1.2M (all)', 'columns / query': '3 of 10' });
      }
    }
    tick();
    setInterval(() => A.onscreen(fig) && tick(), 420);
  });

  // ---------- 1.2 ETL / ELT pipeline ----------
  A.viz('c1-etl', (fig) => {
    const W = 900, H = 350;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const runBtn = A.button(bar, 'Run the load', () => run(), true);
    A.button(bar, 'Advance clock +6h', () => { age += 6; render(); });
    const mode = A.seg(bar, ['ETL', 'ELT'], 'ETL', () => render());
    const out = A.readout(bar);
    const SRC = [{ name: 'orders DB', sub: 'Postgres · OLTP', y: 40 }, { name: 'accounts DB', sub: 'MySQL · OLTP', y: 140 }, { name: 'click events', sub: 'log files', y: 240 }];
    const STAGE_X = [250, 405, 560], WH = { x: 725, y: 60, w: 160, h: 200 };
    let rows = 1200, age = 9, busy = false, layer, pkLayer;

    function render() {
      A.clear(svg);
      const steps = mode.value === 'ETL' ? ['Extract', 'Transform', 'Load'] : ['Extract', 'Load', 'Transform'];
      const subs = mode.value === 'ETL' ? ['pull changes', 'clean + join', 'bulk insert'] : ['pull changes', 'raw, as-is', 'SQL in warehouse'];
      SRC.forEach((s, i) => {
        A.el('path', { d: `M170 ${s.y + 28} C 220 ${s.y + 28}, 220 168, ${STAGE_X[0]} 168`, class: 'wire' }, svg);
        A.el('rect', { x: 20, y: s.y, width: 150, height: 56, rx: 10, class: 'box' }, svg);
        A.el('rect', { x: 20, y: s.y + 14, width: 3, height: 28, rx: 1.5, fill: A.color([0, 2, 3][i]) }, svg);
        A.text(svg, 34, s.y + 25, s.name, 'lbl ink');
        A.text(svg, 34, s.y + 42, s.sub, 'lbl sm');
      });
      steps.forEach((st, i) => {
        if (i) A.el('line', { x1: STAGE_X[i - 1] + 120, x2: STAGE_X[i], y1: 168, y2: 168, class: 'wire' }, svg);
        const inWh = mode.value === 'ELT' && st === 'Transform';
        A.el('rect', { x: STAGE_X[i], y: 140, width: 120, height: 56, rx: 10, class: inWh ? 'box soft' : 'box', stroke: inWh ? 'var(--c5)' : null, 'stroke-dasharray': inWh ? '4 4' : null }, svg);
        A.text(svg, STAGE_X[i] + 60, 164, st, 'lbl ink mid');
        A.text(svg, STAGE_X[i] + 60, 181, subs[i], 'lbl sm mid');
      });
      A.el('line', { x1: STAGE_X[2] + 120, x2: WH.x, y1: 168, y2: 168, class: 'wire' }, svg);
      A.el('rect', { x: WH.x, y: WH.y, width: WH.w, height: WH.h, rx: 12, class: 'box', stroke: 'var(--c5)' }, svg);
      A.text(svg, WH.x + 14, WH.y + 24, 'warehouse', 'lbl ink');
      A.text(svg, WH.x + 14, WH.y + 40, 'columnar · read-only', 'lbl sm');
      for (let i = 0; i < 6; i++) A.el('rect', { x: WH.x + 14, y: WH.y + 56 + i * 18, width: Math.min(112, 30 + ((rows / 200 + i * 13) % 82)), height: 10, rx: 3, fill: 'var(--c5)', 'fill-opacity': '.35' }, svg);
      const stale = age >= 24 ? 'var(--c4)' : age >= 12 ? 'var(--c3)' : 'var(--c2)';
      A.text(svg, WH.x + 14, WH.y + WH.h - 16, `as of ${age}h ago`, 'lbl', { fill: stale });
      A.text(svg, WH.x + WH.w / 2, WH.y + WH.h + 22, '↑ dashboards, analysts', 'lbl sm mid');
      A.text(svg, 20, 340, mode.value === 'ETL' ? 'ETL: shape the data before it lands. The warehouse only ever sees clean tables.' : 'ELT: land raw data first, then transform it with the warehouse’s own engine.', 'lbl', { fill: 'var(--c3)' });
      pkLayer = A.el('g', {}, svg);
      out.set({ 'rows in warehouse': rows.toLocaleString(), freshness: `${age}h old` });
    }
    async function run() {
      if (busy) return;
      busy = true; runBtn.disabled = true;
      const pts = [];
      SRC.forEach((s, i) => { for (let k = 0; k < 3; k++) pts.push(A.el('circle', { r: 6, class: 'mv', fill: A.color([0, 2, 3][i]), style: { transform: `translate(${170}px, ${s.y + 16 + k * 12}px)` } }, pkLayer)); });
      await A.sleep(40);
      const hop = async (x, recolorAt) => {
        pts.forEach((p, i) => { A.move(p, x + 20 + (i % 3) * 30 + Math.floor(i / 3) * 4, 156 + Math.floor(i / 3) * 8); if (recolorAt) p.style.fill = 'var(--c5)'; });
        await A.sleep(650);
      };
      const steps = mode.value === 'ETL' ? ['E', 'T', 'L'] : ['E', 'L', 'T'];
      for (let i = 0; i < 3; i++) await hop(STAGE_X[i], steps[i] === 'T');
      pts.forEach((p, i) => A.move(p, WH.x + 30 + (i % 4) * 26, WH.y + 70 + Math.floor(i / 4) * 30));
      await A.sleep(650);
      rows += 9 * 1000 + Math.floor(Math.random() * 400); age = 0;
      busy = false; runBtn.disabled = false;
      render();
    }
    render();
  });

  // ---------- 1.3 Systems of record vs derived data ----------
  A.viz('c1-derived', (fig) => {
    const W = 900, H = 330;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Update a price', () => update(), true);
    A.button(bar, 'Corrupt the cache', () => { derived[0] = { ...derived[0], v: 'Oak Board · $3', bad: true }; flash = 0; render(); });
    A.button(bar, 'Rebuild all from source', () => rebuild());
    const out = A.readout(bar);
    const products = [{ name: 'Blue Kettle', price: 24 }, { name: 'Steel Pan', price: 18 }, { name: 'Clay Mug', price: 9 }, { name: 'Oak Board', price: 31 }];
    const VIEWS = [
      { name: 'cache', sub: 'cheapest item', f: () => { const p = [...products].sort((a, b) => a.price - b.price)[0]; return `${p.name} · $${p.price}`; } },
      { name: 'analytics table', sub: 'average price', f: () => `$${(products.reduce((s, p) => s + p.price, 0) / products.length).toFixed(2)}` },
      { name: 'search index', sub: 'facet: under $20', f: () => products.filter((p) => p.price < 20).map((p) => p.name).join(', ') || '(none)' },
    ];
    let derived = VIEWS.map((v) => ({ v: v.f(), bad: false })), active = -1, flash = -1, srcFlash = -1, busy = false, propagations = 0;
    const VY = (i) => 30 + i * 96;

    function render() {
      A.clear(svg);
      A.text(svg, 20, 18, 'SYSTEM OF RECORD');
      A.text(svg, 560, 18, 'DERIVED DATA');
      A.el('rect', { x: 20, y: 30, width: 300, height: 34 + products.length * 36, rx: 12, class: 'box', stroke: 'var(--c1)' }, svg);
      A.text(svg, 36, 54, 'products', 'lbl ink');
      A.text(svg, 300, 54, 'price', 'lbl sm end');
      products.forEach((p, i) => {
        const g = A.el('g', { class: srcFlash === i ? 'flash' : '' }, svg);
        A.el('rect', { x: 32, y: 66 + i * 36, width: 276, height: 30, rx: 6, class: 'box soft', stroke: srcFlash === i ? 'var(--c3)' : null }, g);
        A.text(g, 44, 86 + i * 36, p.name, 'lbl ink');
        A.text(g, 296, 86 + i * 36, `$${p.price}`, 'lbl ink end');
      });
      VIEWS.forEach((v, i) => {
        A.el('path', { d: `M320 140 C 440 140, 440 ${VY(i) + 36}, 560 ${VY(i) + 36}`, class: 'wire' + (active === i ? ' flow' : ''), stroke: active === i ? 'var(--c3)' : null, 'stroke-width': active === i ? 2 : 1.5 }, svg);
        const d = derived[i], stale = d.bad || d.v !== v.f();
        const g = A.el('g', { class: flash === i ? 'pop' : '' }, svg);
        A.el('rect', { x: 560, y: VY(i), width: 320, height: 72, rx: 12, class: 'box', stroke: stale ? 'var(--c4)' : 'var(--c5)', 'stroke-width': stale ? 2 : 1 }, g);
        A.text(g, 576, VY(i) + 24, v.name, 'lbl ink');
        A.text(g, 864, VY(i) + 24, v.sub, 'lbl sm end');
        A.text(g, 576, VY(i) + 52, d.v.length > 38 ? d.v.slice(0, 37) + '…' : d.v, 'lbl', { fill: stale ? 'var(--c4)' : 'var(--ink)' });
      });
      const bad = VIEWS.filter((v, i) => derived[i].bad || derived[i].v !== v.f()).length;
      out.set({ propagations, 'views out of sync': bad });
    }
    async function update() {
      if (busy) return;
      busy = true;
      const i = Math.floor(Math.random() * products.length);
      products[i].price = Math.max(5, products[i].price + A.pick([-11, -7, -4, 5, 8, 12]));
      srcFlash = i; flash = -1; render();
      await A.sleep(500);
      for (let v = 0; v < VIEWS.length; v++) {
        active = v; srcFlash = -1; render();
        await A.sleep(550);
        derived[v] = { v: VIEWS[v].f(), bad: false }; flash = v; active = -1; render();
      }
      propagations++; busy = false; render();
    }
    async function rebuild() {
      if (busy) return;
      busy = true;
      for (let v = 0; v < VIEWS.length; v++) { active = v; render(); await A.sleep(300); derived[v] = { v: VIEWS[v].f(), bad: false }; flash = v; }
      active = -1; busy = false; render();
    }
    render();
  });

  // ---------- 1.4 Scale up vs scale out ----------
  A.viz('c1-scale', (fig) => {
    const W = 900, H = 340, X0 = 70, X1 = 870, Y0 = 290, Y1 = 30, XMAX = 100, YMAX = 2200, BIG = 64;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const load = A.slider(bar, { label: 'workload', min: 1, max: 100, value: 30, fmt: (v) => v + ' units', oninput: () => render() });
    const ops = A.seg(bar, [{ value: false, label: 'Hardware only' }, { value: true, label: '+ ops overhead' }], false, () => render());
    const out = A.readout(bar);
    const single = (x) => 40 + 0.9 * Math.pow(x, 1.8);
    const nodes = (x) => Math.max(3, Math.ceil(x / 8)); // 3-node minimum for fault tolerance
    const cluster = (x) => nodes(x) * 110 + (ops.value ? 420 : 80);
    const sx = (x) => X0 + (x / XMAX) * (X1 - X0), sy = (y) => Y0 - (Math.min(y, YMAX) / YMAX) * (Y0 - Y1);

    function render() {
      A.clear(svg);
      for (let y = 0; y <= YMAX; y += 500) {
        A.el('line', { x1: X0, x2: X1, y1: sy(y), y2: sy(y), stroke: 'var(--line)' }, svg);
        A.text(svg, X0 - 10, sy(y) + 4, `$${y}`, 'lbl sm end');
      }
      A.text(svg, X1, Y0 + 30, 'capacity needed →', 'lbl sm end');
      A.text(svg, X0, Y1 - 12, 'cost / month (illustrative)', 'lbl sm');
      A.el('rect', { x: sx(BIG), y: Y1, width: X1 - sx(BIG), height: Y0 - Y1, fill: 'var(--c4)', 'fill-opacity': '.06' }, svg);
      A.el('line', { x1: sx(BIG), x2: sx(BIG), y1: Y1, y2: Y0, class: 'zone', stroke: 'var(--c4)' }, svg);
      A.text(svg, sx(BIG) + 8, Y1 + 14, 'beyond the biggest machine', 'lbl sm', { fill: 'var(--c4)' });
      let d1 = '', d2 = '';
      for (let x = 1; x <= XMAX; x += 0.5) {
        if (x <= BIG) d1 += (d1 ? 'L' : 'M') + sx(x) + ' ' + sy(single(x));
        d2 += (d2 ? 'L' : 'M') + sx(x) + ' ' + sy(cluster(x));
      }
      A.el('path', { d: d1, class: 'wire', stroke: 'var(--c1)', 'stroke-width': 2.5 }, svg);
      A.el('path', { d: d2, class: 'wire', stroke: 'var(--c2)', 'stroke-width': 2.5 }, svg);
      A.text(svg, sx(54) - 10, sy(single(54)), 'one bigger machine', 'lbl end', { fill: 'var(--c1)' });
      A.text(svg, sx(84), sy(cluster(84)) + 26, 'cluster of small nodes', 'lbl mid', { fill: 'var(--c2)' });
      const x = load.value;
      A.el('line', { x1: sx(x), x2: sx(x), y1: Y1, y2: Y0, stroke: 'var(--ink2)', 'stroke-dasharray': '2 4' }, svg);
      if (x <= BIG) A.el('circle', { cx: sx(x), cy: sy(single(x)), r: 6, fill: 'var(--c1)', class: 'pop' }, svg);
      A.el('circle', { cx: sx(x), cy: sy(cluster(x)), r: 6, fill: 'var(--c2)', class: 'pop' }, svg);
      const s = x <= BIG ? single(x) : Infinity, c = cluster(x);
      const best = s < c ? 'single node' : 'cluster';
      out.set({ 'one machine': isFinite(s) ? `$${Math.round(s)}` : 'impossible', cluster: `$${Math.round(c)} (${nodes(x)} nodes)`, cheaper: best });
    }
    render();
  });
})();
