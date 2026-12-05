import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import type { Server } from 'node:http';
import type { Browser, Page } from 'playwright';
import { launch, openPage, startServer } from './harness';

let server: Server;
let base: string;
let browser: Browser;

before(async () => {
  ({ server, url: base } = await startServer());
  browser = await launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function sequence(page: Page, user = 'ada-test'): Promise<void> {
  await page.fill('#user-input', user);
  await page.click('#search button[type=submit]');
  await page.waitForSelector('#profile:not([hidden])', { timeout: 15000 });
  await page.waitForFunction((u) => document.querySelector('#login')?.textContent === `@${u}`, user);
}

describe('DevDNA', () => {
  test('first visit without network stays calm: hero only, no error', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.waitForTimeout(1200);
    assert.equal(await page.isVisible('.hero h1'), true);
    assert.equal(await page.isHidden('#profile'), true);
    assert.equal(await page.isHidden('#status'), true);
    assert.equal(await page.locator('#examples button').count(), 8);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('sequences a profile from real API fields', async () => {
    const { page, errors } = await openPage(browser, base);
    await sequence(page);
    assert.equal(await page.textContent('#name'), 'Ada Test');
    const stats = (await page.textContent('#stats')) ?? '';
    assert.match(stats, /36\s*original repositories/);
    assert.match(stats, /1,530\s*followers/);
    assert.equal(await page.textContent('#arch-label'), 'Influential');
    assert.match((await page.textContent('#arch-rule')) ?? '', /≥ 1,000 stars/);
    const rungs = await page.locator('#helix .bp').count();
    assert.equal(rungs, 36);
    assert.match((await page.textContent('#activity-sum')) ?? '', /64 events/);
    assert.match((await page.textContent('#notes')) ?? '', /last 90 days/);
    assert.equal(new URL(page.url()).searchParams.get('u'), 'ada-test');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('helix rungs are inspectable with mouse and keyboard', async () => {
    const { page, errors } = await openPage(browser, `${base}?u=ada-test`);
    await page.waitForSelector('#helix .bp');
    await page.locator('#helix').scrollIntoViewIfNeeded();
    // Entering the helix pauses its rotation, as for a real user, then aim at a visible rung.
    const stage = await page.locator('#helix').boundingBox();
    assert.ok(stage);
    await page.mouse.move(stage.x + 4, stage.y + 4);
    await page.waitForTimeout(100);
    const box = await page.evaluate(() => {
      const vis = [...document.querySelectorAll('#helix .bp')]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.top > 0 && r.bottom < innerHeight);
      const r = vis[Math.floor(vis.length / 2)];
      return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
    });
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForSelector('#tooltip:not([hidden])');
    assert.match((await page.textContent('#tooltip')) ?? '', /projet-\d\d/);
    await page.mouse.move(5, 5);
    await page.locator('#helix .bp').first().focus();
    await page.waitForSelector('#tooltip:not([hidden])');
    const popup = page.waitForEvent('popup');
    await page.keyboard.press('Enter');
    assert.match((await popup).url(), /github\.com\/ada-test\/projet-/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('card studio: themes, formats, PNG and SVG export', async () => {
    const { page, errors } = await openPage(browser, `${base}?u=ada-test`);
    await page.waitForSelector('#card-preview svg');
    assert.match((await page.getAttribute('#card-preview svg', 'viewBox')) ?? '', /1200 630/);
    await page.click('#card-themes button[data-theme=terminal]');
    assert.equal(new URL(page.url()).searchParams.get('theme'), 'terminal');
    assert.match(await page.innerHTML('#card-preview'), /#050b07/);
    await page.click('#card-formats button[data-format=readme]');
    assert.match((await page.getAttribute('#card-preview svg', 'viewBox')) ?? '', /840 280/);
    assert.equal(new URL(page.url()).searchParams.get('format'), 'readme');
    // Avatar is inlined as a data URL once fetched (keeps exports self-contained).
    await page.waitForFunction(() =>
      document.querySelector('#card-preview image')?.getAttribute('href')?.startsWith('data:image/png'),
    );

    const [png] = await Promise.all([page.waitForEvent('download'), page.click('#dl-png')]);
    assert.equal(png.suggestedFilename(), 'devdna-ada-test-readme.png');
    const pngPath = await png.path();
    assert.ok(pngPath && statSync(pngPath).size > 10_000, 'PNG should be a real raster');
    const [svg] = await Promise.all([page.waitForEvent('download'), page.click('#dl-svg')]);
    assert.equal(svg.suggestedFilename(), 'devdna-ada-test-readme.svg');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('error states', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.fill('#user-input', 'not a user!');
    await page.click('#search button[type=submit]');
    await page.waitForSelector('#status.error:not([hidden])');
    assert.match((await page.textContent('#status')) ?? '', /Invalid GitHub username/);
    await page.fill('#user-input', 'ghost-404');
    await page.click('#search button[type=submit]');
    await page.waitForFunction(() => /does not exist/.test(document.querySelector('#status')?.textContent ?? ''));
    await page.fill('#user-input', 'limited');
    await page.click('#search button[type=submit]');
    await page.waitForFunction(() =>
      /limit reached[\s\S]*Try again at/.test(document.querySelector('#status')?.textContent ?? ''),
    );
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('English by default; French switch re-renders, persists and is shareable', async () => {
    const { page, errors } = await openPage(browser, `${base}?u=ada-test`);
    await page.waitForSelector('#profile:not([hidden])');
    assert.equal(await page.getAttribute('html', 'lang'), 'en');
    assert.equal(await page.textContent('#search button[type=submit]'), 'Sequence');
    assert.equal(await page.textContent('#lang-toggle'), 'FR');
    await page.click('#lang-toggle');
    assert.equal(await page.getAttribute('html', 'lang'), 'fr');
    assert.equal(await page.textContent('#search button[type=submit]'), 'Séquencer');
    assert.equal(await page.textContent('#arch-label'), 'Rayonnant');
    assert.match((await page.textContent('#stats')) ?? '', /dépôts originaux/);
    assert.match((await page.textContent('#card-themes')) ?? '', /Nébuleuse/);
    assert.match((await page.textContent('#card-preview')) ?? '', /abonnés/);
    assert.equal(new URL(page.url()).searchParams.get('lang'), 'fr');
    await page.reload();
    await page.waitForSelector('#profile:not([hidden])');
    assert.equal(await page.textContent('#lang-toggle'), 'EN');
    await page.click('#lang-toggle');
    assert.equal(await page.textContent('#arch-label'), 'Influential');
    assert.equal(new URL(page.url()).searchParams.get('lang'), null);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('light theme toggles and persists', async () => {
    const { page, errors } = await openPage(browser, `${base}?u=ada-test`);
    await page.waitForSelector('#profile:not([hidden])');
    const before = await page.getAttribute('html', 'data-theme');
    await page.click('#theme-toggle');
    const afterToggle = await page.getAttribute('html', 'data-theme');
    assert.notEqual(before, afterToggle);
    await page.reload();
    await page.waitForSelector('#profile:not([hidden])');
    assert.equal(await page.getAttribute('html', 'data-theme'), afterToggle);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('mobile: no horizontal overflow, helix goes horizontal', async () => {
    const { page, errors } = await openPage(browser, `${base}?u=ada-test`, { width: 390, height: 844 });
    await page.waitForSelector('#helix .bp');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, `page overflows by ${overflow}px`);
    const vb = (await page.getAttribute('#helix', 'viewBox')) ?? '';
    const [, , w, h] = vb.split(' ').map(Number);
    assert.ok((w ?? 0) > (h ?? 0), 'helix should be laid out horizontally on phones');
    assert.deepEqual(errors, []);
    await page.close();
  });
});
