# Development

Data Systems Atlas is plain HTML, CSS and JS with no build step and no dependencies.

## Run locally

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

## Layout

- `js/site.js`: chapter list, page chrome and a small SVG toolkit (`Atlas.el`, `Atlas.stage`, `Atlas.button`, `Atlas.slider`…)
- `ch/NN.html` + `js/chNN.js`: one chapter. Figures register with `Atlas.viz('name', fig => …)` and mount when they scroll into view.
- Each chapter has two videos (`videos/01-1.mp4`, `videos/01-2.mp4`, H.264/AAC with embedded chapter markers) and matching English WebVTT captions. Their titles, lengths and marker times are in `Atlas.LESSONS` in `js/site.js`, which `publish` below writes. Playback needs no API key. Use HTTP for caption testing, since browsers can block local file tracks.
- `video/`: the source of those videos. Each `video/chapters/NN.js` is a narration script with drawing cues between the words. `video/GUIDE.md` covers the style and the drawing functions.

## Changing a video

Needs Node and ffmpeg. Run these in `video/` after `npm install`:

```sh
node cli.js check 06     # free: layout warnings, timing and contact sheets in build/
node cli.js speak 06     # narration for changed sections only; spends ElevenLabs credits, needs ELEVENLABS_API_KEY
node cli.js render 06    # build/06-1.mp4 and 06-2.mp4; set JOBS to limit the load
node cli.js publish      # copy all rendered videos to videos/ and their timings to js/site.js
```

`publish` needs every chapter rendered in `build/`, which is not in git. After it, change the `?v=` in the page `<script>` and `<link>` tags so browsers fetch the new timings.
