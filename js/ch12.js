// Chapter 12 — Stream Processing
(() => {
  const A = Atlas;

  // Fly a dot from one point to another over `ms`; resolves on arrival.
  async function fly(layer, [x1, y1], [x2, y2], color, ms) {
    const g = A.el('g', {}, layer);
    A.el('circle', { r: 6, fill: color }, g);
    A.move(g, x1, y1);
    g.getBoundingClientRect();
    g.style.transition = `transform ${ms}ms linear`;
    A.move(g, x2, y2);
    await A.sleep(ms);
    g.remove();
  }

  // ---------- 12.1 Log vs queue ----------
  A.viz('c12-log', (fig) => {
    const W = 900, H = 300, MAX = 13;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'log', label: 'Log-based broker' }, { value: 'queue', label: 'Queue (delete on ack)' }], 'log', () => reset());
    A.button(bar, 'Produce', () => produce(), true);
    const cA = A.button(bar, '', () => consume(0));
    const cB = A.button(bar, '', () => consume(1));
    const rw = A.button(bar, 'Rewind analytics → 0', () => { off[1] = 0; note = 'analytics will re-read everything from offset 0'; render(); });
    const out = A.readout(bar);
    let msgs, off, taken, next, note, fresh;

    function reset() {
      msgs = []; off = [0, 0]; taken = [[], []]; next = 0; note = ''; fresh = -1;
      for (let i = 0; i < 6; i++) produce(true);
      if (mode.value === 'log') { off = [4, 2]; } else { consume(0, true); consume(1, true); consume(0, true); }
      render();
    }
    function produce(silent) {
      if (msgs.filter((m) => !m.gone).length >= MAX) { note = 'broker full in this demo'; return render(); }
      if (msgs.length >= MAX) msgs = msgs.filter((m) => !m.gone);
      msgs.push({ id: next++, gone: false }); fresh = msgs.length - 1; note = '';
      if (!silent) render();
    }
    function consume(c, silent) {
      if (mode.value === 'log') {
        if (off[c] >= msgs.length) note = `${c ? 'analytics' : 'orders'} is caught up`;
        else { fresh = off[c]; off[c]++; note = `${c ? 'analytics' : 'orders'} read m${msgs[fresh].id}; the log is unchanged`; }
      } else {
        const m = msgs.find((x) => !x.gone);
        if (!m) note = 'queue is empty';
        else { m.gone = true; taken[c].push(m.id); fresh = -1; note = `worker ${c + 1} took m${m.id}; it is deleted after ack`; }
      }
      if (!silent) render();
    }
    const cx = (i) => 180 + i * 54;
    function render() {
      const log = mode.value === 'log';
      cA.textContent = log ? 'Consume: orders' : 'Worker 1 takes';
      cB.textContent = log ? 'Consume: analytics' : 'Worker 2 takes';
      rw.disabled = !log;
      A.clear(svg);
      A.el('rect', { x: 20, y: 120, width: 120, height: 56, rx: 10, class: 'box' }, svg);
      A.text(svg, 80, 145, 'producer', 'lbl mid ink');
      A.text(svg, 80, 162, 'appends →', 'lbl sm mid');
      A.text(svg, 180, 108, log ? 'PARTITION 0 · append-only, retained' : 'QUEUE · messages removed on ack');
      msgs.forEach((m, i) => {
        const g = A.el('g', { class: i === fresh ? 'pop' : '' }, svg);
        if (m.gone) { A.el('rect', { x: cx(i), y: 124, width: 46, height: 48, rx: 8, class: 'zone' }, g); A.text(g, cx(i) + 23, 152, 'acked', 'lbl sm mid'); return; }
        A.el('rect', { x: cx(i), y: 124, width: 46, height: 48, rx: 8, class: 'box soft', stroke: i === fresh ? 'var(--accent)' : null, 'stroke-width': i === fresh ? 2 : 1 }, g);
        A.text(g, cx(i) + 23, 153, 'm' + m.id, 'lbl mid ink');
        if (log) A.text(g, cx(i) + 23, 190, i, 'lbl sm mid');
      });
      if (log) {
        [['orders', 'var(--c1)', 60, -1], ['analytics', 'var(--c5)', 236, 1]].forEach(([name, col, y, dir], c) => {
          const x = cx(off[c]) + 23;
          const g = A.el('g', { class: 'mv' }, svg);
          A.move(g, x, 0);
          A.el('path', { d: dir < 0 ? `M0 ${y + 40} l-7 -12 h14 z` : `M0 ${y - 22} l-7 12 h14 z`, fill: col }, g);
          A.el('line', { x1: 0, x2: 0, y1: dir < 0 ? y + 28 : y - 10, y2: dir < 0 ? y + 4 : y + 14, stroke: col, 'stroke-width': 2 }, g);
          A.text(g, 0, dir < 0 ? y - 2 : y + 30, `${name} · offset ${off[c]}`, 'lbl sm mid', { fill: col });
        });
      } else {
        [0, 1].forEach((c) => {
          const y = 230 + c * 0, x = 180 + c * 330;
          A.el('rect', { x, y, width: 300, height: 52, rx: 10, class: 'box' }, svg);
          A.text(svg, x + 14, y + 22, `worker ${c + 1}`, 'lbl ink');
          A.text(svg, x + 14, y + 40, taken[c].length ? 'processed ' + taken[c].map((i) => 'm' + i).join(', ') : 'idle', 'lbl sm');
        });
      }
      if (note) A.text(svg, 180, 24, note, 'lbl', { fill: 'var(--c3)' });
      const live = msgs.filter((m) => !m.gone).length;
      out.set(log ? { stored: live, 'orders lag': msgs.length - off[0], 'analytics lag': msgs.length - off[1] } : { 'in queue': live, replayable: 0 });
    }
    reset();
  });

  // ---------- 12.2 Change data capture vs dual writes ----------
  A.viz('c12-cdc', (fig) => {
    const W = 900, H = 340;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const mode = A.seg(bar, [{ value: 'dual', label: 'Dual writes' }, { value: 'cdc', label: 'Change data capture' }], 'dual', () => { busy = false; fire.disabled = false; build(); });
    const fire = A.button(bar, 'Two concurrent writes', () => race(), true);
    const out = A.readout(bar);
    const P = { a: [90, 70], b: [90, 270], db: [340, 170], log: [520, 170], cache: [760, 80], index: [760, 260] };
    const COL = { a: 'var(--c1)', b: 'var(--c3)' };
    let vals, txt, boxes, layer, runs = 0, drift = 0, busy = false;

    function node(key, label, w = 150) {
      const [x, y] = P[key];
      const g = A.el('g', {}, svg);
      boxes[key] = A.el('rect', { x: x - w / 2, y: y - 36, width: w, height: 72, rx: 12, class: 'box' }, g);
      A.text(g, x, y - 12, label, 'lbl sm mid');
      txt[key] = A.text(g, x, y + 18, '', 'lbl lg mid');
    }
    function build() {
      A.clear(svg); boxes = {}; txt = {}; runs = 0; drift = 0;
      out.set({ races: 0, 'ended inconsistent': 0 });
      vals = { db: 12, cache: 12, index: 12 };
      const cdc = mode.value === 'cdc';
      const wires = cdc ? [['a', 'db'], ['b', 'db'], ['db', 'log'], ['log', 'cache'], ['log', 'index']] : [['a', 'db'], ['b', 'db'], ['a', 'cache'], ['b', 'cache'], ['a', 'index'], ['b', 'index']];
      wires.forEach(([f, t]) => A.el('line', { x1: P[f][0], y1: P[f][1], x2: P[t][0], y2: P[t][1], class: 'wire', 'stroke-opacity': '.7' }, svg));
      A.text(svg, 90, 30, 'CLIENTS', 'lbl mid');
      node('a', 'client A', 120); node('b', 'client B', 120);
      node('db', 'database (leader)'); node('cache', 'cache'); node('index', 'search index');
      if (cdc) node('log', 'change log', 120);
      txt.a.textContent = 'sets lamp'; txt.b.textContent = 'sets lamp';
      layer = A.el('g', {}, svg);
      paint(true);
    }
    function paint(settled) {
      ['db', 'cache', 'index'].forEach((k) => {
        txt[k].textContent = vals[k] == null ? '…' : `lamp = $${vals[k]}`;
        const bad = settled && k !== 'db' && vals[k] !== vals.db;
        boxes[k].style.stroke = bad ? 'var(--c4)' : '';
        boxes[k].style.strokeWidth = bad ? 2 : '';
      });
      if (txt.log) txt.log.textContent = settled ? 'in order' : 'ordered';
    }
    async function race() {
      if (busy) return; busy = true; fire.disabled = true; A.lock(fig, true);
      const va = 20 + Math.floor(Math.random() * 40), vb = va + 5 + Math.floor(Math.random() * 30);
      const v = { a: va, b: vb };
      txt.a.textContent = `$${va}`; txt.b.textContent = `$${vb}`;
      const jobs = [];
      const d = () => 500 + Math.random() * 1100;
      if (mode.value === 'dual') {
        for (const c of ['a', 'b']) for (const s of ['db', 'cache', 'index']) {
          jobs.push(fly(layer, P[c], P[s], COL[c], d()).then(() => { vals[s] = v[c]; paint(false); }));
        }
        await Promise.all(jobs);
      } else {
        let chain = Promise.resolve();
        for (const c of ['a', 'b']) jobs.push(fly(layer, P[c], P.db, COL[c], d()).then(() => {
          vals.db = v[c]; paint(false);
          chain = chain.then(() => fly(layer, P.db, P.log, COL[c], 350)).then(() => Promise.all([
            fly(layer, P.log, P.cache, COL[c], 500).then(() => { vals.cache = v[c]; paint(false); }),
            fly(layer, P.log, P.index, COL[c], 500).then(() => { vals.index = v[c]; paint(false); }),
          ]));
        }));
        await Promise.all(jobs); await chain;
      }
      runs++;
      if (vals.cache !== vals.db || vals.index !== vals.db) drift++;
      paint(true);
      out.set({ races: runs, 'ended inconsistent': drift });
      busy = false; fire.disabled = false; A.lock(fig, false);
    }
    build();
  });

  // ---------- 12.3 Event sourcing ----------
  A.viz('c12-sourcing', (fig) => {
    const W = 900, H = 400, MAX = 14;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    A.button(bar, 'Append event', () => append(), true);
    let events = [
      { t: 'add', item: 'tea', q: 1 }, { t: 'add', item: 'mug', q: 2 }, { t: 'add', item: 'honey', q: 1 },
      { t: 'set', item: 'mug', q: 1 }, { t: 'remove', item: 'tea' }, { t: 'add', item: 'spoon', q: 4 },
      { t: 'add', item: 'tea', q: 2 }, { t: 'set', item: 'spoon', q: 2 },
    ];
    const slider = A.slider(bar, { label: 'replay up to event', min: 0, max: events.length, value: events.length, oninput: (v) => { upto = v; render(); } });
    const range = bar.querySelector('input[type=range]');
    const out = A.readout(bar);
    const ITEMS = ['tea', 'mug', 'honey', 'spoon', 'jam'];
    const IC = (it) => A.color(ITEMS.indexOf(it));
    let upto = events.length, fresh = -1;

    const fold = (n) => events.slice(0, n).reduce((s, e) => {
      if (e.t === 'add') s.set(e.item, (s.get(e.item) || 0) + e.q);
      else if (e.t === 'set') s.set(e.item, e.q);
      else s.delete(e.item);
      return s;
    }, new Map());
    function append() {
      if (events.length >= MAX) events = events.slice(events.length - MAX + 1);
      const s = fold(events.length), have = [...s.keys()];
      const r = Math.random();
      const e = have.length && r < 0.25 ? { t: 'remove', item: A.pick(have) } : have.length && r < 0.5 ? { t: 'set', item: A.pick(have), q: 1 + Math.floor(Math.random() * 4) } : { t: 'add', item: A.pick(ITEMS), q: 1 + Math.floor(Math.random() * 3) };
      events.push(e);
      range.max = events.length; upto = events.length; slider.set(upto); fresh = events.length - 1;
      render();
    }
    const desc = (e) => (e.t === 'add' ? `ItemAdded(${e.item}, +${e.q})` : e.t === 'set' ? `QtyChanged(${e.item}, ${e.q})` : `ItemRemoved(${e.item})`);
    function render() {
      A.clear(svg);
      A.text(svg, 20, 22, 'EVENT LOG · immutable, append-only');
      events.forEach((e, i) => {
        const y = 36 + i * 25, on = i < upto;
        const g = A.el('g', { class: (on ? '' : 'fade ') + (i === fresh ? 'pop' : '') }, svg);
        A.el('rect', { x: 20, y, width: 340, height: 21, rx: 5, class: 'box soft', stroke: i === upto - 1 ? 'var(--accent)' : null }, g);
        A.text(g, 30, y + 15, String(i).padStart(2, '0'), 'lbl sm');
        A.el('circle', { cx: 62, cy: y + 10.5, r: 4, fill: IC(e.item) }, g);
        A.text(g, 74, y + 15, desc(e), 'lbl sm ink', e.t === 'remove' ? { fill: 'var(--c4)' } : {});
      });
      // fold arrow
      A.el('path', { d: 'M380 200 H 470', class: 'wire flow', stroke: 'var(--accent)', 'stroke-width': 2 }, svg);
      A.text(svg, 425, 190, 'fold', 'lbl mid', { fill: 'var(--accent)' });
      // state
      A.text(svg, 500, 22, upto === events.length ? 'CURRENT STATE · derived' : `STATE AS OF EVENT ${upto - 1}`);
      A.el('rect', { x: 490, y: 36, width: 390, height: 330, rx: 12, class: 'box' }, svg);
      const s = fold(upto);
      if (!s.size) A.text(svg, 685, 200, 'empty cart', 'lbl mid');
      [...s.entries()].forEach(([item, q], i) => {
        const y = 62 + i * 52;
        A.el('circle', { cx: 514, cy: y + 12, r: 5, fill: IC(item) }, svg);
        A.text(svg, 528, y + 17, item, 'lbl lg');
        const g = A.el('g', { class: 'mv' }, svg);
        A.el('rect', { x: 620, y: y + 2, width: q * 56, height: 20, rx: 5, fill: IC(item), 'fill-opacity': '.35' }, g);
        A.text(svg, 630 + q * 56, y + 17, `× ${q}`, 'lbl ink');
      });
      out.set({ events: events.length, 'replayed': upto, 'items in cart': [...s.values()].reduce((a, b) => a + b, 0) });
    }
    render();
  });

  // ---------- 12.4 Windows + watermark ----------
  A.viz('c12-windows', (fig) => {
    const W = 900, H = 330, X = (t) => 50 + t * 13.4;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const kind = A.seg(bar, ['tumbling', 'hopping', 'session'], 'tumbling', () => render());
    const size = A.slider(bar, { label: 'size', min: 5, max: 30, step: 5, value: 15, fmt: (v) => v + 's', oninput: () => render() });
    const gap = A.slider(bar, { label: 'session gap', min: 1, max: 10, value: 4, fmt: (v) => v + 's', oninput: () => render() });
    const bar2 = A.toolbar(fig);
    A.button(bar2, 'Inject late event', () => late(), true);
    A.button(bar2, 'Advance watermark +5s', () => { wm = Math.min(60, wm + 5); render(); });
    const policy = A.seg(bar2, [{ value: 'drop', label: 'Drop late events' }, { value: 'update', label: 'Revise results' }], 'update', () => render());
    A.button(bar2, 'Reset', () => { events = BASE.map((t) => ({ t })); wm = 40; render(); });
    const out = A.readout(bar2);
    const BASE = [2, 3, 4.5, 6, 7, 14, 15, 16.5, 17, 19, 27, 28, 28.5, 30, 37, 38.5, 40, 41, 43, 44, 52, 53.5, 55, 58];
    let events = BASE.map((t) => ({ t })), wm = 40, freshLate = null;

    function late() {
      const t = Math.max(0.5, wm - 3 - Math.random() * 20);
      freshLate = { t: Math.round(t * 2) / 2, late: true };
      events.push(freshLate);
      render();
    }
    function windows() {
      const S = size.value;
      if (kind.value === 'tumbling') return Array.from({ length: Math.ceil(60 / S) }, (_, k) => ({ a: k * S, b: Math.min(60, (k + 1) * S), row: 0 }));
      if (kind.value === 'hopping') { const hop = S / 2, out = []; for (let a = -hop; a < 60; a += hop) out.push({ a: Math.max(0, a), b: Math.min(60, a + S), row: out.length % 2 }); return out; }
      const ts = events.filter(counted).map((e) => e.t).sort((a, b) => a - b), out = [];
      ts.forEach((t) => { const w = out[out.length - 1]; if (w && t - w.last <= gap.value) w.last = t; else out.push({ first: t, last: t }); });
      return out.map((w) => ({ a: w.first - 0.6, b: w.last + 0.6, row: 0 }));
    }
    const counted = (e) => !e.late || policy.value === 'update';
    function render() {
      A.clear(svg);
      const ws = windows();
      const rowY = (r) => (kind.value === 'hopping' ? 60 + r * 62 : 70), rowH = kind.value === 'hopping' ? 54 : 110;
      ws.forEach((w) => {
        const n = events.filter((e) => counted(e) && e.t >= w.a && e.t < w.b).length;
        const closed = w.b <= wm, revised = freshLate && counted(freshLate) && freshLate.t >= w.a && freshLate.t < w.b;
        const g = A.el('g', { class: revised ? 'flash' : '' }, svg);
        A.el('rect', { x: X(w.a) + 1, y: rowY(w.row), width: Math.max(6, X(w.b) - X(w.a) - 2), height: rowH, rx: 8, fill: 'var(--accent)', 'fill-opacity': closed ? '.12' : '.04', stroke: revised ? 'var(--c4)' : 'var(--accent)', 'stroke-opacity': closed ? '.7' : '.35', 'stroke-dasharray': closed ? null : '4 4' }, g);
        A.text(g, X(w.a) + 8, rowY(w.row) + 18, n, 'lbl ink', revised ? { fill: 'var(--c4)' } : {});
      });
      // axis
      A.el('line', { x1: X(0), x2: X(60), y1: 250, y2: 250, stroke: 'var(--line2)' }, svg);
      for (let t = 0; t <= 60; t += 10) A.text(svg, X(t), 270, `${t}s`, 'lbl sm mid');
      A.text(svg, X(0), 26, 'EVENT TIME →');
      events.forEach((e) => {
        const ok = counted(e), y = e.late ? 225 : 200;
        const g = A.el('g', { class: e === freshLate ? 'pop' : '' }, svg);
        A.el('circle', { cx: X(e.t), cy: y, r: 6, fill: e.late ? (ok ? 'var(--c4)' : 'none') : 'var(--ink2)', stroke: e.late ? 'var(--c4)' : null, 'stroke-width': 1.5 }, g);
        if (e === freshLate) A.text(g, X(e.t), y + 22, ok ? 'late: counted' : 'late: dropped', 'lbl sm mid', { fill: 'var(--c4)' });
      });
      // watermark
      A.el('line', { x1: X(wm), x2: X(wm), y1: 40, y2: 256, stroke: 'var(--c3)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }, svg);
      A.text(svg, X(wm) + 6, 52, `watermark ${wm}s`, 'lbl sm', { fill: 'var(--c3)' });
      A.text(svg, X(0), 306, 'solid = closed (results emitted) · dashed = still open, waiting for more events', 'lbl sm');
      const lateN = events.filter((e) => e.late).length;
      out.set({ windows: ws.length, 'late events': lateN, ...(lateN ? { [policy.value === 'drop' ? 'dropped' : 'results revised']: lateN } : {}) });
      freshLate = null;
    }
    render();
  });
})();
