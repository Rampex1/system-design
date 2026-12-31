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
    { n: 1, part: 1, accent: 'c1', title: 'Trade-offs in Data Systems Architecture', blurb: 'Operational vs analytical work, systems of record vs derived data, cloud vs self-hosted.', tags: ['OLTP / OLAP', 'ETL', 'Derived data'] },
    { n: 2, part: 1, accent: 'c2', title: 'Defining Nonfunctional Requirements', blurb: 'How to describe performance, reliability, scalability and maintainability precisely.', tags: ['Percentiles', 'Tail latency', 'Fan-out'] },
    { n: 3, part: 1, accent: 'c5', title: 'Data Models and Query Languages', blurb: 'The same data as tables, documents and graphs, and what each shape makes easy.', tags: ['Relational', 'Document', 'Graph'] },
    { n: 4, part: 1, accent: 'c3', title: 'Storage and Retrieval', blurb: 'What happens on disk when you write a key: logs, LSM-trees, B-trees and column stores.', tags: ['LSM-tree', 'B-tree', 'Column store'] },
    { n: 5, part: 1, accent: 'c6', title: 'Encoding and Evolution', blurb: 'Turning objects into bytes, and changing schemas without breaking old readers.', tags: ['Protobuf / Avro', 'Compatibility', 'Dataflow'] },
    { n: 6, part: 2, accent: 'c1', title: 'Replication', blurb: 'Keeping copies on several machines: leaders, followers, quorums and lag.', tags: ['Leader–follower', 'Quorums', 'Lag'] },
    { n: 7, part: 2, accent: 'c3', title: 'Sharding', blurb: 'Splitting a large dataset across nodes, and moving it when nodes come and go.', tags: ['Hash / range', 'Rebalancing', 'Hot spots'] },
    { n: 8, part: 2, accent: 'c4', title: 'Transactions', blurb: 'The anomalies concurrency causes and the isolation levels that prevent them.', tags: ['Isolation', 'MVCC', 'Write skew'] },
    { n: 9, part: 2, accent: 'c4', title: 'The Trouble with Distributed Systems', blurb: 'Unreliable networks, drifting clocks and paused processes, and how to stay safe anyway.', tags: ['Timeouts', 'Clocks', 'Fencing'] },
    { n: 10, part: 2, accent: 'c5', title: 'Consistency and Consensus', blurb: 'Linearizability, ordering, and getting many nodes to agree on one answer.', tags: ['Linearizability', 'Raft', 'CAP'] },
    { n: 11, part: 3, accent: 'c2', title: 'Batch Processing', blurb: 'Crunching a bounded dataset in parallel: map, shuffle, reduce and dataflow.', tags: ['MapReduce', 'Shuffle', 'Joins'] },
    { n: 12, part: 3, accent: 'c1', title: 'Stream Processing', blurb: 'Unbounded data: logs, brokers, change data capture, windows and stream joins.', tags: ['Logs', 'CDC', 'Windows'] },
    { n: 13, part: 3, accent: 'c6', title: 'A Philosophy of Streaming Systems', blurb: 'Unbundling the database: composing storage, indexes and caches from event streams.', tags: ['Unbundling', 'Idempotence', 'End-to-end'] },
    { n: 14, part: 3, accent: 'c5', title: 'Doing the Right Thing', blurb: 'The human side of data: feedback loops, bias, privacy and data minimization.', tags: ['Ethics', 'Privacy', 'Feedback loops'] },
  ];
  // Each video marker is [start in seconds, title, optional figure number within this chapter].
  A.LESSONS = {
    1: { duration: 497, markers: [
      [0, "The lunch rush"],
      [38.83, "Two questions about an order", 1],
      [127.55, "A separate place for analytics", 2],
      [223.99, "Which copy wins?", 3],
      [294.4, "Who runs the database?"],
      [361.22, "One machine or a cluster?", 4],
      [426.29, "Choose a design"],
    ] },
    2: { duration: 489, markers: [
      [0, "The launch that looked fine"],
      [47.93, "Measuring the right delay", 1],
      [150.34, "Why one slow call matters", 2],
      [222.7, "The expensive celebrity", 3],
      [340.05, "Queues and capacity", 4],
      [388.44, "Reliability and operations"],
      [465.04, "Your launch decision"],
    ] },
    3: { duration: 496, markers: [
      [0, "The playlist that grew up"],
      [45.35, "Tables, documents and relationships", 1],
      [138.78, "What should we copy?", 2],
      [232.0, "Follow the collaborations", 3],
      [323.6, "Tell the database what you want", 4],
      [373.54, "Analytics and read models"],
      [446.73, "Design review"],
    ] },
    4: { duration: 496, markers: [
      [0, "A database from a text file"],
      [20.87, "The log and its index", 1],
      [118.26, "Sorted files and compaction", 2],
      [235.85, "Pages and B-trees", 3],
      [327.91, "An index for a real query"],
      [374.45, "A warehouse full of sales", 4],
      [447.8, "Choosing a search structure"],
    ] },
    5: { duration: 495, markers: [
      [0, "The van that lost its instructions"],
      [43.98, "What travels over the wire?", 1],
      [184.59, "Compatibility goes both ways", 2],
      [252.44, "The destructive round trip", 3],
      [350.41, "Three ways data outlives code"],
      [446.1, "Build a compatibility test"],
    ] },
    6: { duration: 505, markers: [
      [0, "The missing booking"],
      [38.52, "Who can confirm a sale?", 1],
      [102.05, "The log and the snapshot"],
      [145.44, "The failure window"],
      [256.93, "Why a receipt can disappear", 2],
      [322.46, "Writing from two places", 3],
      [391.9, "Reading without a leader", 4],
      [459.09, "Design review"],
    ] },
    7: { duration: 496, markers: [
      [0, "The overloaded server"],
      [49.83, "Copies and partitions"],
      [101.34, "Choose a shard key", 1],
      [194.83, "When one tenant dominates"],
      [246.3, "Moving data safely", 2],
      [349.42, "Request routing"],
      [400.19, "Search by another field", 3],
      [471.11, "Diagnose the original page"],
    ] },
    8: { duration: 496, markers: [
      [0, "The missing night shift"],
      [45.94, "What a transaction promises", 1],
      [141.98, "When valid changes collide", 2],
      [214.26, "A stable view of the calendar", 3],
      [287.91, "The write skew mystery"],
      [338.58, "Waiting or retrying", 4],
      [421.13, "Across two databases"],
      [470.16, "Prove the fix"],
    ] },
    9: { duration: 492, markers: [
      [0, "The printer that printed twice"],
      [41.57, "A missing reply", 1],
      [141.14, "Pick a deadline", 2],
      [240.32, "Two clocks for two jobs", 3],
      [312.82, "A paused process comes back", 4],
      [388.35, "What failures are we modeling?"],
      [440.74, "Test the bad schedule"],
    ] },
    10: { duration: 497, markers: [
      [0, "Two people claim the same name"],
      [40.83, "Linearizability and a conditional write", 1],
      [132.05, "Identifiers have different jobs"],
      [180.06, "Ordering with logical clocks", 2],
      [270.52, "Consensus with Raft", 3],
      [379.81, "Partitions force a choice", 4],
      [450.27, "Keep coordination small"],
    ] },
    11: { duration: 497, markers: [
      [0, "The Monday morning report"],
      [43.55, "Composable pipelines", 1],
      [133.64, "Freeze the inputs"],
      [181.05, "Map, shuffle, reduce", 2],
      [279.49, "Two ways to join", 3],
      [344.59, "Read the execution plan"],
      [393.54, "Recovering a failed run", 4],
      [445.71, "Publish and verify"],
    ] },
    12: { duration: 497, markers: [
      [0, "Where did the bus go?"],
      [46.34, "A queue or a log?", 1],
      [160.13, "Change data capture", 2],
      [224.57, "Event sourcing", 3],
      [295.92, "Windows and late events", 4],
      [384.79, "Joining moving data"],
      [428.43, "Recover without double counting"],
    ] },
    13: { duration: 496, markers: [
      [0, "The library that lent one book twice"],
      [44.04, "Unbundling the database", 1],
      [138.58, "Rebuild a view while serving readers"],
      [206.39, "Exactly once, end to end", 2],
      [304.35, "Constraints through a log", 3],
      [423.39, "Show users what has happened"],
      [444.81, "Trust, then verify"],
    ] },
    14: { duration: 497, markers: [
      [0, "The class nobody signed up for"],
      [45.99, "Feedback loops", 1],
      [121.85, "Measure the decision you care about"],
      [190.82, "Predictions and accountability"],
      [262.82, "Removing names is not enough", 2],
      [334.43, "Privacy depends on context"],
      [401.3, "Collect less and delete deliberately", 3],
      [449.85, "A decision you can revisit"],
    ] },
  };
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
    const { duration, markers } = A.LESSONS[ch.n];
    const time = (s) => Math.floor(s / 60) + ':' + A.pad(Math.floor(s % 60));
    const base = '../videos/' + A.pad(ch.n);
    const player = A.h('dialog', { class: 'lesson', 'aria-labelledby': 'lesson-title' }, document.body);
    const head = A.h('div', { class: 'lesson-bar' }, player);
    const title = A.h('strong', { id: 'lesson-title', text: A.pad(ch.n) + ' · ' + ch.title }, head);
    A.button(head, 'Close', () => player.close());
    const body = A.h('div', { class: 'lesson-body' }, player);
    const video = A.h('video', { controls: true, playsinline: true, 'aria-labelledby': title.id }, body);
    const error = A.h('p', { role: 'alert', hidden: true, text: 'Video unavailable. Check your connection and try again.' }, player);
    const outline = A.h('nav', { class: 'lesson-outline', 'aria-label': 'Video sections' }, body);

    function play(start) {
      if (!player.open) {
        error.hidden = true;
        A.h('track', { kind: 'captions', srclang: 'en', label: 'English', src: base + '.vtt' }, video);
        video.src = base + '.mp4';
        player.showModal();
      }
      video.currentTime = start;
      video.play().catch(() => {}); // Native controls remain available if playback requires a tap.
    }
    const chapter = A.button(null, 'Watch chapter · ' + time(duration), () => play(0), true);
    chapter.classList.add('watch');
    document.querySelector('.chips').before(chapter);
    const links = markers.map(([start, label, number]) => {
      const jump = () => play(start);
      const link = A.h('button', { type: 'button', onclick: jump }, outline);
      A.h('span', { text: time(start) }, link);
      link.append(label);
      if (number) {
        const section = sections[number - 1];
        const button = A.button(null, 'Watch at ' + time(start), jump);
        button.classList.add('watch');
        button.setAttribute('aria-label', button.textContent + ' · ' + section.querySelector('h2').textContent);
        section.querySelector('.idx').after(button);
      }
      return link;
    });
    video.ontimeupdate = () => {
      if (!player.open) return;
      const active = links[markers.findLastIndex(([start]) => start <= video.currentTime)];
      if (active.hasAttribute('aria-current')) return;
      outline.querySelector('[aria-current]')?.removeAttribute('aria-current');
      active.setAttribute('aria-current', 'time');
      active.scrollIntoView({ block: 'nearest' });
    };
    video.onerror = () => { error.hidden = false; };
    player.onclose = () => {
      video.pause();
      video.removeAttribute('src');
      A.clear(video);
      video.load();
    };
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
