# Development

Data Systems Atlas is plain HTML, CSS and JS with no build step and no dependencies.

## Run locally

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

## Layout

- `js/site.js`: chapter list, page chrome and a small SVG toolkit (`Atlas.el`, `Atlas.stage`, `Atlas.button`, `Atlas.slider`…)
- `ch/NN.html` + `js/chNN.js`: one chapter. Figures register with `Atlas.viz('name', fig => …)` and mount when they scroll into view.
