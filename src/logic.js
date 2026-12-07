/**
 * Pure lead-management logic. No Google services are used here, so it runs in Node for tests.
 * In Apps Script this file is simply another script file in the same project (shared global scope).
 */
var LEAD_COLUMNS = ['Lead ID', 'Company', 'Contact Name', 'Email', 'Domain', 'Status', 'Owner', 'Last Updated', 'Notes', 'Flags'];
var LEAD_STATUSES = ['New', 'Researching', 'Qualified', 'Contacted', 'Replied', 'Won', 'Lost', 'Do Not Contact'];
var LEAD_TRANSITIONS = {
  'New': ['Researching', 'Lost', 'Do Not Contact'],
  'Researching': ['Qualified', 'Lost', 'Do Not Contact'],
  'Qualified': ['Contacted', 'Researching', 'Lost', 'Do Not Contact'],
  'Contacted': ['Replied', 'Lost', 'Do Not Contact'],
  'Replied': ['Won', 'Lost', 'Contacted', 'Do Not Contact'],
  'Won': [],
  'Lost': ['Researching'],
  'Do Not Contact': []
};

function normalizeEmail(v) {
  return String(v == null ? '' : v).trim().toLowerCase();
}

/** Syntax check only. It says nothing about whether a mailbox exists or can receive mail. */
function isValidEmailSyntax(v) {
  return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(normalizeEmail(v));
}

function domainOf(email) {
  var e = normalizeEmail(email);
  return e.indexOf('@') > 0 ? e.split('@')[1] : '';
}

function dedupeKey(row) {
  var e = normalizeEmail(row.email);
  if (e) return 'e:' + e;
  var c = String(row.company || '').trim().toLowerCase();
  var d = String(row.domain || '').trim().toLowerCase();
  return c || d ? 'c:' + c + '|' + d : '';
}

function canTransition(from, to) {
  if (!from || from === to) return true; // first status, or no change
  return (LEAD_TRANSITIONS[from] || []).indexOf(to) !== -1;
}

/** Problems for one lead row, as short human-readable strings. */
function validateLead(row) {
  var p = [];
  if (!String(row.company || '').trim()) p.push('Company is required');
  var email = normalizeEmail(row.email);
  if (email && !isValidEmailSyntax(email)) p.push('Email format looks wrong');
  if (!email && !String(row.domain || '').trim()) p.push('Need an email or a domain');
  if (row.status && LEAD_STATUSES.indexOf(row.status) === -1) p.push('Unknown status');
  if (row.status === 'Contacted' && !String(row.owner || '').trim()) p.push('Contacted leads need an owner');
  return p;
}

/** Returns {rowIndex: indexOfFirstOccurrence} for every later duplicate. */
function findDuplicates(rows) {
  var first = {}, dup = {};
  rows.forEach(function (r, i) {
    var k = dedupeKey(r);
    if (!k) return;
    if (Object.prototype.hasOwnProperty.call(first, k)) dup[i] = first[k];
    else first[k] = i;
  });
  return dup;
}

/** Combine validation and duplicate checks into one flag string per row. */
function flagRows(rows) {
  var dup = findDuplicates(rows);
  return rows.map(function (r, i) {
    var f = validateLead(r);
    if (Object.prototype.hasOwnProperty.call(dup, i)) f.push('Duplicate of row ' + (dup[i] + 2));
    return f.join('; ');
  });
}

function summarize(rows, flags) {
  var byStatus = {};
  LEAD_STATUSES.forEach(function (s) { byStatus[s] = 0; });
  var noStatus = 0, flagged = 0, dups = 0;
  rows.forEach(function (r, i) {
    if (!r.status) noStatus++;
    else if (byStatus[r.status] !== undefined) byStatus[r.status]++;
    if (flags[i]) flagged++;
    if (/Duplicate of row/.test(flags[i] || '')) dups++;
  });
  return { total: rows.length, byStatus: byStatus, noStatus: noStatus, flagged: flagged, duplicates: dups };
}

/** Sheet 2D values (without header) -> row objects keyed by field. */
function rowsFromValues(values) {
  return values.map(function (v) {
    return { id: v[0], company: v[1], contact: v[2], email: v[3], domain: v[4], status: v[5], owner: v[6], updated: v[7], notes: v[8] };
  }).filter(function (r) {
    return [r.id, r.company, r.contact, r.email, r.domain, r.status].some(function (x) { return String(x || '').trim() !== ''; });
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LEAD_COLUMNS, LEAD_STATUSES, LEAD_TRANSITIONS, normalizeEmail, isValidEmailSyntax, domainOf, dedupeKey,
    canTransition, validateLead, findDuplicates, flagRows, summarize, rowsFromValues };
}
