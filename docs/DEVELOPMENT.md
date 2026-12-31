# Development

Data Systems Atlas is plain HTML, CSS and JS with no build step and no dependencies.

## Run locally

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

## Layout

- `js/site.js`: chapter list, page chrome and a small SVG toolkit (`Atlas.el`, `Atlas.stage`, `Atlas.button`, `Atlas.slider`…)
- `ch/NN.html` + `js/chNN.js`: one chapter. Figures register with `Atlas.viz('name', fig => …)` and mount when they scroll into view.
- Each chapter has one zero-padded MP4 (e.g. `videos/01.mp4`, H.264/AAC with embedded chapter markers) and matching English WebVTT captions. Keep the rounded duration and marker times in `Atlas.LESSONS` in `js/site.js` aligned with the media. Add the 1-based figure number to its corresponding marker. Omit it for extra topics. Narration uses ElevenLabs Brian. Playback needs no API key. Use HTTP for caption testing, since browsers can block local file tracks.
