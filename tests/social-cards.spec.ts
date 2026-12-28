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
  ['/blogs/origins-early-history/86-muhammad-before-revelation/', '/og/article/origins-early-history/86-muhammad-before-revelation.jpg'],
  ['/blogs/origins-early-history/18-ʿilm-al-rijal-علم-الرجال-a-case-study-of-this-flawed-science/', '/og/article/origins-early-history/18-ʿilm-al-rijal-علم-الرجال-a-case-study-of-this-flawed-science.jpg'],
  ['/blogs/origins-early-history/31-the-double-life-of-ʿabbad-ibn-yaʿqub-the-sunni-12er/', '/og/article/origins-early-history/31-the-double-life-of-ʿabbad-ibn-yaʿqub-the-sunni-12er.jpg'],
  ['/blogs/origins-early-history/38-ṣaḥiḥ-al-yahud-the-parable-of-the-believer-the-citron/', '/og/article/origins-early-history/38-ṣaḥiḥ-al-yahud-the-parable-of-the-believer-the-citron.jpg'],
  ['/blogs/origins-early-history/42-ṣaḥiḥ-al-yahud-being-merciful-to-inhabitants-of-earth/', '/og/article/origins-early-history/42-ṣaḥiḥ-al-yahud-being-merciful-to-inhabitants-of-earth.jpg'],
  ['/blogs/transmission-narrators/62-al-shafiʿis-argument-for-probabilistic-hadith-refuted/', '/og/article/transmission-narrators/62-al-shafiʿis-argument-for-probabilistic-hadith-refuted.jpg'],
  ['/projects/hadith/', '/og/hadith.jpg'],
  ['/projects/hadith/search/', '/og/hadith-search.jpg'],
  ['/projects/hadith/al-shamail-al-muhammadiyya/', '/og/hadith/al-shamail-al-muhammadiyya.jpg'],
  ['/projects/history/khalifa/', '/og/history/khalifa.jpg'],
  ['/projects/islamic-studies-atlas/', '/og/atlas.jpg'],
  ['/projects/icma/', '/og/icma.jpg'],
  ['/projects/qiraat/', '/og/qiraat.jpg'],
  ['/projects/qiraat/2/', '/og/qiraat/surah-2.jpg'],
  ['/projects/tafsir/tabari/2/1/', '/og/tafsir/surah-2.jpg'],
  ['/projects/variants/', '/og/variants.jpg'],
  ['/projects/variants/2/', '/og/variants/surah-2.jpg'],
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
    const image = new URL(content!);
    expect(image.pathname).toBe(encodeURI(card));
    expect(image.searchParams.get('v')).toMatch(/^[a-f0-9]{12}$/);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', image.href);
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/jpeg');
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
    const response = await request.get(image.pathname + image.search);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/jpeg');
  });
}
