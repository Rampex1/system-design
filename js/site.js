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
  // Two videos per chapter, written by `node video/cli.js publish`. A marker is [start in seconds, title, optional figure number].
  A.LESSONS = {
    1: [
      { title: "How a report froze the lunch line", duration: 215, markers: [
        [0, "Stuck at the till"],
        [20.6, "One row, or every row", 1],
        [85.8, "A copy just for questions", 2],
        [143.1, "Turn the table sideways"],
        [182.3, "Fifteen minutes behind"],
      ] },
      { title: "Which copy do you trust?", duration: 215, markers: [
        [0, "Two prices for one sandwich"],
        [12.5, "One source, many copies", 3],
        [64, "What can't you rebuild?"],
        [114.5, "One big machine, or many?", 4],
        [188.1, "Who gets the call at 3 a.m.?"],
      ] },
    ],
    2: [
      { title: "Fast on average, slow for Ines", duration: 223, markers: [
        [0, "Two true stories"],
        [18.5, "Line up every wait", 1],
        [90.6, "Start the clock at her thumb"],
        [111.3, "Twenty chances to be slow", 2],
        [182.7, "Make it a promise"],
      ] },
      { title: "The post that broke the feed", duration: 224, markers: [
        [0, "Eight minutes late"],
        [17.1, "Gather later, or deliver now", 3],
        [82.5, "Treat Luna differently"],
        [124.2, "Too busy at 95 percent", 4],
        [188.1, "When a worker dies"],
      ] },
    ],
    3: [
      { title: "Eight million copies of one name", duration: 209, markers: [
        [0, "Half the app is wrong"],
        [17.8, "Three shapes for one playlist", 1],
        [88.5, "Change it once", 2],
        [156.8, "Should this copy change?"],
        [187, "Which shape fits?"],
      ] },
      { title: "Say what you want, not how", duration: 210, markers: [
        [0, "Who should Ari meet?"],
        [50.3, "When you can't count the steps", 3],
        [95.1, "Two ways to ask", 4],
        [166.9, "Keep the plays, not the total"],
      ] },
    ],
    4: [
      { title: "Why one price took six seconds", duration: 213, markers: [
        [0, "Six seconds for one price"],
        [13.3, "Just add a line at the end", 1],
        [53, "Write down where it is"],
        [82.2, "Clear out the old prices"],
        [98, "Keep it in order", 2],
        [158.5, "Several files, one answer"],
      ] },
      { title: "Finding one price, adding up a year", duration: 227, markers: [
        [0, "Two questions, one database"],
        [15.4, "Follow the signposts", 3],
        [70.9, "When a page is full"],
        [126.7, "Adding up a year", 4],
        [187.3, "Squeeze the column"],
        [203.5, "Keep both"],
      ] },
    ],
    5: [
      { title: "The gate code that lost a zero", duration: 220, markers: [
        [0, "The gate won't open"],
        [15.5, "From objects to bytes", 1],
        [56, "Half of it is labels"],
        [127.3, "Adding a field safely", 2],
        [163, "Never reuse a number"],
      ] },
      { title: "The gate code that vanished", duration: 215, markers: [
        [0, "Who deleted it?"],
        [16.8, "Old and new, side by side", 3],
        [40.1, "The round trip"],
        [71.5, "Two ways to stop it"],
        [98.7, "Read first, write later"],
        [116.3, "Data outlives code"],
      ] },
    ],
    6: [
      { title: "How one seat gets sold twice", duration: 185, markers: [
        [0, "One seat, two tickets"],
        [10.7, "A leader and a follower", 1],
        [27.5, "The missing 20 milliseconds"],
        [67.5, "Wait for the copy"],
        [106.7, "Adding a copy without stopping"],
        [130.1, "Choosing the next leader"],
      ] },
      { title: "When copies disagree", duration: 201, markers: [
        [0, "My booking disappeared", 2],
        [64.4, "Two leaders", 3],
        [108.7, "No leader at all", 4],
        [175.8, "Which one should you pick?"],
      ] },
    ],
    7: [
      { title: "Four servers, one doing all the work", duration: 211, markers: [
        [0, "Why is only one server busy?"],
        [11.1, "One server is not enough", 1],
        [49.8, "Splitting by date"],
        [99.4, "Scramble the key"],
        [144, "One customer is half the fleet"],
      ] },
      { title: "Adding a fifth server without moving everything", duration: 207, markers: [
        [0, "The upgrade that made it worse"],
        [16.5, "Why the simple rule breaks", 2],
        [53.4, "Many small boxes"],
        [106.9, "Moving a box while trucks keep writing"],
        [137.4, "Find me every warm truck", 3],
      ] },
    ],
    8: [
      { title: "The hundred dollars that vanished", duration: 234, markers: [
        [0, "A transfer, interrupted"],
        [19.6, "All or nothing", 1],
        [92.6, "Two people at once", 2],
        [117.9, "The missing deposit"],
        [159.2, "Half before, half after"],
        [185, "How much safety do you want?"],
      ] },
      { title: "The pool with no lifeguard", duration: 226, markers: [
        [0, "Everybody checked"],
        [26.9, "Old versions stay around", 3],
        [77.6, "Two true pictures, one empty pool"],
        [119.7, "Wait, or try again", 4],
        [193.2, "Nothing there to lock"],
      ] },
    ],
    9: [
      { title: "The pizza that came twice", duration: 213, markers: [
        [0, "Something went wrong"],
        [18, "Four ways to hear nothing", 1],
        [78.8, "Make it safe to ask twice"],
        [125.1, "How long should you wait?", 2],
      ] },
      { title: "The price that changed back", duration: 228, markers: [
        [0, "A fix that disappeared"],
        [17.3, "Two clocks, two stories", 3],
        [116.5, "One writer at a time"],
        [136.8, "The worker that froze", 4],
      ] },
    ],
    10: [
      { title: "Sold, and not sold", duration: 213, markers: [
        [0, "Two phones, two answers"],
        [32, "Pretend there is only one copy", 1],
        [87.6, "What it costs"],
        [109.6, "Order without clocks", 2],
      ] },
      { title: "Two winners, one guitar", duration: 219, markers: [
        [0, "Two winners"],
        [20.7, "Let the majority decide", 3],
        [119.7, "When the cable breaks", 4],
        [188.7, "Don't build it yourself"],
      ] },
    ],
    11: [
      { title: "Counting everyone once", duration: 207, markers: [
        [0, "Four thousand extra visitors"],
        [22.7, "Five small tools", 1],
        [80.4, "A hundred machines"],
        [127.3, "Map, shuffle, reduce", 2],
        [166.5, "One key gets too popular"],
      ] },
      { title: "The machine that died at 3 a.m.", duration: 215, markers: [
        [0, "Do you start over?"],
        [15.4, "What is hall 72?"],
        [29.3, "Move the small one", 3],
        [73.6, "When both sides are big"],
        [120.8, "Run it again", 4],
        [180.8, "Why repeating is safe"],
      ] },
    ],
    12: [
      { title: "Half the orders went missing", duration: 218, markers: [
        [0, "Paid, but never shipped"],
        [21.5, "A queue or a log", 1],
        [64.2, "Keep the list, move the bookmark"],
        [136.1, "Two prices for one kettle", 2],
        [170, "One list of changes"],
      ] },
      { title: "The bus that wasn't there", duration: 217, markers: [
        [0, "Trip 64 changed its mind"],
        [25.4, "Keep what happened", 3],
        [93.4, "Two clocks", 4],
        [139, "Other ways to cut time"],
        [156.4, "How long do you wait?"],
        [188.5, "If the counter crashes"],
      ] },
    ],
    13: [
      { title: "The book that was already gone", duration: 210, markers: [
        [0, "A walk in the rain"],
        [14, "What one database does for you"],
        [48.1, "Unbundling the database", 1],
        [115.2, "A new view, without stopping"],
        [153.1, "Late or wrong?"],
        [188.4, "All the way to the phone"],
      ] },
      { title: "One tap, two charges", duration: 210, markers: [
        [0, "The tunnel"],
        [21.7, "Give the tap a number", 2],
        [95.9, "One name, two people", 3],
        [120.2, "Make them stand in line"],
        [154.3, "One tap, two lists"],
        [179.2, "The price, and a safety net"],
      ] },
    ],
    14: [
      { title: "Why Northside looked dirty", duration: 221, markers: [
        [0, "The dirtiest kitchens in town"],
        [17.8, "Where the visits went", 1],
        [91.2, "Accurate, and still wrong"],
        [123, "Amara gets a letter"],
        [178.2, "Breaking the loop"],
      ] },
      { title: "The list with no names", duration: 203, markers: [
        [0, "By dinner, somebody knew"],
        [19.9, "Six hundred down to one", 2],
        [81.4, "Numbers instead of names"],
        [110.8, "The day it leaks", 3],
        [142.4, "What do you really need?"],
      ] },
    ],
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
    const parts = A.LESSONS[ch.n];
    const time = (s) => Math.floor(s / 60) + ':' + A.pad(Math.floor(s % 60));
    const player = A.h('dialog', { class: 'lesson', 'aria-labelledby': 'lesson-title' }, document.body);
    const head = A.h('div', { class: 'lesson-bar' }, player);
    const title = A.h('strong', { id: 'lesson-title' }, head);
    A.button(head, 'Close', () => player.close());
    const body = A.h('div', { class: 'lesson-body' }, player);
    const video = A.h('video', { controls: true, playsinline: true, 'aria-labelledby': title.id }, body);
    const error = A.h('p', { role: 'alert', hidden: true, text: 'Video unavailable. Check your connection and try again.' }, player);
    const outline = A.h('nav', { class: 'lesson-outline', 'aria-label': 'Video sections' }, body);
    let current = null;

    function play(part, start) {
      if (!player.open) player.showModal();
      if (current !== part) {
        const captions = video.textTracks[0]?.mode; // keep the viewer's choice in the second video
        const base = `../videos/${A.pad(ch.n)}-${parts.indexOf(part) + 1}`;
        current = part;
        error.hidden = true;
        title.textContent = part.title;
        A.clear(video);
        const track = A.h('track', { kind: 'captions', srclang: 'en', label: 'English', src: base + '.vtt' }, video);
        if (captions) track.track.mode = captions;
        video.src = base + '.mp4';
      }
      video.currentTime = start;
      video.play().catch(() => {}); // Native controls remain available if playback requires a tap.
    }
    const hero = A.h('div', { class: 'watch-list' });
    document.querySelector('.chips').before(hero);
    const links = [];
    for (const part of parts) {
      A.button(hero, part.title + ' · ' + time(part.duration), () => play(part, 0), true).classList.add('watch');
      A.h('strong', { text: part.title }, outline);
      for (const [start, label, number] of part.markers) {
        const jump = () => play(part, start);
        const link = A.h('button', { type: 'button', onclick: jump }, outline);
        A.h('span', { text: time(start) }, link);
        link.append(label);
        links.push({ part, start, link });
        if (!number) continue;
        const section = sections[number - 1];
        const button = A.button(null, 'Watch at ' + time(start), jump);
        button.classList.add('watch');
        button.setAttribute('aria-label', button.textContent + ' · ' + section.querySelector('h2').textContent);
        section.querySelector('.idx').after(button);
      }
    }
    video.ontimeupdate = () => {
      if (!player.open) return;
      const { link } = links.findLast((l) => l.part === current && l.start <= video.currentTime);
      if (link.hasAttribute('aria-current')) return;
      outline.querySelector('[aria-current]')?.removeAttribute('aria-current');
      link.setAttribute('aria-current', 'time');
      link.scrollIntoView({ block: 'nearest' });
    };
    video.onended = () => {
      const next = parts[parts.indexOf(current) + 1];
      if (next) play(next, 0);
    };
    video.onerror = () => { error.hidden = false; };
    player.onclose = () => {
      current = null;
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
