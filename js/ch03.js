// Chapter 3 — Data Models and Query Languages
(() => {
  const A = Atlas;

  // Draw a small table; hl = set of highlighted row indexes. Returns row geometry.
  function table(svg, x, y, title, cols, rows, widths, opts = {}) {
    const W = widths.reduce((s, w) => s + w, 0), RH = 30;
    A.el('rect', { x, y, width: W, height: 34 + rows.length * RH + 8, rx: 10, class: 'box', stroke: opts.stroke || null }, svg);
    A.text(svg, x + 12, y + 20, title, 'lbl ink');
    let cx = x;
    cols.forEach((c, j) => { A.text(svg, cx + 12, y + 36, c, 'lbl sm'); cx += widths[j]; });
    return rows.map((r, i) => {
      const ry = y + 42 + i * RH, hl = opts.hl?.has(i), bad = opts.bad?.has(i);
      const g = A.el('g', { class: hl ? 'flash' : '' }, svg);
      A.el('rect', { x: x + 6, y: ry, width: W - 12, height: RH - 4, rx: 6, fill: bad ? 'var(--c4)' : hl ? 'var(--c3)' : 'var(--surface2)', 'fill-opacity': bad || hl ? '.22' : '1' }, g);
      let cx2 = x;
      r.forEach((v, j) => { A.text(g, cx2 + 12, ry + 18, String(v), 'lbl ink'); cx2 += widths[j]; });
      return { x, y: ry + (RH - 4) / 2, w: W };
    });
  }

  // ---------- 3.1 One dataset, three shapes ----------
  A.viz('c3-shapes', (fig) => {
    const W = 900, H = 300;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const model = A.seg(bar, ['Relational', 'Document', 'Graph'], 'Relational', () => render());
    const qBtn = A.button(bar, 'Ask: who reviewed Dune?', () => { q = !q; qBtn.textContent = q ? 'Clear query' : 'Ask: who reviewed Dune?'; render(); }, true);
    const out = A.readout(bar);
    let q = false;
    const REVIEWS = [[1, 1, 5], [1, 2, 3], [2, 1, 4]];

    function render() {
      A.clear(svg);
      const m = model.value;
      if (m === 'Relational') {
        const mem = table(svg, 30, 40, 'members', ['id', 'name'], [[1, 'Ana'], [2, 'Ben']], [50, 110], { hl: q ? new Set([0, 1]) : null });
        const rev = table(svg, 330, 40, 'reviews', ['member_id', 'book_id', 'stars'], REVIEWS, [90, 80, 70], { hl: q ? new Set([0, 2]) : null });
        const bk = table(svg, 680, 40, 'books', ['id', 'title'], [[1, 'Dune'], [2, 'Emma']], [50, 140], { hl: q ? new Set([0]) : null });
        REVIEWS.forEach(([mi, bi], i) => {
          const on = q && bi === 1;
          A.el('path', { d: `M${rev[i].x} ${rev[i].y} C 260 ${rev[i].y}, 260 ${mem[mi - 1].y}, ${mem[mi - 1].x + mem[mi - 1].w} ${mem[mi - 1].y}`, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null }, svg);
          A.el('path', { d: `M${rev[i].x + rev[i].w} ${rev[i].y} C 625 ${rev[i].y}, 625 ${bk[bi - 1].y}, ${bk[bi - 1].x} ${bk[bi - 1].y}`, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null }, svg);
        });
        A.text(svg, 30, 250, 'Each fact is stored once. Relationships are foreign keys and joins rebuild them at query time.', 'lbl');
        out.set({ work: q ? 'index lookup on book_id + 2 joins' : '—', 'good at': 'many-to-many, ad-hoc queries' });
      } else if (m === 'Document') {
        const docs = [
          ['{ "name": "Ana",', '  "reviews": [', '    { "book": "Dune", "stars": 5 },', '    { "book": "Emma", "stars": 3 }', '  ] }'],
          ['{ "name": "Ben",', '  "reviews": [', '    { "book": "Dune", "stars": 4 }', '  ] }'],
        ];
        docs.forEach((lines, d) => {
          const x = 30 + d * 440;
          A.el('rect', { x, y: 40, width: 400, height: 40 + lines.length * 24, rx: 12, class: 'box', stroke: q ? 'var(--c3)' : null }, svg);
          A.text(svg, x + 16, 62, `members/${d + 1}`, 'lbl sm');
          lines.forEach((ln, i) => {
            const dune = ln.includes('Dune');
            if (dune) A.el('rect', { x: x + 10, y: 70 + i * 24, width: 380, height: 21, rx: 5, fill: q ? 'var(--c3)' : 'var(--c5)', 'fill-opacity': q ? '.25' : '.1', class: q ? 'flash' : '' }, svg);
            A.text(svg, x + 18, 85 + i * 24, ln, 'lbl ink');
          });
        });
        A.text(svg, 30, 250, 'Each member is one self-contained document: one read loads everything about Ana.', 'lbl');
        A.text(svg, 30, 270, '“Dune” is copied into every review. Answering this query means scanning every document.', 'lbl', { fill: 'var(--c5)' });
        out.set({ work: q ? 'scan all documents' : '—', 'good at': 'loading one whole record' });
      } else {
        const N = { Ana: [170, 80, 'var(--c1)'], Ben: [170, 220, 'var(--c1)'], Dune: [690, 80, 'var(--c5)'], Emma: [690, 220, 'var(--c5)'] };
        const E = [['Ana', 'Dune', 5], ['Ana', 'Emma', 3], ['Ben', 'Dune', 4]];
        E.forEach(([a, b, s]) => {
          const on = q && b === 'Dune';
          const [x1, y1] = N[a], [x2, y2] = N[b];
          A.el('line', { x1: x1 + 50, y1, x2: x2 - 50, y2, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null, 'stroke-width': on ? 2.5 : 1.5 }, svg);
          A.el('rect', { x: (x1 + x2) / 2 - 62, y: (y1 + y2) / 2 - 12, width: 124, height: 22, rx: 11, class: 'box soft' }, svg);
          A.text(svg, (x1 + x2) / 2, (y1 + y2) / 2 + 3, `REVIEWED ★${s}`, 'lbl sm mid', on ? { fill: 'var(--c3)' } : {});
        });
        for (const k in N) {
          const [x, y, c] = N[k], on = q && k !== 'Emma';
          const g = A.el('g', { class: on ? 'flash' : '' }, svg);
          A.el('rect', { x: x - 50, y: y - 20, width: 100, height: 40, rx: 20, class: 'box', stroke: on ? 'var(--c3)' : c, 'stroke-width': 2 }, g);
          A.text(g, x, y + 4, k, 'lbl ink mid');
        }
        A.text(svg, 30, 290, 'Edges are stored as data. The query starts at Dune and follows its incoming edges.', 'lbl');
        out.set({ work: q ? 'follow 2 edges from Dune' : '—', 'good at': 'paths, neighbours, recursion' });
      }
    }
    render();
  });

  // ---------- 3.2 Normalization ----------
  A.viz('c3-normalize', (fig) => {
    const W = 900, H = 330;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const renameBtn = A.button(bar, 'Rename team', () => rename(), true);
    A.button(bar, 'Read an employee', () => read());
    A.button(bar, 'Reset', () => reset());
    const layout = A.seg(bar, [{ value: 'de', label: 'Denormalized' }, { value: 'no', label: 'Normalized' }], 'de', () => { reset(); });
    const crash = A.seg(bar, [{ value: false, label: 'No crash' }, { value: true, label: 'Crash midway' }], false);
    const out = A.readout(bar);
    const PEOPLE = [['Ana', 1], ['Ben', 2], ['Chloé', 1], ['Dev', 2], ['Eli', 1], ['Fay', 2]];
    let rowTeam, teams, hl, readRow, writes, msg, busy;

    function reset() { rowTeam = PEOPLE.map(([, t]) => (t === 1 ? 'Data Platform' : 'Payments')); teams = ['Data Platform', 'Payments']; hl = new Set(); readRow = -1; writes = 0; msg = ''; busy = false; render(); }
    function inconsistent() {
      const bad = new Set();
      [1, 2].forEach((t) => { const idx = PEOPLE.map((p, i) => (p[1] === t ? i : -1)).filter((i) => i >= 0); if (new Set(idx.map((i) => rowTeam[i])).size > 1) idx.forEach((i) => bad.add(i)); });
      return bad;
    }
    function render() {
      A.clear(svg);
      const bad = layout.value === 'de' ? inconsistent() : new Set();
      if (layout.value === 'de') {
        table(svg, 30, 20, 'employees', ['name', 'team_name'], PEOPLE.map(([n], i) => [n, rowTeam[i]]), [130, 190], { hl: new Set([...hl, readRow].filter((i) => i >= 0)), bad });
        A.text(svg, 400, 60, 'The team name is copied into every row.', 'lbl ink');
        A.text(svg, 400, 80, 'Reads: one row, no join.', 'lbl');
        A.text(svg, 400, 100, 'Renames: one write per copy.', 'lbl');
      } else {
        const emp = table(svg, 30, 20, 'employees', ['name', 'team_id'], PEOPLE.map(([n, t]) => [n, t]), [130, 90], { hl: new Set([readRow].filter((i) => i >= 0)) });
        const tm = table(svg, 560, 60, 'teams', ['id', 'name'], teams.map((t, i) => [i + 1, t]), [50, 230], { hl });
        PEOPLE.forEach(([, t], i) => {
          const on = readRow === i;
          A.el('path', { d: `M${emp[i].x + emp[i].w} ${emp[i].y} C 440 ${emp[i].y}, 460 ${tm[t - 1].y}, ${tm[t - 1].x} ${tm[t - 1].y}`, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null, 'stroke-opacity': on ? 1 : 0.5 }, svg);
        });
        A.text(svg, 560, 230, 'Each team name is stored once.', 'lbl ink');
        A.text(svg, 560, 250, 'Reads join employees → teams.', 'lbl');
      }
      if (msg) A.text(svg, 30, 316, msg, 'lbl', { fill: bad.size ? 'var(--c4)' : 'var(--c3)' });
      out.set({ 'writes for last rename': writes, 'joins per read': layout.value === 'de' ? 0 : 1, consistent: bad.size ? 'no' : 'yes' });
    }
    async function rename() {
      if (busy) return;
      busy = true; renameBtn.disabled = true; readRow = -1; writes = 0;
      const from = layout.value === 'de' ? rowTeam[0] : teams[0];
      const to = from === 'Data Platform' ? 'Data Infra' : 'Data Platform';
      if (layout.value === 'no') {
        teams[0] = to; writes = 1; hl = new Set([0]); msg = `UPDATE teams SET name = '${to}' WHERE id = 1  → 1 row`;
      } else {
        const targets = PEOPLE.map((p, i) => (p[1] === 1 ? i : -1)).filter((i) => i >= 0);
        for (const i of targets) {
          rowTeam[i] = to; writes++; hl = new Set([i]); msg = `updating copy ${writes} of ${targets.length}…`;
          render(); await A.sleep(450);
          if (crash.value && writes === 1) { msg = `Crashed after 1 of ${targets.length} writes: one team now has two names.`; break; }
        }
        if (!crash.value || writes > 1) msg = `Renamed: ${writes} rows rewritten.`;
      }
      busy = false; renameBtn.disabled = false; render();
      await A.sleep(1200); hl = new Set(); render();
    }
    async function read() {
      readRow = Math.floor(Math.random() * PEOPLE.length);
      msg = layout.value === 'de' ? `SELECT * FROM employees WHERE name = '${PEOPLE[readRow][0]}'` : `SELECT e.name, t.name FROM employees e JOIN teams t ON e.team_id = t.id WHERE …`;
      render();
    }
    reset();
  });

  // ---------- 3.3 Graph traversal ----------
  A.viz('c3-graph', (fig) => {
    const W = 900, H = 390;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const runBtn = A.button(bar, 'Run query', () => run(), true);
    const target = A.seg(bar, ['Europe', 'Asia'], 'Europe', () => { visited = new Set(); render(); });
    const out = A.readout(bar);
    const N = {
      Léa: [90, 40, 'Person'], Sam: [90, 95, 'Person'], Ana: [90, 150, 'Person'], Rui: [90, 205, 'Person'], Ken: [90, 260, 'Person'], Mai: [90, 315, 'Person'],
      Lyon: [320, 40, 'City'], Paris: [320, 122, 'City'], Porto: [320, 205, 'City'], Osaka: [320, 260, 'City'], Hanoi: [320, 315, 'City'],
      France: [550, 80, 'Country'], Portugal: [550, 205, 'Country'], Japan: [550, 260, 'Country'], Vietnam: [550, 315, 'Country'],
      Europe: [780, 140, 'Continent'], Asia: [780, 288, 'Continent'],
    };
    const E = [['Léa', 'Lyon'], ['Sam', 'Paris'], ['Ana', 'Paris'], ['Rui', 'Porto'], ['Ken', 'Osaka'], ['Mai', 'Hanoi'],
      ['Lyon', 'France'], ['Paris', 'France'], ['Porto', 'Portugal'], ['Osaka', 'Japan'], ['Hanoi', 'Vietnam'],
      ['France', 'Europe'], ['Portugal', 'Europe'], ['Japan', 'Asia'], ['Vietnam', 'Asia']];
    const COLOR = { Person: 'var(--c1)', City: 'var(--c2)', Country: 'var(--c3)', Continent: 'var(--c5)' };
    let visited = new Set(), hops = 0, busy = false;

    function render() {
      A.clear(svg);
      [['Person', 90], ['City', 320], ['Country', 550], ['Continent', 780]].forEach(([t, x]) => A.text(svg, x, 14, t.toUpperCase(), 'lbl sm mid', { fill: COLOR[t] }));
      [205, 435, 665].forEach((x, i) => A.text(svg, x, 14, ['LIVES_IN →', 'WITHIN →', 'WITHIN →'][i], 'lbl sm mid'));
      E.forEach(([a, b]) => {
        const [x1, y1] = N[a], [x2, y2] = N[b], on = visited.has(a) && visited.has(b);
        A.el('path', { d: `M${x1 + 48} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2 - 48} ${y2}`, class: 'wire' + (on ? ' flow' : ''), stroke: on ? 'var(--c3)' : null, 'stroke-width': on ? 2 : 1.5 }, svg);
        A.el('circle', { cx: x2 - 48, cy: y2, r: 3, fill: on ? 'var(--c3)' : 'var(--line2)' }, svg);
      });
      for (const k in N) {
        const [x, y, t] = N[k], on = visited.has(k), dim = visited.size && !on;
        const g = A.el('g', { class: on ? 'pop' : dim ? 'fade' : '' }, svg);
        A.el('rect', { x: x - 48, y: y - 15, width: 96, height: 30, rx: 15, class: 'box', stroke: COLOR[t], 'stroke-width': on ? 2.5 : 1, fill: on ? COLOR[t] : null, 'fill-opacity': on ? '.18' : null }, g);
        A.text(g, x, y + 4, k, 'lbl ink mid');
      }
      A.text(svg, 30, 362, `MATCH (p:Person)-[:LIVES_IN]->()-[:WITHIN*0..]->(:Place {name: '${target.value}'})`, 'lbl ink');
      A.text(svg, 30, 382, 'RETURN p.name   — the * means "any number of hops"', 'lbl sm');
      const people = [...visited].filter((k) => N[k][2] === 'Person');
      out.set({ hops, matches: people.length ? people.join(', ') : '—' });
    }
    async function run() {
      if (busy) return;
      busy = true; runBtn.disabled = true;
      visited = new Set([target.value]); hops = 0; render();
      let frontier = [target.value];
      while (frontier.length) {
        await A.sleep(650);
        frontier = E.filter(([a, b]) => frontier.includes(b)).map(([a]) => a);
        if (!frontier.length) break;
        frontier.forEach((k) => visited.add(k)); hops++;
        render();
      }
      busy = false; runBtn.disabled = false; render();
    }
    render();
  });

  // ---------- 3.4 Declarative vs imperative ----------
  A.viz('c3-declarative', (fig) => {
    const W = 900, H = 330;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const runBtn = A.button(bar, 'Run', () => run(), true);
    const style = A.seg(bar, [{ value: 'imp', label: 'Imperative loop' }, { value: 'sql', label: 'Declarative SQL' }], 'imp', () => { examined = new Set(); idxSeen = new Set(); steps = 0; render(); });
    const index = A.seg(bar, [{ value: false, label: 'No index' }, { value: true, label: 'Index on stars' }], false, () => { examined = new Set(); idxSeen = new Set(); steps = 0; render(); });
    const out = A.readout(bar);
    const ROWS = [['Ana', 5], ['Ben', 2], ['Cy', 4], ['Dot', 1], ['Eve', 3], ['Fin', 5], ['Gus', 2], ['Hal', 4], ['Ivy', 3], ['Jo', 1], ['Kai', 5], ['Lu', 2]];
    const IDX = ROWS.map((r, i) => i).sort((a, b) => ROWS[b][1] - ROWS[a][1]);
    let examined = new Set(), idxSeen = new Set(), steps = 0, busy = false;
    const plan = () => (style.value === 'imp' ? 'You wrote the plan: rows 0 → 11, one at a time.' : index.value ? 'Index Range Scan on idx_stars (stars >= 4)' : 'Parallel Seq Scan, 3 workers, Filter: stars >= 4');

    function render() {
      A.clear(svg);
      A.el('rect', { x: 20, y: 16, width: 420, height: 112, rx: 12, class: 'box' }, svg);
      const code = style.value === 'imp'
        ? ['const out = [];', 'for (let i = 0; i < reviews.length; i++) {', '  if (reviews[i].stars >= 4) out.push(reviews[i].name);', '}']
        : ['SELECT name', 'FROM reviews', 'WHERE stars >= 4;'];
      A.text(svg, 36, 38, style.value === 'imp' ? 'JavaScript · how' : 'SQL · what', 'lbl sm');
      code.forEach((ln, i) => A.text(svg, 36, 62 + i * 18, ln, 'lbl ink', { 'font-size': 11.5 }));
      A.el('rect', { x: 460, y: 16, width: 420, height: 112, rx: 12, class: 'box soft' }, svg);
      A.text(svg, 476, 38, 'EXECUTION PLAN', 'lbl sm');
      A.text(svg, 476, 66, plan(), 'lbl', { fill: 'var(--accent)' });
      A.text(svg, 476, 92, style.value === 'imp' ? 'Adding an index changes nothing: the loop ignores it.' : 'Chosen by the query optimizer. The SQL text never changed.', 'lbl sm');
      A.text(svg, 20, 158, 'TABLE · reviews', 'lbl');
      ROWS.forEach(([n, s], i) => {
        const x = 20 + i * 72, y = 168, ex = examined.has(i), hit = ex && s >= 4;
        const g = A.el('g', { class: ex ? 'pop' : '' }, svg);
        A.el('rect', { x, y, width: 64, height: 46, rx: 8, class: 'box soft', stroke: ex ? (hit ? 'var(--c2)' : 'var(--ink2)') : null, 'stroke-width': ex ? 2 : 1, fill: hit ? 'var(--c2)' : null, 'fill-opacity': hit ? '.2' : null }, g);
        A.text(g, x + 32, y + 20, n, 'lbl ink mid');
        A.text(g, x + 32, y + 36, '★'.repeat(s), 'lbl sm mid', { fill: 'var(--c3)' });
      });
      if (style.value === 'sql' && index.value) {
        A.text(svg, 20, 252, 'INDEX · idx_stars (sorted)', 'lbl');
        IDX.forEach((ri, j) => {
          const x = 20 + j * 72, y = 262, seen = idxSeen.has(j);
          if (seen) A.el('line', { x1: x + 32, y1: y, x2: 20 + ri * 72 + 32, y2: 214, class: 'wire flow', stroke: 'var(--c2)' }, svg);
          A.el('rect', { x, y, width: 64, height: 30, rx: 7, class: 'box', stroke: seen ? 'var(--c2)' : null }, svg);
          A.text(svg, x + 32, y + 19, `★${ROWS[ri][1]} → ${ri}`, 'lbl sm mid');
        });
      }
      const matches = [...examined].filter((i) => ROWS[i][1] >= 4).length;
      out.set({ 'rows examined': examined.size, 'time steps': steps, matches });
    }
    async function run() {
      if (busy) return;
      busy = true; runBtn.disabled = true; examined = new Set(); idxSeen = new Set(); steps = 0; render();
      if (style.value === 'imp') {
        for (let i = 0; i < ROWS.length; i++) { examined.add(i); steps++; render(); await A.sleep(160); }
      } else if (!index.value) {
        for (let k = 0; k < 4; k++) { [k, k + 4, k + 8].forEach((i) => examined.add(i)); steps++; render(); await A.sleep(300); }
      } else {
        for (let j = 0; j < IDX.length && ROWS[IDX[j]][1] >= 4; j++) { idxSeen.add(j); examined.add(IDX[j]); steps++; render(); await A.sleep(260); }
      }
      busy = false; runBtn.disabled = false; render();
    }
    render();
  });
})();
