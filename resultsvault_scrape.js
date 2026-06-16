const puppeteer = require('puppeteer');

const BASE_URL = 'https://api.resultsvault.co.uk/rv/134453/report/rpt_cba/';
const DEFAULT_PARAMS = {
  apiid: '1002',
  seasonid: '21',
  gradeid: '71374',
  sportid: '1',
  pagenum: '1',
  pagesize: '500',
  sort: '-BAAGG',
};

function buildUrl(params) {
  return `${BASE_URL}?${new URLSearchParams(params).toString()}`;
}

function flattenRow(row) {
  const flattened = {
    entity_id: row.entity_id,
    entity_name: row.entity_name,
    player_id: row.player_id,
    player_name: row.player_name,
    rank: row.rank,
  };

  for (const item of row.items || []) {
    flattened[item.id] = item.val;
  }

  return flattened;
}

async function fetchReport(url) {
  const browser = await puppeteer.launch({ headless: 'new' });
  try {
    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36'
    );
    await page.setExtraHTTPHeaders({
      accept: 'application/json, text/plain, */*',
      referer: 'https://api.resultsvault.co.uk/',
      origin: 'https://api.resultsvault.co.uk',
    });

    const response = await page.goto(url, { waitUntil: 'networkidle2' });
    if (!response || !response.ok()) {
      const status = response ? response.status() : 'no response';
      throw new Error(`Request failed with status ${status}`);
    }

    const bodyText = await page.evaluate(() => document.body.innerText.trim());
    return JSON.parse(bodyText);
  } finally {
    await browser.close();
  }
}

function parseArgs(argv) {
  const options = {
    pageNum: DEFAULT_PARAMS.pagenum,
    pageSize: DEFAULT_PARAMS.pagesize,
    sort: DEFAULT_PARAMS.sort,
    flat: false,
    pretty: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--flat') {
      options.flat = true;
    } else if (arg === '--pretty') {
      options.pretty = true;
    } else if (arg === '--page-num') {
      options.pageNum = argv[++index];
    } else if (arg === '--page-size') {
      options.pageSize = argv[++index];
    } else if (arg === '--sort') {
      options.sort = argv[++index];
    }
  }

  return options;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const params = {
    ...DEFAULT_PARAMS,
    pagenum: String(args.pageNum),
    pagesize: String(args.pageSize),
    sort: String(args.sort),
  };

  const rows = await fetchReport(buildUrl(params));
  const output = args.flat ? rows.map(flattenRow) : rows;
  const json = JSON.stringify(output, null, args.pretty ? 2 : 0);
  process.stdout.write(`${json}\n`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});