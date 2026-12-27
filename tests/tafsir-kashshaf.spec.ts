import { expect, test } from '@playwright/test';

const book = '/projects/tafsir/zamakhshari/';

test('al-Kashshāf opens on a title page that lists its surahs', async ({ page }) => {
  await page.goto('/projects/tafsir/');
  await page.locator(`#commentaries a[href="${book}"]`).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('al-Kashshāf');
  await expect(page.locator('.tb-row')).toHaveCount(114);

  await page.getByLabel('Find a surah').fill('baqara');
  await expect(page.locator('.tb-row:visible')).toHaveCount(1);
  await page.locator('.tb-row:visible').click();
  await expect(page).toHaveURL(`${book}2/`);
});

test('a verse of a long surah is found on whichever page explains it', async ({ page }) => {
  await page.goto(`${book}2/#v30`);
  await expect(page).toHaveURL(`${book}2/from/30/#v30`);
  await expect(page.locator('.tb-section:has(> #v30)')).toBeInViewport();

  await page.goto(`${book}2/`);
  await page.getByLabel('Ayah', { exact: true }).selectOption('255');
  await expect(page).toHaveURL(/\/2\/from\/\d+\/#v255$/);
  await expect(page.locator('.tb-section:has(> #v255)')).toBeInViewport();
});

test('a note number opens the note, and its link opens the notes under the passage', async ({ page }) => {
  await page.goto(`${book}2/from/30/`);
  await page.locator('.tb-section:has(> #v30) a.tk-ref').first().click();
  const note = page.getByRole('dialog');
  await expect(note).toContainText('al-Marzūqī');
  await note.getByRole('link', { name: 'Show it on the page' }).click();
  await expect(page.locator('.tb-section:has(> #v30) details').first()).toHaveAttribute('open', '');
});

test('the book can be read on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [book, `${book}preface/`, `${book}2/from/30/`, `${book}112/`]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
});
