// Tanggal Napas — screenshot driver. Serves app/ (via BASE_URL), renders
// the four dossier views in Chromium, saves JPEGs under screenshots/,
// and asserts the gate's limits: whole JPEGs, long side <= 1280, short
// side >= 360, each <= 256 KiB.
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/polyester/browser/node_modules/puppeteer-core');

const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8792';
const OUT = new URL('../screenshots/', import.meta.url).pathname;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHOTS = [
  { file: '1-kalender.jpg', route: '#/kalender', width: 1280, height: 800 },
  { file: '2-tagihan.jpg', route: '#/tagihan', width: 1280, height: 800 },
  { file: '3-skenario.jpg', route: '#/skenario', width: 1280, height: 800, clickText: 'Honor terlambat 7 hari' },
  { file: '4-kalender-phone.jpg', route: '#/kalender', width: 390, height: 844 },
];

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

for (const shot of SHOTS) {
  await page.setViewport({ width: shot.width, height: shot.height });
  await page.goto(`${BASE}/${shot.route}`, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('#view h2', { timeout: 10000 });
  if (shot.clickText) {
    const btns = await page.$$('.btn');
    for (const b of btns) {
      const t = await b.evaluate((el) => el.textContent);
      if (t.includes(shot.clickText)) { await b.click(); break; }
    }
    await sleep(300);
  }
  await sleep(250);
  const path = OUT + shot.file;
  await page.screenshot({ path, type: 'jpeg', quality: 88 });
  const bytes = statSync(path).size;
  const dims = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path]).toString().trim();
  const [w, h] = dims.split(',').map(Number);
  const ok = bytes <= 256 * 1024 && Math.max(w, h) <= 1280 && Math.min(w, h) >= 360;
  console.log(`${shot.file}: ${bytes} bytes, ${w}x${h}, ${ok ? 'WITHIN LIMITS' : 'OVER LIMIT'}`);
  if (!ok) process.exitCode = 1;
}
console.log('page errors:', JSON.stringify(errors));
await browser.close();
console.log(process.exitCode ? 'SHOTS FAILED' : 'ALL SHOTS WITHIN LIMITS');
