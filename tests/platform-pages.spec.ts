import { expect, test } from '@playwright/test';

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

test('homepage narration reads from the text down to its compiler, and the map has a color for each region', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#corpus .ftext');
  const matn = await card.locator('.ftext__matn').boundingBox();
  const chain = await card.locator('.ftext__chain').boundingBox();
  expect(matn!.y).toBeLessThan(chain!.y);
  await expect(card.locator('.ftext__link').first()).toContainText('Amr');
  await expect(card.locator('.ftext__link').last()).toContainText('ibn Wahb');

  const colors = await page.locator('#corpus .cmap__point').evaluateAll((points) => points.map((point) => (point as HTMLElement).style.getPropertyValue('--region')));
  expect(colors.every(Boolean)).toBe(true);
  expect(new Set(colors).size).toBe(colors.length);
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

test('the Tafsīr library is linked from the projects page and reads verse by verse', async ({ page }) => {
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
  await page.goto('/projects/tafsir/mujahid/2/');
  await expect(page.locator('.site-header')).toHaveCount(1);
  await expect(page.locator('.masthead')).toHaveCount(0);
  await page.locator('a.tfv-row').first().click();
  await expect(page).toHaveURL(/\/projects\/tafsir\/mujahid\/2\/\d+\/$/);
  await expect(page.locator('.chapter').first()).toBeVisible();

  /* The surah and verse menus move to another verse from anywhere. */
  await page.locator('[data-switch-surah]').selectOption('3');
  await expect(page.locator('[data-switch-verse] option', { hasText: 'All verses' })).toHaveCount(1);
  const lastVerse = await page.locator('[data-switch-verse] option').last().getAttribute('value');
  await page.locator('[data-switch-verse]').selectOption(lastVerse ?? '');
  await expect(page).toHaveURL(/\/projects\/tafsir\/mujahid\/3\/\d+\/$/);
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
  await expect(page.locator('.home-closing')).toBeVisible();
});
