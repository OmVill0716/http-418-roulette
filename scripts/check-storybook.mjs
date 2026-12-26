// Opens every Storybook story in Chromium and fails on render or console errors.
// Usage: start `npm run storybook`, then `node scripts/check-storybook.mjs [baseURL]`.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:6006';
const index = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const problems = [];
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`);
});

let failed = 0;
for (const story of stories) {
  problems.length = 0;
  await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`);
  await page.waitForSelector('#storybook-root > *', { timeout: 15_000 }).catch(() => problems.push('root is empty'));
  const shown = await page.locator('.sb-show-errordisplay').count();
  if (shown) problems.push('Storybook error display is visible');
  const images = await page.locator('img').evaluateAll((els) => els.filter((el) => !(el.complete && el.naturalWidth > 0)).map((el) => el.src));
  for (const src of images) problems.push(`image not loaded: ${src}`);
  const status = problems.length ? 'FAIL' : 'ok';
  if (problems.length) failed += 1;
  console.log(`${status} ${story.id}${problems.length ? `\n  ${problems.join('\n  ')}` : ''}`);
}
await browser.close();
console.log(`${stories.length - failed}/${stories.length} stories rendered without errors`);
process.exit(failed ? 1 : 0);
