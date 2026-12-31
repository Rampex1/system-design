# Development

Data Systems Atlas is plain HTML, CSS and JS with no build step and no dependencies.

## Run locally

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

## Layout

- `js/site.js`: chapter list, page chrome and a small SVG toolkit (`Atlas.el`, `Atlas.stage`, `Atlas.button`, `Atlas.slider`…)
- `ch/NN.html` + `js/chNN.js`: one chapter. Figures register with `Atlas.viz('name', fig => …)` and mount when they scroll into view.
- Each numbered concept has `videos/CH.SECTION.mp4` (H.264/AAC) and matching English `.vtt` captions. Keep both files and the chapter's `seconds` array in section order. The recordings use ElevenLabs Alice and the chapter figures. Playback needs no API key. Use HTTP for caption testing, since browsers can block local file tracks.
