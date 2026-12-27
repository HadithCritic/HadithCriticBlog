import { expect, test, type Page } from '@playwright/test';

/** The Qira'at Atlas: linked from the projects, whole without script, moved through by surah and verse, and narrowed by reader, tier, type and rule. */

/** The filters past the reader are in a panel, which has to be open to be used. */
const openFilters = (page: Page) => page.locator('[data-qa-more-filters] > summary').click();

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

test('each form is translated, with what it changes highlighted', async ({ page }) => {
  await page.goto('/projects/qiraat/18/');
  const says = page.locator('#v86 .qa-form__says');
  await expect(says).toHaveText(['He found the sun setting in a muddy spring', 'He found the sun setting in a hot spring']);
  await expect(says.locator('mark')).toHaveText(['muddy', 'hot']);
  await expect(page.locator('#v81 .qa-word').last().locator('.qa-word__note--sound')).toHaveText('Pronunciation only');
  await expect(page.locator('#v81 .qa-word').last().locator('.qa-form__says mark')).toHaveCount(0);

  await page.goto('/projects/qiraat/?at=18:86');
  await expect(page.locator('.qa-result .qa-form__says mark')).toHaveText(['muddy', 'hot']);
});

test('the forms are worded as the translation of their verse, on both pages', async ({ page }) => {
  await page.goto('/projects/qiraat/6/#v10');
  await expect(page.locator('#v10 .qa-verse__en')).toContainText('Messengers before you have been ridiculed.');
  await expect(page.locator('#v10 .qa-form__says')).toHaveText(['Messengers before you have been ridiculed', 'Messengers before you have been ridiculed']);
  await expect(page.getByText('Worded closer to the Arabic than the translation of the verse.').first()).toBeAttached();

  await page.goto('/projects/qiraat/?at=6:10');
  const result = page.locator('.qa-result');
  await expect(result.locator('.qa-verse__en')).toContainText('Messengers before you have been ridiculed.');
  await expect(result.locator('.qa-form__says').first()).toHaveText('Messengers before you have been ridiculed');
  await expect(result.locator('.qa-verse__ar a')).toHaveAttribute('href', '/projects/qiraat/6/#v10-1');

  /* The Arabic is above, from the right, and the English under it from the left. */
  const [arabic, english] = await Promise.all(['.qa-verse__ar', '.qa-verse__en'].map((part) => result.locator(part).boundingBox()));
  expect(english!.y).toBeGreaterThanOrEqual(arabic!.y + arabic!.height);
  await expect(result.locator('.qa-verse__ar')).toHaveCSS('text-align', 'right');
});

test('the walkthrough plays on from a chosen step and starts over after the last', async ({ page }) => {
  await page.goto('/projects/qiraat/');
  const tour = page.locator('[data-qa-tour]');
  const steps = tour.locator('[data-qa-tour-step]');
  const play = tour.locator('[data-qa-tour-play]');
  await expect(steps).toHaveCount(8);
  await expect(page.locator('#how + #centers')).toHaveCount(1);
  await expect(tour.locator('[data-qa-tour-window]')).toHaveAttribute('aria-hidden', 'true');

  await tour.locator('[data-qa-tour-window]').scrollIntoViewIfNeeded();
  await expect(tour).not.toHaveAttribute('data-motion-paused', '');
  await tour.getByLabel('Speed').fill('2');
  await expect(tour.locator('[data-qa-tour-rate]')).toHaveText('2×');

  await play.click();
  await expect(play).toHaveText('Play');
  await expect(tour).toHaveAttribute('data-motion-paused', '');
  await steps.nth(6).click();
  await expect(play).toHaveText('Pause');
  await expect(tour).toHaveAttribute('data-step', '7');
  await expect(steps.nth(6)).toHaveAttribute('aria-current', 'step');
  await expect(tour).toHaveAttribute('data-step', '8', { timeout: 8000 });
  await expect(tour).toHaveAttribute('data-step', '1', { timeout: 8000 });
  await expect(tour.locator('[aria-current="step"]')).toHaveCount(1);

  await tour.getByRole('link', { name: 'Open 15:41 in the Atlas' }).click();
  await expect(page.locator('#v41 .qa-word')).toHaveCount(2);
});

