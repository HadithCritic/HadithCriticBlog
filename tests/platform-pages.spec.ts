import { expect, test } from '@playwright/test';
import library from '../src/data/hadith/library.json' with { type: 'json' };

test('homepage presents recent studies and platform links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#latest')).toBeVisible();
  await expect(page.locator('#latest .home-lead')).toHaveCount(5);
  await expect(page.locator('#latest .home-lead').first()).toBeVisible();
  await expect(page.locator('.home-rows .home-row').first()).toBeVisible();
  for (const [section, href] of [['corpus', '/projects/hadith/'], ['tafsir', '/projects/tafsir/'], ['tarikh', '/projects/history/'], ['qiraat', '/projects/qiraat/']]) {
    await expect(page.locator(`#${section} a[href="${href}"]`).first()).toBeVisible();
  }
});

test('homepage shows the writing report from its text down to its compiler', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#corpus .ftext');
  const matn = await card.locator('.ftext__matn').boundingBox();
  const chain = await card.locator('.ftext__chain').boundingBox();
  expect(matn!.y).toBeLessThan(chain!.y);
  await expect(card.locator('.ftext__matn-en')).toContainText('Do not write from me');
  await expect(card.locator('.ftext__matn-en')).toContainText('I think he said, “deliberately”');
  await expect(card.locator('.ftext__link').first()).toContainText('Abū Saʿīd al-Khudrī');
  await expect(card.locator('.ftext__link').last()).toContainText('Muslim ibn al-Ḥajjāj');
  const report = card.getByRole('link', { name: 'Read the report' });
  const href = await report.getAttribute('href');
  expect(href).toMatch(/^\/projects\/hadith\/sahih-muslim\/\d+\/#n\d/);
  await report.click();
  await expect(page.locator(href!.slice(href!.indexOf('#')))).toContainText('Do not write from me');
});

test('the hadith library shows its texts under each category', async ({ page }) => {
  await page.goto('/projects/hadith/');
  for (const { id } of library.categories) {
    const cards = library.texts.filter((text) => text.category === id);
    await expect(page.locator(`#${id} .hd-card`)).toHaveCount(cards.length);
  }
  await page.locator('#short-treatises a[href="/projects/hadith/birr-al-walidayn/"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Birr al-Wālidayn');
  await expect(page.locator('#n1')).toBeVisible();
});

test('old collection addresses lead to the new texts, or to the library', async ({ page }) => {
  for (const [old, now] of [
    ['/projects/hadith/collection/birr-al-walidayn/chapter/1/', /\/projects\/hadith\/birr-al-walidayn\/$/],
    ['/hadith/collection/fada-il-makka/', /\/projects\/hadith\/fadail-makka\/$/],
    ['/projects/hadith/collection/musnad-abi-ya-la-al-mawsili/', /\/projects\/hadith\/musnad-abi-yala\/$/],
    ['/projects/hadith/collection/musnad-ahmad/chapter/1/', /\/projects\/hadith\/$/],
  ] as const) {
    await page.goto(old);
    await expect(page).toHaveURL(now);
  }
});

