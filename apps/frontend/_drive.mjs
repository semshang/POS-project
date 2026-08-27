import { chromium } from 'playwright';

const url = 'http://localhost:5173/';
const errors = [];
const failed = [];

const browser = await chromium.launch();
const page = await browser.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('requestfailed', (req) => {
  failed.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText}`);
});
page.on('response', (res) => {
  if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
});

await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForTimeout(1500);

const title = await page.title();
const bodyText = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400);
const currentUrl = page.url();

await page.screenshot({ path: '/tmp/pos-frontend.png', fullPage: true });

console.log('TITLE:', title);
console.log('URL  :', currentUrl);
console.log('TEXT :', bodyText);
console.log('CONSOLE_ERRORS:', errors.length ? JSON.stringify(errors, null, 2) : 'none');
console.log('FAILED_REQUESTS:', failed.length ? JSON.stringify(failed, null, 2) : 'none');

await browser.close();
