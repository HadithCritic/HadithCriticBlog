import { expect, test } from '@playwright/test';

const book = '/projects/tafsir/tabari/';

test('an ayah stands once at the top, with his commentary under it in Arabic or English', async ({ page }) => {
  await page.goto(`${book}79/3/`);
  await expect(page.locator('.tx-ayah__ar')).toHaveCount(1);
  await expect(page.locator('[data-only="ar"] .tx-view').first()).toBeVisible();
  await expect(page.locator('.tx-text[data-only="en"]')).toBeHidden();
  await page.goto(`${book}79/3/?lang=en`);
  await expect(page.locator('.tx-text[data-only="en"]')).toBeVisible();
  await expect(page.locator('.tx-text[data-only="ar"]')).toBeHidden();
});

test('a note opens on tap and closes with Escape', async ({ page }) => {
  await page.goto(`${book}2/255/`);
  const mark = page.locator('[data-only="ar"] a[data-hx-pop]').first();
  await mark.click();
  await expect(page.locator('[data-tx-pop]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tx-pop]')).toBeHidden();
  await expect(mark).toBeFocused();
});

test('an ayah is found by number or by words', async ({ page }) => {
  await page.goto(`${book}2/255/`);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('zzzzqq');
  await expect(search).toContainText('Nothing found');
  await search.getByRole('searchbox').fill('2:30');
  await search.getByRole('link', { name: /2:30/ }).click();
  await expect(page).toHaveURL(`${book}2/30/`);
});

test('on a phone the contents are a sheet, and nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ['2/255/', '9/128/', '31/4/', '2/']) {
    await page.goto(`${book}${path}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
  await expect(page.locator('.tx-side')).toBeHidden();
  await page.getByRole('button', { name: 'Contents' }).click();
  await expect(page.locator('.tx-side')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.tx-side')).toBeHidden();
});
