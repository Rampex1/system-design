# Writing a chapter video

`chapters/NN.js` exports a list of videos: `[title, v => { ... }]`. A script is narration with animation cues between the words. `chapters/06.js` is the reference. Read it first and match its tone, pace and density.

```sh
node cli.js check 07 [1|2]  # layout checks, timing, contact sheets in build/sheet-07-*.jpg. Free, needs no narration
node cli.js speak 07        # narration. Costs ElevenLabs credits; unchanged sections are reused
node cli.js render 07       # build/07-1.mp4, .vtt, .json
```

## The style

The viewer is new to the topic and called earlier videos "hard to understand". Clarity beats coverage.

- **One concrete story** with named people and real numbers. Open with a puzzle or something going wrong, in the first ten seconds. No "in this video".
- **Show it happening, then name it.** "The leader said yes before anyone else had a copy. That's called asynchronous replication."
- **Short spoken sentences** to "you", in plain words. One new idea at a time. Use contractions. Write no jargon that hasn't just been shown. No filler, no hype, no rhetorical triplets, no em dashes.
- **Say why it matters and what it costs.** Every fix has a price.
- One or two `think()` pauses per video, after a question the viewer can really answer from what's on screen.
- End on one line worth remembering, with `big()`.
- The narrator explains; the screen shows. Never put the narration's sentence on screen. Labels are 1 to 4 words.
- **One diagram that changes** rather than a new slide per sentence. Keep things in the same place while something happens to them: send a message, fail a machine, add a row, highlight a cell. Clear the stage only when the story moves on.
- Something visible should change every 3 to 6 seconds, on the word that describes it. Put the cue function right before that word.
- Colours mean something: `y` yellow is "look here now", `r` red is broken or wrong, `b` green is good or second copy, `a` teal is normal, `g` grey is inactive. Others: `who` violet people, `app` pink apps, `o` orange, `p` purple, `w` white.
- Be technically exact. Simplify by leaving things out, never by saying something false.

Two videos per chapter, 600 to 750 words each. Section titles are short and plain (they become the clickable outline).

## Narration

```js
v.section('The missing 20 milliseconds', 1)   // optional number: the website figure this section teaches
v.say(() => v.head('...'), 'Text before a cue,', () => v.fail('lead'), 'text after it.')
v.say('Which one would you pick?').think(2.5) // silent pause with a "Your turn" ring
```
Every figure number 1..N in the chapter must appear exactly once, in order, across its videos. A cue runs as the next words are spoken. Numbers, symbols and codes need a spoken form: `{12A|twelve A}`, `{107|one oh seven}`, `{p99|p ninety-nine}`, `{SQL|sequel}`. Plain numbers in words are fine as they are. Never put markup or symbols like `>` or `%` in spoken text.

`v.after(0.6, () => ...)` delays something by seconds within a cue. A `send` takes about 1s per hop; use `after` to show its effect on arrival.

## Stage

World coordinates: a 1920 x 1080 page, positions are object centres. You can go beyond it: the camera fits what you name.

- `v.head(title, sub, colour)` headline (stays until replaced). Keep y above 210 clear only matters for the camera, which handles it.
- `v.cam('a', 'b')` frame those objects; `v.cam()` frames everything visible; `{max: 1.2}` limits zoom. Call it whenever you add something outside the current view.
- `v.focus('a', 'b')` dims the rest; `v.unfocus()`.
- `v.clear('keep')`, `v.hide('a')`. An id can be reused after that. `clear` also resets focus.
- `v.big(text, sub, colour)` full-screen statement; `v.unbig()` before continuing.

### Objects: `v.add(type, id, {x, y, k: scale, c: colour, ...})`

