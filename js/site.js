// Data Systems Atlas — shared chrome + tiny SVG/visualization toolkit. No dependencies.
(() => {
  const A = (window.Atlas = {});

  // Chapter titles follow DDIA 2nd edition; edit here and every page updates.
  A.PARTS = [
    { n: 1, title: 'Foundations', blurb: 'What we want from data systems, and the building blocks on a single machine: models, storage engines and encodings.' },
    { n: 2, title: 'Distributed Data', blurb: 'Spreading data across machines for scale and resilience, and everything that can go wrong when you do.' },
    { n: 3, title: 'Derived Data', blurb: 'Systems of record versus derived views, and the batch and stream pipelines that keep them in sync.' },
  ];
  A.CHAPTERS = [
    { n: 1, seconds: [35, 34, 35, 35], part: 1, accent: 'c1', title: 'Trade-offs in Data Systems Architecture', blurb: 'Operational vs analytical work, systems of record vs derived data, cloud vs self-hosted.', tags: ['OLTP / OLAP', 'ETL', 'Derived data'] },
    { n: 2, seconds: [36, 36, 34, 36], part: 1, accent: 'c2', title: 'Defining Nonfunctional Requirements', blurb: 'How to describe performance, reliability, scalability and maintainability precisely.', tags: ['Percentiles', 'Tail latency', 'Fan-out'] },
    { n: 3, seconds: [34, 35, 37, 35], part: 1, accent: 'c5', title: 'Data Models and Query Languages', blurb: 'The same data as tables, documents and graphs, and what each shape makes easy.', tags: ['Relational', 'Document', 'Graph'] },
    { n: 4, seconds: [33, 39, 36, 37], part: 1, accent: 'c3', title: 'Storage and Retrieval', blurb: 'What happens on disk when you write a key: logs, LSM-trees, B-trees and column stores.', tags: ['LSM-tree', 'B-tree', 'Column store'] },
    { n: 5, seconds: [39, 37, 36], part: 1, accent: 'c6', title: 'Encoding and Evolution', blurb: 'Turning objects into bytes, and changing schemas without breaking old readers.', tags: ['Protobuf / Avro', 'Compatibility', 'Dataflow'] },
    { n: 6, seconds: [37, 37, 35, 38], part: 2, accent: 'c1', title: 'Replication', blurb: 'Keeping copies on several machines: leaders, followers, quorums and lag.', tags: ['Leader–follower', 'Quorums', 'Lag'] },
    { n: 7, seconds: [40, 36, 38], part: 2, accent: 'c3', title: 'Sharding', blurb: 'Splitting a large dataset across nodes, and moving it when nodes come and go.', tags: ['Hash / range', 'Rebalancing', 'Hot spots'] },
    { n: 8, seconds: [40, 41, 43, 42], part: 2, accent: 'c4', title: 'Transactions', blurb: 'The anomalies concurrency causes and the isolation levels that prevent them.', tags: ['Isolation', 'MVCC', 'Write skew'] },
    { n: 9, seconds: [35, 37, 39, 38], part: 2, accent: 'c4', title: 'The Trouble with Distributed Systems', blurb: 'Unreliable networks, drifting clocks and paused processes, and how to stay safe anyway.', tags: ['Timeouts', 'Clocks', 'Fencing'] },
    { n: 10, seconds: [40, 40, 39, 40], part: 2, accent: 'c5', title: 'Consistency and Consensus', blurb: 'Linearizability, ordering, and getting many nodes to agree on one answer.', tags: ['Linearizability', 'Raft', 'CAP'] },
    { n: 11, seconds: [39, 37, 41, 41], part: 3, accent: 'c2', title: 'Batch Processing', blurb: 'Crunching a bounded dataset in parallel: map, shuffle, reduce and dataflow.', tags: ['MapReduce', 'Shuffle', 'Joins'] },
    { n: 12, seconds: [39, 42, 37, 41], part: 3, accent: 'c1', title: 'Stream Processing', blurb: 'Unbounded data: logs, brokers, change data capture, windows and stream joins.', tags: ['Logs', 'CDC', 'Windows'] },
    { n: 13, seconds: [44, 42, 40], part: 3, accent: 'c6', title: 'A Philosophy of Streaming Systems', blurb: 'Unbundling the database: composing storage, indexes and caches from event streams.', tags: ['Unbundling', 'Idempotence', 'End-to-end'] },
    { n: 14, seconds: [45, 40, 43], part: 3, accent: 'c5', title: 'Doing the Right Thing', blurb: 'The human side of data: feedback loops, bias, privacy and data minimization.', tags: ['Ethics', 'Privacy', 'Feedback loops'] },
  ];
  A.pad = (n) => String(n).padStart(2, '0');
  A.href = (n, fromChapter) => (fromChapter ? '' : 'ch/') + A.pad(n) + '.html';

  // ---------- DOM helpers ----------
  const NS = 'http://www.w3.org/2000/svg';
  function apply(el, attrs) {
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (typeof v === 'string' && v.includes('var(')) el.style.setProperty(k, v); // theme colors must go through CSS
      else el.setAttribute(k, v);
    }
    return el;
  }
  /** SVG element: A.el('rect', {x, y, width, height, class:'box', fill:'var(--c1)'}, parent) */
  A.el = (tag, attrs, parent) => { const e = apply(document.createElementNS(NS, tag), attrs); if (parent) parent.appendChild(e); return e; };
  /** HTML element */
  A.h = (tag, attrs, parent) => { const e = apply(document.createElement(tag), attrs); if (parent) parent.appendChild(e); return e; };
  /** Remove all children. */
  A.clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
  /** Text label shortcut. */
  A.text = (parent, x, y, str, cls = 'lbl', attrs = {}) => A.el('text', { x, y, class: cls, text: str, ...attrs }, parent);
  /** Move with CSS transition (add class 'mv' to animate). */
  A.move = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; return el; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  A.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  A.rand = (lo, hi) => lo + Math.random() * (hi - lo);
  A.color = (i) => `var(--c${(i % 6) + 1})`;

  // ---------- figure scaffolding ----------
  /** Responsive SVG stage inside a <figure class="viz">. Returns the <svg>. */
  A.stage = (fig, w, h) => {
    const wrap = A.h('div', { class: 'stage' });
    fig.insertBefore(wrap, fig.querySelector('figcaption'));
    return A.el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': fig.dataset.label || fig.querySelector('figcaption')?.textContent || '' }, wrap);
  };
  /** Control row under the stage. */
  A.toolbar = (fig) => { const t = A.h('div', { class: 'toolbar' }); fig.insertBefore(t, fig.querySelector('figcaption')); return t; };
  A.button = (bar, label, onclick, primary) => A.h('button', { class: 'btn' + (primary ? ' primary' : ''), type: 'button', text: label, onclick }, bar);
  /** Segmented toggle. options: ['a','b'] or [{value,label}]. Returns {get value(), set(v)} */
  A.seg = (bar, options, value, onchange) => {
    const box = A.h('div', { class: 'seg', role: 'group' }, bar);
    const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
    const btns = opts.map((o) => A.h('button', { type: 'button', text: o.label, onclick: () => api.set(o.value, true) }, box));
    const api = {
      value,
      set(v, fire) { api.value = v; btns.forEach((b, i) => { b.classList.toggle('on', opts[i].value === v); b.setAttribute('aria-pressed', opts[i].value === v); }); if (fire) onchange?.(v); },
    };
    api.set(value);
    return api;
  };
  /** Labeled range slider. Returns {get value(), set(v)}. */
  A.slider = (bar, { label, min, max, step = 1, value, fmt = (v) => v, oninput }) => {
    const wrap = A.h('label', { class: 'slider' }, bar);
    A.h('span', { text: label }, wrap);
    const input = A.h('input', { type: 'range', min, max, step, value }, wrap);
    const out = A.h('b', { text: fmt(+value) }, wrap);
    const api = { get value() { return +input.value; }, set(v) { input.value = v; out.textContent = fmt(+v); } };
    input.addEventListener('input', () => { out.textContent = fmt(+input.value); oninput?.(+input.value); });
    return api;
  };
  /** Live stats on the right of a toolbar: r.set({ 'pages read': 3 }) */
  A.readout = (bar) => {
    const box = A.h('div', { class: 'readout', 'aria-live': 'polite' }, bar);
    return { set(obj) { A.clear(box); for (const k in obj) { const s = A.h('span', {}, box); s.append(k + ' '); A.h('b', { text: obj[k] }, s); } } };
  };

  /** Disable a figure's mode toggles while an animation runs, so a switch can't cut it short. */
  A.lock = (fig, on) => fig.querySelectorAll('.seg button').forEach((b) => { b.disabled = on; });
  /** For looping figures: skip ticks while the figure is scrolled away or the tab is hidden. */
  A.onscreen = (fig) => fig.dataset.onscreen === '1' && !document.hidden;

  // ---------- registry: chapter scripts call Atlas.viz('name', fig => {...}) ----------
  const registry = {};
  A.viz = (name, fn) => { registry[name] = fn; };
  function mountAll() {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const fn = registry[e.target.dataset.viz];
        if (!fn) { console.warn('No viz registered for', e.target.dataset.viz); continue; }
        try { fn(e.target); } catch (err) { console.error('viz', e.target.dataset.viz, err); }
      }
    }, { rootMargin: '300px' });
    const vis = new IntersectionObserver((entries) => entries.forEach((e) => { e.target.dataset.onscreen = e.isIntersecting ? '1' : ''; }));
    document.querySelectorAll('[data-viz]').forEach((f) => { io.observe(f); vis.observe(f); });
  }

  // ---------- page chrome ----------
  const MARK = '<svg class="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="5" cy="6" r="2.4"/><circle cx="19" cy="6" r="2.4"/><circle cx="12" cy="18" r="2.4"/><path d="M7.4 6h9.2M6.2 8.1l4.6 7.8M17.8 8.1l-4.6 7.8" stroke-opacity=".55"/></svg>';
  function topbar(inChapter) {
    const root = inChapter ? '../' : '';
    const bar = A.h('header', { class: 'topbar' });
    bar.innerHTML = `<a class="brand" href="${root}index.html">${MARK}<span>Data Systems <em>Atlas</em></span></a>
      <nav><a href="${root}index.html#chapters">Chapters</a><a href="${root}index.html#about">About</a></nav><div class="progress"></div>`;
    document.body.prepend(bar);
    const prog = bar.querySelector('.progress');
    addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
    }, { passive: true });
  }

  function lessons(ch, sections) {
    const time = (seconds) => `${Math.floor(seconds / 60)}:${A.pad(seconds % 60)}`;
    const player = A.h('dialog', { class: 'lesson', 'aria-labelledby': 'lesson-title' }, document.body);
    const head = A.h('div', { class: 'lesson-bar' }, player);
    const title = A.h('strong', { id: 'lesson-title', 'aria-live': 'polite' }, head);
    A.button(head, 'Close', () => player.close());
    const video = A.h('video', { controls: true, playsinline: true, 'aria-labelledby': title.id }, player);
    const error = A.h('p', { role: 'alert', hidden: true, text: 'Video unavailable. Check your connection and try again.' }, player);
    const bar = A.h('div', { class: 'lesson-bar' }, player);
    const prev = A.button(bar, '← Previous', () => play(current - 1));
    const label = A.h('label', {}, bar);
    const autoplay = A.h('input', { type: 'checkbox' }, label);
    label.append('Autoplay next');
    const next = A.button(bar, 'Next →', () => play(current + 1));
    let current;

    function play(i) {
      current = i;
      const id = `${ch.n}.${i + 1}`;
      title.textContent = id + ' · ' + sections[i].querySelector('h2').textContent;
      prev.disabled = i === 0;
      next.disabled = i === sections.length - 1;
      error.hidden = true;
      A.clear(video);
      A.h('track', { kind: 'captions', srclang: 'en', label: 'English', src: `../videos/${id}.vtt` }, video);
      video.src = `../videos/${id}.mp4`;
      if (!player.open) player.showModal();
      video.play().catch(() => {}); // Native controls remain available if playback requires a tap.
    }
    video.onerror = () => { error.hidden = false; };
    video.onended = () => { if (autoplay.checked && !next.disabled) play(current + 1); };
    player.onclose = () => {
      video.pause();
      video.removeAttribute('src');
      A.clear(video);
      video.load();
    };

    const total = ch.seconds.reduce((a, b) => a + b);
    const chapter = A.button(null, 'Watch chapter · ' + time(total), () => { autoplay.checked = true; play(0); }, true);
    chapter.classList.add('watch');
    document.querySelector('.chips').before(chapter);
    sections.forEach((section, i) => {
      const button = A.button(null, 'Watch lesson · ' + time(ch.seconds[i]), () => { autoplay.checked = false; play(i); });
      button.classList.add('watch');
      button.setAttribute('aria-label', button.textContent + ' · ' + section.querySelector('h2').textContent);
      section.querySelector('.idx').after(button);
    });
  }

  function chapterChrome(n) {
    const ch = A.CHAPTERS.find((c) => c.n === n);
    document.documentElement.style.setProperty('--accent', `var(--${ch.accent})`);
    document.title = `${A.pad(n)} · ${ch.title} — Data Systems Atlas`;
    // rail (concept TOC) with scroll-spy
    const rail = document.querySelector('.rail');
    const sections = [...document.querySelectorAll('.concept')];
    if (rail) {
      A.h('span', { class: 'eyebrow', text: 'In this chapter' }, rail);
      const links = sections.map((s) => A.h('a', { href: '#' + s.id, text: s.querySelector('h2').textContent }, rail));
      if (document.querySelector('.takeaways')) links.push(A.h('a', { href: '#takeaways', text: 'Takeaways' }, rail));
      const targets = [...sections, document.querySelector('.takeaways')].filter(Boolean);
      const spy = () => {
        let i = 0;
        targets.forEach((t, j) => { if (t.getBoundingClientRect().top < innerHeight * 0.35) i = j; });
        links.forEach((l, j) => l.classList.toggle('on', j === i));
      };
      addEventListener('scroll', spy, { passive: true });
      spy();
    }
    // concept chips in hero
    const chips = document.querySelector('.ch-hero .chips');
    if (chips) sections.forEach((s) => { const a = A.h('a', { href: '#' + s.id }, chips); A.h('span', { class: 'tag', text: s.querySelector('h2').textContent }, a); });
    // number each concept
    sections.forEach((s, i) => { const idx = s.querySelector('.idx'); if (idx && !idx.textContent) idx.textContent = `${n}.${i + 1}`; });
    lessons(ch, sections);
    // pager
    const prev = A.CHAPTERS.find((c) => c.n === n - 1), next = A.CHAPTERS.find((c) => c.n === n + 1);
    const pager = A.h('nav', { class: 'pager', 'aria-label': 'Chapters' });
    for (const [c, cls, word] of [[prev, 'prev', 'Previous'], [next, 'next', 'Next']]) {
      if (!c) continue;
      const a = A.h('a', { class: cls, href: A.href(c.n, true) }, pager);
      A.h('span', { class: 'eyebrow', text: `${word} · Chapter ${A.pad(c.n)}` }, a);
      A.h('span', { class: 't', text: c.title }, a);
    }
    document.querySelector('main').after(pager);
  }

  function footer(inChapter) {
    const f = A.h('footer', { class: 'footer' });
    f.innerHTML = `<p><b>Data Systems Atlas</b> is an independent visual companion for readers of <i>Designing Data-Intensive Applications</i> (2nd ed.) by Martin Kleppmann &amp; Chris Riccomini.</p>
      <p>It is not affiliated with or endorsed by the authors or O’Reilly Media. All explanations and illustrations are original. Read the book.</p>`;
    document.body.append(f);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const n = +document.body.dataset.ch || 0;
    topbar(!!n);
    if (n) chapterChrome(n);
    footer(!!n);
    mountAll();
  });
})();
