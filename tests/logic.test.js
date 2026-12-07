const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');

test('normalizeEmail trims and lower-cases, tolerates null', () => {
  assert.equal(L.normalizeEmail('  Amira@Example.COM '), 'amira@example.com');
  assert.equal(L.normalizeEmail(null), '');
  assert.equal(L.normalizeEmail(undefined), '');
});

test('email syntax check accepts and rejects the right shapes', () => {
  for (const ok of ['a@b.co', 'first.last+tag@sub.example.org']) assert.equal(L.isValidEmailSyntax(ok), true, ok);
  for (const bad of ['', 'a@b', 'a@@b.com', 'a b@c.com', '@c.com', 'a@.com', 'a@b.c']) assert.equal(L.isValidEmailSyntax(bad), false, bad);
});

test('domainOf', () => {
  assert.equal(L.domainOf('X@Foo.example'), 'foo.example');
  assert.equal(L.domainOf('nope'), '');
  assert.equal(L.domainOf(''), '');
});

test('status transitions follow the table', () => {
  assert.equal(L.canTransition('New', 'Researching'), true);
  assert.equal(L.canTransition('New', 'Won'), false);
  assert.equal(L.canTransition('Won', 'New'), false);
  assert.equal(L.canTransition('Do Not Contact', 'Contacted'), false);
  assert.equal(L.canTransition('', 'New'), true);
  assert.equal(L.canTransition('Lost', 'Lost'), true);
  assert.equal(L.canTransition('Lost', 'Researching'), true);
});

test('every transition target is a known status', () => {
  for (const [from, tos] of Object.entries(L.LEAD_TRANSITIONS)) {
    assert.ok(L.LEAD_STATUSES.includes(from), from);
    for (const t of tos) assert.ok(L.LEAD_STATUSES.includes(t), `${from} -> ${t}`);
  }
  assert.deepEqual(Object.keys(L.LEAD_TRANSITIONS).sort(), [...L.LEAD_STATUSES].sort());
});

test('validateLead messages', () => {
  assert.deepEqual(L.validateLead({ company: 'A', email: 'a@b.co', status: 'New' }), []);
  assert.deepEqual(L.validateLead({ company: '', email: 'a@b.co' }), ['Company is required']);
  assert.deepEqual(L.validateLead({ company: 'A', email: 'bad' }), ['Email format looks wrong']);
  assert.deepEqual(L.validateLead({ company: 'A' }), ['Need an email or a domain']);
  assert.deepEqual(L.validateLead({ company: 'A', domain: 'a.example' }), []);
  assert.deepEqual(L.validateLead({ company: 'A', email: 'a@b.co', status: 'Contacted' }), ['Contacted leads need an owner']);
  assert.deepEqual(L.validateLead({ company: 'A', email: 'a@b.co', status: 'Sleeping' }), ['Unknown status']);
});

test('dedupe: email is case-insensitive, company+domain used when no email, blanks ignored', () => {
  const rows = [
    { email: 'A@x.example' }, { email: 'a@x.example ' }, { company: 'Acme', domain: 'acme.example' },
    { company: 'ACME', domain: 'Acme.example' }, { company: 'Acme', domain: 'other.example' }, {}, {},
  ];
  assert.deepEqual(L.findDuplicates(rows), { 1: 0, 3: 2 });
});

test('flagRows combines validation and duplicate notes (sheet row = index + 2)', () => {
  const rows = [{ company: 'A', email: 'a@b.co' }, { company: 'A2', email: 'A@b.co' }, { company: '', email: 'x@y.co' }];
  assert.deepEqual(L.flagRows(rows), ['', 'Duplicate of row 2', 'Company is required']);
});

test('summarize counts statuses, blanks, flags and duplicates', () => {
  const rows = [{ status: 'New' }, { status: 'New' }, { status: 'Won' }, { status: '' }];
  const s = L.summarize(rows, ['', 'Duplicate of row 2', 'x', '']);
  assert.equal(s.total, 4);
  assert.equal(s.byStatus.New, 2);
  assert.equal(s.byStatus.Won, 1);
  assert.equal(s.noStatus, 1);
  assert.equal(s.flagged, 2);
  assert.equal(s.duplicates, 1);
});

test('rowsFromValues drops fully blank rows', () => {
  const rows = L.rowsFromValues([['L1', 'A', '', 'a@b.co', '', 'New', '', '', ''], ['', '', '', '', '', '', '', '', '']]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].company, 'A');
});

test('no network, mail or fetch calls in the source', () => {
  const fs = require('node:fs');
  for (const f of ['logic.js', 'Code.gs']) {
    const src = fs.readFileSync(`${__dirname}/../src/${f}`, 'utf8');
    for (const bad of ['UrlFetchApp', 'MailApp', 'GmailApp', 'fetch(', 'XMLHttpRequest', 'ScriptApp.newTrigger', 'DriveApp']) {
      assert.ok(!src.includes(bad), `${f} contains ${bad}`);
    }
  }
});
