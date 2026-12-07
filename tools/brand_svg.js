"use strict";
// Original SVG renderer for the B2B Lead Warriors portfolio (dependency-free).
const NAVY = '#0A1728', TEAL = '#45D4C3', LIGHT = '#E8EEF5', MUTED = '#A9B8CC', PANEL = '#102238', LINE = '#24405F';
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function sampleOutput({ title, source_note, stats, bars, bars_title }) {
  const w = 1200, h = 222 + 16 + 34 * Math.max(bars.length, 1) + 50;
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">`);
  o.push(`<title id="t">Demo output: ${esc(title)}</title>`);
  o.push(`<desc id="d">${esc(title)}. Demo output on synthetic data. Key figures: ${stats.map(([l, v]) => `${esc(l)} ${esc(v)}`).join('; ')}. ${esc(bars_title)}: ${bars.map(([l, v]) => `${esc(l)} ${v}`).join('; ')}.</desc>`);
  o.push(`<rect width="${w}" height="${h}" fill="${NAVY}"/>`, `<g font-family="${FONT}">`);
  o.push(`<rect x="32" y="24" width="262" height="28" rx="14" fill="none" stroke="${TEAL}"/>`);
  o.push(`<text x="48" y="43" font-size="14" font-weight="700" letter-spacing="1" fill="${TEAL}">DEMO OUTPUT · SYNTHETIC</text>`);
  o.push(`<text x="308" y="43" font-size="15" fill="${MUTED}">${esc(source_note)}</text>`);
  o.push(`<text x="32" y="92" font-size="26" font-weight="700" fill="${LIGHT}">${esc(title)}</text>`);
  const n = Math.max(stats.length, 1), tw = (w - 64 - (n - 1) * 16) / n;
  stats.forEach(([l, v], i) => {
    const x = 32 + i * (tw + 16);
    o.push(`<rect x="${x.toFixed(0)}" y="112" width="${tw.toFixed(0)}" height="78" rx="8" fill="${PANEL}" stroke="${LINE}"/>`);
    o.push(`<text x="${(x + 16).toFixed(0)}" y="152" font-size="34" font-weight="700" fill="${TEAL}">${esc(v)}</text>`);
    o.push(`<text x="${(x + 16).toFixed(0)}" y="177" font-size="14" fill="${MUTED}">${esc(l)}</text>`);
  });
  const y0 = 222;
  o.push(`<text x="32" y="${y0}" font-size="15" font-weight="600" fill="${LIGHT}">${esc(bars_title)}</text>`);
  const mx = Math.max(1, ...bars.map((b) => b[1]));
  bars.forEach(([l, v], i) => {
    const y = y0 + 16 + i * 34, bw = Math.max(520 * (v / mx), 2);
    o.push(`<text x="32" y="${y + 17}" font-size="14" fill="${LIGHT}">${esc(l)}</text>`);
    o.push(`<rect x="300" y="${y + 3}" width="${bw.toFixed(0)}" height="18" rx="3" fill="${TEAL}"/>`);
    o.push(`<text x="${(300 + bw + 10).toFixed(0)}" y="${y + 17}" font-size="14" fill="${LIGHT}">${v}</text>`);
  });
  o.push(`<text x="32" y="${h - 18}" font-size="13" fill="${MUTED}">Figures are counts produced by this repository's code on its own synthetic sample. Not client results.</text>`, '</g></svg>\n');
  return o.join('\n');
}
module.exports = { sampleOutput };
