const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { makeApp } = require('./fakes.js');

function load(app) {
  const ctx = vm.createContext({ SpreadsheetApp: app.SpreadsheetApp, Date });
  for (const f of ['logic.js', 'Code.gs']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), ctx, { filename: f });
  return ctx;
}
function seeded(rows) {
  const app = makeApp();
  const ctx = load(app);
  const sh = ctx.setupLeadsSheet();
  sh.getRange(2, 1, rows.length, 10).setValues(rows);
  return { app, ctx, sh };
}
const R = (id, company, contact, email, domain, status, owner) => [id, company, contact, email, domain, status, owner, '', '', ''];

test('onOpen builds the menu', () => {
  const app = makeApp();
  load(app).onOpen();
  assert.equal(app.menu.title, 'Lead tools');
  assert.deepEqual(app.menu.items.map((i) => i[1]), ['setupLeadsSheet', 'checkLeads', 'buildDashboard']);
});

test('setup writes headers, freezes row 1 and restricts Status to the list', () => {
  const { sh, ctx } = seeded([]);
  assert.deepEqual(sh.getRange(1, 1, 1, 10).getValues()[0], Array.from(ctx.LEAD_COLUMNS));
  assert.equal(sh.frozen, 1);
  const v = sh.validations[0];
  assert.equal(v.c, 6);
  assert.deepEqual(Array.from(v.rule.list), Array.from(ctx.LEAD_STATUSES));
  assert.equal(v.rule.allowInvalid, false);
});

test('setup is safe to run twice', () => {
  const { sh, ctx, app } = seeded([R('L1', 'A', '', 'a@b.co', '', 'New', '')]);
  ctx.setupLeadsSheet();
  assert.equal(app.sheets.Leads, sh);
  assert.equal(sh.getRange(2, 2, 1, 1).getValues()[0][0], 'A');
});

test('checkLeads flags problems, fills blank domains, keeps typed ones', () => {
  const { ctx, sh } = seeded([
    R('L1', 'Acme', 'A', 'a@acme.example', '', 'Researching', 'T'),
    R('L2', 'Acme2', 'B', 'A@ACME.example', 'typed.example', 'New', ''),
    R('L3', '', 'C', 'bad', '', 'Contacted', ''),
  ]);
  const flags = ctx.checkLeads();
  assert.deepEqual(Array.from(flags), ['', 'Duplicate of row 2', 'Company is required; Email format looks wrong; Contacted leads need an owner']);
  assert.equal(sh.getRange(2, 5).getValues()[0][0], 'acme.example');
  assert.equal(sh.getRange(3, 5).getValues()[0][0], 'typed.example');
  assert.equal(sh.getRange(4, 10).getValues()[0][0], flags[2]);
});

test('checkLeads without setup toasts instead of throwing', () => {
  const app = makeApp();
  const ctx = load(app);
  assert.equal(ctx.checkLeads(), null);
  assert.match(app.toasts[0][0], /Set up Leads sheet/);
});

function edit(sh, row, oldValue, value) {
  const range = sh.getRange(row, 6);
  range.setValue(value);
  return { range, oldValue, value };
}

test('onEdit reverts a disallowed status change and tells the user', () => {
  const { ctx, sh, app } = seeded([R('L1', 'A', '', 'a@b.co', '', 'New', '')]);
  ctx.onEdit(edit(sh, 2, 'New', 'Won'));
  assert.equal(sh.getRange(2, 6).getValues()[0][0], 'New');
  assert.match(app.toasts.at(-1)[0], /Not allowed: New to Won/);
  assert.equal(sh.getRange(2, 8).getValues()[0][0], '');
});

test('onEdit stamps Last Updated on an allowed change', () => {
  const { ctx, sh } = seeded([R('L1', 'A', '', 'a@b.co', '', 'New', '')]);
  ctx.onEdit(edit(sh, 2, 'New', 'Researching'));
  assert.equal(sh.getRange(2, 6).getValues()[0][0], 'Researching');
  assert.ok(sh.getRange(2, 8).getValues()[0][0] instanceof Date);
});

test('onEdit ignores other columns, other sheets and the header row', () => {
  const { ctx, sh, app } = seeded([R('L1', 'A', '', 'a@b.co', '', 'New', '')]);
  const other = sh.getRange(2, 2);
  ctx.onEdit({ range: other, oldValue: 'x', value: 'y' });
  ctx.onEdit({ range: sh.getRange(1, 6), oldValue: 'x', value: 'y' });
  const s2 = app.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Other');
  ctx.onEdit({ range: s2.getRange(2, 6), oldValue: 'New', value: 'Won' });
  ctx.onEdit(undefined);
  assert.equal(app.toasts.length, 0);
});

test('buildDashboard writes counts that match the Leads sheet', () => {
  const { ctx, app } = seeded([
    R('L1', 'A', '', 'a@b.co', '', 'New', ''),
    R('L2', 'A2', '', 'A@b.co', '', 'New', ''),
    R('L3', 'C', '', 'c@d.co', '', 'Won', ''),
    R('L4', 'D', '', 'd@e.co', '', '', ''),
  ]);
  const s = ctx.buildDashboard();
  assert.equal(s.total, 4);
  const d = app.sheets.Dashboard;
  const vals = Object.fromEntries(d.getRange(1, 1, 13, 2).getValues().map((r) => [r[0], r[1]]));
  assert.equal(vals['Total leads'], 4);
  assert.equal(vals['Status: New'], 2);
  assert.equal(vals['Status: Won'], 1);
  assert.equal(vals['No status yet'], 1);
  assert.equal(vals['Duplicates'], 1);
  assert.equal(vals['Flagged for review'], 1);
  assert.match(d.getRange(15, 1).getValues()[0][0], /format checks only/);
});

test('sample CSV runs through the same logic with the expected flags', () => {
  const L = require('../src/logic.js');
  const lines = fs.readFileSync(path.join(__dirname, '..', 'data', 'sample-leads.csv'), 'utf8').trim().split('\n').slice(1);
  const rows = lines.map((l) => { const c = l.split(','); return { company: c[1], email: c[3], domain: c[4], status: c[5], owner: c[6] }; });
  assert.deepEqual(L.flagRows(rows), ['', '', 'Contacted leads need an owner', 'Duplicate of row 4', 'Email format looks wrong', 'Company is required; Need an email or a domain']);
});
