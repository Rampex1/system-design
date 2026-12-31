const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('each chapter has a captioned 8–12 minute lesson with a timestamp for every figure', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync('js/site.js', 'utf8'), {
    window, document: { addEventListener() {} }, matchMedia: () => ({ matches: false }),
  });
  const { CHAPTERS, LESSONS, pad, href } = window.Atlas;
  for (const { n } of CHAPTERS) {
    const { duration, markers } = LESSONS[n];
    const base = 'videos/' + pad(n);
    assert.ok(fs.statSync(base + '.mp4').size > 0, base);
    assert.ok(duration >= 480 && duration <= 720, base);
    assert.equal(markers[0][0], 0, base);
    const figures = fs.readFileSync(href(n), 'utf8').match(/class="concept"/g).length;
    let previous = -1, figure = 0;
    for (const [start, label, number] of markers) {
      assert.ok(start > previous && start < duration && label.trim(), base);
      if (number !== undefined) assert.equal(number, ++figure, base);
      previous = start;
    }
    assert.equal(figure, figures, base);
    const captions = fs.readFileSync(base + '.vtt', 'utf8');
    assert.match(captions, /^WEBVTT/);
    const end = [...captions.matchAll(/--> (\d+):(\d+):([\d.]+)/g)].at(-1);
    assert.ok(end && Math.abs(end[1] * 3600 + end[2] * 60 + Number(end[3]) - duration) < 2, base);
  }
});
