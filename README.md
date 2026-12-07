# Sheets Lead Management

<!-- brand:cover -->
![Cover graphic for Sheets Lead Management: navy background, the B2B Lead Warriors name in teal and a small network of connected points](docs/cover.svg)
<!-- /brand:cover -->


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

21 core tests (plus 3 branding and sample-output tests): pure-logic rules, the sheet glue against the fake, a check that the source has no network or mail calls, and the sample file's expected flags.

## Known limits

- Status-change enforcement handles single-cell edits through `onEdit`. Multi-cell pastes are not handled by this code. Clearing a status cell is treated as a disallowed change and is reverted.
- `Check leads` rewrites the Flags column and fills blank Domains; it does not touch other columns.
- Single-sheet design, up to about 1,000 rows as set up.

MIT licence. Part of the [B2B Lead Warriors portfolio](https://tazmir5566.github.io/tazmir5566/).

<!-- brand:start -->
## Business problem

Lead trackers in spreadsheets drift: free-text statuses, duplicate rows and malformed emails creep in.

## Approach

A Google Sheets template with a status dropdown, allowed status moves, duplicate and format flags, and a counts dashboard, with the rules written as plain JavaScript tested offline.

## Sample output (demo)

![Demo output chart for Sheets Lead Management on synthetic data: check leads at a glance, with the figures listed in the table below](docs/sample-output.svg)

The same figures as text (demo, synthetic data; produced by this repository's code, sample rows run through src/logic.js):

| Measure | Value |
| --- | --- |
| Lead rows | 6 |
| Rows flagged for review | 4 |
| Duplicates found | 1 |
| Rows with no status | 0 |
| Rows by status: New | 3 |
| Rows by status: Contacted | 1 |
| Rows by status: Qualified | 1 |
| Rows by status: Researching | 1 |

Regenerate the image with `node tools/make_sample_output.js`; a test fails if the committed image no longer matches what the code produces.

## Features

- Status dropdown and allowed-move rules
- Email format, required-field and duplicate flags
- Dashboard of counts by status
- Offline JavaScript tests with an in-memory Sheets fake

## Test evidence

- Command: `node --test tests/*.test.js`
- 24 automated tests, all passing in a local run on December 8, 2026. The same command runs in GitHub Actions on every push.
- Included: tests that check the sample-output image is reproducible from the code, the cover is accessible, and the README keeps its business links.
- Limitation: Not run inside Google Sheets: only the logic and glue were tested offline against a fake (see docs/live-test-status.md).

## Client benefits

- Cleaner tracking without extra software
- Rules are visible, tested code, not hidden formulas
- No external services, mail or Drive access

These describe what the method provides on a sample, not results achieved for any client.

## Work with me

Need lead research, data cleaning or CRM-ready enrichment done carefully? [B2B Lead Warriors](https://www.b2bleadwarriors.com/) · [Contact](https://www.b2bleadwarriors.com/contact/) · [Upwork profile](https://www.upwork.com/freelancers/tazmirleadgenerationdatamining)

Upwork figures as of December 8, 2026, from an account screenshot provided by Tazmir Hossain: Top Rated Plus, 99% Job Success, $200K+ earned, 680+ total jobs (all contracts, not only completed ones), 17,500+ hours. This repository is a demonstration on synthetic data, not client work.
<!-- /brand:end -->
