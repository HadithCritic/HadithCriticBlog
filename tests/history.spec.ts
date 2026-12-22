import { expect, test } from '@playwright/test';
import { historySources, openReaders } from '../src/data/history/history';

const route = '/projects/history/';
const titles = historySources.map(source => source.title);
const readers = openReaders.map(({ reader }) => reader);
const foreignAsset = /\/assets\/hadith\/|^\/history\/(art|book)|^\/projects\/history\/reader\//;

test('the archive identifies its sources and links each open reader', async ({ page }) => {
  await page.goto(route);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The first histories of Islam, in English.');
  await expect(page.locator('[data-history-source]')).toHaveCount(historySources.length);
  for (const title of titles) {
    const source = page.getByRole('article', { name: title, exact: true });
    await expect(source.getByRole('heading', { level: 3 })).toBeVisible();
    await expect(source.locator('[lang="ar"][dir="rtl"]')).toBeVisible();
  }
  await expect(page.locator('.pl-hero__card .pj-rail__book')).toHaveCount(historySources.length);
  for (const reader of readers) {
    await expect(page.locator(`.history-source__foot a[href="${reader.href}"]`)).toHaveCount(1);
  }
  await expect(page.locator('#al-tabari .history-source__foot')).toContainText('Not open yet');
});

test('every open history has a title page with its contents and opens on a reading page', async ({ page }) => {
  for (const reader of readers) {
    const foreign: string[] = [];
    const failed: string[] = [];
    const onRequest = (req: { url(): string }) => { if (foreignAsset.test(new URL(req.url()).pathname)) foreign.push(req.url()); };
    const onResponse = (res: { status(): number; url(): string }) => { if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`); };
    page.on('request', onRequest);
    page.on('response', onResponse);
    await page.goto(reader.href);
    await expect(page).toHaveTitle(/\| HadithCritic$/);
    await expect(page.locator('.site-header .header-brand')).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('#main-content h1')).toHaveCount(1);
    expect(await page.locator('.hx-contents [data-hx-row]').count()).toBeGreaterThan(0);
    await expect(page.locator('.hx-more a[href="/projects/history/"]')).toHaveCount(1);
    await page.locator('[data-hx-begin]').click();
    await expect(page).toHaveURL(new RegExp(`^.*${reader.href}[^/]+/$`));
    await expect(page.locator('#main-content h1')).toHaveCount(1);
    await expect(page.locator('.side')).toHaveClass(/is-enhanced/);
    await expect(page.locator('.side-foot a')).toHaveAttribute('href', '/projects/history/');
    await expect(page.locator('.side [aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.hx-pager a')).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(foreign, reader.href).toEqual([]);
    expect(failed, reader.href).toEqual([]);
    page.off('request', onRequest);
    page.off('response', onResponse);
  }
});

test('a reading page keeps its contents drawer below the site header on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(readers[0].href);
  await page.locator('[data-hx-begin]').click();
  await page.locator('#navbtn').click();
  const side = page.locator('.side');
  await expect(side.locator('.side-close')).toBeVisible();
  const header = await page.locator('.site-header').boundingBox();
  const box = await side.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(813);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a chronicle opens on the year asked for, and a link from the one-page edition still lands', async ({ page }) => {
  await page.goto('/projects/history/khalifa/');
  await page.locator('#hx-jump-year').fill('64');
  await page.locator('[data-hx-jump="year"] button').click();
  await expect(page).toHaveURL(/\/khalifa\/chapter-8-3\/#year-64-8$/);
  await expect(page.locator('#year-64-8')).toBeInViewport();
  await page.goto('/projects/history/khalifa/#topic-7');
  await expect(page).toHaveURL(/\/khalifa\/chapter-3\/#topic-7$/);
  await page.goto('/projects/history/futuh-al-buldan/#report-500');
  await expect(page).toHaveURL(/\/futuh-al-buldan\/chapter-40\/#report-500$/);
});

test('each book is drawn to scale and its figure leads into the text', async ({ page }) => {
  for (const reader of readers) {
    await page.goto(reader.href);
    const card = page.locator('.hb-card');
    await expect(card.locator('.hb-years, .hb-lines')).toHaveCount(1);
    const links = await card.locator('a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
    for (const link of links) expect(link, reader.href).toMatch(new RegExp(`^${reader.href}[^/]+/(#.+)?$`));
    if (links[0]) expect((await page.request.get(links[0].split('#')[0])).status(), links[0]).toBe(200);
  }
  await page.goto('/projects/history/khalifa/');
  await expect(page.locator('.hb-years')).toHaveAttribute('aria-label', /1 to 232 AH/);
  await expect(page.locator('.hx-years a[data-level="4"]').first()).toBeVisible();
});

test('the contents narrow to what the reader types', async ({ page }) => {
  await page.goto('/projects/history/futuh-al-buldan/');
  await page.locator('.hx-contents [data-hx-filter]').fill('khaybar');
  await expect(page.locator('.hx-contents [data-hx-row]:visible')).toHaveCount(1);
  await expect(page.locator('.hx-contents [data-hx-group]:visible')).toHaveCount(1);
  await page.locator('.hx-contents [data-hx-filter]').fill('zzzz');
  await expect(page.locator('.hx-contents [data-hx-empty]')).toBeVisible();
});

test('the leaf turns dark on request and stays dark on the next page', async ({ page }) => {
  await page.goto('/projects/history/khalifa/chapter-8-3/');
  const leaf = page.locator('.hx-text');
  const ground = () => leaf.evaluate(node => getComputedStyle(node).backgroundColor);
  const paper = await ground();
  const tone = page.getByRole('button', { name: 'Dark page' });
  await expect(tone).toHaveAttribute('aria-pressed', 'false');
  await tone.focus();
  await page.keyboard.press('Enter');
  await expect(tone).toHaveAttribute('aria-pressed', 'true');
  const dark = await ground();
  expect(dark).not.toBe(paper);
  await page.locator('.hx-pager a[rel="next"]').click();
  await expect(page).toHaveURL(/\/chapter-8-4\/$/);
  expect(await ground()).toBe(dark);
  await expect(page.getByRole('button', { name: 'Dark page' })).toHaveAttribute('aria-pressed', 'true');
});

test('books and reading pages fit every width', async ({ page }) => {
  const paths = [...readers.map(reader => reader.href), '/projects/history/khalifa/chapter-8-3/', '/projects/history/futuh-al-buldan/chapter-40/', '/projects/history/book-of-apostasy/chapter-4-6/'];
  for (const path of paths) {
    await page.goto(path);
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const width of [320, 390, 768, 1024, 1340, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${width}`).toBe(true);
      const outside = await page.locator('.hb-card, .hx-part, .hx-tools > *, .hx-bar__tools, .hx-text, .hx-pager').evaluateAll(nodes => nodes.filter(node => {
        const box = node.getBoundingClientRect();
        return box.left < -1 || box.right > innerWidth + 1;
      }).map(node => node.className));
      expect(outside, `${path} at ${width}`).toEqual([]);
    }
  }
});

test('a book and its reader work on a phone without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/projects/history/khalifa/');
  await expect(page.locator('.hx-years a').first()).toBeVisible();
  await page.locator('[data-hx-begin]').click();
  await expect(page.locator('.hx-body')).toBeVisible();
  await expect(page.locator('#navbtn')).toBeHidden();
  await expect(page.locator('.side a[aria-current="page"]')).toBeVisible();
  await context.close();
});

test('each record retains its source identity and description without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(route);
  for (const entry of historySources) {
    const source = page.getByRole('article', { name: entry.title, exact: true });
    await expect(source.locator('.history-source__author')).toContainText(entry.author);
    await expect(source.locator('.history-source__description')).toHaveText(entry.description);
    await expect(source.locator('[lang="ar"]')).toHaveText(entry.arabic);
  }
  await page.locator('.header-nav [data-project-nav] summary').click();
  await expect(page.locator('.header-nav a[href="/projects/history/"]')).toHaveAttribute('aria-current', 'page');
  await context.close();
});

test('project navigation reaches the archive on desktop and mobile', async ({ page }) => {
  await page.goto('/projects/');
  await page.locator('.header-nav [data-project-nav] summary').click();
  await page.locator('.header-nav a[href="/projects/history/"]').click();
  await expect(page).toHaveURL(/\/projects\/history\/$/);
  await page.waitForLoadState('load');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator('#menuToggle').click();
  await page.locator('#mobileNav [data-project-nav] summary').click();
  await expect(page.locator('#mobileNav a[href="/projects/history/"]')).toBeVisible();
  await page.locator('#mobileNav a[href="/projects/history/"]').click();
  await expect(page).toHaveURL(/\/projects\/history\/$/);
});

test('the archive remains readable across phone, tablet and desktop widths', async ({ page }) => {
  for (const width of [320, 375, 414, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto(route);
    await page.evaluate(async () => { await document.fonts.ready; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: page overflow`).toBe(true);
    const outOfBounds = await page.locator('.pl-hero__copy, .pl-hero__card, .history-source, .history-closing').evaluateAll(nodes => nodes.some(node => {
      const box = node.getBoundingClientRect();
      return box.left < -1 || box.right > innerWidth + 1;
    }));
    expect(outOfBounds, `${width}: content clipping`).toBe(false);
    const wraps = await page.locator('.pl-hero__actions a, .history-text-link .hbtn__label').evaluateAll(nodes => nodes.some(node => {
      const range = document.createRange(); range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
      return rects.some(rect => Math.abs(rect.top - rects[0].top) > 4);
    }));
    expect(wraps, `${width}: wrapped action text`).toBe(false);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});