test('the hadith library filters and rearranges its cards', async ({ page }) => {
  const baghdad = library.texts.filter((text) => text.region === 'baghdad');
  await page.goto('/projects/hadith/?region=baghdad');
  await expect(page.locator('.hd-shelves .hd-card')).toHaveCount(baghdad.length);
  await page.locator('.hd-seg label', { hasText: 'Date' }).click();
  await expect(page.locator('#century-3 .hd-card')).toHaveCount(baghdad.filter((text) => text.died > 200 && text.died <= 300).length);
  await expect(page).toHaveURL(/arrange=date&region=baghdad/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.hd-shelves .hd-card')).toHaveCount(library.texts.length);
});

test('a hadith text is read in one language or both, with or without its chains', async ({ page }) => {
  await page.goto('/projects/hadith/kitab-al-kharaj-yahya-ibn-adam/2/');
  const report = page.locator('.ht-rec--report').first();
  await expect(report.locator('.ht-rec__ar')).toBeVisible();
  await page.getByRole('radio', { name: 'English' }).check({ force: true });
  await expect(report.locator('.ht-rec__ar')).toBeHidden();
  await page.getByRole('button', { name: 'Chains' }).click();
  await expect(page.locator('.ht-rec__en .ht-chain').first()).toBeHidden();

  /* The choice holds on the next chapter. */
  await page.locator('.ht-pager a[rel="next"]').click();
  await expect(page).toHaveURL(/\/3\/$/);
  await expect(page.locator('.ht-rec__ar').first()).toBeHidden();
  await expect(page.getByRole('button', { name: 'Chains' })).toHaveAttribute('aria-pressed', 'false');
});

test('the hadith corpus searches a phrase and opens the matching report', async ({ page }) => {
  await page.goto('/projects/hadith/');
  await page.getByRole('link', { name: 'Search for any hadith' }).click();
  await expect(page.locator('[data-hs-selected]')).toHaveText(`${library.texts.length} / ${library.texts.length}`);
  await page.locator('select[name="mode"]').selectOption('phrase');
  await page.getByLabel('Search the text').fill('Do not write from me');
  await page.getByRole('button', { name: 'Search', exact: true }).click();

  const reportLink = page.getByRole('link', { name: 'Open full report' })
    .and(page.locator('a[href^="/projects/hadith/sahih-muslim/"]')).first();
  await expect(reportLink).toBeVisible();
  const href = await reportLink.getAttribute('href');
  const anchor = href!.split('#')[1];
  expect(anchor).toBeTruthy();
  await reportLink.click();
  await expect(page.locator('article').and(page.locator(`[id="${decodeURIComponent(anchor)}"]`)))
    .toContainText('Do not write from me');
});

test('the Variants Atlas opens by direct link and stays out of public listings', async ({ page, request }) => {
  for (const path of ['/', '/projects/', '/projects/qiraat/', '/sitemap-0.xml', '/llms.txt']) {
    const response = await request.get(path);
    expect(response.ok(), path).toBeTruthy();
    expect(await response.text(), path).not.toContain('/projects/variants/');
  }

  await page.goto('/projects/variants/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Qur’an Variants Atlas');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await page.locator('main a[href="/projects/variants/1/"]').click();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  await page.locator('#v2 [data-qv-leaves] summary').click();
  await page.locator('#v2 [data-qv-leaves] button[data-ms="170"][data-folio="1v"]').click();
  const folio = page.getByRole('dialog');
  await expect(folio).toBeVisible();
  await expect(folio.locator('[data-ms-lines] li').first()).toBeVisible();
  await expect.poll(() => folio.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.goto('/projects/variants/9/#v128');
  await expect(page.locator('#v128 [lang="ar"]').first()).toBeVisible();
  await expect(page.locator('#v129 [lang="ar"]').first()).toBeVisible();
});

test('homepage shelf opens one history at a time from the keyboard', async ({ page }) => {
  await page.goto('/');
  const open = page.locator('#tarikh .tz__page').filter({ visible: true });
  await expect(open).toHaveCount(1);
  await expect(open).toContainText('Khalīfa ibn Khayyāṭ');
  await page.locator('#tarikh .tz__book input:checked').focus();
  await page.keyboard.press('ArrowRight');
  await expect(open).toHaveCount(1);
  await expect(open).toContainText('Genealogies of Quraysh');
});

test('homepage atlas section shows one word at a time and links to its verse', async ({ page }) => {
  await page.goto('/');
  const sheet = page.locator('#qiraat .qw__sheet').filter({ visible: true });
  await expect(sheet).toHaveCount(1);
  await page.locator('#qiraat .qw__tab').nth(1).click();
  await expect(sheet).toHaveCount(1);
  await expect(sheet.locator('.qw__more')).toHaveAttribute('href', '/projects/qiraat/2/#v259');
  await expect(sheet.locator('.qw__says mark')).toHaveText(['construct the bones', 'bring the bones to life']);
  await expect(sheet.locator('.qw__english')).toHaveText('Now, note how we construct the bones, then cover them with flesh.');
});

test('the Tafsīr library is linked from the projects page and reads by report or by verse', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.locator('.pj-folio a[href="/projects/tafsir/"]').first()).toBeVisible();

  await page.goto('/projects/tafsir/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  /* Every commentary lists all 114 surahs, and none is Ibn Wahb's. */
  for (const work of ['mujahid', 'thawri', 'zamakhshari', 'tabari']) {
    await expect(page.locator(`#contents-${work} [data-contents-item]`)).toHaveCount(114);
  }
  await expect(page.locator('#contents-ibn-wahb')).toHaveCount(0);

  /* A surah opens on its verses; a verse opens its own commentary under the site header. */
  await page.goto('/projects/tafsir/tabari/2/');
  await expect(page.locator('.site-header')).toHaveCount(1);
  await expect(page.locator('.masthead')).toHaveCount(0);
  await page.locator('.tx-list a').first().click();
  await expect(page).toHaveURL(/\/projects\/tafsir\/tabari\/2\/\d+\/$/);
  await expect(page.locator('.tx-passage').first()).toBeVisible();

  /* The surah and verse menus move to another verse from anywhere. */
  await page.locator('[data-tx-surah]').selectOption('3');
  await expect(page).toHaveURL(/\/tabari\/3\//);
  await page.locator('[data-tx-ayah]').selectOption('200');
  await expect(page).toHaveURL(/\/projects\/tafsir\/tabari\/3\/\d+\/$/);
});

test('homepage video activation uses the privacy-enhanced embed', async ({ page }) => {
  await page.route('https://www.youtube-nocookie.com/embed/**', route => route.fulfill({ body: '', contentType: 'text/html' }));
  await page.goto('/');
  const video = page.locator('.yt-lite').first();
  const id = await video.getAttribute('data-video-id');
  await video.scrollIntoViewIfNeeded();
  await video.click();
  await expect(video.locator('iframe')).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`);
});

test('homepage lectures play from the list and from the channel skyline', async ({ page }) => {
  await page.route('https://www.youtube-nocookie.com/embed/**', route => route.fulfill({ body: '', contentType: 'text/html' }));
  await page.goto('/');
  const lectures = page.locator('#lectures');
  for (const item of [lectures.locator('.lp__item').first(), lectures.locator('[data-channel-bar] [data-kind="debate"]').first()]) {
    const id = await item.getAttribute('data-video-id');
    await item.click();
    await expect(lectures.locator('[data-lecture-stage] iframe')).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`);
    await expect(lectures.locator('[data-lecture-title]')).toHaveText((await item.getAttribute('data-title'))!);
  }
});

test('the footer lists every project and sends one signup request', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/subscribe', route => { requests += 1; return route.fulfill({ json: { success: true } }); });
  await page.goto('/');
  const footer = page.locator('#site-footer');
  for (const project of ['hadith', 'tafsir', 'qiraat', 'history', 'icma']) await expect(footer.locator(`a[href="/projects/${project}/"]`)).toBeVisible();
  await footer.getByLabel('Email address').fill('reader@example.com');
  await footer.getByRole('button', { name: 'Subscribe' }).click();
  await expect(footer.getByRole('status')).toContainText("You're on the list");
  expect(requests).toBe(1);
});

test('homepage latest studies and closing section remain readable on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('#latest .home-rows .home-row')).toHaveCount(25);
  await expect(page.locator('#corpus')).toBeVisible();
  await expect(page.locator('.closing-band')).toBeVisible();
});