test('the walkthrough shows what each filter keeps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/qiraat/');
  const tour = page.locator('[data-qa-tour]');
  const entries = tour.locator('.qa-tour__entry');
  await expect(tour).toHaveAttribute('data-step', '1');
  await expect(tour.locator('[data-qa-tour-controls]')).toBeHidden();
  /* The words a step fades: by type and by tier the first, by skeletal text the second. */
  for (const [step, faded, kept] of [[5, 0, 1], [6, 1, 0], [7, 0, 1]]) {
    await tour.locator(`[data-qa-tour-step="${step}"]`).click();
    await expect(tour).toHaveAttribute('data-step', String(step));
    await expect(entries.nth(faded)).toHaveCSS('opacity', '0.16');
    await expect(entries.nth(kept)).toHaveCSS('opacity', '1');
  }
  await tour.locator('[data-qa-tour-step="8"]').click();
  await expect(tour.locator('.qa-tour__rules')).toHaveCSS('opacity', '1');
  await expect(tour.locator('.qa-tour__view')).toHaveCSS('opacity', '0');
});

test('a surah narrows to a reader and sets the verse in that reading', async ({ page }) => {
  await page.goto('/projects/qiraat/1/');
  const word = page.locator('#v4 .qa-verse__ar a').first();
  const printed = await word.textContent();

  await page.locator('[data-qa-reader]').selectOption('medina');
  await expect(page).toHaveURL(/\?region=medina$/);
  await expect(page.locator('[data-qa-status]')).toContainText('a reader of Medina differs from Ḥafṣ');
  await page.locator('[data-qa-reader]').selectOption('warsh');
  await expect(page).toHaveURL(/\?reader=warsh$/);
  await expect(page.locator('[data-qa-status]')).toContainText('Warsh from Nāfiʿ differs from Ḥafṣ');
  await expect(word).toHaveClass(/is-read/);
  expect(await word.textContent()).not.toBe(printed);
  await expect(page.locator('.qa-pager a[rel="next"]')).toHaveAttribute('href', /\/projects\/qiraat\/2\/\?reader=warsh$/);

  await page.getByRole('button', { name: 'Clear the filters' }).click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/1\/$/);
  expect(await word.textContent()).toBe(printed);
});

