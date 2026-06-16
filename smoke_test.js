const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const puppeteer = require('puppeteer-extra');
const stealth = require('puppeteer-extra-plugin-stealth');

puppeteer.use(stealth());

const URL = 'https://api.resultsvault.co.uk/rv/134453/report/rpt_cba/?apiid=1002&seasonid=21&gradeid=71374&sportid=1&pagenum=1&pagesize=500&sort=-BAAGG';
const OUTPUT_FILE = 'resultsvault_smoke_test.json';

const BROWSERS = [
  {
    name: 'chrome',
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    profileRoot: 'C:/Users/Remse/AppData/Local/Google/Chrome/User Data',
  },
  {
    name: 'edge',
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    profileRoot: 'C:/Users/Remse/AppData/Local/Microsoft/Edge/User Data',
  },
];

function pickBrowser() {
  return BROWSERS.find(browser => existsSync(browser.executablePath) && existsSync(browser.profileRoot)) || null;
}

async function createUserDataDir(browser) {
  const tempBase = await fs.mkdtemp(path.join(os.tmpdir(), `resultsvault-${browser.name}-`));
  return { tempBase, userDataDir: tempBase };
}

async function fetchWithBrowser(browser, userDataDir) {
  const browserInstance = await puppeteer.launch({
    headless: false,
    executablePath: browser.executablePath,
    userDataDir,
    args: ['--profile-directory=Default'],
  });

  try {
    const page = await browserInstance.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36'
    );
    await page.setExtraHTTPHeaders({
      accept: 'application/json, text/plain, */*',
      referer: 'https://api.resultsvault.co.uk/',
      origin: 'https://api.resultsvault.co.uk',
    });

    await page.goto('https://api.resultsvault.co.uk/', { waitUntil: 'domcontentloaded' });
    const result = await page.evaluate(async targetUrl => {
      const response = await fetch(targetUrl, { cache: 'no-store', credentials: 'include' });
      const text = await response.text();
      return {
        status: response.status,
        contentType: response.headers.get('content-type'),
        text,
      };
    }, URL);

    const parsed = JSON.parse(result.text);
    if (!Array.isArray(parsed)) {
      throw new Error('API response was not an array');
    }

    return {
      ok: result.status === 200,
      status: result.status,
      contentType: result.contentType,
      rowCount: parsed.length,
      firstRow: parsed[0] || null,
      transport: `puppeteer:${browser.name}:stealth`,
      parseError: null,
      responseSample: result.text.slice(0, 500),
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      contentType: null,
      rowCount: 0,
      firstRow: null,
      transport: `puppeteer:${browser.name}:stealth`,
      parseError: error instanceof Error ? error.message : String(error),
      responseSample: null,
    };
  } finally {
    await browserInstance.close();
  }
}

async function main() {
  const browser = pickBrowser();
  if (!browser) {
    throw new Error('No supported browser installation was found.');
  }

  const { tempBase, userDataDir } = await createUserDataDir(browser);
  let smokeTest;

  try {
    smokeTest = await fetchWithBrowser(browser, userDataDir);
  } finally {
    await fs.rm(tempBase, { recursive: true, force: true });
  }

  const output = {
    url: URL,
    ...smokeTest,
    fetchedAt: new Date().toISOString(),
  };

  await fs.writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${OUTPUT_FILE}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});