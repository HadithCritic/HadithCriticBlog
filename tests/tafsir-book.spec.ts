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
  await page.getByLabel('Ayah', { exact: true }).selectOption('187');
  await expect(page).toHaveURL(/#v187$/);
  await expect(page.locator('.tb-report:has(> #v187)')).toBeInViewport();

  /* An ayah he says nothing on is told as such, with the way to al-Ṭabarī's page on it. */
  await page.getByLabel('Ayah', { exact: true }).selectOption('188');
  await expect(page.locator('.tx-notice')).toContainText('has nothing on 2:188');
  await expect(page.locator('.tx-notice a[href="/projects/tafsir/tabari/2/188/"]')).toBeVisible();

  /* A verse number opens the verse in place, and Escape gives the focus back. */
  const ref = page.locator('#r153 .tb-ref');
  await ref.focus();
  await page.keyboard.press('Enter');
  const verse = page.getByRole('dialog', { name: /3:97/ });
  await expect(verse).toContainText('Āl ʿImrān 3:97');
  await page.keyboard.press('Escape');
  await expect(verse).toBeHidden();
  await expect(ref).toBeFocused();
});

test('either language can be read alone, and the choice is kept', async ({ page }) => {
  await page.goto(`${book}15/`);
  await page.getByRole('button', { name: 'Display' }).click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('.tb-ar').first()).toBeHidden();
  await page.goto(`${book}16/`);
  await expect(page.locator('.tb-en').first()).toBeVisible();
  await expect(page.locator('.tb-ar').first()).toBeHidden();
});

test('every report can be read on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [book, `${book}2/`, '/projects/tafsir/mujahid/2/']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test('Mujāhid is listed by the parts of his book and read in its order', async ({ page }) => {
  await page.goto('/projects/tafsir/mujahid/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tafsīr Mujāhid');
  await expect(page.locator('.tb-row')).toHaveCount(113);
  await expect(page.locator('.tb-toc__part')).toHaveCount(8);

  await page.getByLabel('Find a surah').fill('nisa');
  await expect(page.locator('.tb-toc__part:visible')).toHaveCount(1);
  await page.locator('.tb-row:visible').first().click();
  await expect(page).toHaveURL('/projects/tafsir/mujahid/4/');
  await expect(page.locator('#r251')).toContainText('Part 2 of the book begins');

  await page.goto('/projects/tafsir/mujahid/15/#v87');
  await expect(page.locator('.tb-section:has(> #v87) h2')).toBeInViewport();
});

test('a surah of Mujāhid is one page divided by the verses he cites', async ({ page }) => {
  await page.goto('/projects/tafsir/mujahid/4/');
  await expect(page.locator('.tb-say').first()).toHaveAttribute('id', 'r209');
  await expect(page.locator('#r250')).toContainText('From al-Hasan, not Mujahid');
  await page.getByRole('button', { name: 'Contents' }).click();
  await page.locator('.tx-ayahs a[href="#v46"]').click();
  await expect(page.getByRole('heading', { name: 'Verse 46' })).toBeInViewport();
});
