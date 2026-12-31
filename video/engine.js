// The animation engine: a chapter is narration with animation cues between the words.
// See GUIDE.md for the authoring API.
const { GlobalFonts, createCanvas, Path2D } = require('@napi-rs/canvas');
const path = require('path');
const font = (f, n) => { if (!GlobalFonts.registerFromPath(path.join(__dirname, 'node_modules/@fontsource', f + '.woff2'), n)) throw Error('font ' + n); };
font('permanent-marker/files/permanent-marker-latin-400-normal', 'PM');
font('patrick-hand/files/patrick-hand-latin-400-normal', 'PH');
font('jetbrains-mono/files/jetbrains-mono-latin-500-normal', 'JB');
const ICONS = require('lucide-static/icon-nodes.json');

const W = 1920, H = 1080, BG = '#0b0d10';
const C = { who: '#a99bff', app: '#ff7d95', a: '#4fd3d9', b: '#6fdc9a', y: '#ffc145', r: '#ff5757', g: '#8b95a3', w: '#f2f4f7', o: '#ff9d5c', p: '#d58bff' };
const col = c => C[c] || c;

// ---------- maths ----------
const cl = x => Math.max(0, Math.min(1, x));
const EASE = {
  io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  out: x => 1 - Math.pow(1 - x, 3), lin: x => x,
  back: x => 1 + 2.6 * Math.pow(x - 1, 3) + 1.6 * Math.pow(x - 1, 2),
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function mix(a, b, p) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * p;
  if (/^#\w{6}$/.test(a) && /^#\w{6}$/.test(b)) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(cl((v + (y[i] - v) * p) / 255) * 255).toString(16).padStart(2, '0')).join(''); }
  return p > 0 ? b : a;
}
class Track {
  constructor(v) { this.s = [{ t: -1e9, d: 0, a: v, b: v }]; }
  at(t) { let k = this.s.length - 1; while (k && this.s[k].t > t) k--; const s = this.s[k]; return s.d ? mix(s.a, s.b, EASE[s.e](cl((t - s.t) / s.d))) : s.b; }
  to(t, v, d = .5, e = 'io') { const a = this.at(t); this.s.push({ t, d, a, b: v, e }); this.s.sort((x, y) => x.t - y.t); return this; }
}

// ---------- drawing ----------
const scratch = createCanvas(8, 8).getContext('2d');
const FACE = { m: 'PM, Arial', h: 'PH, Arial', c: 'JB, Menlo' };
const measure = (s, z, f = 'm') => { scratch.font = `${z}px ${FACE[f]}`; return scratch.measureText(String(s)).width; };
const fitSize = (s, z, w, f) => Math.min(z, z * w / Math.max(1, Math.max(...String(s).split('\n').map(l => measure(l, z, f)))));
function text(g, s, x, y, z, c, f = 'm', align = 'center', o = 1) {
  if (o <= 0) return; g.save(); g.globalAlpha *= o; g.font = `${z}px ${FACE[f]}`; g.fillStyle = c; g.textAlign = align; g.textBaseline = 'middle';
  const L = String(s).split('\n'), lh = z * (f === 'h' ? 1.12 : 1.18); L.forEach((l, i) => g.fillText(l, x, y + (i - (L.length - 1) / 2) * lh + z * .04)); g.restore();
}
// A stroke that draws itself, with a soft glow underneath
function ink(g, d, c, p = 1, w = 5, dash) {
  if (p <= .002) return; let q = typeof d === 'string' ? new Path2D(d) : d; if (p < .999) { q = new Path2D(q); q.trim(0, p); }
  g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; if (dash) g.setLineDash(dash);
  const a = g.globalAlpha; g.lineWidth = w * 3; g.globalAlpha = a * .12; g.stroke(q); g.lineWidth = w; g.globalAlpha = a; g.stroke(q); g.restore();
}
const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}`; };
function fill(g, d, c, o) { g.save(); g.globalAlpha *= o; g.fillStyle = c; g.fill(typeof d === 'string' ? new Path2D(d) : d); g.restore(); }
let BACK; // the background never changes, so draw it once
const backdrop = () => { if (BACK) return BACK; BACK = createCanvas(W, H); const g = BACK.getContext('2d'); g.fillStyle = BG; g.fillRect(0, 0, W, H); const v = g.createRadialGradient(960, 560, 100, 960, 560, 1050); v.addColorStop(0, '#18212b'); v.addColorStop(1, BG); g.fillStyle = v; g.fillRect(0, 0, W, H); return BACK; };
const cross = (g, x, y, r, p = 1) => { fill(g, rr(x - r - 13, y - r - 13, 2 * r + 26, 2 * r + 26, 99), BG, cl(p * 3)); ink(g, `M${x - r} ${y - r}l${2 * r} ${2 * r}`, C.r, cl(p * 2), r * .4); ink(g, `M${x + r} ${y - r}l${-2 * r} ${2 * r}`, C.r, cl(p * 2 - 1), r * .4); };
const tick = (g, x, y, k = 1, p = 1, c = C.b) => ink(g, `M${x - 13 * k} ${y}l${10 * k} ${11 * k}l${18 * k} ${-23 * k}`, c, p, 7 * k);
const iconCache = {};
function icon(name) {
  if (iconCache[name]) return iconCache[name]; const N = ICONS[name]; if (!N) throw Error(`no icon "${name}" (see node_modules/lucide-static/icons)`);
  const k = 5.4, S = v => +v; // 24-unit icon drawn about 130px wide
  const parts = N.map(([tag, a]) => {
    let d; if (tag === 'path') d = a.d; else if (tag === 'line') d = `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
    else if (tag === 'rect') d = rr(S(a.x || 0), S(a.y || 0), S(a.width), S(a.height), S(a.rx || a.ry || 0));
    else if (tag === 'circle' || tag === 'ellipse') { const X = S(a.r || a.rx), Y = S(a.r || a.ry); d = `M${a.cx - X} ${a.cy}a${X} ${Y} 0 1 1 ${2 * X} 0a${X} ${Y} 0 1 1 ${-2 * X} 0`; }
    else d = 'M' + a.points.trim().split(/[\s,]+/).reduce((s, v, i) => s + (i ? (i % 2 ? ' ' : 'L') : '') + v, '') + (tag === 'polygon' ? 'z' : '');
    const q = new Path2D(); q.addPath(new Path2D(d), { a: k, b: 0, c: 0, d: k, e: -12 * k, f: -12 * k }); return q;
  });
  return iconCache[name] = parts;
}
// Friendly names for the parts every chapter uses
const ALIAS = { person: 'user', people: 'users', app: 'app-window', web: 'globe', cache: 'zap', queue: 'rows-3', worker: 'cog', file: 'file-text', warehouse: 'warehouse', table: 'table', index: 'list-tree', shop: 'store', router: 'waypoints', balancer: 'network', code: 'square-code', health: 'heart-pulse' };
const ICOL = { person: 'who', people: 'who', app: 'app', phone: 'app', smartphone: 'app', laptop: 'app', db: 'a', server: 'a', cache: 'y', queue: 'o', worker: 'b' };

