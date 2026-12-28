import { expect, test, type Request } from '@playwright/test';

test('exact corpus wording is quoted in its matching passage', async ({ page }) => {
  const indexRequests: Request[] = [];
  page.on('request', request => {
    if (/\/hadith-search-index\/data\/.*\.json\.gz$/.test(new URL(request.url()).pathname)) indexRequests.push(request);
  });
  await page.goto('/projects/hadith/search/?q=take+the+Quran&scope=matn&mode=phrase');
  const result = page.locator('.hs-hit').filter({ has: page.locator('a[href$="#r-12524-R0240"]') });
  await expect(result).toBeVisible();
  const wording = result.locator('[lang="en"]');
  await expect(wording.locator('mark')).toHaveText('take the Qurʾān');
  await expect(wording).toContainText('as musical pipes');
  await expect(wording).not.toContainText('O plague, take me');
  const sizes = await Promise.all(indexRequests.map(request => request.sizes()));
  const bytes = sizes.reduce((total, file) => total + file.responseBodySize, 0);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThan(1_500_000);
});

test('Quran transliteration variants return the same top narrations and citations', async ({ page }) => {
  const resultsFor = async (q: string) => {
    const params = new URLSearchParams({q, scope: 'matn', mode: 'phrase'});
    await page.goto('/projects/hadith/search/?' + params);
    const first = page.locator('.hs-hit').first();
    await expect(first.locator('[lang="en"] mark')).toHaveText(/take the qur[’ʾ']?[aā]n from four/i);
    return page.locator('.hs-hit__title').evaluateAll(links => links.map(link => link.getAttribute('href')));
  };
  const plain = await resultsFor('take the Quran from four');
  expect(plain.length).toBeGreaterThan(1);
  expect(await resultsFor('take the Qur’an from four')).toEqual(plain);
});

test('a zero-result typo offers an optional retry', async ({ page }) => {
  await page.goto('/projects/hadith/search/?q=qruan');
  await expect(page.getByText('No matching passages')).toBeVisible();
  await page.getByRole('button', {name: 'quran', exact: true}).click();
  await expect(page.locator('.hs-hit').first()).toBeVisible();
  await expect(page.getByRole('searchbox', {name: 'Search the text'})).toHaveValue('quran');
});
