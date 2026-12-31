<p align="center"><img src="logo.svg" width="96" alt="Data Systems Atlas logo"></p>

<h1 align="center">Data Systems Atlas</h1>

<p align="center"><b>Data systems, drawn.</b> A visual companion to <i>Designing Data-Intensive Applications</i> (2nd edition).</p>

<p align="center"><a href="https://rampex1.github.io/system-design/"><b>Open the Atlas →</b></a></p>

![The Atlas home page](docs/screenshots/home.png)

## What it is

A free website with one page for each of the book's 14 chapters. Each page gives you the core ideas in a few sentences and spends the rest of its space on figures you can play with: write keys into a storage engine, crash a database leader, race two transactions, rebalance a cluster, and watch what happens.

It is not a replacement for the book. Read a section, open the matching chapter here, and play with it until the picture sticks.

## Who it's for

Anyone reading *Designing Data-Intensive Applications*, or anyone who wants to see how databases and distributed systems behave rather than only read about it. No prerequisites.

## What's inside

- **14 chapters in three parts:** Foundations (data models, storage engines, encodings), Distributed Data (replication, sharding, transactions, consensus) and Derived Data (batch and stream processing, and the ethics of data).
- **28 short video lessons**, two per chapter, each three to four minutes long. Every one starts with something going wrong (a seat sold twice, a pizza that came twice) and draws what happened. English captions, a clickable outline, and a link from each of the 52 figures to the part that explains it. Narrated by ElevenLabs Brian.
- **52 interactive figures**, with short "Try" prompts beside them suggesting what to do.
- **Light and dark themes** that follow your system setting.

![Chapters grouped by part](docs/screenshots/chapters.png)

### A few of the figures

Replication: write to a leader, crash it, and see which acknowledged writes are lost.

![Replication figure](docs/screenshots/replication.png)

Sharding: send timestamped writes to range-sharded storage and watch one shard become a hot spot.

![Sharding figure](docs/screenshots/sharding.png)

---

Not affiliated with or endorsed by the book's authors or publisher. All text and illustrations are original.

Built with plain HTML, CSS and JavaScript.

**For developers:** see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
