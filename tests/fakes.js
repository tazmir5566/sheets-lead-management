// A tiny in-memory stand-in for the parts of SpreadsheetApp that Code.gs uses.
// It is NOT Google's implementation; it only lets the glue code run offline.
function makeSheet(name) {
  const sh = { name, cells: {}, frozen: 0, validations: [] };
  const key = (r, c) => `${r},${c}`;
  sh.getName = () => name;
  sh.setFrozenRows = (n) => { sh.frozen = n; };
  sh.clear = () => { sh.cells = {}; };
  sh.getLastRow = () => Math.max(0, ...Object.keys(sh.cells).filter((k) => sh.cells[k] !== '').map((k) => +k.split(',')[0]));
  sh.getRange = (r, c, nr = 1, nc = 1) => ({
    getRow: () => r, getColumn: () => c, getSheet: () => sh,
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => sh.cells[key(r + i, c + j)] ?? '')),
    setValues: (v) => { v.forEach((row, i) => row.forEach((x, j) => { sh.cells[key(r + i, c + j)] = x; })); },
    setValue: (x) => { sh.cells[key(r, c)] = x; },
    setDataValidation: (rule) => { sh.validations.push({ r, c, nr, nc, rule }); },
  });
  return sh;
}

function makeApp(initial = {}) {
  const sheets = { ...initial };
  const toasts = [];
  const menu = { items: [] };
  const ss = {
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = makeSheet(n)),
    toast: (m, t) => toasts.push([m, t]),
  };
  return {
    sheets, toasts, menu,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      getUi: () => ({ createMenu: (title) => { menu.title = title; const m = { addItem: (l, f) => { menu.items.push([l, f]); return m; }, addToUi: () => {} }; return m; } }),
      newDataValidation: () => {
        const rule = {};
        const b = { requireValueInList: (list, dd) => { rule.list = list; rule.dropdown = dd; return b; }, setAllowInvalid: (x) => { rule.allowInvalid = x; return b; }, build: () => rule };
        return b;
      },
    },
  };
}
module.exports = { makeSheet, makeApp };
