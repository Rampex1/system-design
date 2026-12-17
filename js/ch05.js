// Chapter 5 — Encoding and Evolution
(() => {
  const A = Atlas;

  // A dot that travels from (x1,y1) to (x2,y2); resolves on arrival.
  function packet(parent, x1, y1, x2, y2, fill, ms = 600) {
    const c = A.el('circle', { r: 6, fill }, parent);
    c.style.transform = `translate(${x1}px, ${y1}px)`;
    c.getBoundingClientRect();
    c.style.transition = `transform ${ms}ms cubic-bezier(.4,0,.2,1)`;
    c.style.transform = `translate(${x2}px, ${y2}px)`;
    return A.sleep(ms).then(() => c.remove());
  }

  // ---------- 5.1 Same record, four encodings ----------
  A.viz('c5-bytes', (fig) => {
    const W = 900, H = 400;
    const svg = A.stage(fig, W, H);
    const bar = A.toolbar(fig);
    const KIND = { punct: 'var(--muted)', name: 'var(--c4)', meta: 'var(--c5)', value: 'var(--c2)' };
    const ch = (s, k) => [...s].map((t) => ({ t, k }));
    const hx = (n, k) => ({ t: n.toString(16).padStart(2, '0'), k, hex: true });
    const F = {
      json: {
        label: 'JSON',
        bytes: [...ch('{', 'punct'), ...ch('"sensor"', 'name'), ...ch(':', 'punct'), ...ch('"th-07"', 'value'), ...ch(',', 'punct'), ...ch('"celsius"', 'name'), ...ch(':', 'punct'), ...ch('21', 'value'), ...ch(',', 'punct'), ...ch('"tags"', 'name'), ...ch(':', 'punct'), ...ch('[', 'punct'), ...ch('"lab"', 'value'), ...ch(',', 'punct'), ...ch('"roof"', 'value'), ...ch(']', 'punct'), ...ch('}', 'punct')],
        schema: 'no schema: the data describes itself',
        note: 'Text. Every record repeats every field name, and the number 21 is stored as two characters.',
      },
      msgpack: {
        label: 'MessagePack',
        bytes: [hx(0x83, 'meta'), hx(0xa6, 'meta'), ...ch('sensor', 'name'), hx(0xa5, 'meta'), ...ch('th-07', 'value'), hx(0xa7, 'meta'), ...ch('celsius', 'name'), hx(0x15, 'value'), hx(0xa4, 'meta'), ...ch('tags', 'name'), hx(0x92, 'meta'), hx(0xa3, 'meta'), ...ch('lab', 'value'), hx(0xa4, 'meta'), ...ch('roof', 'value')],
        schema: 'no schema: still self-describing',
        note: 'Binary JSON. Type and length bytes replace quotes and commas, but every field name still travels.',
      },
      proto: {
        label: 'Protocol Buffers',
        bytes: [hx(0x0a, 'meta'), hx(0x05, 'meta'), ...ch('th-07', 'value'), hx(0x10, 'meta'), hx(0x15, 'value'), hx(0x1a, 'meta'), hx(0x03, 'meta'), ...ch('lab', 'value'), hx(0x1a, 'meta'), hx(0x04, 'meta'), ...ch('roof', 'value')],
        schema: 'message Reading { string sensor = 1; int32 celsius = 2; repeated string tags = 3; }',
        note: 'Names are replaced by tag numbers from the schema. 0x0a means "field 1, length-prefixed".',
      },
      avro: {
        label: 'Avro',
        bytes: [hx(0x0a, 'meta'), ...ch('th-07', 'value'), hx(0x2a, 'value'), hx(0x04, 'meta'), hx(0x06, 'meta'), ...ch('lab', 'value'), hx(0x08, 'meta'), ...ch('roof', 'value'), hx(0x00, 'meta')],
        schema: 'record Reading { string sensor; int celsius; array<string> tags; }',
        note: 'No names and no tags, only values in schema order. The reader must know the writer\'s schema.',
      },
    };
    const keys = Object.keys(F);
    const fmt = A.seg(bar, keys.map((k) => ({ value: k, label: F[k].label })), 'json', render);
    const out = A.readout(bar);
    const PER = 40, CW = 19, GAP = 2;

    function render() {
      A.clear(svg);
      const f = F[fmt.value], n = f.bytes.length, jsonN = F.json.bytes.length;
      A.text(svg, 20, 22, 'RECORD');
      A.text(svg, 20, 46, '{ sensor: "th-07", celsius: 21, tags: ["lab", "roof"] }', 'lbl ink');
      A.text(svg, 20, 72, 'SCHEMA');
      A.text(svg, 90, 72, f.schema, 'lbl', { fill: fmt.value === 'proto' || fmt.value === 'avro' ? 'var(--c5)' : 'var(--muted)' });

      A.text(svg, 20, 108, `ENCODED · ${n} bytes`, 'lbl ink');
      [['field name', 'name'], ['type / tag / length', 'meta'], ['value', 'value'], ['punctuation', 'punct']].forEach(([l, k], i) => {
        const x = [330, 450, 610, 700][i];
        A.el('rect', { x, y: 99, width: 10, height: 10, rx: 2, fill: KIND[k], 'fill-opacity': '.7' }, svg);
        A.text(svg, x + 16, 108, l, 'lbl sm');
      });
      f.bytes.forEach((b, i) => {
        const x = 20 + (i % PER) * (CW + GAP), y = 120 + Math.floor(i / PER) * 30;
        const g = A.el('g', { class: 'pop', style: { animationDelay: i * 12 + 'ms' } }, svg);
        A.el('rect', { x, y, width: CW, height: 26, rx: 3, fill: KIND[b.k], 'fill-opacity': b.k === 'punct' ? '.15' : '.28', stroke: KIND[b.k], 'stroke-opacity': '.5' }, g);
        A.text(g, x + CW / 2, y + 17, b.t, 'lbl mid', { fill: 'var(--ink)', style: { fontSize: b.hex ? '8.5px' : '11px' } });
      });
      A.text(svg, 20, 206, f.note, 'lbl', { fill: 'var(--c3)' });

      A.text(svg, 20, 244, 'SAME RECORD, EVERY FORMAT');
      keys.forEach((k, i) => {
        const y = 258 + i * 34, len = F[k].bytes.length, on = k === fmt.value;
        const g = A.el('g', { style: { cursor: 'pointer', opacity: on ? 1 : 0.4 }, onclick: () => fmt.set(k, true) }, svg);
        A.text(g, 20, y + 17, F[k].label, 'lbl ' + (on ? 'ink' : ''));
        A.el('rect', { x: 160, y, width: (len / jsonN) * 620, height: 24, rx: 6, fill: 'var(--accent)', 'fill-opacity': on ? '.75' : '.35' }, g);
        A.text(g, 170 + (len / jsonN) * 620, y + 17, `${len} B`, 'lbl ink');
      });
      out.set({ bytes: n, 'vs JSON': Math.round((n / jsonN) * 100) + '%' });
    }
    render();
  });

  // ---------- 5.2 Schema change → compatibility ----------
  A.viz('c5-compat', (fig) => {
    const W = 900, H = 310;
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    const V1 = [{ tag: 1, name: 'id', type: 'int32', req: 1 }, { tag: 2, name: 'name', type: 'string' }, { tag: 3, name: 'city', type: 'string' }];
    const C = {
      addOpt: { label: 'Add optional field', v2: [...V1, { tag: 4, name: 'phone', type: 'string', hot: 1 }],
        back: ['ok', 'New code reads an old record, finds no tag 4 and fills phone with its default.'],
        fwd: ['ok', 'Old code reads a new record, meets unknown tag 4 and skips it.'] },
      addReq: { label: 'Add required field', v2: [...V1, { tag: 4, name: 'plan', type: 'string', req: 1, hot: 1 }],
        back: ['bad', 'Old records have no plan, so new code rejects them as invalid.'],
        fwd: ['ok', 'Old code skips the unknown tag 4.'] },
      remove: { label: 'Remove optional field', v2: V1.map((f) => (f.tag === 3 ? { ...f, gone: 1, hot: 1 } : f)),
        back: ['ok', 'New code reads old records and simply ignores tag 3.'],
        fwd: ['ok', 'Old code uses a default for the missing city. Never reuse tag 3.'] },
      rename: { label: 'Rename field', v2: V1.map((f) => (f.tag === 2 ? { ...f, name: 'full_name', hot: 1 } : f)),
        back: ['ok', 'Only tag 2 is in the bytes, never the name, so a rename is invisible.'],
        fwd: ['ok', 'Same reason: names live in the schema, not in the data.'] },
      widen: { label: 'int32 → int64', v2: V1.map((f) => (f.tag === 1 ? { ...f, type: 'int64', hot: 1 } : f)),
        back: ['ok', 'New code reads small 32-bit numbers into a 64-bit field without trouble.'],
        fwd: ['warn', 'Old code squeezes a large 64-bit id into 32 bits and silently truncates it.'] },
    };
    const change = A.seg(bar, Object.keys(C).map((k) => ({ value: k, label: C[k].label })), 'addOpt', () => play());
    A.button(bar, 'Send records', () => play(), true);
    const out = A.readout(bar);
    const MARK = { ok: ['✓', 'var(--c2)'], bad: ['✕', 'var(--c4)'], warn: ['!', 'var(--c3)'] };
    let shown = false, run = 0;

    function schema(x, title, fields) {
      A.el('rect', { x, y: 30, width: 250, height: 168, rx: 12, class: 'box' }, base);
      A.text(base, x + 16, 54, title, 'lbl lg');
      fields.forEach((f, i) => {
        const y = 84 + i * 26;
        if (f.hot) A.el('rect', { x: x + 8, y: y - 16, width: 234, height: 22, rx: 5, fill: 'var(--c3)', 'fill-opacity': '.14' }, base);
        const t = A.text(base, x + 16, y, `${f.tag}  ${f.name.padEnd(10)}${f.type.padEnd(7)}${f.req ? 'req' : 'opt'}`, 'lbl ' + (f.gone ? '' : 'ink'), { style: { whiteSpace: 'pre' } });
        if (f.gone) t.setAttribute('text-decoration', 'line-through');
      });
    }
    function arrow(y, toLeft, label, verdict) {
      const x1 = toLeft ? 620 : 300, x2 = toLeft ? 300 : 620;
      A.el('line', { x1, y1: y, x2: x2 + (toLeft ? 8 : -8), y2: y, class: 'wire' }, base);
      A.el('path', { d: toLeft ? `M${x2} ${y} l10 -6 v12 z` : `M${x2} ${y} l-10 -6 v12 z`, fill: 'var(--line2)' }, base);
      A.text(base, 460, y - 14, label, 'lbl mid');
      if (shown) {
        const [sym, col] = MARK[verdict];
        const g = A.el('g', { class: 'pop' }, base);
        A.el('circle', { cx: 460, cy: y + 22, r: 13, fill: col, 'fill-opacity': '.18', stroke: col }, g);
        A.text(g, 460, y + 27, sym, 'lbl mid', { fill: col, style: { fontSize: '14px', fontWeight: 700 } });
      }
    }
    function render() {
      A.clear(base);
      const c = C[change.value];
      schema(30, 'Old code · v1', V1);
      schema(620, 'New code · v2', c.v2);
      arrow(78, true, 'new writes → old reads: forward', c.fwd[0]);
      arrow(158, false, 'old writes → new reads: backward', c.back[0]);
      if (shown) {
        [['Backward', c.back], ['Forward', c.fwd]].forEach(([n, [v, why]], i) => {
          const y = 250 + i * 34;
          A.text(base, 30, y, n, 'lbl ink');
          A.text(base, 130, y, why, 'lbl', { fill: MARK[v][1] });
        });
      } else A.text(base, 30, 250, 'Records in flight…', 'lbl');
      const word = (v) => (v === 'ok' ? 'yes' : v === 'bad' ? 'no' : 'risky');
      out.set({ backward: shown ? word(c.back[0]) : '…', forward: shown ? word(c.fwd[0]) : '…' });
    }
    async function play() {
      const my = ++run;
      shown = false; A.clear(fx); render();
      await Promise.all([packet(fx, 610, 78, 310, 78, 'var(--c2)', 700), packet(fx, 310, 158, 610, 158, 'var(--c1)', 700)]);
      if (my !== run) return;
      shown = true; render();
    }
    shown = true; render();
  });

  // ---------- 5.3 Rolling upgrade: data outlives code ----------
  A.viz('c5-upgrade', (fig) => {
    const W = 900, H = 370;
    const svg = A.stage(fig, W, H);
    const base = A.el('g', {}, svg), fx = A.el('g', {}, svg);
    const bar = A.toolbar(fig);
    const upBtn = A.button(bar, 'Upgrade next instance', () => upgrade(), true);
    const newBtn = A.button(bar, 'Write with new code', () => writeNew());
    const oldBtn = A.button(bar, 'Update with old code', () => updateOld());
    const keep = A.seg(bar, [{ value: false, label: 'Old code drops unknown fields' }, { value: true, label: 'Old code preserves them' }], false, render);
    A.button(bar, 'Reset', () => reset());
    const out = A.readout(bar);
    const NAMES = ['Ines', 'Kofi', 'Mei', 'Arjun', 'Sofia', 'Lars', 'Noor', 'Tomas'];
    let apps, recs, nextId, lost, busy, hot;
    const appX = (i) => 40 + i * 215, recX = (i) => 40 + i * 138;

    function reset() {
      apps = [1, 1, 1, 1]; nextId = 1; lost = 0; hot = null;
      recs = [0, 1, 2].map(() => ({ id: nextId++, name: A.pick(NAMES), by: 1 }));
      render();
    }
    async function send(appI, recI, color) {
      busy = true;
      await packet(fx, appX(appI) + 90, 92, recX(recI) + 64, 196, color, 550);
      busy = false;
    }
    function upgrade() { const i = apps.indexOf(1); if (i < 0 || busy) return; apps[i] = 2; hot = { app: i }; render(); }
    async function writeNew() {
      const i = apps.indexOf(2);
      if (i < 0 || busy || recs.length >= 6) return;
      const slot = recs.length;
      await send(i, slot, 'var(--c2)');
      recs.push({ id: nextId++, name: A.pick(NAMES), phone: '+1 555 01' + String(10 + nextId), by: 2 });
      hot = { rec: slot }; render();
    }
    async function updateOld() {
      const i = apps.indexOf(1);
      if (i < 0 || busy) return;
      const withPhone = recs.map((r, j) => (r.phone ? j : -1)).filter((j) => j >= 0);
      const j = withPhone.length ? A.pick(withPhone) : Math.floor(Math.random() * recs.length);
      await send(i, j, 'var(--c1)');
      const r = recs[j];
      r.name = A.pick(NAMES); r.by = 1;
      if (r.phone && !keep.value) { r.phone = null; r.lost = true; lost++; }
      hot = { rec: j }; render();
    }
    function render() {
      A.clear(base);
      apps.forEach((v, i) => {
        const g = A.el('g', { class: hot && hot.app === i ? 'pop' : '' }, base);
        A.el('rect', { x: appX(i), y: 30, width: 180, height: 62, rx: 12, class: 'box' }, g);
        A.text(g, appX(i) + 16, 56, `app-${i + 1}`, 'lbl lg');
        A.text(g, appX(i) + 16, 78, v === 1 ? 'knows: id, name' : 'knows: id, name, phone', 'lbl sm');
        A.el('rect', { x: appX(i) + 132, y: 42, width: 36, height: 20, rx: 10, fill: v === 1 ? 'var(--c1)' : 'var(--c2)', 'fill-opacity': '.2', stroke: v === 1 ? 'var(--c1)' : 'var(--c2)' }, g);
        A.text(g, appX(i) + 150, 56, 'v' + v, 'lbl mid ink');
      });
      A.el('rect', { x: 26, y: 150, width: 848, height: 200, rx: 14, class: 'zone' }, base);
      A.text(base, 40, 174, 'SHARED DATABASE · records outlive the code that wrote them');
      recs.forEach((r, i) => {
        const x = recX(i), y = 196;
        const g = A.el('g', { class: hot && hot.rec === i ? (r.lost ? 'flash' : 'pop') : '' }, base);
        A.el('rect', { x, y, width: 128, height: 96, rx: 10, class: 'box soft', stroke: r.lost ? 'var(--c4)' : null }, g);
        A.el('rect', { x, y: y + 10, width: 3, height: 76, rx: 1.5, fill: r.by === 1 ? 'var(--c1)' : 'var(--c2)' }, g);
        A.text(g, x + 14, y + 24, `#${r.id} · by v${r.by}`, 'lbl sm');
        A.text(g, x + 14, y + 48, `name: ${r.name}`, 'lbl ink');
        A.text(g, x + 14, y + 72, r.phone ? `phone: …${r.phone.slice(-4)}` : r.lost ? 'phone: lost!' : 'phone: —', 'lbl', r.phone ? { fill: 'var(--c2)' } : r.lost ? { fill: 'var(--c4)' } : {});
      });
      const v1 = apps.filter((v) => v === 1).length;
      upBtn.disabled = !v1; newBtn.disabled = v1 === 4 || recs.length >= 6; oldBtn.disabled = !v1;
      A.text(base, 40, 334, v1 === 4 ? 'Upgrade one instance to start the rollout.' : v1 ? `Mid-rollout: ${v1} old and ${4 - v1} new instances share the same data.` : 'Rollout done, but the old records are still there.', 'lbl', { fill: 'var(--c3)' });
      out.set({ 'new instances': `${4 - v1}/4`, records: recs.length, 'fields lost': lost });
    }
    reset();
    apps[0] = 2; recs.push({ id: nextId++, name: 'Mei', phone: '+1 555 0142', by: 2 }); render();
  });
})();
