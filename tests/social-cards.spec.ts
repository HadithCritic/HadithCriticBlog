import { expect, test } from '@playwright/test';

/**
 * Every section's og:image must be its own card and must exist. A missing card
 * fails silently in production: the page renders, and the link pasted into a
 * feed shows no preview at all.
 */
const ROUTES: Array<[string, string]> = [
  ['/', '/og/default.jpg'],
  ['/blogs/', '/og/blogs.jpg'],
  ['/blogs/category/transmission-narrators/', '/og/category/transmission-narrators.jpg'],
  ['/projects/hadith/', '/og/hadith.jpg'],
  ['/projects/hadith/collection/al-shama-il-al-muhammadiyah/', '/og/collection/al-shama-il-al-muhammadiyah.jpg'],
  ['/projects/islamic-studies-atlas/', '/og/atlas.jpg'],
  ['/projects/icma/', '/og/icma.jpg'],
  ['/projects/qiraat/', '/og/qiraat.jpg'],
  ['/projects/', '/og/projects.jpg'],
  ['/resources/', '/og/resources.jpg'],
  ['/youtube/', '/og/youtube.jpg'],
  ['/contact/', '/og/contact.jpg'],
  ['/legal/', '/og/legal.jpg']
];

for (const [route, card] of ROUTES) {
  test(`${route} previews with ${card}`, async ({ page, request }) => {
    await page.goto(route);
    const content = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(new URL(content!).pathname).toBe(card);
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/jpeg');
    const response = await request.get(card);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/jpeg');
  });
}
