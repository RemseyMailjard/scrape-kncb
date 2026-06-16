# ResultsVault Scraper

Fetches a ResultsVault report endpoint and prints/saves the JSON payload. Two
interchangeable implementations are provided:

- **Python** (`resultsvault_scrape.py`) — uses the standard library only; a
  simple GET with a `curl`-style user agent is enough to get a `200`.
- **Node.js** (`resultsvault_scrape.js`) — uses Puppeteer to drive a headless
  browser for cases where a real browser context is needed.

A separate **smoke test** (`smoke_test.js`) launches a visible browser to
verify the endpoint is reachable and returns a valid JSON array.

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (for the JS scraper and smoke test)
- [Python](https://www.python.org/) 3.9+ (for the Python scraper, standard
  library only — no extra packages required)
- Google Chrome or Microsoft Edge installed (required by `smoke_test.js`)

## Setup

Install Node dependencies (only needed for the JS scraper and smoke test):

```powershell
npm install
```

The Python scraper needs no installation.

## Usage

### Python

```powershell
python resultsvault_scrape.py
```

### Node.js

```powershell
node resultsvault_scrape.js
# or via the npm script
npm run scrape
```

### Options

Both scrapers accept the same flags:

| Flag          | Description                              | Default   |
| ------------- | ---------------------------------------- | --------- |
| `--page-num`  | Page number                              | `1`       |
| `--page-size` | Rows per page                            | `500`     |
| `--sort`      | Sort expression                          | `-BAAGG`  |
| `--flat`      | Flatten the `items` array into columns   | off       |
| `--pretty`    | Pretty-print the JSON output             | off       |

Output is written to **stdout**. Redirect it to a file to save:

```powershell
python resultsvault_scrape.py --flat --pretty > report.json
node resultsvault_scrape.js --flat --pretty > report.json
```

## Smoke test

Verifies the endpoint end-to-end by launching a real browser, fetching the
report, and validating the response. Writes the result to
`resultsvault_smoke_test.json`.

```powershell
node smoke_test.js
```

A successful run prints `Wrote resultsvault_smoke_test.json` and the file
contains `"ok": true` with a non-zero `rowCount`.

## Project structure

```
resultsvault_scrape.py     Python scraper (stdlib only)
resultsvault_scrape.js     Node.js scraper (Puppeteer)
smoke_test.js              Browser-based connectivity smoke test
resultsvault_smoke_test.json   Smoke test output (generated, git-ignored)
package.json               Node dependencies and scripts
```
