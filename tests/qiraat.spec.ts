import { expect, test } from '@playwright/test';

/** The Qira'at Atlas: linked from the projects, whole without script, and narrowed by center, reader, tier and place. */

test('the Atlas is linked from the projects page and opens a surah', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.locator('.pj-folio a[href="/projects/qiraat/"]').first()).toBeVisible();

  await page.goto('/projects/qiraat/');
  await expect(page.getByRole('heading', { level: 1, name: /Atlas/ })).toBeVisible();
  await expect(page.locator('.qa-center')).toHaveCount(5);
  await expect(page.locator('.qa-index li')).toHaveCount(114);
  await page.locator('.qa-index a', { hasText: 'al-Fātiḥa' }).click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/1\/$/);
  await expect(page.locator('#v4 .qa-form')).toHaveCount(2);
});

test('a surah narrows to a reader and sets the verse in that reading', async ({ page }) => {
  await page.goto('/projects/qiraat/1/');
  const word = page.locator('#v4 .qa-verse__ar a').first();
  const printed = await word.textContent();

  await page.locator('[data-qa-region="medina"]').click();
  await expect(page.locator('[data-qa-region="medina"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-qa-reader] optgroup')).toHaveCount(1);
  await page.locator('[data-qa-reader]').selectOption('warsh');
  await expect(page).toHaveURL(/region=medina&reader=warsh/);
  await expect(page.locator('[data-qa-status]')).toContainText('Warsh from Nāfiʿ differs from Ḥafṣ');
  await expect(word).toHaveClass(/is-read/);
  expect(await word.textContent()).not.toBe(printed);
  await expect(page.locator('.qa-pager a[rel="next"]')).toHaveAttribute('href', /\/projects\/qiraat\/2\/\?region=medina&reader=warsh$/);

  await page.locator('[data-qa-reset]').first().click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/1\/$/);
  expect(await word.textContent()).toBe(printed);
});

test('the front page compares readers over the whole Qur’an', async ({ page }) => {
  await page.goto('/projects/qiraat/?reader=yaqub&alone=1');
  const status = page.locator('[data-qa-status]');
  await expect(status).toContainText('Yaʿqūb differs from Ḥafṣ, in a form no one else holds');
  await expect(page.locator('.qa-result')).toHaveCount(12);
  await page.locator('[data-qa-more]').click();
  await expect(page.locator('.qa-result')).toHaveCount(24);
  await expect(page.locator('.qa-result__ref').nth(12)).toBeFocused();

  await page.locator('[data-qa-reset]').first().click();
  await page.locator('[data-qa-place]').fill('1:4');
  await expect(page.locator('.qa-result')).toHaveCount(1);
  await expect(status).toHaveText('1 word in 1 verse of al-Fātiḥa where the ten readings differ.');
  await page.locator('[data-qa-tier]').selectOption('ten');
  await expect(status).toHaveText('No difference is recorded at 1:4 for this choice.');
  await page.locator('[data-qa-place]').fill('nowhere');
  await expect(status).toContainText('No surah or verse is called');

  await page.locator('[data-qa-place]').fill('1:4');
  await page.locator('[data-qa-tier]').selectOption('');
  await page.locator('.qa-result__ref').click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/1\/#v4-1$/);
});

test('a reader in the key opens the comparison on that reader', async ({ page }) => {
  await page.goto('/projects/qiraat/');
  await page.locator('.qa-center a', { hasText: 'Ḥamza' }).click();
  await expect(page.locator('[data-qa-reader]')).toHaveValue('hamza');
  await expect(page.locator('[data-qa-status]')).toContainText('Ḥamza differs from Ḥafṣ');
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('every reading is on the page and the filter stays away', async ({ page }) => {
    await page.goto('/projects/qiraat/1/');
    await expect(page.locator('[data-qa-filter]')).toBeHidden();
    await expect(page.locator('.qa-word')).toHaveCount(5);
    await page.locator('#v4 summary').click();
    await expect(page.locator('#v4 .qa-source__cite a')).toHaveAttribute('href', /^https:\/\/shamela\.ws\/book\/22642\/\d+$/);

    await page.goto('/projects/qiraat/');
    await expect(page.locator('.qa-plain')).toBeVisible();
    await expect(page.locator('.qa-index a').first()).toBeVisible();
  });
});

for (const route of ['/projects/qiraat', '/projects/qiraat/2']) {
  for (const width of [320, 390, 820, 1440]) {
    test(`${route} fits ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await expect(page.locator('main')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
      /* The strips never run past their sheet. */
      const spill = await page.evaluate(() => [...document.querySelectorAll('.qa-form .qa-strip, .pj-coll .qa-strip')].slice(0, 40).filter((strip) => {
        const sheet = strip.closest('.qa-sheet, .pl-hero__card');
        return sheet && strip.getBoundingClientRect().width > 0 && strip.getBoundingClientRect().right > sheet.getBoundingClientRect().right + 0.5;
      }).length);
      expect(spill).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}
