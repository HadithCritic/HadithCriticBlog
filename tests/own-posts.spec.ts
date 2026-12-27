import { expect, test } from '@playwright/test';
import { articleFiles } from '../scripts/blog/lib/article-files.mjs';

/** Studies in their own folder draw their own figures, so each one is checked here. */
const own = articleFiles().filter(({ file }) => /[\\/]index\.mdx?$/.test(file)).map(({ id }) => id);

for (const id of own) {
  test(`${id}: keeps the shared frame around its own figures`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/blogs/${id}/`);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('.hc-article--own .hc-end')).toBeVisible();

    const grounds = await page.evaluate(() => ({
      header: getComputedStyle(document.body).backgroundColor,
      post: getComputedStyle(document.querySelector('.hc-article')!).backgroundColor
    }));
    expect(grounds.post).not.toBe(grounds.header);

    const broken = await page.locator('.hc-article a[href^="#"]').evaluateAll((links) => links
      .map((link) => link.getAttribute('href')!)
      .filter((href) => href.length > 1 && !document.getElementById(decodeURIComponent(href.slice(1)))));
    expect(broken).toEqual([]);

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px`).toBeTruthy();
    }
    expect(errors).toEqual([]);
  });
}

test('studies open and close with the same parts, whether or not they own their figures', async ({ page }) => {
  const frame = async (id: string) => {
    await page.goto(`/blogs/${id}/`);
    await expect(page.locator('.closing-band')).toBeVisible();
    return page.evaluate(() => ({
      head: [...document.querySelector('.hc-head')!.querySelectorAll('[class^="hc-head__"]')]
        .map((part) => part.classList[0]).filter((name) => name !== 'hc-head__subtitle'),
      title: getComputedStyle(document.querySelector('.hc-head h1')!).fontFamily,
      end: [...document.querySelector('.hc-end')!.children].map((part) => part.classList[0])
    }));
  };
  const own = await frame('origins-early-history/21-hadith-the-prophet-was-bewitched-by-a-jew');
  expect(own.end).toEqual(['hc-topics', 'hc-turn', 'hc-more']);
  expect(await frame('transmission-narrators/89-is-the-prophet-a-common-link')).toEqual(own);
});

test('a topic at the end of a study searches the archive', async ({ page }) => {
  await page.goto('/blogs/origins-early-history/21-hadith-the-prophet-was-bewitched-by-a-jew/');
  await page.locator('.hc-topics a', { hasText: 'magic' }).click();
  await expect(page).toHaveURL(/\/blogs\/\?q=magic#archive$/);
  await expect(page.locator('a[href*="/21-hadith-the-prophet-was-bewitched-by-a-jew/"]:visible').first()).toBeVisible();
});

test('the bewitchment ropes trace one narrator by mouse and by keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/blogs/origins-early-history/21-hadith-the-prophet-was-bewitched-by-a-jew/');
  const ropes = page.locator('[data-two-ropes] svg.wide');
  const person = (id: string) => ropes.locator(`[data-person="${id}"]`);

  await person('yahya').click();
  await expect(person('yahya')).toHaveAttribute('aria-pressed', 'true');
  await expect(person('hisham')).not.toHaveClass(/dim/);
  await expect(person('numayr')).toHaveClass(/dim/);
  await expect(person('amash')).toHaveClass(/dim/);

  await person('amash').focus();
  await page.keyboard.press('Enter');
  await expect(person('amash')).toHaveAttribute('aria-pressed', 'true');
  await expect(person('yahya')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(ropes.locator('.dim')).toHaveCount(0);
});
