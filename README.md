# Data Systems Atlas

An interactive visual companion to *Designing Data-Intensive Applications* (2nd ed.). There is one page per chapter. Each page has short explanations and figures you can interact with: storage engines, replication, sharding, transactions, consensus, batch and stream processing.

It is plain HTML, CSS and JS with no build step and no dependencies.

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

- `js/site.js`: chapter list, page chrome and a small SVG toolkit (`Atlas.el`, `Atlas.stage`, `Atlas.button`, `Atlas.slider`…)
- `ch/NN.html` + `js/chNN.js`: one chapter. Figures register with `Atlas.viz('name', fig => …)` and mount when they scroll into view.

Not affiliated with or endorsed by the book's authors or publisher. All text and illustrations are original.
