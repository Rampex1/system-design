const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('each concept has a video, duration and matching captions', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync('js/site.js', 'utf8'), {
    window, document: { addEventListener() {} }, matchMedia: () => ({ matches: false }),
  });
  const { CHAPTERS, href } = window.Atlas;
  for (const { n, seconds } of CHAPTERS) {
    const page = fs.readFileSync(href(n), 'utf8');
    assert.equal(seconds.length, page.match(/class="concept"/g).length, href(n));
    seconds.forEach((duration, i) => {
      const base = `videos/${n}.${i + 1}`;
      assert.ok(fs.statSync(base + '.mp4').size > 0, base);
      const captions = fs.readFileSync(base + '.vtt', 'utf8');
      assert.match(captions, /^WEBVTT/);
      const end = [...captions.matchAll(/--> (\d+):(\d+):([\d.]+)/g)].at(-1);
      assert.ok(end && Math.abs(end[1] * 3600 + end[2] * 60 + Number(end[3]) - duration) < 2, base);
    });
  }
});
