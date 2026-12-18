import { expect, test } from '@playwright/test';
import { blogArtwork } from '../src/data/blog/blog-artwork';

test('the existing site search shortcut keeps its dialog and focus', async ({ page }) => {
  await page.goto('/blogs/');
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K');
  await expect(page.locator('#site-search-dialog')).toBeVisible();
  await expect(page.locator('#site-search-dialog [data-search-input]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-search-dialog')).toBeHidden();
});

test('the newest article leads and every published registered article receives its bespoke art', async ({ page, request }) => {
  const catalog = await (await request.get('/article-catalog.json')).json();
  const published = new Set(catalog.map((article: { url: string }) => article.url));
  const registered = Object.entries(blogArtwork).filter(([id]) => published.has(`/blogs/${id}/`));
  await page.goto('/blogs/');
  await expect(page.locator('.bi-lead')).toHaveCount(1);
  const dates = await page.locator('.bi-row').evaluateAll(rows => rows.map(row => Number((row as HTMLElement).dataset.timestamp)));
  const leadDate = await page.locator('.bi-lead').getAttribute('data-timestamp');
  expect(Number(leadDate)).toBe(Math.max(...dates));
  for (const [id, artwork] of registered) {
    await expect(page.locator(`#ledger .bi-row[data-id="${id}"] img`)).toHaveAttribute('src', artwork.src);
  }
});

test('the complete archive is listed by year, newest first', async ({ page }) => {
  await page.goto('/blogs/');
  const dates = await page.locator('#ledger .bi-row').evaluateAll(rows => rows.map(row => Number((row as HTMLElement).dataset.timestamp)));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test('branch chips open the branch pages, and old category links follow them', async ({ page }) => {
  await page.goto('/blogs/');
  await expect(page.locator('#bi-filters [aria-current="page"]')).toHaveAttribute('href', '/blogs/');
  await page.locator('#bi-filters a').filter({ hasText: 'Transmission & Narrators' }).click();
  await expect(page).toHaveURL(/\/blogs\/category\/transmission-narrators\/$/);
  await expect(page.locator('#bi-filters [aria-current="page"]')).toHaveAttribute('href', '/blogs/category/transmission-narrators/');

  await page.goto('/blogs/?category=Transmission+%26+Narrators&order=oldest');
  await expect(page).toHaveURL(/\/blogs\/category\/transmission-narrators\/\?order=oldest$/);
  await expect(page.locator('#archive-order')).toHaveValue('oldest');

  await page.goto('/blogs/?category=Nothing+Here');
  await expect(page).toHaveURL(/\/blogs\/$/);
  await expect(page.locator('#ledger .bi-row:not([hidden])')).toHaveCount(await page.locator('#ledger .bi-row').count());
});

test('full text search retains section links into an older article', async ({ page }) => {
  const response = await page.request.get('/search-index.json');
  const docs = await response.json();
  const doc = docs.find((item: { id: string }) => item.id.includes('5-debunking-the-hadith-prophecy'));
  const section = doc.sections.find((item: { text: string; slug: string }) => item.slug && item.text.length > 120);
  const phrase = section.text.split(/\s+/).slice(4, 13).join(' ');
  await page.goto('/blogs/');
  await page.locator('#archive-search-input').fill(phrase);
  const row = page.locator('.bi-row').filter({ has: page.locator(`a[href^="/blogs/${doc.id}/#"]`) });
  await expect(row).toBeVisible();
  await expect(row.locator('.bi-row__match')).toBeVisible();
});

test('empty results can reset and ordering persists through reload', async ({ page }) => {
  await page.goto('/blogs/');
  await page.locator('#archive-search-input').fill('no-results-9817346');
  await expect(page.locator('#ledger-empty')).toBeVisible();
  await page.locator('#ledger-empty-reset').click();
  await expect(page.locator('#ledger-empty')).toBeHidden();
  await page.locator('#archive-order').selectOption('oldest');
  const dates = await page.locator('#ledger .bi-row').evaluateAll(rows => rows.map(row => Number((row as HTMLElement).dataset.timestamp)));
  expect(dates).toEqual([...dates].sort((a, b) => a - b));
  await page.reload();
  await expect(page.locator('#archive-order')).toHaveValue('oldest');
});

test('without JavaScript the archive and real category links remain usable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/blogs/');
  await expect(page.locator('#archive-search-form')).toBeHidden();
  await expect(page.locator('#ledger .bi-row').last()).toBeVisible();
  const category = page.locator('#bi-filters a[href^="/blogs/category/"]').first();
  const href = await category.getAttribute('href');
  await category.click();
  expect(new URL(page.url()).pathname).toBe(href);
  await context.close();
});

const HUBS = [
  ['origins-early-history', 'Origins & Early History'],
  ['transmission-narrators', 'Transmission & Narrators'],
  ['theology-epistemology', 'Theology & Epistemology'],
  ['prophecies-eschatology', 'Prophecies & Eschatology']
] as const;

for (const [slug, name] of HUBS) {
  test(`the ${name} hub has its hero plate, branch links and other branches`, async ({ page }) => {
    await page.goto(`/blogs/category/${slug}/`);
    const plate = page.locator('.hc-hero__plate');
    await expect(plate).toHaveAttribute('src', `/images/editorial/category-${slug}.webp`);
    expect(await plate.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

    const rows = page.locator('#ledger .bi-row');
    const total = await rows.count();
    expect(total).toBeGreaterThan(0);
    expect(await rows.evaluateAll((list, branch) => list.every(row => (row as HTMLElement).dataset.category === branch), name)).toBe(true);
    await expect(page.locator('.bi-lead')).toHaveAttribute('data-category', name);

    await expect(page.locator('#bi-filters [aria-current="page"]')).toHaveAttribute('href', `/blogs/category/${slug}/`);
    await expect(page.locator('#bi-filters .bi-chip')).toHaveCount(0);
    await expect(page.locator('.bi-status-text')).toContainText(name);

    const others = page.locator('.bi-branch');
    await expect(others).toHaveCount(HUBS.length - 1);
    await expect(others.filter({ hasText: name })).toHaveCount(0);
  });
}

test('a hub searches and orders its own studies and resets', async ({ page }) => {
  await page.goto('/blogs/category/transmission-narrators/');
  const rows = page.locator('#ledger .bi-row');
  const total = await rows.count();
  await page.locator('#archive-search-input').fill('zzzqqq');
  await expect(page.locator('#ledger-empty')).toBeVisible();
  await page.locator('#ledger-empty-reset').click();
  await expect(page.locator('#ledger .bi-row:not([hidden])')).toHaveCount(total);
  expect(new URL(page.url()).search).toBe('');

  await page.locator('#archive-order').selectOption('oldest');
  const dates = await rows.evaluateAll(list => list.map(row => Number((row as HTMLElement).dataset.timestamp)));
  expect(dates).toEqual([...dates].sort((a, b) => a - b));
  expect(new URL(page.url()).searchParams.get('order')).toBe('oldest');

  await page.locator('.bi-branch__link').first().click();
  await expect(page).toHaveURL(/\/blogs\/category\/[a-z-]+\/$/);
});
