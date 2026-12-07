/**
 * Google Sheets glue for the lead tracker. Business rules live in logic.js.
 * Bound to a spreadsheet (Extensions > Apps Script). Reads and writes only the active spreadsheet.
 * It sends no email, calls no external service and fetches nothing.
 */
var LEADS_SHEET = 'Leads';
var DASH_SHEET = 'Dashboard';
var STATUS_COL = 6;   // F
var UPDATED_COL = 8;  // H
var FLAGS_COL = 10;   // J

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Lead tools')
    .addItem('Set up Leads sheet', 'setupLeadsSheet')
    .addItem('Check leads (validate + duplicates)', 'checkLeads')
    .addItem('Refresh dashboard', 'buildDashboard')
    .addToUi();
}

function setupLeadsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(LEADS_SHEET) || ss.insertSheet(LEADS_SHEET);
  sh.getRange(1, 1, 1, LEAD_COLUMNS.length).setValues([LEAD_COLUMNS]);
  sh.setFrozenRows(1);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(LEAD_STATUSES, true).setAllowInvalid(false).build();
  sh.getRange(2, STATUS_COL, 999, 1).setDataValidation(rule);
  return sh;
}

function readLeads_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return [];
  return rowsFromValues(sh.getRange(2, 1, last - 1, LEAD_COLUMNS.length).getValues());
}

function checkLeads() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LEADS_SHEET);
  if (!sh) { SpreadsheetApp.getActiveSpreadsheet().toast('Run "Set up Leads sheet" first.'); return null; }
  var last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, LEAD_COLUMNS.length).getValues();
  var rows = values.map(function (v) {
    return { company: v[1], email: v[3], domain: v[4], status: v[5], owner: v[6] };
  });
  var flags = flagRows(rows);
  // Fill a blank Domain from the email, never overwrite a typed one.
  var domains = values.map(function (v, i) { return [v[4] ? v[4] : domainOf(v[3])]; });
  sh.getRange(2, 5, domains.length, 1).setValues(domains);
  sh.getRange(2, FLAGS_COL, flags.length, 1).setValues(flags.map(function (f) { return [f]; }));
  return flags;
}

function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== LEADS_SHEET || e.range.getRow() < 2 || e.range.getColumn() !== STATUS_COL) return;
  var oldV = e.oldValue || '', newV = e.value || '';
  if (!canTransition(oldV, newV)) {
    e.range.setValue(oldV);
    SpreadsheetApp.getActiveSpreadsheet().toast('Not allowed: ' + oldV + ' to ' + newV, 'Status unchanged');
    return;
  }
  sh.getRange(e.range.getRow(), UPDATED_COL).setValue(new Date());
}

function buildDashboard() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var leads = ss.getSheetByName(LEADS_SHEET);
  if (!leads) { ss.toast('Run "Set up Leads sheet" first.'); return null; }
  var rows = readLeads_(leads);
  var s = summarize(rows, flagRows(rows));
  var dash = ss.getSheetByName(DASH_SHEET) || ss.insertSheet(DASH_SHEET);
  dash.clear();
  var out = [['Metric', 'Count'], ['Total leads', s.total], ['No status yet', s.noStatus], ['Flagged for review', s.flagged], ['Duplicates', s.duplicates]];
  LEAD_STATUSES.forEach(function (st) { out.push(['Status: ' + st, s.byStatus[st]]); });
  dash.getRange(1, 1, out.length, 2).setValues(out);
  dash.getRange(out.length + 2, 1).setValue('Counts from the Leads sheet at the time you refreshed. Email checks are format checks only.');
  return s;
}