| type | options | about |
|---|---|---|
| `person` `people` `app` `db` `server` `phone`→`smartphone` `laptop` `web` `cache` `queue` `worker` `file` `shop` `router` `balancer` `health` | `label`, `panel: true` for a tinted card | icons, about 140 x 185 with label; `db` and `server` get a panel (230 x 220). Any icon in node_modules/lucide-static/icons works too: `printer`, `clock`, `lock`, `key`, `truck`, `bus`, `mail`, `book-open`, `disc-3`, `camera`, `eye`, `shield`, `brain`, `file-text`, `hard-drive`... |
| `box` | `text`, `sub`, `size` 40, `w`, `h`, `font: 'h'`, `dash` | a labelled box, sized to its text |
| `text` | `text`, `size` 42, `font: 'm'` for the headline face, `align` | loose text |
| `list` | `rows: [['107', 'text'], ...]` or `['text', ...]`, `w` 470, `cap` rows to reserve, `title`, `keyW` | log or queue; each row is 78 high |
| `table` | `cols: [widths]`, `head`, `rows`, `cap`, `title` | rows are 64 high; keep total width under 1400 |
| `code` | `lines`, `size` 32, `title` | types itself on |
| `bars` | `items: [[label, value, colour]]`, `max`, `unit`, `w`, `h`, `title`, `fmt: n => text` | animated bar chart |
| `curve` | `series: [{pts: [[0..1, 0..1]], c, label, dash, wait: true}]`, `xlabel`, `ylabel`, `w`, `h` | line chart. `v.series(id, i)` draws a waiting one; `v.mark(id, x, y, label, {c, line, dx, dy})` |
| `grid` | `nx`, `ny`, `cw`, `ch`, `cells: []`, `size`, `title`, `gap` | cells: seats, shards, buckets, a bitmap |
| `axis` | `from`, `to`, `w`, `marks: [[at, label, colour, up]]`, `head: true` | a line of time. `v.play(id, to, seconds)`, `v.mark(id, at, label, {c, up})` |
| `ticket` | `text` name, `head`, `lines`, `bigLabel`, `big`, `tilt` | a pass or card, 770 x 380; use `k` |
| `region` | `w`, `h`, `label`, `solid` | a dashed area drawn behind other things |

### Changing them

- `v.move(id, {x, y, k})`, `v.set(id, {label, text, c})`
- `v.row(id, ['108', 'text'], {hot, c, miss})` append; `v.setRow(id, i, {hot, miss, c, dim, strike, text, key})`; `v.dropRow(id, i)`. Negative `i` counts from the end. Table rows are arrays of cells.
- `v.cell(tableId, row, col, {text, c, hot})`, `v.cell(gridId, index or [indexes], {text, c, on})`, `v.bar(id, i, value, c)`, `v.line(codeId, 0, 2)` highlights code lines (none = clear)
- `v.badge(id, 'ok' | 'x' | '?' | '!')`, `v.unbadge(id)`, `v.fail(id)` (red, X, thud, shake: for a real failure only), `v.fix(id, {c})`
- `v.ring(id, row?)` hand-drawn circle, `v.unring()`; `v.bracket(listA, rowA, listB, rowB, {c, side})` joins two rows

### Connecting them

- `v.link('a', 'b', {label, c, dash, both, side: 'below' | 'left', shift, plain})`, `v.setLink(a, b, {c, label})`, `v.cut(a, b)`, `v.mend(a, b)`, `v.unlink(a, b)`
- `v.send(['a', 'b', 'c'], 'short text', {c, d: seconds, lost: true})` one message you can follow. Works without a link.
- `v.flow('id', ['a', 'b'], {c, gap, d})` a stream of dots until `v.stop('id')`, for load. Always stop it.
- `v.clock(0, 25, ' ms')`, `v.tick(to, seconds, 'mark label', colour)`, `v.noclock()` a slow-motion clock at the bottom

`v.sfx('pop' | 'low' | 'ding')` adds a sound. Most actions already have one.

## Before you call it done

1. `node cli.js check NN` prints no `!` lines, except a momentary "partly outside the frame" just before the camera moves.
2. Look at every contact sheet with the image reader. Is each frame readable, balanced and not half empty? Does the picture match the words at that second? Could someone follow the story with the sound off?
3. Read the narration aloud in your head once more. Cut anything a beginner would trip on.