test('the menus and arrows go to a surah and a verse, each verse in its own box', async ({ page }) => {
  await page.goto('/projects/qiraat/2/');
  const verse = page.locator('[data-qa-verse-pick]');
  await verse.selectOption('28');
  await expect(page).toHaveURL(/\/2\/#v28$/);
  await expect(page.locator('#v28')).toBeInViewport();
  await expect(page.locator('#v28')).toHaveClass(/is-asked/);

  await page.getByRole('button', { name: 'Next verse' }).click();
  await expect(page).toHaveURL(/#v29$/);
  await expect(verse).toHaveValue('29');

  /* A verse in which only the general rules divide the readers stands once it is asked for. */
  await expect(page.locator('#v3')).toBeHidden();
  await verse.selectOption('3');
  await expect(page.locator('#v3')).toBeVisible();

  const [first, second] = await Promise.all(['#v28', '#v29'].map((id) => page.locator(id).boundingBox()));
  expect(second!.y - (first!.y + first!.height)).toBeGreaterThan(8);

  await page.locator('[data-qa-reader]').selectOption('warsh');
  await page.locator('[data-qa-surah-pick]').selectOption('18');
  await expect(page).toHaveURL(/\/projects\/qiraat\/18\/\?reader=warsh$/);
});

test('the source of a word is one line that opens on the passage', async ({ page }) => {
  await page.goto('/projects/qiraat/2/#v28');
  const source = page.locator('#v28 .qa-source');
  await expect(source.locator('summary')).toHaveText(/^\s*Source: al-Nashr, vol\. 2, pp\. 208–209\s*$/);
  await source.locator('summary').click();
  await expect(source.locator('blockquote')).toBeVisible();
  await expect(source.locator('a[data-nashr-page]')).toHaveAttribute('href', /^https:\/\/shamela\.ws\/book\/22642\/\d+$/);
  await expect(page.locator('#v28 details details')).toHaveCount(0);
});

test('word citations link to each cited passage and work alongside older bookmarks', async ({ page }) => {
  await page.goto('/projects/qiraat/3/#v49-1');
  const word = page.locator('#v49-w11');
  await expect(word).toHaveClass(/is-asked/);
  const source = word.locator('.qa-source');
  await source.locator('summary').click();
  await expect(source.locator('a[data-nashr-page]')).toHaveText(['vol. 2, p. 240 at Shamela', 'vol. 2, p. 247 at Shamela']);
  await expect(source.getByText('vol. 2, p. 240 at Shamela')).toHaveAttribute('href', 'https://shamela.ws/book/22642/738');
  await expect(source.getByText('vol. 2, p. 247 at Shamela')).toHaveAttribute('href', 'https://shamela.ws/book/22642/745');
  const permalink = source.getByRole('link', { name: /Q 3:49, word 11/ });
  await expect(permalink).toHaveAttribute('href', '/projects/qiraat/3/#v49-w11');
  await page.goto('/projects/qiraat/3/#v49-w17');
  await expect(page.locator('#v49-w17')).toHaveClass(/is-asked/);
  await expect(word).not.toHaveClass(/is-asked/);
});

test('the front page compares readers over the whole Qur’an', async ({ page }) => {
  await page.goto('/projects/qiraat/?reader=yaqub&alone=1');
  const status = page.locator('[data-qa-status]');
  await expect(status).toContainText('Yaʿqūb differs from Ḥafṣ, in a form no one else holds');
  await expect(page.locator('.qa-result')).toHaveCount(12);
  await page.locator('[data-qa-more]').click();
  await expect(page.locator('.qa-result')).toHaveCount(24);
  await expect(page.locator('.qa-result__ref').nth(12)).toBeFocused();

  await page.getByRole('button', { name: 'Clear the filters' }).click();
  await expect(page.locator('[data-qa-verse-pick]')).toBeDisabled();
  await page.locator('[data-qa-surah-pick]').selectOption('1');
  await page.locator('[data-qa-verse-pick]').selectOption('4');
  await expect(page).toHaveURL(/\?at=1%3A4$/);
  await expect(page.locator('.qa-result')).toHaveCount(1);
  await expect(status).toHaveText('1 word in 1 verse of al-Fātiḥa where the ten readings differ.');
  await openFilters(page);
  await page.locator('[data-qa-tier]').selectOption('ten');
  await expect(status).toHaveText('No word differs at 1:4 for this choice.');
  await page.locator('[data-qa-tier]').selectOption('');
  await page.locator('.qa-result__ref').click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/1\/#v4-1$/);
});

test('the type filter separates meaning, grammar and pronunciation', async ({ page }) => {
  await page.goto('/projects/qiraat/18/');
  const type = page.locator('[data-qa-type]');
  await openFilters(page);
  await type.selectOption('meaning');
  await expect(page.locator('[data-qa-count]')).toHaveText('1');
  await expect(page).toHaveURL(/\?type=meaning$/);
  await expect(page.locator('[data-qa-status]')).toContainText('where the ten readings differ in meaning.');
  await expect(page.locator('#v86 .qa-form__says mark').first()).toBeVisible();
  await expect(page.locator('.qa-word:visible .qa-word__note--sound')).toHaveCount(0);
  await type.selectOption('sound');
  await expect(page.locator('#v86')).toBeHidden();
  await expect(page.locator('.qa-word:visible .qa-form__says mark')).toHaveCount(0);

  await page.goto('/projects/qiraat/?at=3:180&type=sound');
  await expect(page.locator('[data-qa-status]')).toHaveText('No word differs at 3:180 for this choice.');
  await page.locator('[data-qa-reader]').selectOption('warsh');
  await expect(page.locator('.qa-result')).toHaveCount(1);
});

test('the skeletal text filter keeps the words whose letters change', async ({ page }) => {
  await page.goto('/projects/qiraat/26/');
  await openFilters(page);
  await page.locator('[data-qa-rasm]').selectOption('codices');
  await expect(page).toHaveURL(/\?rasm=codices$/);
  await expect(page.locator('[data-qa-status]')).toHaveText('1 word in 1 verse where the ten readings differ in letters the codices write differently.');
  await expect(page.locator('#v217')).toBeVisible();
  await expect(page.locator('#v217 .qa-word__note', { hasText: 'Skeletal text' })).toContainText('The codices of Medina and Syria have a fāʾ and the others a wāw.');
  await page.locator('[data-qa-rasm]').selectOption('any');
  await expect(page.locator('#v176')).toBeVisible();

  await page.goto('/projects/qiraat/?at=5:53&rasm=any');
  await expect(page.locator('.qa-result')).toHaveCount(1);
  await expect(page.locator('.qa-result .qa-form.is-match')).toHaveCount(1);
  await expect(page.locator('.qa-result .qa-word__note')).toContainText(['The codices of Medina, Mecca and Syria have no wāw here.']);
  await page.locator('[data-qa-reader]').selectOption('abu-amr');
  await expect(page.locator('.qa-result')).toHaveCount(0);
});

test('a reader in the key opens the comparison on that reader', async ({ page }) => {
  await page.goto('/projects/qiraat/');
  await page.locator('.qa-center a', { hasText: 'Ḥamza' }).click();
  await expect(page.locator('[data-qa-reader]')).toHaveValue('hamza');
  await expect(page.locator('[data-qa-status]')).toContainText('Ḥamza differs from Ḥafṣ');
});

test('the general rules of a verse open as one table', async ({ page }) => {
  await page.goto('/projects/qiraat/1/');
  const verse = page.locator('#v7');
  await expect(verse.locator('.qa-table')).toHaveCount(0);
  const toggle = verse.getByRole('button', { name: /General rules in this verse/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const alayhim = verse.locator('.qa-table tbody tr', { hasText: 'ʿAlayhim, ilayhim, ladayhim' }).first();
  await expect(alayhim.locator('td').last()).toContainText('Yaʿqūb, Ḥamza');
  await expect(verse.locator('.qa-table details')).toHaveCount(0);
  await toggle.click();
  await expect(verse.locator('.qa-table')).toBeHidden();

  await toggle.click();
  await alayhim.locator('a').click();
  await expect(page).toHaveURL(/\/projects\/qiraat\/rules\/#alayhum$/);
  await expect(page.locator('#alayhum .qa-ways').first()).toContainText('The others');
});

test('a page turns to the general rules, and the reader filter covers them', async ({ page }) => {
  await page.goto('/projects/qiraat/2/');
  const status = page.locator('[data-qa-status]');
  await page.getByRole('button', { name: 'General rules', exact: true }).click();
  await expect(page).toHaveURL(/\?view=rules$/);
  await expect(status).toHaveText(/^General rules: 3,700 places in \d+ verses where the ten readers divide\.$/);
  await expect(page.locator('.qa-word:visible')).toHaveCount(0);
  await expect(page.locator('.qa-table:visible').first()).toBeVisible();

  await page.locator('[data-qa-reader]').selectOption('warsh');
  await expect(status).toContainText('where Warsh from Nāfiʿ differs from Ḥafṣ.');
  await page.getByRole('button', { name: 'Both', exact: true }).click();
  await expect(status).toHaveText(/^\d+ words in \d+ verses where Warsh .+ General rules: [\d,]+ places in \d+ verses where Warsh/);
  await page.getByRole('button', { name: 'Words', exact: true }).click();
  await expect(page).toHaveURL(/\?reader=warsh$/);
});

test('one rule is followed from its page through a surah', async ({ page }) => {
  await page.goto('/projects/qiraat/rules/');
  await page.locator('[data-qa-rule-jump]').selectOption('mim-hamza');
  await expect(page).toHaveURL(/#mim-hamza$/);
  await expect(page.locator('#mim-hamza')).toBeInViewport();
  await page.locator('#mim-hamza [data-qa-find] select').selectOption('2');
  await expect(page).toHaveURL(/\/projects\/qiraat\/2\/\?rule=mim-hamza$/);
  await expect(page.locator('[data-qa-status]')).toHaveText(/^The plural mīm before a hamza: \d+ places in \d+ verses/);
  await expect(page.locator('.qa-table:visible tbody th').first()).toContainText('The plural mīm before a hamza');
});

test('a verse with general rules only opens from a link to it', async ({ page }) => {
  await page.goto('/projects/qiraat/2/#v3');
  await expect(page.locator('#v3')).toBeVisible();
  await expect(page.locator('#v3 .qa-table')).toBeVisible();

  /* A surah in which the ten have the same words shows its rules. */
  await page.goto('/projects/qiraat/110/');
  await expect(page.locator('[data-qa-view]')).toHaveCount(0);
  await expect(page.locator('#v1 .qa-table')).toBeVisible();
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('every reading is on the page and the filter stays away', async ({ page }) => {
    await page.goto('/projects/qiraat/1/');
    await expect(page.locator('[data-qa-filter]')).toBeHidden();
    await expect(page.locator('.qa-word')).toHaveCount(5);
    await page.locator('#v4 .qa-source summary').click();
    await expect(page.locator('#v4 .qa-source a[data-nashr-page]')).toHaveAttribute('href', /^https:\/\/shamela\.ws\/book\/22642\/\d+$/);

    await page.goto('/projects/qiraat/');
    await expect(page.locator('.qa-plain')).toBeVisible();
    await expect(page.locator('.qa-index a').first()).toBeVisible();
    await expect(page.locator('[data-qa-tour-controls]')).toBeHidden();
    await expect(page.locator('.qa-tour__steps p').last()).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.qa-tour__steps p').last()).toBeVisible();
  });
});

for (const route of ['/projects/qiraat', '/projects/qiraat/2', '/projects/qiraat/2?view=both', '/projects/qiraat/rules']) {
  for (const width of [320, 390, 820, 1440]) {
    test(`${route} fits ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await expect(page.locator('main')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
      /* Nothing runs past its box: not the strips, the names, the Arabic or the tables. */
      const spill = await page.evaluate(() => [...document.querySelectorAll('.qa-sheet :is(p, li, b, td, th, dd, .qa-strip), .pj-coll .qa-strip')].filter((node) => {
        const box = node.getBoundingClientRect();
        const sheet = node.closest('.qa-sheet, .pl-hero__card')?.getBoundingClientRect();
        return sheet && box.width > 1 && (box.right > sheet.right + 0.5 || box.left < sheet.left - 0.5);
      }).length);
      expect(spill).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}
