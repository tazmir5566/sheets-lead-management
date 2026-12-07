const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const README = read('README.md');

test('cover is accessible, on brand and original', () => {
  const s = read('docs/cover.svg');
  assert.match(s, /<title[^>]*>[^<]{10,}<\/title>/);
  assert.match(s, /<desc[^>]*>[^<]{20,}<\/desc>/);
  for (const c of ['#0A1728', '#45D4C3', 'B2B LEAD WARRIORS']) assert.ok(s.includes(c), c);
  for (const bad of ['<image', '<script', 'href=', 'url(']) assert.ok(!s.includes(bad), bad);
});

test('sample output is labelled demo, self-contained and reproducible from the code', () => {
  const s = read('docs/sample-output.svg');
  for (const c of ['DEMO OUTPUT', 'SYNTHETIC', 'Not client results']) assert.ok(s.includes(c), c);
  for (const bad of ['<image', '<script', 'href=']) assert.ok(!s.includes(bad), bad);
  assert.equal(require('../tools/make_sample_output.js').build(), s, 'run: node tools/make_sample_output.js');
});

test('README has client sections, described images and the business links', () => {
  for (const h of ['## Business problem', '## Approach', '## Sample output (demo)', '## Features', '## Test evidence', '## Client benefits', '## Work with me']) assert.ok(README.includes(h), h);
  for (const img of ['docs/cover.svg', 'docs/sample-output.svg']) {
    assert.match(README, new RegExp('!\\[[^\\]]{25,}\\]\\(' + img.replace('.', '\\.') + '\\)'), img);
  }
  for (const u of ['https://www.b2bleadwarriors.com/', 'https://www.b2bleadwarriors.com/contact/', 'https://www.upwork.com/freelancers/tazmirleadgenerationdatamining']) assert.ok(README.includes(u), u);
  const low = README.toLowerCase();
  for (const bad of ['we guarantee', 'guaranteed', '100% accurate', 'deliverability rate', 'our clients', 'trusted by']) assert.ok(!low.includes(bad), bad);
});
