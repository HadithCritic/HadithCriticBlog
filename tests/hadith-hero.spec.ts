import { expect, test } from '@playwright/test';

test('Hadith Corpus hero shows the complete homepage narration and the same source link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const report = page.locator('#corpus .ftext');
  await report.scrollIntoViewIfNeeded();
  const arabic = (await report.locator('.ftext__matn-ar').textContent())?.trim() ?? '';
  const english = (await report.locator('.ftext__matn-en').textContent())?.trim() ?? '';
  const href = await report.getByRole('link', { name: 'Read the report' }).getAttribute('href');
  expect(english).toContain('Hamm');
  expect(href).toBeTruthy();

  await page.goto('/projects/hadith/');
  const hero = page.locator('.hd-page .pl-hero');
  await expect(hero.locator('.pj-chain__words-ar')).toHaveText(arabic);
  await expect(hero.locator('.pj-chain__words-en')).toHaveText(english);
  await expect(hero.locator('.pj-plate__source')).toHaveAttribute('href', href!);

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(hero.locator('.pj-chain__words-en')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
});
