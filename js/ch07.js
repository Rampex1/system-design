// Chapter 7 — Sharding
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
  // FNV-1a, 32-bit: a stable stand-in for a real hash function.
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  const unit = (s) => hash(s) / 2 ** 32;

  // ---------- 7.1 Key range vs hash, with skewed workloads ----------
  A.viz('c7-skew', (fig) => {
    const W = 900, H = 360, SH = 4, X0 = 110, X1 = 860;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const strat = A.seg(bar, [{ value: 'range', label: 'Key range' }, { value: 'hash', label: 'Hash of key' }], 'range', () => run());
    const load = A.seg(bar, [{ value: 'uniform', label: 'Random user ids' }, { value: 'time', label: 'Timestamps' }, { value: 'hot', label: 'Celebrity key' }], 'time', () => run());
    A.button(bar, 'Replay', () => run(), true);
    const out = A.readout(bar);
    let counts, dots, t, timer;

    function gen(i) {
      if (load.value === 'time') return { key: `2026-12-17T09:${String(10 + (i >> 4)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`, pos: 0.76 + 0.23 * (i / 200) };
      if (load.value === 'hot' && Math.random() < 0.7) return { key: 'user:4242', pos: 0.4242 };
      const n = Math.floor(Math.random() * 10000);
      return { key: `user:${n}`, pos: n / 10000 };
    }
    function add() {
      const k = gen(t++), p = strat.value === 'range' ? k.pos : unit(k.key + '#');
      const s = Math.min(SH - 1, Math.floor(p * SH));
      counts[s]++;
      dots.push({ p, s, key: k.key });
      if (dots.length > 80) dots.shift();
    }
    function run(instant) {
      clearInterval(timer);
      counts = Array(SH).fill(0); dots = []; t = 0;
      if (instant) { while (t < 200) add(); render(); return; }
      timer = setInterval(() => { for (let i = 0; i < 4; i++) add(); render(); if (t >= 200) clearInterval(timer); }, 30);
    }
    function render() {
      A.clear(svg);
      A.text(svg, 20, 22, strat.value === 'range' ? 'KEY SPACE · sorted, split into 4 contiguous ranges' : 'HASH SPACE · hash(key) split into 4 equal ranges');
      for (let s = 0; s < SH; s++) {
        const x = X0 + (s * (X1 - X0)) / SH, w = (X1 - X0) / SH;
        A.el('rect', { x: x + 2, y: 40, width: w - 4, height: 50, rx: 8, fill: A.color(s), 'fill-opacity': '.08', stroke: A.color(s), 'stroke-opacity': '.4' }, svg);
        const lbl = strat.value === 'hash' ? `hash ${s * 25}% … ${(s + 1) * 25}%`
          : load.value === 'time' ? ['… 2026-03', '2026-03 … 2026-06', '2026-06 … 2026-09', '2026-09 … now'][s]
          : `user:${s * 2500} … user:${s * 2500 + 2499}`;
        A.text(svg, x + w / 2, 108, lbl, 'lbl sm mid');
      }
      A.text(svg, 20, 70, 'writes', 'lbl ink');
      dots.forEach((d, i) => A.el('circle', { cx: X0 + d.p * (X1 - X0), cy: 50 + ((i * 37) % 30), r: 3.5, fill: A.color(d.s), opacity: 0.25 + (0.75 * i) / dots.length }, svg));
      const total = counts.reduce((a, b) => a + b, 0) || 1, max = Math.max(...counts, 1), fair = total / SH;
      A.text(svg, 20, 150, 'WRITES PER SHARD');
      counts.forEach((c, s) => {
        const y = 166 + s * 40, w = (c / Math.max(max, fair * 1.5)) * 640, hot = c > fair * 1.6;
        A.text(svg, 20, y + 20, `shard ${s + 1}`, 'lbl ink');
        A.el('rect', { x: X0, y, width: Math.max(2, w), height: 28, rx: 6, fill: A.color(s), 'fill-opacity': hot ? '.85' : '.5' }, svg);
        A.text(svg, X0 + w + 10, y + 19, `${c}${hot ? '  🔥 hot spot' : ''}`, 'lbl', hot ? { fill: 'var(--c4)' } : { fill: 'var(--ink)' });
      });
      const fx = X0 + (fair / Math.max(max, fair * 1.5)) * 640;
      A.el('line', { x1: fx, x2: fx, y1: 160, y2: 326, stroke: 'var(--ink2)', 'stroke-dasharray': '3 4' }, svg);
      A.text(svg, fx, 342, 'fair share', 'lbl sm mid');
      out.set({ writes: counts.reduce((a, b) => a + b, 0), 'busiest shard': Math.round((max / total) * 100) + '%' });
    }
    run(true);
  });

  // ---------- 7.2 Rebalancing: mod N vs fixed shards vs consistent hashing ----------
  A.viz('c7-rebalance', (fig) => {
    const W = 900, H = 330, KEYS = Array.from({ length: 36 }, (_, i) => 'k' + String(i + 1).padStart(2, '0')), SHARDS = 12;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const strat = A.seg(bar, [{ value: 'mod', label: 'hash mod N' }, { value: 'fixed', label: 'Fixed shards' }, { value: 'ring', label: 'Consistent hashing' }], 'mod', () => reset());
    const addBtn = A.button(bar, 'Add node', () => change(+1), true);
    const rmBtn = A.button(bar, 'Remove node', () => change(-1));
    const out = A.readout(bar);
    let N, owners, prev, moved, shardOwner;

    const tokens = () => Array.from({ length: N }, (_, n) => [0, 1, 2].map((v) => ({ n, p: unit(`node${n}-${v}`) }))).flat().sort((a, b) => a.p - b.p);
    function assign() {
      if (strat.value === 'mod') return KEYS.map((k) => hash(k) % N);
      if (strat.value === 'fixed') return KEYS.map((k) => shardOwner[hash(k) % SHARDS]);
      const ts = tokens();
      return KEYS.map((k) => (ts.find((t) => t.p >= unit(k)) || ts[0]).n);
    }
    function reset() { N = 4; shardOwner = Array.from({ length: SHARDS }, (_, s) => s % N); owners = assign(); moved = new Set(); render(); }
    function change(d) {
      if (N + d < 2 || N + d > 6) return;
      prev = owners;
      if (strat.value === 'fixed') {
        const count = (n) => shardOwner.filter((o) => o === n).length;
        if (d > 0) {
          // new node steals whole shards from the busiest nodes until it has its share
          while (count(N) < Math.floor(SHARDS / (N + 1))) {
            const busiest = [...Array(N).keys()].sort((a, b) => count(b) - count(a))[0];
            shardOwner[shardOwner.lastIndexOf(busiest)] = N;
          }
        } else {
          shardOwner = shardOwner.map((o) => (o === N - 1 ? -1 : o));
          shardOwner = shardOwner.map((o) => (o === -1 ? [...Array(N - 1).keys()].sort((a, b) => count(a) - count(b))[0] : o));
        }
      }
      N += d;
      owners = assign();
      moved = new Set(KEYS.filter((_, i) => owners[i] !== prev[i]));
      render();
    }
    function left() {
      const cx = 160, cy = 170;
      if (strat.value === 'ring') {
        A.el('circle', { cx, cy, r: 115, fill: 'none', stroke: 'var(--line2)' }, svg);
        KEYS.forEach((k, i) => {
          const a = unit(k) * 2 * Math.PI - Math.PI / 2;
          A.el('circle', { cx: cx + Math.cos(a) * 99, cy: cy + Math.sin(a) * 99, r: 3, fill: A.color(owners[i]), class: moved.has(k) ? 'flash' : '' }, svg);
        });
        tokens().forEach((t) => {
          const a = t.p * 2 * Math.PI - Math.PI / 2;
          A.el('circle', { cx: cx + Math.cos(a) * 115, cy: cy + Math.sin(a) * 115, r: 7, fill: A.color(t.n), stroke: 'var(--bg2)', 'stroke-width': 2 }, svg);
        });
        A.text(svg, cx, cy - 4, 'each key → next', 'lbl sm mid');
        A.text(svg, cx, cy + 12, 'node clockwise', 'lbl sm mid');
        A.text(svg, cx, 318, `${N} nodes × 3 virtual tokens`, 'lbl sm mid');
      } else if (strat.value === 'mod') {
        A.text(svg, 30, 120, 'node = hash(key) mod N', 'lbl ink', { style: { fontSize: '15px' } });
        A.text(svg, 30, 152, `N = ${N}`, 'lbl', { fill: 'var(--accent)', style: { fontSize: '15px' } });
        A.text(svg, 30, 200, 'Change N and almost every', 'lbl sm');
        A.text(svg, 30, 218, 'key gets a new remainder.', 'lbl sm');
      } else {
        A.text(svg, 30, 44, `${SHARDS} shards, fixed forever`, 'lbl ink');
        A.text(svg, 30, 62, 'shard = hash(key) mod 12', 'lbl sm');
        shardOwner.forEach((o, s) => {
          const x = 30 + (s % 4) * 62, y = 80 + Math.floor(s / 4) * 62;
          A.el('rect', { x, y, width: 54, height: 54, rx: 8, fill: A.color(o), 'fill-opacity': '.25', stroke: A.color(o) }, svg);
          A.text(svg, x + 27, y + 32, 's' + (s + 1), 'lbl mid ink');
        });
        A.text(svg, 30, 290, 'Nodes own whole shards;', 'lbl sm');
        A.text(svg, 30, 308, 'rebalancing moves shards.', 'lbl sm');
      }
    }
    function render() {
      A.clear(svg);
      left();
      const x0 = 330, cw = (W - x0 - 10) / N;
      for (let n = 0; n < N; n++) {
        const x = x0 + n * cw, mine = KEYS.filter((_, i) => owners[i] === n);
        A.el('rect', { x: x + 4, y: 20, width: cw - 8, height: 300, rx: 12, class: 'box' }, svg);
        A.el('circle', { cx: x + 20, cy: 42, r: 5, fill: A.color(n) }, svg);
        A.text(svg, x + 32, 46, `node ${n + 1}`, 'lbl ink');
        A.text(svg, x + cw - 14, 46, mine.length, 'lbl sm end');
        mine.forEach((k, i) => {
          const per = cw > 110 ? 2 : 1, kx = x + 14 + (i % per) * 46, ky = 62 + Math.floor(i / per) * 24;
          if (ky > 292) return; // guard: a node with 10+ rows of keys would overflow its box
          const mv = moved.has(k);
          const g = A.el('g', { class: mv ? 'pop' : '', style: { animationDelay: i * 15 + 'ms' } }, svg);
          A.el('rect', { x: kx, y: ky, width: 42, height: 20, rx: 5, fill: mv ? 'var(--c3)' : A.color(n), 'fill-opacity': mv ? '.35' : '.14', stroke: mv ? 'var(--c3)' : 'none' }, g);
          A.text(g, kx + 21, ky + 14, k, 'lbl sm mid', { fill: 'var(--ink)' });
        });
      }
      addBtn.disabled = N >= 6; rmBtn.disabled = N <= 2;
      const sizes = [...Array(N).keys()].map((n) => owners.filter((o) => o === n).length);
      out.set({ 'keys moved': `${moved.size}/36 (${Math.round((moved.size / 36) * 100)}%)`, 'ideal': `≈${Math.round(36 / N)}`, 'per node': `${Math.min(...sizes)}–${Math.max(...sizes)}` });
    }
    reset();
  });

  // ---------- 7.3 Local vs global secondary indexes ----------
  A.viz('c7-index', (fig) => {
    const W = 900, H = 420, COLORS = ['black', 'blue', 'green', 'red'];
    const CV = { black: 'var(--ink2)', blue: 'var(--c1)', green: 'var(--c6)', red: 'var(--c4)' };
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'local', label: 'Local index (per shard)' }, { value: 'global', label: 'Global index (by term)' }], 'local', () => { hl = {}; msg = ''; render(); });
    A.button(bar, 'Query: color = red', () => query(), true);
    A.button(bar, 'Write a new product', () => write());
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    const R = { x: 450, y: 44 }, sx = (s) => 30 + s * 215 + 100;
    let docs, hl, msg, busy, stats;

    function reset() {
      docs = ['red', 'blue', 'red', 'green', 'black', 'red', 'blue', 'green', 'red', 'black', 'blue', 'green'].map((c, i) => ({ id: i + 1, color: c }));
      hl = {}; msg = 'Products are sharded by id (id mod 4).'; stats = { q: '—', w: '—' }; render();
    }
    const shardOf = (id) => id % 4;
    const termShard = (c) => COLORS.indexOf(c); // global index: each term lives on one shard
    async function query() {
      if (busy) return;
      busy = true; hl = {};
      if (mode.value === 'local') {
        msg = 'Each shard only indexes its own products, so ask all of them (scatter)…'; render();
        await Promise.all([0, 1, 2, 3].map((s) => packet(fx, R.x, R.y + 20, sx(s), 130, 'var(--c1)', 500)));
        hl = { term: 'red', shards: [0, 1, 2, 3], ids: docs.filter((d) => d.color === 'red').map((d) => d.id) }; render();
        await Promise.all([0, 1, 2, 3].map((s) => packet(fx, sx(s), 130, R.x, R.y + 20, 'var(--c2)', 500)));
        msg = '…then merge the answers (gather). Every query hits every shard.'; stats.q = '4 shards';
      } else {
        const t = termShard('red');
        msg = `The "red" index entry lives on shard ${t + 1} only…`; render();
        await packet(fx, R.x, R.y + 20, sx(t), 130, 'var(--c1)', 500);
        const ids = docs.filter((d) => d.color === 'red').map((d) => d.id);
        hl = { term: 'red', shards: [t], index: t, ids }; render();
        await packet(fx, sx(t), 130, R.x, R.y + 20, 'var(--c2)', 500);
        msg = `…one index read returns ids ${ids.join(', ')}. Fetching the full products may still touch several shards.`; stats.q = '1 shard (index)';
      }
      busy = false; render();
    }
    async function write() {
      if (busy || docs.length >= 20) return;
      busy = true;
      const d = { id: docs.length + 1, color: A.pick(COLORS) }, s = shardOf(d.id), t = termShard(d.color);
      await packet(fx, R.x, R.y + 20, sx(s), 130, 'var(--c3)', 500);
      docs.push(d);
      if (mode.value === 'global' && t !== s) {
        hl = { term: d.color, shards: [s], ids: [d.id] }; msg = `Product #${d.id} stored on shard ${s + 1}; its "${d.color}" index entry belongs on shard ${t + 1}…`; render();
        await packet(fx, sx(s), 130, sx(t), 130, 'var(--c3)', 650);
        hl = { term: d.color, shards: [s, t], ids: [d.id], index: t };
        msg = `…a second shard to update. Global indexes are usually updated asynchronously, so they can lag.`; stats.w = '2 shards';
      } else {
        hl = { term: d.color, shards: [s], ids: [d.id], index: s };
        msg = mode.value === 'local' ? `Product #${d.id} and its index entry live on the same shard: one local write.` : `Lucky: the "${d.color}" index entry lives on the same shard.`;
        stats.w = '1 shard';
      }
      busy = false; render();
    }
    function render() {
      A.clear(base);
      A.el('rect', { x: R.x - 70, y: R.y - 22, width: 140, height: 44, rx: 12, class: 'box' }, base);
      A.text(base, R.x, R.y + 5, 'query router', 'lbl mid ink');
      for (let s = 0; s < 4; s++) {
        const x = 30 + s * 215, on = hl.shards?.includes(s);
        A.el('line', { x1: R.x, y1: R.y + 22, x2: sx(s), y2: 110, class: 'wire', stroke: on ? 'var(--accent)' : null }, base);
        A.el('rect', { x, y: 110, width: 200, height: 270, rx: 12, class: 'box', stroke: on ? 'var(--accent)' : null, 'stroke-width': on ? 2 : 1 }, base);
        A.text(base, x + 14, 134, `shard ${s + 1}`, 'lbl lg');
        const mine = docs.filter((d) => shardOf(d.id) === s);
        mine.forEach((d, i) => {
          const dx = x + 14 + (i % 3) * 60, dy = 148 + Math.floor(i / 3) * 30, hit = hl.ids?.includes(d.id);
          A.el('rect', { x: dx, y: dy, width: 54, height: 24, rx: 6, class: 'box soft', stroke: hit ? CV[d.color] : null, 'stroke-width': hit ? 2 : 1 }, base);
          A.el('circle', { cx: dx + 12, cy: dy + 12, r: 5, fill: CV[d.color] }, base);
          A.text(base, dx + 22, dy + 16, '#' + d.id, 'lbl sm', { fill: 'var(--ink)' });
        });
        A.el('line', { x1: x + 12, x2: x + 188, y1: 268, y2: 268, stroke: 'var(--line)' }, base);
        A.text(base, x + 14, 288, mode.value === 'local' ? 'LOCAL INDEX' : 'GLOBAL INDEX SLICE', 'lbl sm');
        const entries = mode.value === 'local'
          ? COLORS.map((c) => [c, mine.filter((d) => d.color === c).map((d) => d.id)]).filter(([, ids]) => ids.length)
          : [[COLORS[s], docs.filter((d) => d.color === COLORS[s]).map((d) => d.id)]];
        entries.forEach(([c, ids], i) => {
          const y = 306 + i * 18, hot = (mode.value === 'local' ? hl.shards?.includes(s) : hl.index === s) && c === hl.term;
          A.el('circle', { cx: x + 18, cy: y - 4, r: 4, fill: CV[c] }, base);
          A.text(base, x + 28, y, `${c}: ${ids.map((n) => '#' + n).join(' ')}`.slice(0, 26), 'lbl sm', hot ? { fill: 'var(--ink)' } : {});
        });
      }
      A.text(base, 30, 408, msg, 'lbl', { fill: 'var(--c3)' });
      out.set({ 'query touches': stats.q, 'write touches': stats.w });
    }
    reset();
  });
})();
