// Usage: node tools/shot.cjs <url> <out.png> [w] [h] [waitMs]
const { chromium } = require('playwright');
(async () => {
  const [url, out, w = '1280', hgt = '800', wait = '2500'] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +hgt } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.goto(url);
  await page.waitForTimeout(+wait);
  await page.screenshot({ path: out });
  console.log(logs.join('\n'));
  await browser.close();
})();
