import { expect, test } from '@playwright/test';

const book = '/projects/tafsir/thawri/';

test('al-Thawrī opens on a title page that lists his surahs', async ({ page }) => {
  await page.goto('/projects/tafsir/');
  await page.locator(`#commentaries a[href="${book}"]`).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tafsīr al-Thawrī');
  await expect(page.locator('.tb-row')).toHaveCount(49);

  await page.getByLabel('Find a surah').fill('baqara');
  await expect(page.locator('.tb-row:visible')).toHaveCount(1);
  await page.locator('.tb-row:visible').click();
  await expect(page).toHaveURL(`${book}2/`);
});

test('a surah keeps the order of the manuscript and is found by verse', async ({ page }) => {
  await page.goto(`${book}2/`);
  const reports = page.locator('.tb-report');
  await expect(reports).toHaveCount(134);
  await expect(reports.nth(0)).toHaveAttribute('id', 'r126');
  await expect(reports.nth(1)).toHaveAttribute('id', 'r50');

  /* The menu goes to the first report on the verse. */
  await page.getByLabel('Go to a verse of al-Baqara').selectOption('187');
  await expect(page).toHaveURL(/#v187$/);
  await expect(page.locator('.tb-report:has(> #v187)')).toBeInViewport();

  /* Arrow keys walk on from the chosen verse without losing the menu. */
  const menu = page.getByLabel('Go to a verse of al-Baqara');
  await expect(menu).toBeFocused();
  for (const verse of ['189', '195', '196']) {
    await page.keyboard.press('ArrowDown');
    await expect(page).toHaveURL(new RegExp(`#v${verse}$`));
    await expect(menu).toBeFocused();
  }

  /* Leaving the menu clears it, so the next visit starts from the first verse. */
  await menu.blur();
  await expect(menu).toHaveValue('');
  await menu.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page).toHaveURL(/#v7$/);

  /* A verse number opens the verse in place, and Escape gives the focus back. */
  const ref = page.locator('#r153 .tb-ref');
  await ref.focus();
  await page.keyboard.press('Enter');
  const verse = page.getByRole('dialog', { name: 'Verse' });
  await expect(verse).toContainText('Āl ʿImrān 3:97');
  await page.keyboard.press('Escape');
  await expect(verse).toBeHidden();
  await expect(ref).toBeFocused();
});

test('either language can be read alone, and the choice is kept', async ({ page }) => {
  await page.goto(`${book}15/`);
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('.tb-ar').first()).toBeHidden();
  await page.goto(`${book}16/`);
  await expect(page.locator('.tb-en').first()).toBeVisible();
  await expect(page.locator('.tb-ar').first()).toBeHidden();
});

test('every report can be read on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [book, `${book}2/`]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});
