"use strict";
// Regenerates docs/sample-output.svg from this repository's own logic and synthetic sample (no network, no randomness).
const fs = require('node:fs');
const path = require('node:path');
const L = require('../src/logic.js');
const { sampleOutput } = require('./brand_svg.js');
const ROOT = path.join(__dirname, '..');

function data() {
  const lines = fs.readFileSync(path.join(ROOT, 'data', 'sample-leads.csv'), 'utf8').trim().split('\n').slice(1);
  const rows = lines.map((l) => { const c = l.split(','); return { company: c[1], email: c[3], domain: c[4], status: c[5], owner: c[6] }; });
  const flags = L.flagRows(rows);
  const s = L.summarize(rows, flags);
  const bars = Object.entries(s.byStatus).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    title: 'Check leads at a glance', source_note: 'sample rows run through src/logic.js',
    stats: [['Lead rows', s.total], ['Rows flagged for review', s.flagged], ['Duplicates found', s.duplicates], ['Rows with no status', s.noStatus]],
    bars, bars_title: 'Rows by status',
  };
}
const build = () => sampleOutput(data());
if (require.main === module) { fs.writeFileSync(path.join(ROOT, 'docs', 'sample-output.svg'), build()); console.log('wrote docs/sample-output.svg'); }
module.exports = { data, build };