// ---------- object types: size(o) -> [w, h] at scale 1, draw(g, o, v, p) around the centre ----------
const labelBox = o => { const L = o.labels.filter(Boolean); return L.length ? Math.max(...L.map(s => Math.max(...s.split('\n').map(l => measure(l, 36))))) : 0; };
const labelLines = o => Math.max(0, ...o.labels.filter(Boolean).map(s => s.split('\n').length));
const T = {
  icon: {
    size: o => [Math.max(o.panel ? 230 : o.icon === 'app' ? 160 : 140, labelBox(o) + (o.panel ? 30 : 0)), 140 + labelLines(o) * 44 + (o.panel ? 36 : 0)],
    draw(g, o, v, p) {
      const [w, h] = T.icon.size(o), n = labelLines(o), cy = -h / 2 + 70 + (o.panel ? 16 : 0);
      if (o.panel) { fill(g, rr(-w / 2, -h / 2, w, h, 12), v.c, .15 * p); fill(g, rr(-w / 2, -h / 2, 6, Math.max(6, h * p), 3), v.c, 1); }
      g.save(); g.translate(0, cy);
      if (o.icon === 'db') { fill(g, 'M-60 8c0 24 120 24 120 0v44c0 28-120 28-120 0z', v.c, .32 * p); ink(g, 'M-60-48a60 21 0 1 1 120 0a60 21 0 1 1-120 0v100c0 28 120 28 120 0v-100', v.c, p); ink(g, 'M-60 3c0 27 120 27 120 0', v.c, p); }
      else if (o.icon === 'app') { ink(g, rr(-78, -56, 156, 112, 13), v.c, p); ink(g, 'M-78-28h156', v.c, p); ink(g, 'M-54-6h44v38h-44zM12-4h46M12 14h46M12 32h28', v.c, cl(p * 1.6 - .6), 4); for (const i of [0, 1, 2]) fill(g, rr(-64 + i * 15, -46, 7, 7, 4), v.c, p); }
      else for (const q of icon(ALIAS[o.icon] || o.icon)) ink(g, q, v.c, p);
      g.restore();
      if (v.label) text(g, v.label, 0, cy + 70 + n * 22, 36, v.c, 'm', 'center', cl(p * 2 - 1) * v.labelPop);
    },
  },
  box: {
    size: o => [o.w || Math.max(180, Math.max(...o.texts.map(s => Math.max(...s.split('\n').map(l => measure(l, o.size || 40, o.font || 'm'))))) + 64), o.h || (o.sub ? 142 : 40 + Math.max(...o.texts.map(s => s.split('\n').length)) * (o.size || 40) * 1.4)],
    draw(g, o, v, p) {
      const [w, h] = T.box.size(o), z = fitSize(v.text, o.size || 40, w - 36, o.font || 'm'), s = o.sub;
      g.save(); const k = EASE.back(p); g.scale(k, k); fill(g, rr(-w / 2, -h / 2, w, h, 16), BG, .7); fill(g, rr(-w / 2, -h / 2, w, h, 16), v.c, .14); ink(g, rr(-w / 2, -h / 2, w, h, 16), v.c, 1, 4, o.dash && [12, 12]);
      text(g, v.text, 0, s ? -h * .14 : 0, z, o.tc ? col(o.tc) : v.c, o.font || 'm', 'center', v.labelPop); if (s) text(g, s, 0, h * .25, fitSize(s, 34, w - 36, 'h'), C.w, 'h'); g.restore();
    },
  },
  text: {
    size: o => { const z = o.size || 42, f = o.font || 'h'; return [Math.max(...o.texts.map(s => Math.max(...s.split('\n').map(l => measure(l, z, f))))) + 10, Math.max(...o.texts.map(s => s.split('\n').length)) * z * 1.2]; },
    draw(g, o, v, p) { const [w] = T.text.size(o), a = o.align || 'center'; text(g, v.text, a === 'left' ? -w / 2 : a === 'right' ? w / 2 : 0, 0, o.size || 42, v.c, o.font || 'h', a, p * v.labelPop); },
  },
  // A numbered log or a list. Rows are [key, text]; the key is optional.
  list: {
    size: o => { const n = Math.max(o.cap || 0, o.maxRows || 0, 1); return [o.w || 470, n * 78 - 12 + (o.title ? 54 : 0)]; },
    rowBox(o, i) { const [w, h] = T.list.size(o); return { x: -w / 2, y: -h / 2 + (o.title ? 54 : 0) + i * 78, w, h: 66 }; },
    draw(g, o, v, p, t) {
      const [w, h] = T.list.size(o); if (o.title) text(g, o.title, -w / 2 + 6, -h / 2 + 20, 34, v.c, 'm', 'left', p);
      for (const r of o.rows) {
        const s = r.show.at(t); if (s <= 0) continue; const i = r.pos.at(t), b = T.list.rowBox(o, i), c = r.c.at(t) || v.c, hot = r.hot.at(t), miss = r.miss.at(t), key = r.key.at(t), txt = r.text.at(t), kw = o.keyW || (key ? Math.max(104, measure(key, 34) + 34) : 0);
        g.save(); g.globalAlpha *= cl(s * 2) * (1 - r.gone.at(t)) * r.dim.at(t); g.translate(b.x + b.w / 2, b.y + 33); const k = .6 + .4 * EASE.back(cl(s)); g.scale(k, k);
        fill(g, rr(-w / 2, -33, w, 66, 10), BG, .6); fill(g, rr(-w / 2, -33, w, 66, 10), c, .17 * hot); ink(g, rr(-w / 2, -33, w, 66, 10), hot || miss ? c : mix(BG, c, .6), 1, 2.5 + 1.5 * Math.max(hot, miss), miss ? [12, 12] : null);
        if (key) text(g, key, -w / 2 + 24, 2, 34, c, 'm', 'left'); text(g, txt, -w / 2 + 24 + kw, 2, fitSize(txt, 39, w - kw - 40, 'h'), miss ? c : C.w, 'h', 'left');
        const st = r.strike.at(t); if (st > 0) ink(g, `M${-w / 2 + 14} 2H${w / 2 - 14}`, C.r, st, 5); g.restore();
      }
    },
  },
  table: {
    size: o => [o.cols.reduce((a, b) => a + b, 0), (Math.max(o.cap || 0, o.maxRows || 0) + (o.head ? 1 : 0)) * 64 + (o.title ? 56 : 0)],
    rowBox(o, i) { const [w, h] = T.table.size(o); return { x: -w / 2, y: -h / 2 + (o.title ? 56 : 0) + (o.head ? 64 : 0) + i * 64, w, h: 64 }; },
    draw(g, o, v, p, t) {
      const [w, h] = T.table.size(o), top = -h / 2 + (o.title ? 56 : 0), bh = h - (o.title ? 56 : 0); g.save(); g.globalAlpha *= cl(p * 1.5);
      if (o.title) text(g, o.title, -w / 2 + 6, -h / 2 + 20, 34, v.c, 'm', 'left'); fill(g, rr(-w / 2, top, w, bh, 12), BG, .6);
      if (o.head) { fill(g, rr(-w / 2, top, w, 64, 12), v.c, .16); let x = -w / 2; o.head.forEach((s, j) => { text(g, s, x + 20, top + 33, fitSize(s, 32, o.cols[j] - 28), v.c, 'm', 'left'); x += o.cols[j]; }); }
      for (const r of o.rows) { const s = r.show.at(t); if (s <= 0) continue; const b = T.table.rowBox(o, r.pos.at(t)), rc = r.c.at(t) || v.c, hot = r.hot.at(t); g.save(); g.globalAlpha *= s * (1 - r.gone.at(t)) * r.dim.at(t);
        if (hot) fill(g, rr(b.x + 4, b.y + 3, w - 8, 58, 8), rc, .24 * hot); let x = b.x; r.cells.forEach((q, j) => { const cc = q.c.at(t), ch = q.hot.at(t); if (ch) { fill(g, rr(x + 6, b.y + 5, o.cols[j] - 12, 54, 8), cc || C.y, .26 * ch); ink(g, rr(x + 6, b.y + 5, o.cols[j] - 12, 54, 8), cc || C.y, ch, 3); } const s = q.text.at(t); text(g, s, x + 20, b.y + 33, fitSize(s, 36, o.cols[j] - 30, 'h'), cc || (hot ? mix(C.w, rc, .35) : C.w), 'h', 'left'); x += o.cols[j]; });
        const st = r.strike.at(t); if (st > 0) ink(g, `M${b.x + 14} ${b.y + 33}H${b.x + w - 14}`, C.r, st, 5); g.restore(); if (r.pos.at(t) > 0 || o.head) { g.save(); g.globalAlpha *= .25 * s; g.fillStyle = v.c; g.fillRect(b.x + 8, b.y, w - 16, 2); g.restore(); } }
      ink(g, rr(-w / 2, top, w, bh, 12), mix(BG, v.c, .75), 1, 3); g.restore();
    },
  },
  code: {
    size: o => { const z = o.size || 32; return [o.w || Math.max(300, ...o.lines.map(l => measure(l, z, 'c'))) + 72, o.lines.length * z * 1.55 + 84]; },
    rowBox(o, i) { const z = o.size || 32, [w, h] = T.code.size(o); return { x: -w / 2, y: -h / 2 + 62 + i * z * 1.55, w, h: z * 1.5 }; },
    draw(g, o, v, p, t) {
      const z = o.size || 32, [w, h] = T.code.size(o); g.save(); g.globalAlpha *= cl(p * 2); fill(g, rr(-w / 2, -h / 2, w, h, 16), '#12161c', 1); ink(g, rr(-w / 2, -h / 2, w, h, 16), mix(BG, v.c, .7), 1, 3);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => fill(g, rr(-w / 2 + 24 + i * 24, -h / 2 + 22, 13, 13, 7), c, .9));
      if (o.title) text(g, o.title, 0, -h / 2 + 29, 26, C.g, 'h');
      const total = o.lines.reduce((a, l) => a + l.length, 0); let left = Math.floor(total * v.typed);
      o.lines.forEach((l, i) => { const b = T.code.rowBox(o, i), hot = o.lineHot[i].at(t); if (hot) { fill(g, rr(b.x + 8, b.y, w - 16, b.h, 6), C.y, .18 * hot); fill(g, rr(b.x + 8, b.y, 5, b.h, 2), C.y, hot); } const s = l.slice(0, left); left = Math.max(0, left - l.length);
        text(g, s, -w / 2 + 34, b.y + b.h / 2, z, /^\s*(--|#|\/\/)/.test(l) ? C.g : hot > .5 ? C.y : C.w, 'c', 'left'); }); g.restore();
    },
  },
  bars: {
    size: o => [o.w || Math.max(360, o.items.length * 130), (o.h || 320) + 60 + (o.title ? 54 : 0)],
    draw(g, o, v, p, t) {
      const [w, H0] = T.bars.size(o), h = o.h || 320, base = H0 / 2 - 56, slot = w / o.items.length, bw = Math.min(110, slot * .62); if (o.title) text(g, o.title, 0, -H0 / 2 + 20, 34, v.c, 'm', 'center', p); ink(g, `M${-w / 2} ${base}H${w / 2}`, '#39414c', p, 4);
      o.items.forEach((q, i) => { const val = q.val.at(t), bh = Math.max(3, Math.min(1.02, val / o.max) * (h - 50) * EASE.out(cl(p))), x = -w / 2 + slot * (i + .5), c = q.c.at(t) || v.c; fill(g, rr(x - bw / 2, base - bh, bw, bh, 8), c, .35); ink(g, rr(x - bw / 2, base - bh, bw, bh, 8), c, 1, 3.5); text(g, q.label, x, base + 32, fitSize(q.label, 32, slot - 8, 'h'), C.w, 'h', 'center', p);
        if (o.values !== false) { const s = (o.fmt ? o.fmt(val) : Math.round(val).toLocaleString('en-US')) + (o.unit || ''); text(g, s, x, base - bh - 26, fitSize(s, 32, slot - 6), c, 'm', 'center', p); } });
    },
  },
  // A line chart. pts are [x, y] in 0..1; marks are [x, y, label, colour]
  curve: {
    size: o => [o.w || 760, (o.h || 420) + 70],
    draw(g, o, v, p, t) {
      const w = o.w || 760, h = o.h || 420, x0 = -w / 2, y0 = h / 2 - 35, X = x => x0 + x * w, Y = y => y0 - y * (h - 10); ink(g, `M${x0} ${y0 - h + 10}V${y0}H${-x0}`, '#4a5462', cl(p * 2), 4);
      if (o.xlabel) text(g, o.xlabel, 0, y0 + 38, 34, C.g, 'h'); if (o.ylabel) { g.save(); g.translate(x0 - 30, 0); g.rotate(-Math.PI / 2); text(g, o.ylabel, 0, 0, 34, C.g, 'h'); g.restore(); }
      for (const s of o.series) { const q = s.p.at(t); if (q > 0) { ink(g, 'M' + s.pts.map(([x, y]) => X(x) + ' ' + Y(y)).join('L'), col(s.c || 'a'), q, 6, s.dash && [10, 14]); if (s.label && q > .95) { const e = s.pts[s.pts.length - 1]; text(g, s.label, X(e[0]) - 10, Y(e[1]) - 34, 34, col(s.c || 'a'), 'm', 'right'); } } }
      for (const m of o.marks) { const q = m.p.at(t); if (q > 0) { const c = col(m.c || 'y'); if (m.line) ink(g, `M${X(m.x)} ${y0}V${Y(1)}`, c, q, 3, [8, 12]); g.save(); g.translate(X(m.x), Y(m.y)); g.scale(EASE.back(q), EASE.back(q)); fill(g, rr(-11, -11, 22, 22, 11), c, 1); g.restore(); text(g, m.label, X(m.x) + (m.dx || 0), Y(m.y) + (m.dy || -40), 34, c, 'm', 'center', q); } }
    },
  },
  // A row or grid of cells: partitions, seats, blocks, buckets
  grid: {
    size: o => [o.nx * (o.cw + o.gap) - o.gap, o.ny * (o.ch + o.gap) - o.gap + (o.title ? 54 : 0)],
    rowBox(o, i) { const [w, h] = T.grid.size(o); return { x: -w / 2 + (i % o.nx) * (o.cw + o.gap), y: -h / 2 + (o.title ? 54 : 0) + Math.floor(i / o.nx) * (o.ch + o.gap), w: o.cw, h: o.ch }; },
    draw(g, o, v, p, t) {
      const [w, h] = T.grid.size(o); if (o.title) text(g, o.title, -w / 2 + 4, -h / 2 + 20, 34, v.c, 'm', 'left', p);
      o.cells.forEach((q, i) => { const b = T.grid.rowBox(o, i), s = EASE.back(cl(p * 1.6 - .6 * i / o.cells.length)); if (s <= 0) return; const c = q.c.at(t) || v.c, on = q.on.at(t), tx = q.text.at(t); g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(s * q.pop.at(t), s * q.pop.at(t)); fill(g, rr(-b.w / 2, -b.h / 2, b.w, b.h, 10), BG, .6); fill(g, rr(-b.w / 2, -b.h / 2, b.w, b.h, 10), c, .08 + .3 * on); ink(g, rr(-b.w / 2, -b.h / 2, b.w, b.h, 10), mix(mix(BG, c, .55), c, on), 1, 3); if (tx !== '') text(g, tx, 0, 0, fitSize(tx, o.size || 34, b.w - 12, o.font || 'm'), mix(C.w, c, on), o.font || 'm'); g.restore(); });
    },
  },
  axis: {
    size: o => [o.w || 1200, 130],
    draw(g, o, v, p, t) {
      const w = o.w || 1200, X = n => -w / 2 + (n - o.from) / (o.to - o.from) * w; ink(g, `M${-w / 2} 0H${w / 2}`, '#4a5462', p, 6); const at = o.pos.at(t); if (at > o.from) ink(g, `M${-w / 2} 0H${X(at)}`, v.c, 1, 6);
      for (const m of o.marks) { const s = m.p.at(t); if (s > 0) { const c = col(m.c || v.c), side = m.up ? -1 : 1; fill(g, rr(X(m.at) - 12, -12, 24, 24, 12), c, s); text(g, m.label, X(m.at), side * 46, 34, c, 'h', 'center', s); } }
      if (o.head) { fill(g, rr(X(at) - 16, -16, 32, 32, 16), v.c, p); }
    },
  },
  ticket: {
    size: () => [770, 380],
    draw(g, o, v, p) { const w = 770, h = 380, k = EASE.back(p); g.save(); g.scale(k, k); g.rotate((o.tilt || 0) * Math.PI / 180); fill(g, rr(-w / 2, -h / 2, w, h, 26), '#14181e', 1); fill(g, rr(-w / 2, -h / 2, 46, h, 22), v.c, 1); ink(g, rr(-w / 2, -h / 2, w, h, 26), v.c); text(g, o.head || '', -270, -118, 32, C.g, 'm', 'left'); text(g, v.text, -270, -44, fitSize(v.text, 76, 330), v.c, 'm', 'left'); (o.lines || []).forEach((l, i) => text(g, l, -270, 46 + i * 56, 42, i ? C.g : C.w, 'h', 'left')); text(g, o.bigLabel || '', 200, -88, 32, C.g); text(g, o.big || '', 200, 16, fitSize(o.big || '', 130, 300), C.w); g.restore(); },
  },
  region: {
    size: o => [o.w, o.h],
    draw(g, o, v, p) { fill(g, rr(-o.w / 2, -o.h / 2, o.w, o.h, 22), v.c, .06 * p); ink(g, rr(-o.w / 2, -o.h / 2, o.w, o.h, 22), mix(BG, v.c, .7), p, 3, o.solid ? null : [10, 14]); if (v.label) text(g, v.label, -o.w / 2 + 26, -o.h / 2 + 34, 34, v.c, 'm', 'left', p); },
  },
};
const TYPES = Object.keys(T).filter(k => k !== 'icon');

// ---------- the director: what a chapter script talks to ----------
class Video {
  constructor(title, script) { this.title = title; this.parts = []; this.sections = []; script(this); }
  // --- narration ---
  section(title, fig) { this.sections.push({ title, fig, i: this.parts.length }); return this; }
  say(...bits) { this.parts.push({ say: bits, sec: this.sections.length - 1 }); return this; }
  pause(sec, fn) { this.parts.push({ gap: sec, fn, sec: this.sections.length - 1 }); return this; }
  think(sec = 3) { return this.pause(sec, v => { v.hud.push({ kind: 'think', t0: v.t, t1: v.t + sec }); v.act(v.t, sec); }); }
  // Narration chunks, one per section, in spoken and displayed form
  chunks() {
    const out = this.sections.map(() => ({ spoken: '', map: [] })); let line = 0;
    this.parts.forEach((p, pi) => { const o = out[p.sec]; if (!o) throw Error('call v.section() before v.say()'); if (p.gap) { o.map.push({ gap: p.gap, fn: p.fn, at: o.spoken.length }); return; }
      if (o.spoken) o.spoken += '\n'; line++;
      p.say.forEach((b, k) => { if (typeof b === 'function') { o.map.push({ fn: b, at: null }); return; } let s = b; if (typeof s !== 'string') throw Error('say() takes text and functions'); if (o.spoken && !/\s$/.test(o.spoken) && !/^[\s.,?!:;]/.test(s)) o.spoken += ' ';
        for (const m of o.map) if (m.at === null) m.at = o.spoken.length + (s.match(/^\s*/)[0].length);
        for (const q of s.split(/(\{[^|{}]+\|[^{}]+\})/)) { const m = q.match(/^\{([^|]+)\|(.+)\}$/); const a = o.spoken.length; o.spoken += m ? m[2] : q; o.map.push({ show: m ? m[1] : q, a, b: o.spoken.length, line }); } });
      for (const m of o.map) if (m.at === null) m.at = o.spoken.length; });
    return out;
  }
  // timing: per section {start:[], end:[]} in seconds per spoken character
  build(timing) {
    Object.assign(this, { objs: [], ids: {}, links: [], hud: [], packets: [], flows: [], cams: [], act_: [], sfxs: [], shakes: [], flashes: [], titles: [], cues: [], warn: [], t: 0, clockOn: false, focusIds: null, caption: [] });
    let base = .35; const calls = [], audio = [];
    this.chunks().forEach((o, si) => {
      const T0 = timing[si], end = T0.end[T0.end.length - 1] ?? 0, gaps = o.map.filter(m => m.gap), sh = (i) => gaps.reduce((s, x) => s + (x.at <= i ? x.gap : 0), 0), pieces = []; let from = 0;
      const time = i => base + (i >= T0.start.length ? end : T0.start[i]);
      this.sections[si].start = si ? base - .25 : 0;
      for (const x of gaps) { const cut = x.at >= T0.start.length ? end : (T0.end[x.at - 2] + T0.start[x.at]) / 2 || T0.start[x.at]; x.cut = x.at === 0 ? 0 : cut; }
      for (const m of o.map) { if (m.gap) { const g0 = base + m.cut + gaps.filter(x => gaps.indexOf(x) < gaps.indexOf(m)).reduce((s, x) => s + x.gap, 0); calls.push({ t: g0 + .1, fn: m.fn }); } else if (m.fn) { let extra = sh(m.at); calls.push({ t: time(m.at) + extra, fn: m.fn }); } else if (m.show.trim()) for (const w of m.b - m.a && m.show !== o.spoken.slice(m.a, m.b) ? [[m.show, m.a, m.b]] : [...o.spoken.slice(m.a, m.b).matchAll(/\S+/g)].map(x => [x[0], m.a + x.index, m.a + x.index + x[0].length])) this.caption.push({ w: w[0], glue: w[1] > 0 && !/\s/.test(o.spoken[w[1] - 1]), a: time(w[1]) + sh(w[1]), b: base + (T0.end[w[2] - 1] ?? end) + sh(w[1]), line: m.line }); }
      for (const x of gaps) { pieces.push({ from, to: x.cut, at: base + from + pieces.reduce((s, q) => s + q.gap, 0), gap: x.gap }); from = x.cut; }
      pieces.push({ from, to: end + .25, at: base + from + pieces.reduce((s, q) => s + q.gap, 0), gap: 0 }); audio.push(pieces);
      base += end + gaps.reduce((s, x) => s + x.gap, 0) + (si < this.sections.length - 1 ? .55 : 0);
    });
    this.audio = audio; this.dur = base + 1.4;
    calls.sort((a, b) => a.t - b.t); for (const c of calls) { this.t = Math.max(0, c.t - .12); this.cues.push(this.t); if (c.fn) c.fn(this); }
    this.finish(); return this;
  }
  after(sec, fn) { const t = this.t; this.t = t + sec; fn(this); this.t = t; return this; }
  act(t, d) { this.act_.push([t - .04, t + d + .06]); }
  sfx(k, at = 0) { this.sfxs.push([this.t + at, k]); return this; }
  get(id) { const o = this.ids[id]; if (!o) throw Error(`no object "${id}" on screen at ${this.t.toFixed(1)}s`); return o; }
  // --- objects ---
  add(type, id, o = {}) {
    if (typeof id !== 'string') throw Error('add(type, id, options)'); if (this.ids[id] && this.ids[id].off > this.t) throw Error(`"${id}" is already on screen; hide or clear it first`);
    const isIcon = !T[type] || type === 'icon'; if (isIcon && type !== 'db') icon(ALIAS[type] || type);
    if (o.x === undefined || o.y === undefined) throw Error(`"${id}" needs x and y`);
    const q = { ...o, id, type: isIcon ? 'icon' : type, icon: type, t0: this.t, off: Infinity, labels: [o.label], texts: [String(o.text ?? '')], tr: {}, badges: [], z: type === 'region' ? 0 : 1 };
    if (isIcon && o.panel === undefined) q.panel = type === 'db' || type === 'server';
    const c = col(o.c || ICOL[type] || 'a'); const V = { x: o.x, y: o.y, k: o.k || 1, c, dim: 1, o: 1, label: o.label || '', text: String(o.text ?? ''), typed: 0, labelPop: 1 };
    for (const k in V) q.tr[k] = new Track(V[k]); q.tr.p = new Track(0).to(this.t, 1, { icon: .8, region: .8, curve: .8, text: .35 }[q.type] || .45, q.type === 'icon' ? 'io' : 'lin');
    if (q.type === 'list' || q.type === 'table') { const rows = o.rows || []; q.rows = []; q.maxRows = 0; rows.forEach((r, i) => this.after(i * .14, () => this._row(q, r))); }
    if (q.type === 'code') { q.lines = o.lines; q.lineHot = o.lines.map(() => new Track(0)); const d = o.type === 0 ? .01 : Math.min(2.4, o.lines.join('').length / 60); q.tr.typed.to(this.t + .2, 1, d, 'lin'); this.act(this.t, d + .3); }
    if (q.type === 'bars') { q.items = o.items.map(([label, val, c]) => ({ label, val: new Track(val), c: new Track(c ? col(c) : '') })); q.max = o.max || Math.max(...o.items.map(i => i[1])) * 1.1; }
    if (q.type === 'curve') { q.series = (o.series || [{ pts: o.pts, c: o.c }]).map((s, i) => ({ ...s, p: new Track(0).to(this.t + .4 + i * .3, s.wait ? 0 : 1, 1.2) })); q.marks = []; this.act(this.t, 1.9 + q.series.length * .3); }
    if (q.type === 'grid') { Object.assign(q, { nx: o.nx || 1, ny: o.ny || 1, cw: o.cw || 96, ch: o.ch || o.cw || 72, gap: o.gap ?? 12 }); q.cells = Array.from({ length: q.nx * q.ny }, (_, i) => ({ text: new Track(String((o.cells || [])[i] ?? '')), c: new Track(''), on: new Track(0), pop: new Track(1) })); }
    if (q.type === 'axis') { q.pos = new Track(o.from ?? 0); q.from = o.from ?? 0; q.to = o.to ?? 100; q.marks = (o.marks || []).map(m => ({ at: m[0], label: m[1], c: m[2], up: m[3], p: new Track(1) })); }
    this.objs.push(q); this.ids[id] = q; this.act(this.t, .9); if (this.focusIds) this.focusIds.add(id); return this;
  }
  _row(q, r) { const a = Array.isArray(r) ? r : ['', r], n = q.rows.filter(x => !x.removed).length, x = { key: new Track(q.type === 'list' ? String(a[0]) : ''), text: new Track(q.type === 'list' ? String(a[1] ?? '') : ''), pos: new Track(n), show: new Track(0).to(this.t, 1, .35, 'lin'), c: new Track(''), hot: new Track(0), miss: new Track(0), gone: new Track(0), dim: new Track(1), strike: new Track(0) }; if (q.type === 'table') x.cells = a.map(s => ({ text: new Track(String(s)), c: new Track(''), hot: new Track(0) })); q.rows.push(x); q.maxRows = Math.max(q.maxRows, n + 1); this.act(this.t, .4); return x; }
  row(id, r, o = {}) { const q = this.get(id), x = this._row(q, r); this._rowSet(q, x, o); this.sfx('tick'); return this; }
  _rowSet(q, x, o) { const t = this.t; if (o.c !== undefined) x.c.to(t, o.c ? col(o.c) : '', .3); if (o.hot !== undefined) x.hot.to(t, +o.hot, .3); if (o.miss !== undefined) x.miss.to(t, +o.miss, .3); if (o.dim !== undefined) x.dim.to(t, o.dim ? .3 : 1, .3); if (o.strike) x.strike.to(t, 1, .4); if (o.text !== undefined) x.text.to(t, String(o.text), 0); if (o.key !== undefined) x.key.to(t, String(o.key), 0); this.act(t, .5); }
  // Change row i (negative counts from the end): {hot, miss, c, dim, strike, text, key}
  setRow(id, i, o) { const q = this.get(id), R = q.rows.filter(x => !x.removed), x = R[i < 0 ? R.length + i : i]; if (!x) throw Error(`"${id}" has no row ${i}`); this._rowSet(q, x, o); return this; }
  dropRow(id, i) { const q = this.get(id), R = q.rows.filter(x => !x.removed), k = i < 0 ? R.length + i : i, x = R[k]; if (!x) throw Error(`"${id}" has no row ${i}`); x.removed = true; x.gone.to(this.t, 1, .3); R.slice(k + 1).forEach((r, j) => r.pos.to(this.t + .2, k + j, .4)); this.act(this.t, .7); return this; }
  cell(id, i, j, o = {}) { // table: (row, col, opts); grid: (index, opts)
    const q = this.get(id), t = this.t; if (q.type === 'grid') { o = j || {}; const list = Array.isArray(i) ? i : [i]; list.forEach((n, m) => { const x = q.cells[n]; if (!x) throw Error(`"${id}" has no cell ${n}`); const u = t + (o.stagger ?? .05) * m; if (o.c !== undefined) x.c.to(u, o.c ? col(o.c) : '', .3); if (o.on !== undefined) x.on.to(u, +o.on, .3); if (o.text !== undefined) x.text.to(u, String(o.text), 0); x.pop.to(u, 1.14, .14).to(u + .14, 1, .2); this.act(u, .4); }); return this; }
    const R = q.rows.filter(x => !x.removed), x = (R[i < 0 ? R.length + i : i] || { cells: [] }).cells[j]; if (!x) throw Error(`"${id}" has no cell ${i},${j}`); if (o.text !== undefined) x.text.to(t, String(o.text), 0); if (o.c !== undefined) x.c.to(t, o.c ? col(o.c) : '', .3); x.hot.to(t, +(o.hot ?? 1), .3); this.act(t, .5); return this;
  }
  line(id, ...n) { const q = this.get(id); q.lineHot.forEach((x, i) => x.to(this.t, n.includes(i) ? 1 : 0, .25)); this.act(this.t, .4); return this; } // highlight code lines
  bar(id, i, val, c) { const q = this.get(id), x = q.items[i]; if (!x) throw Error(`"${id}" has no bar ${i}`); x.val.to(this.t, val, .8); if (c) x.c.to(this.t, col(c), .4); this.act(this.t, .9); return this; }
  series(id, i) { this.get(id).series[i].p.to(this.t, 1, 1.2); this.act(this.t, 1.4); return this; }
  mark(id, x, y, label, o = {}) { const q = this.get(id); if (q.type === 'axis') q.marks.push({ at: x, label: y, ...(typeof label === 'object' ? label : {}), p: new Track(0).to(this.t, 1, .35) }); else q.marks.push({ x, y, label, ...o, p: new Track(0).to(this.t, 1, .35, 'lin') }); this.act(this.t, .5); return this; }
  move(id, o, d = .8) { const q = this.get(id); for (const k of ['x', 'y', 'k']) if (o[k] !== undefined) q.tr[k].to(this.t, o[k], d); this.act(this.t, d); return this; }
  set(id, o) { const q = this.get(id), t = this.t; if (o.c) q.tr.c.to(t, col(o.c), .4); for (const k of ['label', 'text']) if (o[k] !== undefined) { q[k + 's'].push(String(o[k])); q.tr[k].to(t + .12, String(o[k]), 0); q.tr.labelPop.to(t, 0, .12, 'lin').to(t + .12, 1, .25, 'out'); } this.act(t, .5); return this; }
  play(id, to, d = 2) { this.get(id).pos.to(this.t, to, d, 'lin'); this.act(this.t, d); return this; } // move an axis playhead
  badge(id, kind = 'ok', o = {}) { const q = this.get(id); q.badges.push({ kind, t: this.t, off: o.for ? this.t + o.for : Infinity }); this.act(this.t, .6); if (o.for) this.act(this.t + o.for, .3); this.sfx(kind === 'ok' ? 'ding' : 'tick'); return this; }
  unbadge(...ids) { for (const id of ids) for (const b of this.get(id).badges) b.off = Math.min(b.off, this.t); this.act(this.t, .3); return this; }
  fail(id, o = {}) { this.badge(id, 'x'); this.sfxs.pop(); this.set(id, { c: 'r', ...o }); this.shakes.push(this.t); this.act(this.t, .9); this.sfx('thud'); if (o.flash !== false) this.flashes.push(this.t); return this; }
  fix(id, o = {}) { this.unbadge(id); this.set(id, { c: 'a', ...o }); return this; }
  hide(...ids) { for (const id of ids) { const q = this.get(id); q.tr.o.to(this.t, 0, .35); q.off = this.t; } for (const l of this.links) if ((ids.includes(l.a.id) || ids.includes(l.b.id)) && l.off === Infinity) { l.off = this.t; } for (const f of this.flows) if (f.path.some(o => ids.includes(o.id)) && f.end === undefined) { f.off = Math.min(f.off, this.t); f.end = this.t; } this.act(this.t, .4); return this; }
  clear(...keep) { this.hide(...Object.keys(this.ids).filter(i => this.ids[i].off === Infinity && !keep.includes(i))); this.unfocus(); return this; }
  // --- links and movement ---
  link(a, b, o = {}) { const l = { ...o, a: this.get(a), b: this.get(b), t0: this.t, off: Infinity, c: new Track(col(o.c || 'g')), p: new Track(0).to(this.t, 1, .5), dim: new Track(1), x: new Track(0), label: new Track(o.label || '') }; this.links.push(l); this.act(this.t, .6); return this; }
  _link(a, b) { const l = this.links.filter(l => l.a.id === a && l.b.id === b && l.off > this.t).pop(); if (!l) throw Error(`no link ${a} -> ${b}`); return l; }
  setLink(a, b, o) { const l = this._link(a, b); if (o.c) l.c.to(this.t, col(o.c), .4); if (o.label !== undefined) l.label.to(this.t, o.label, 0); if (o.dash !== undefined) l.dash = o.dash; this.act(this.t, .5); return this; }
  cut(a, b) { const l = this._link(a, b); l.x.to(this.t, 1, .4, 'lin'); l.c.to(this.t, C.r, .3); this.act(this.t, .5); this.sfx('low'); return this; }
  mend(a, b, c = 'g') { const l = this._link(a, b); l.x.to(this.t, 0, .3); l.c.to(this.t, col(c), .3); this.act(this.t, .5); return this; }
  unlink(a, b) { this._link(a, b).off = this.t; this.act(this.t, .4); return this; }
  // A message that travels from object to object. {c, d: seconds, lost: true} drops it part-way.
  send(ids, txt, o = {}) { const P = ids.map(i => this.get(i)), d = o.d || .55 * (P.length - 1) + .45; this.packets.push({ P, txt, c: col(o.c || 'y'), t0: this.t, d, lost: o.lost }); this.act(this.t, d + .7); this.sfx('whoosh'); return this; }
  // Continuous traffic along a path until stopped: {c, gap: seconds between dots, d: seconds to cross}
  flow(id, ids, o = {}) { this.flows.push({ id, path: ids.map(i => this.get(i)), c: col(o.c || 'y'), gap: o.gap || .5, d: o.d || 1.2, t0: this.t, off: Infinity }); return this; }
  stop(...ids) { for (const f of this.flows) if (ids.includes(f.id) && f.off === Infinity) f.off = this.t; return this; }
  // --- attention ---
  focus(...ids) { ids.forEach(i => this.get(i)); this.focusIds = new Set(ids); for (const q of this.objs) if (q.off === Infinity) q.tr.dim.to(this.t, ids.includes(q.id) ? 1 : .2, .45); for (const l of this.links) if (l.off === Infinity) l.dim.to(this.t, ids.includes(l.a.id) && ids.includes(l.b.id) ? 1 : .2, .45); this.act(this.t, .5); return this; }
  unfocus() { this.focusIds = null; for (const q of this.objs) if (q.off === Infinity) q.tr.dim.to(this.t, 1, .45); for (const l of this.links) if (l.off === Infinity) l.dim.to(this.t, 1, .45); this.act(this.t, .5); return this; }
  // Frame the given objects, or everything on screen
  cam(...a) { const o = typeof a[a.length - 1] === 'object' ? a.pop() : {}; a.forEach(i => this.get(i)); const all = !a.length || a[0] === 'all'; this.cams.push({ t: this.t, objs: all ? null : a.map(i => this.ids[i]), max: o.max || 1.5, d: o.d || 1 }); this.act(this.t, (o.d || 1) + .1); return this; }
  ring(id, row) { this.hud.push({ kind: 'ring', o: this.get(id), row, t0: this.t, t1: Infinity }); this.act(this.t, .7); this.sfx('scratch'); return this; }
  unring() { for (const h of this.hud) if (h.kind === 'ring' && h.t1 === Infinity && h.o.off === Infinity) { h.t1 = this.t; } this.act(this.t, .3); return this; }
  bracket(a, ra, b, rb, o = {}) { this.hud.push({ kind: 'bracket', a: this.get(a), ra, b: this.get(b), rb, c: col(o.c || 'r'), side: o.side || 'right', t0: this.t, t1: Infinity }); this.act(this.t, .8); return this; }
  // --- fixed overlay ---
  head(s, sub = '', c = 'y') { for (const h of this.titles) h.t1 = Math.min(h.t1, this.t - .05); this.titles.push({ s, sub, c: col(c), t0: this.t, t1: Infinity }); this.act(this.t - .3, 1.3); return this; }
  big(s, sub = '', c = 'y') { this.unbig(); this.hud.push({ kind: 'big', s, sub, c: col(c), t0: this.t, t1: Infinity }); this.act(this.t, 1.4); this.sfx('whoosh'); return this; }
  unbig() { for (const h of this.hud) if (h.kind === 'big' && h.t1 === Infinity) { h.t1 = this.t; this.act(this.t, .5); } return this; }
  clock(from, to, unit = ' ms') { this.clk = { kind: 'clock', from, to, unit, pos: new Track(from), marks: [], c: new Track(C.y), t0: this.t, t1: Infinity }; this.hud.push(this.clk); this.act(this.t, .5); return this; }
  tick(to, d = 1, label, c) { this.clk.pos.to(this.t, to, d, 'lin'); if (label) this.clk.marks.push({ at: to, label, c: col(c || 'b'), t: this.t + d }); if (c === 'r') this.clk.c.to(this.t + d, C.r, .2); this.act(this.t, d + .5); return this; }
  noclock() { this.clk.t1 = this.t; this.act(this.t, .5); return this; }

  // ---------- geometry ----------
  bbox(q, t) { const [w, h] = T[q.type].size(q), k = q.tr.k.at(t), x = q.tr.x.at(t), y = q.tr.y.at(t); return [x - w * k / 2, y - h * k / 2, x + w * k / 2, y + h * k / 2]; }
  rowRect(q, i, t) { const n = i < 0 ? q.rows.length + i : i, b = T[q.type].rowBox(q, q.rows ? (q.rows[n] ? q.rows[n].pos.at(t) : n) : n), k = q.tr.k.at(t), x = q.tr.x.at(t), y = q.tr.y.at(t); return [x + b.x * k, y + b.y * k, x + (b.x + b.w) * k, y + (b.y + b.h) * k]; }
  ringBox(q, t) { if (q.type !== 'ticket') return this.bbox(q, t); const k = q.tr.k.at(t), x = q.tr.x.at(t), y = q.tr.y.at(t), a = (q.tilt || 0) * Math.PI / 180, cx = x + 200 * k * Math.cos(a), cy = y + 200 * k * Math.sin(a); return [cx - 135 * k, cy - 95 * k, cx + 135 * k, cy + 95 * k]; }
  live(q, t) { return t >= q.t0 && t < q.off + .35; }
  safe(t) { const c = this.hud.some(h => h.kind === 'clock' && t >= h.t0 - .01 && t < h.t1), head = this.titles.some(h => t >= h.t0 - .3 && t < h.t1); return [80, head ? 205 : 80, 1840, c ? 905 : 1015]; }
  finish() {
    for (const h of this.hud) if (h.t1 === Infinity) h.t1 = h.kind === 'big' || h.kind === 'clock' ? Infinity : h.kind === 'think' ? h.t1 : Math.min(...[h.o, h.a, h.b].filter(Boolean).map(o => o.off));
    for (const f of this.flows) this.act(f.t0, Math.min(f.off, this.dur) - f.t0 + f.d); this.act(this.dur - .6, 1); this.act(0, .1);
    // Resolve each camera shot once final sizes are known
    let prev = [960, 540, 1]; this.camT = this.cams.sort((a, b) => a.t - b.t).map((c, i) => { const next = (this.cams[i + 1] || { t: this.dur }).t, u = Math.min(c.t + 1.2, Math.max(c.t + .05, next - .02)), L = (c.objs || this.objs.filter(q => this.live(q, u) && q.off > u)); if (!L.length) return { ...c, v: prev };
      const b = L.map(q => this.bbox(q, u)), x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[2])), y1 = Math.max(...b.map(q => q[3])), s = this.safe(u), z = Math.min(c.max, (s[2] - s[0]) / (x1 - x0), (s[3] - s[1]) / (y1 - y0)), sx = (s[0] + s[2]) / 2, sy = (s[1] + s[3]) / 2; return { ...c, v: prev = [(x0 + x1) / 2 - (sx - 960) / z, (y0 + y1) / 2 - (sy - 540) / z, z] }; });
    // Merge the spans in which something moves; every other frame can be reused
    const A = this.act_.sort((a, b) => a[0] - b[0]), M = []; for (const [a, b] of A) { const l = M[M.length - 1]; if (l && a <= l[1]) l[1] = Math.max(l[1], b); else M.push([a, b]); } this.busy = M;
  }
  camera(t) { let v = [960, 540, 1]; for (const c of this.camT) { if (t < c.t) break; const p = EASE.io(cl((t - c.t) / c.d)); v = v.map((a, i) => i === 2 ? a * Math.pow(c.v[2] / a, p) : a + (c.v[i] - a) * p); } let [x, y, z] = v; for (const s of this.shakes) if (t > s && t < s + 1) { const e = Math.exp(-(t - s) * 5) * 15; x += Math.sin(t * 71) * e; y += Math.cos(t * 83) * e; } return [x, y, z]; }
  static(t, dt) { return !this.busy.some(([a, b]) => a < t + dt && b > t); }
  // Where a straight line from the centre of box b towards (x, y) leaves the box
  edge(b, x, y, pad = 14) { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, dx = x - cx, dy = y - cy, hw = (b[2] - b[0]) / 2 + pad, hh = (b[3] - b[1]) / 2 + pad, s = Math.min(1, 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh, 1e-6)); return [cx + dx * s, cy + dy * s]; }
  ends(l, t) { const A = this.bbox(l.a, t), B = this.bbox(l.b, t), a = [(A[0] + A[2]) / 2, (A[1] + A[3]) / 2], b = [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2], s = l.shift || 0, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / L * s, oy = (b[0] - a[0]) / L * s; const e = this.edge(A, ...b), f = this.edge(B, ...a); return [e[0] + ox, e[1] + oy, f[0] + ox, f[1] + oy]; }

  labelAt(l, t) { const [x1, y1, x2, y2] = this.ends(l, t), n = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / n, uy = (y2 - y1) / n, w = measure(l.label.at(t), 34, 'h'), d = w / 2 * Math.abs(uy) + 17 * Math.abs(ux) + 14 + 16 * l.x.at(t); let nx = -uy, ny = ux; if (Math.abs(ux) > .3 ? ny > 0 : nx < 0) { nx = -nx; ny = -ny; } if (l.side === 'below' || l.side === 'left') { nx = -nx; ny = -ny; } return [(x1 + x2) / 2 + nx * d, (y1 + y2) / 2 + ny * d]; }

  // ---------- one frame ----------
  frame(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(backdrop(), 0, 0);
    const [cx, cy, z] = this.camera(t); g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-cx, -cy);
    const L = this.objs.filter(q => this.live(q, t)); for (const q of L.filter(q => q.z === 0)) this.obj(g, q, t);
    for (const l of this.links) { const o = cl(1 - (t - l.off) / .3) * (t < l.t0 ? 0 : 1) * l.dim.at(t); if (o <= 0) continue; g.save(); g.globalAlpha = o; const [x1, y1, x2, y2] = this.ends(l, t), p = l.p.at(t), n = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / n, uy = (y2 - y1) / n, c = l.c.at(t); if (n > 24) { ink(g, `M${x1} ${y1}L${x1 + (x2 - x1) * p} ${y1 + (y2 - y1) * p}`, c, 1, 4, l.dash && [3, 16]);
        const hd = (x, y, s) => { for (const k of [1, -1]) ink(g, `M${x - s * ux * 20 - uy * k * 12} ${y - s * uy * 20 + ux * k * 12}L${x} ${y}`, c, 1, 4); }; if (p > .95 && !l.plain) { hd(x2, y2, 1); if (l.both) hd(x1, y1, -1); } }
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, s = l.label.at(t), [lx, ly] = this.labelAt(l, t); if (s && p > .5) text(g, s, lx, ly, 34, c === C.g ? C.w : c, 'h', 'center', cl(p * 2 - 1)); const X = l.x.at(t); if (X > 0) cross(g, mx, my, 20, X); g.restore(); }
    for (const q of L.filter(q => q.z)) this.obj(g, q, t);
    for (const h of this.hud) if (t >= h.t0 && t < h.t1 + .3 && (h.kind === 'ring' || h.kind === 'bracket')) { const p = EASE.io(cl((t - h.t0) / .6)); g.save(); g.globalAlpha = cl(1 - (t - h.t1) / .3); if (h.kind === 'ring') { const b = h.row === undefined ? this.ringBox(h.o, t) : this.rowRect(h.o, h.row, t), X = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2, a = (b[2] - b[0]) / 2 + 26, c = (b[3] - b[1]) / 2 + 20; ink(g, `M${X - a} ${Y + 6}C${X - a - 6} ${Y - c * 1.25} ${X + a * .7} ${Y - c * 1.4} ${X + a} ${Y - 4}C${X + a * 1.05} ${Y + c * 1.25} ${X - a * .8} ${Y + c * 1.4} ${X - a + 4} ${Y - 14}`, C.y, p, 6); } else { const s = h.side === 'left' ? 0 : 2, k = s ? 1 : -1, a = this.rowRect(h.a, h.ra, t), b = this.rowRect(h.b, h.rb, t), X = (s ? Math.max(a[2], b[2]) : Math.min(a[0], b[0])) + 54 * k; ink(g, `M${a[s] + 14 * k} ${(a[1] + a[3]) / 2}H${X}V${(b[1] + b[3]) / 2}H${b[s] + 14 * k}`, h.c, p, 6); } g.restore(); }
    for (const f of this.flows) { if (t < f.t0 || t > (f.end ?? Infinity) + .25) continue; const pt = this.pathOf(f.path, t); for (let i = Math.max(0, Math.floor((t - f.t0 - f.d) / f.gap)); f.t0 + i * f.gap <= Math.min(t, f.off); i++) { const p = (t - f.t0 - i * f.gap) / f.d; if (p < 0 || p > 1) continue; const [x, y] = pt(p); fill(g, rr(x - 17, y - 17, 34, 34, 17), f.c, .18); fill(g, rr(x - 9, y - 9, 18, 18, 9), f.c, Math.min(1, p * 8, (1 - p) * 8)); } }
    for (const m of this.packets) { const u = t - m.t0; if (u < 0 || u > m.d + .7) continue; const stop = m.lost ? .55 : 1, p = EASE.io(cl(u / m.d)) * stop; let [x, y] = this.pathOf(m.P, t)(p), o = cl(u / .15), c = m.c; if (m.lost && u > m.d * .8) { const f = u - m.d * .8; y += f * f * 420; o = cl(1 - f / .6); c = '#7d838c'; } else if (!m.lost) o *= cl(1 - (u - m.d) / .15); if (o <= 0) continue; const w = Math.max(76, measure(m.txt, 33) + 40); g.save(); g.globalAlpha = o; fill(g, rr(x - w / 2 - 7, y - 36, w + 14, 72, 18), c, .18); fill(g, rr(x - w / 2, y - 29, w, 58, 12), c, 1); text(g, m.txt, x, y, 33, '#15171b'); g.restore(); }
    g.restore();
    // fixed overlay
    const hd = this.titles.filter(h => t >= h.t0 && t < h.t1 + .3), hp = this.titles.length && t >= this.titles[0].t0 - .3 ? cl((t - this.titles[0].t0 + .3) / .4) : 0; if (hp) { g.save(); g.globalAlpha = hp; const q = g.createLinearGradient(0, 0, 0, 215); q.addColorStop(0, BG); q.addColorStop(.72, BG); q.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 215); g.restore(); }
    for (const h of hd) { g.save(); g.globalAlpha = cl(1 - (t - h.t1) / .25); const z = fitSize(h.s, 66, 1360), w = measure(h.s, z), p = EASE.out(cl((t - h.t0) / .6)); g.save(); g.beginPath(); g.rect(960 - w / 2 - 20, 0, (w + 40) * p, 150); g.clip(); text(g, h.s, 960, h.sub ? 74 : 92, z, h.c); g.restore(); if (h.sub) text(g, h.sub, 960, 142, fitSize(h.sub, 42, 1400, 'h'), C.w, 'h', 'center', cl((t - h.t0 - .45) / .35)); g.restore(); }
    for (const h of this.hud) { if (t < h.t0 || t > h.t1 + .4) continue; const o = Math.min(cl((t - h.t0) / .35), cl(1 - (t - h.t1) / .35)); if (o <= 0) continue; g.save(); g.globalAlpha = o;
      if (h.kind === 'clock') { const X = n => 470 + (n - h.from) / (h.to - h.from) * 980, n = h.pos.at(t), c = h.c.at(t), Y = 988; g.fillStyle = BG; g.globalAlpha = o * .9; g.fillRect(0, 925, W, 155); g.globalAlpha = o; ink(g, `M470 ${Y}H1450`, '#39414c', 1, 6); ink(g, `M470 ${Y}H${X(n) + .1}`, c, 1, 6); for (const m of h.marks) { const s = cl((t - m.t) / .3); fill(g, rr(X(m.at) - 12, Y - 12, 24, 24, 12), m.c, s); text(g, m.label, X(m.at), Y + 46, 36, m.c, 'h', 'center', s); } fill(g, rr(X(n) - 15, Y - 15, 30, 30, 15), c, 1); text(g, Math.round(n).toLocaleString('en-US') + h.unit, 430, Y, 42, c, 'm', 'right'); }
      if (h.kind === 'think') { const p = cl((t - h.t0) / (h.t1 - h.t0)), R = (x, y, r) => `M${x} ${y - r}a${r} ${r} 0 1 1 -.01 0`; fill(g, R(1770, 82, 62), BG, .9); ink(g, R(1770, 82, 46), '#39414c', 1, 7); ink(g, R(1770, 82, 46), C.y, 1 - p, 7); ink(g, 'M1759 66v32M1781 66v32', C.y, 1, 8); text(g, 'Your turn', 1770, 162, 32, C.y); }
      if (h.kind === 'big') { g.fillStyle = BG; g.globalAlpha = o * .965; g.fillRect(0, 0, W, H); g.globalAlpha = o; const k = .88 + .12 * EASE.out(cl((t - h.t0) / .6)), n = h.s.split('\n').length, z = fitSize(h.s, 124, 1600); g.save(); g.translate(960, h.sub ? 480 : 540); g.scale(k, k); text(g, h.s, 0, 0, z, h.c); g.restore(); if (h.sub) text(g, h.sub, 960, 480 + n * z * .62 + 80 + (h.sub.split('\n').length - 1) * 34, fitSize(h.sub, 58, 1600, 'h'), C.w, 'h', 'center', cl((t - h.t0 - .5) / .4)); }
      g.restore(); }
    for (const s of this.flashes) if (t > s && t < s + 1.2) { g.save(); g.globalAlpha = Math.exp(-(t - s) * 3.4) * .36; g.fillStyle = C.r; g.fillRect(0, 0, W, H); g.restore(); }
    const f = Math.max(cl((t - this.dur + .5) / .45), cl(1 - t / .3)); if (f) { g.globalAlpha = f; g.fillStyle = BG; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  obj(g, q, t) {
    const v = {}; for (const k in q.tr) v[k] = q.tr[k].at(t); const o = v.o * v.dim; if (o <= .003 || v.p <= 0) return; g.save(); g.globalAlpha = o; g.translate(v.x, v.y); g.scale(v.k, v.k); T[q.type].draw(g, q, v, v.p, t); const [w, h] = T[q.type].size(q);
    for (const b of q.badges) { const p = cl((t - b.t) / .4) * cl(1 - (t - b.off) / .2); if (t < b.t || p <= 0) continue; const x = w / 2 - 6, y = -h / 2 + 6; if (b.kind === 'x') cross(g, x, y, 15, p); else { fill(g, rr(x - 27, y - 27, 54, 54, 27), BG, 1); if (b.kind === 'ok') tick(g, x, y, 1.1, p); else text(g, b.kind, x, y, 44, C.y, 'm', 'center', p); } } g.restore();
  }
  pathOf(P, t) { const c = P.map(q => { const b = this.bbox(q, t); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }), L = c.slice(1).map((q, i) => Math.hypot(q[0] - c[i][0], q[1] - c[i][1])), S = L.reduce((a, b) => a + b, 0); return p => { let d = cl(p) * S; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const f = L[i] ? cl(d / L[i]) : 0; return [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f]; } d -= L[i]; } return c[0]; }; }

  // ---------- automatic checks ----------
  lint() {
    const out = new Map(), add = (t, s) => { if (!out.has(s)) out.set(s, t); }, times = [...new Set([...this.cues, ...this.cams.map(c => c.t)].map(t => t + 1.35))].filter(t => t < this.dur - .6).sort((a, b) => a - b);
    for (const t of times) {
      if (this.hud.some(h => h.kind === 'big' && t >= h.t0 && t < h.t1)) continue; const [cx, cy, z] = this.camera(t), S = this.safe(t), px = b => [(b[0] - cx) * z + 960, (b[1] - cy) * z + 540, (b[2] - cx) * z + 960, (b[3] - cy) * z + 540]; if (this.camT.some(c => t > c.t && t < c.t + c.d)) continue;
      const L = this.objs.filter(q => t > q.t0 + .3 && t < q.off), B = new Map(L.map(q => [q, this.bbox(q, t)]));
      for (const q of L) { const lit = q.tr.dim.at(t) > .6, b = px(B.get(q)); if (lit && (b[0] < 4 || b[1] < S[1] - 40 || b[2] > 1916 || b[3] > S[3] + 60)) add(t, `"${q.id}" is lit but partly outside the frame`); const z0 = q.type === 'icon' ? 36 : q.type === 'code' ? q.size || 32 : q.type === 'text' ? q.size || 42 : 34; if (lit && z0 * q.tr.k.at(t) * z < 21) add(t, `"${q.id}" text is too small (${Math.round(z0 * q.tr.k.at(t) * z)}px on screen)`);
        if (q.type === 'box' && q.w) { const s = q.tr.text.at(t), f = fitSize(s, q.size || 40, q.w - 36, q.font || 'm'); if (f * z * q.tr.k.at(t) < 21) add(t, `"${q.id}" text had to shrink too far to fit`); }
        if (q.type === 'list') for (const r of q.rows) { const kw = q.keyW || (r.key.at(t) ? Math.max(104, measure(r.key.at(t), 34) + 34) : 0), f = fitSize(r.text.at(t), 39, (q.w || 470) - kw - 40, 'h'); if (f < 26) add(t, `"${q.id}" row "${r.text.at(t)}" is too long; set w`); }
        if (q.type === 'table') for (const r of q.rows) r.cells.forEach((c, j) => { if (fitSize(c.text.at(t), 36, q.cols[j] - 30, 'h') < 25) add(t, `"${q.id}" cell "${c.text.at(t)}" is too long for its column`); }); }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j], a = B.get(p), b = B.get(q); if (p.type === 'region' || q.type === 'region') { const [r, x, rb, xb] = p.type === 'region' ? [p, q, a, b] : [q, p, b, a]; if (x.type !== 'region' && xb[0] < rb[2] && xb[2] > rb[0] && xb[1] < rb[3] && xb[3] > rb[1] && (xb[0] < rb[0] - 4 || xb[2] > rb[2] + 4 || xb[1] < rb[1] + (r.label ? 48 : 0) || xb[3] > rb[3] + 4)) add(t, `"${x.id}" crosses the edge or label of region "${r.id}"`); continue; } const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w > 6 && h > 6) add(t, `"${p.id}" overlaps "${q.id}"`); }
      for (const l of this.links) { if (t < l.t0 + .3 || t >= l.off) continue; const [x1, y1, x2, y2] = this.ends(l, t), n = Math.hypot(x2 - x1, y2 - y1); if (n < 50) add(t, `link ${l.a.id} -> ${l.b.id} is too short to see`); const lab = l.label.at(t), flat = Math.abs(y2 - y1) < .5 * n; if (lab && flat && measure(lab, 34, 'h') > n + 10) add(t, `link label "${lab}" is wider than its arrow`);
        for (const q of L) { if (q === l.a || q === l.b || q.type === 'region') continue; const b = B.get(q); for (let i = 1; i < 24; i++) { const x = x1 + (x2 - x1) * i / 24, y = y1 + (y2 - y1) * i / 24; if (x > b[0] + 6 && x < b[2] - 6 && y > b[1] + 6 && y < b[3] - 6) { add(t, `link ${l.a.id} -> ${l.b.id} runs through "${q.id}"`); break; } }
          if (lab) { const [mx, my] = this.labelAt(l, t), w = measure(lab, 34, 'h'), X = mx - w / 2, Y = my - 17; if (X < b[2] - 4 && X + w > b[0] + 4 && Y < b[3] - 4 && Y + 34 > b[1] + 4) add(t, `link label "${lab}" overlaps "${q.id}"`); } } }
    }
    let last = 0; for (const [a, b] of this.busy) { if (a - last > 7.5) add(last, `nothing moves for ${(a - last).toFixed(1)}s`); last = Math.max(last, b); }
    return [...out].map(([s, t]) => [t, s]).sort((a, b) => a[0] - b[0]);
  }
}
module.exports = { Video, W, H, createCanvas };
