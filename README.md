# Sheets Lead Management

A Google Apps Script template for a small lead tracker inside Google Sheets: a Leads sheet with a status dropdown, allowed-status-change rules, email format and duplicate flags, a Last Updated stamp, and a counts dashboard. The rules are plain JavaScript that is tested offline with Node.

> **Limits you should know**
> - **Only the logic and the sheet glue were tested, and only offline.** `tests/` runs `Code.gs` against a small in-memory fake of the Sheets API (`tests/fakes.js`). It has **not been run inside Google Sheets** (an attempt was blocked; see [docs/live-test-status.md](docs/live-test-status.md), which also has a 5-minute manual check), so menu, trigger and permission behaviour are untested.
> - Email checks are **format checks only**. They say nothing about whether an address exists or can receive mail.
> - The script reads and writes only the spreadsheet it is attached to. It sends no email, makes no external requests and uses no Drive, Gmail or other Google services (a test checks the source for this).
> - Sample rows are invented (`.example` domains). Do not paste real personal data into a public copy of the sheet.

```mermaid
flowchart LR
  A[Type or paste leads] --> B[Status dropdown<br/>only allowed values]
  B --> C{onEdit: change allowed?}
  C -- no --> D[Revert + toast]
  C -- yes --> E[Stamp Last Updated]
  A --> F[Lead tools > Check leads]
  F --> G[Flags column:<br/>validation + duplicates]
  F --> H[Fill blank Domain from email]
  A --> I[Lead tools > Refresh dashboard]
  I --> J[Dashboard sheet<br/>counts by status]
```

## Set up (about 5 minutes)

1. Create a new Google Sheet.
2. **Extensions > Apps Script**. Add two files and paste in `src/logic.js` and `src/Code.gs`. Optionally enable "Show appsscript.json" and paste `src/appsscript.json`.
3. Save and reload the sheet. A **Lead tools** menu appears. Google will ask you to authorise the script once; it asks only for access to this spreadsheet.
4. **Lead tools > Set up Leads sheet**, then add rows (see `data/sample-leads.csv`) and use **Check leads** and **Refresh dashboard**.

## Rules

- Statuses: New, Researching, Qualified, Contacted, Replied, Won, Lost, Do Not Contact. Allowed moves are in `LEAD_TRANSITIONS` (for example `New` cannot jump to `Won`; `Won` and `Do Not Contact` are final).
- Flags: missing company, malformed email, no email or domain, unknown status, `Contacted` without an owner, duplicates (same email ignoring case, or same company and domain when there is no email).
- Duplicates are flagged, never deleted.

## Run the tests

Node 20+, no dependencies.

```bash
node --test tests/*.test.js
```

21 tests: pure-logic rules, the sheet glue against the fake, a check that the source has no network or mail calls, and the sample file's expected flags.

## Known limits

- Status-change enforcement handles single-cell edits through `onEdit`. Multi-cell pastes are not handled by this code. Clearing a status cell is treated as a disallowed change and is reverted.
- `Check leads` rewrites the Flags column and fills blank Domains; it does not touch other columns.
- Single-sheet design, up to about 1,000 rows as set up.

MIT licence. Part of the [B2B Lead Warriors portfolio](https://tazmir5566.github.io/tazmir5566/).
