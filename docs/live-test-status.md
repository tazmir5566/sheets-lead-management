# Live Google Sheets test: status

**Result: the script has NOT been run inside Google Sheets. No live test is claimed.**

## What was attempted (2026-12-08)

1. A private, disposable, empty spreadsheet was created in the owner's Google Drive (synthetic-data-only purpose; no client files). It was left empty.
2. The sheet opened in the signed-in browser pane, and **Extensions > Apps Script** was clicked.
3. Google tried to open the bound script editor in a new tab. The browser pane blocks pages opened that way, so the editor never opened.

## Why it stopped

- The connectors available in the session can create and read spreadsheets, but none can create or deploy an Apps Script project.
- The only route left was the editor UI. Reaching it needs a manual navigation to the bound project, and the first run would show Google's authorisation prompt for the script's spreadsheet access. That consent is the owner's to give, so it was not clicked through.

## What is tested instead (offline, see README)

`node --test tests/*.test.js` runs the logic and `Code.gs` against an in-memory fake of the Sheets API: setup, duplicate detection, status rules (`onEdit`), and dashboard counts. The fake is not Google's implementation, so menu, trigger and permission behaviour remain untested.

## How to run the live check yourself (about 5 minutes)

1. Open any new Google Sheet. **Extensions > Apps Script**.
2. Paste `src/logic.js` and `src/Code.gs` as two files. Save, reload the sheet, authorise when prompted.
3. **Lead tools > Set up Leads sheet**. Paste the rows from `data/sample-leads.csv` (synthetic).
4. **Lead tools > Check leads**: expect these Flags, in order: blank, blank, `Contacted leads need an owner`, `Duplicate of row 4`, `Email format looks wrong`, `Company is required; Need an email or a domain`.
5. Change a `New` lead's Status to `Won`: expect it to revert with a "Not allowed" message. Change it to `Researching`: expect Last Updated to fill.
6. **Lead tools > Refresh dashboard**: expect Total leads 6, Duplicates 1.

Record what you see; if it differs, that is a bug in the glue code that the offline fake did not catch.
