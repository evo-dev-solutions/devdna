// Regenerates README screenshots from the fictional "ada-test" fixture (no real person's data or photo).
// Usage: npm run build && npx tsx scripts/screenshots.ts
import { launch, openPage, startServer } from '../tests/e2e/harness';

const { server, url } = await startServer();
const browser = await launch();
try {
  const { page } = await openPage(browser, 'about:blank', { width: 1440, height: 900 });
  // A neutral generated avatar for the fictional account (registered last, so it wins over the harness mock).
  const avatar = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#ff6fb5"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><text x="100" y="122" font-family="Georgia, serif" font-size="72" font-weight="700" text-anchor="middle" fill="#fff">AT</text></svg>`;
  await page.route('https://avatars.githubusercontent.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: avatar }),
  );
  await page.goto(`${url}?u=ada-test`);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForSelector('#profile:not([hidden])');
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('#profile')?.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshot-profile.jpg', type: 'jpeg', quality: 86 });
  await page.evaluate(() => document.querySelector('.studio')?.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshot-card.jpg', type: 'jpeg', quality: 86 });
  await page.close();
} finally {
  await browser.close();
  server.close();
}
