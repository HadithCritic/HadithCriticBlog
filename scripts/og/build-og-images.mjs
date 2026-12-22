/**
 * Social preview card generator.
 *
 * Writes the og:image set under public/og/ as 1200x630 JPEGs. Every card is
 * built from the same parts as the page it previews: the page's own engraving
 * masked into the dark ground, the Cormorant title, the ornament rule, the
 * site's double frame with gilt corners, and the page's signature instrument
 * drawn from the same data (the library catalogue card, the opening verse,
 * the atlas decades, the ICMA family mix). The pages that are set in type
 * (Resources, YouTube, Contact, Privacy and terms) have no engraving, and
 * their cards have none either. A pasted link should be recognisable as this site, and as
 * which part of it, before anyone reads a word.
 *
 * Why build time rather than on demand: runtime rasterisation (satori plus
 * resvg-wasm) would add about 1.5 MB to a worker that already sits near
 * Cloudflare's free-plan ceiling. satori is a devDependency and never ships.
 *
 * Why satori rather than SVG text through sharp: sharp resolves fonts through
 * the host's fontconfig, so output differed between machines and Arabic came
 * out unshaped. satori embeds the fonts and emits outlines.
 *
 * Why JPEG: every card carries an engraving, which as PNG ran to ~1 MB a card.
 * Feeds fetch these on every paste; at quality 86 they are ~150 KB.
 *
 * Regenerate with `npm run build:og`, or one card with
 * `npm run build:og -- qiraat.jpg`. Output is committed. Inputs are all
 * committed files (see scripts/og/data.mjs).
 */

import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { loadData } from './data.mjs';
import {
  C, W, H, loadFonts, raster, pngData, div, text, img, arabic, label, lozenge, facts, frame, masthead
} from './kit.mjs';
import { catalogShelf, channelSkylineCard, dataTable, letterHead } from './page-signatures.mjs';

const OUT = 'public/og';
const n = (value) => Number(value).toLocaleString('en-US');

const categorySlug = (name) => name.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ------------------------------------------------------------- signatures

/** Library: the parchment catalogue card from the /projects/hadith/ masthead. */
function catalogueCard({ head, headRight, lead, figure, rows }) {
  return div({ padding: '7px', background: C.parchment, width: '372px' }, [
    div({ flexDirection: 'column', width: '100%', padding: '18px 22px 16px', border: '1px solid rgba(26,23,21,0.28)', background: C.parchment }, [
      div({ justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: '10px', borderBottom: '1px solid rgba(26,23,21,0.32)' }, [
        label(head, { color: C.inkGold, size: 14, spacing: '0.14em' }),
        text({ fontFamily: 'Plex', fontWeight: 500, fontSize: 14, color: C.inkSoft }, headRight)
      ]),
      text({ fontFamily: 'Serif', fontSize: 19, color: C.inkSoft, marginTop: '12px' }, lead),
      text({ fontFamily: 'Cormorant', fontWeight: 700, fontSize: 60, lineHeight: 1, color: C.ink, marginTop: '2px' }, figure),
      ...rows.map(([k, v]) =>
        div({ justifyContent: 'space-between', alignItems: 'baseline', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid rgba(26,23,21,0.18)' }, [
          text({ fontFamily: 'Serif', fontSize: 19, color: C.inkSoft }, k),
          text({ fontFamily: 'Plex', fontWeight: 600, fontSize: 18, color: C.ink }, v)
        ])
      )
    ])
  ]);
}

/** A dark instrument plate, the backing every on-art signature sits on. */
const plate = (width, caption, children) =>
  div({ flexDirection: 'column', width: `${width}px`, padding: '20px 22px', background: 'rgba(15,15,16,0.84)', border: `1px solid ${C.rule}` }, [
    label(caption, { color: C.ash, size: 13, spacing: '0.12em' }),
    div({ flexDirection: 'column', marginTop: '14px' }, children)
  ]);

/** Reader: the opening verse, the unit the reader is built around. */
const verseCard = (verse) =>
  div({ flexDirection: 'column', alignItems: 'center', width: '440px', padding: '26px 28px 20px', background: 'rgba(15,15,16,0.84)', border: `1px solid ${C.rule}` }, [
    arabic(verse.ar, { size: 48, color: C.goldSoft, family: 'AmiriQuran' }),
    div({ width: '100%', height: '1px', background: C.ruleSoft, margin: '10px 0 14px' }),
    text({ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 22, color: C.parchment, textAlign: 'center', marginBottom: '10px' }, verse.en),
    label('Q 1:1', { color: C.ash, size: 13, spacing: '0.14em' })
  ]);

/** Atlas: works in the collection by decade. */
function decadeBars(decades) {
  const max = Math.max(...decades.map(([, k]) => k));
  return plate(380, 'Works by decade of publication', decades.map(([decade, k]) =>
    div({ alignItems: 'center', gap: '10px', height: '15px' }, [
      text({ width: '50px', flexShrink: 0, fontFamily: 'Plex', fontWeight: 500, fontSize: 13, color: C.muted }, `${decade}s`),
      div({ width: '250px', flexShrink: 0 }, [div({ width: `${Math.max(2, Math.round((k / max) * 250))}px`, height: '8px', backgroundImage: `linear-gradient(90deg, ${C.goldDim}, ${C.goldSoft})` })]),
      text({ width: '26px', flexShrink: 0, justifyContent: 'flex-end', fontFamily: 'Plex', fontWeight: 500, fontSize: 13, color: C.parchment }, k)
    ])
  ));
}

/** ICMA: the family mix bar and its legend. */
function familyMix(icma) {
  const total = icma.families.reduce((s, f) => s + f.count, 0);
  return plate(440, `${icma.studies} studies in ${icma.families.length} research families`, [
    div({ gap: '3px', height: '14px', marginBottom: '14px' }, icma.families.map((f) => div({ width: `${(f.count / total) * 100}%`, height: '14px', background: f.bg }))),
    div({ flexWrap: 'wrap', columnGap: '20px' }, icma.families.map((f) =>
      div({ alignItems: 'center', gap: '9px', width: '186px', padding: '6px 0', borderBottom: `1px solid ${C.ruleSoft}` }, [
        div({ width: '13px', height: '13px', background: f.bg, border: '1px solid rgba(242,235,220,0.35)' }),
        text({ fontFamily: 'Serif', fontWeight: 600, fontSize: 17, color: C.parchment, flexGrow: 1 }, f.label),
        text({ fontFamily: 'Plex', fontWeight: 500, fontSize: 14, color: C.ash }, f.count)
      ])
    ))
  ]);
}

/** Qira'at: one verse's word in each form, with the strip of who holds it. */
function collationCard({ forms, centers, slots }) {
  const color = Object.fromEntries(centers.map((center) => [center.id, center.color]));
  const gap = (i) => (i === 0 ? 0 : slots[i].center !== slots[i - 1].center ? 11 : slots[i].reader !== slots[i - 1].reader ? 5 : 2);
  const strip = (who) => div({}, [...who].map((mark, i) =>
    div({ width: '14px', height: '34px', marginLeft: `${gap(i)}px`, borderRadius: '2px', border: `1px solid ${mark === '.' ? 'rgba(26,23,21,0.3)' : color[slots[i].center]}`, background: mark === '.' ? C.parchment : color[slots[i].center] })));
  return div({ padding: '7px', background: C.parchment, width: '520px' }, [
    div({ flexDirection: 'column', width: '100%', padding: '18px 22px 16px', border: '1px solid rgba(26,23,21,0.28)' }, [
      div({ justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid rgba(26,23,21,0.32)' }, [
        label('One word, two readings', { color: C.inkGold, size: 14, spacing: '0.14em' }),
        text({ fontFamily: 'Plex', fontWeight: 500, fontSize: 14, color: C.inkSoft }, 'Q 1:4')
      ]),
      ...forms.map((form) =>
        div({ alignItems: 'center', justifyContent: 'space-between', marginTop: '14px' }, [
          text({ fontFamily: 'Serif', fontStyle: 'italic', fontSize: 25, color: C.ink }, form.latin),
          strip(form.who)
        ])),
      div({ flexWrap: 'wrap', columnGap: '20px', marginTop: '16px', paddingTop: '10px', borderTop: '1px solid rgba(26,23,21,0.18)' }, centers.map((center) =>
        div({ alignItems: 'center', gap: '7px' }, [
          div({ width: '12px', height: '12px', background: center.color }),
          text({ fontFamily: 'Plex', fontWeight: 600, fontSize: 15, color: C.ink }, center.name)
        ])))
    ])
  ]);
}

/** Archive: the three newest studies' plates, fanned like proofs on a desk. */
const proofFan = (plates) =>
  div({ position: 'relative', width: '470px', height: '330px' }, plates.map((src, i) =>
    div({
      position: 'absolute', left: `${i * 78}px`, top: `${[46, 12, 58][i]}px`,
      padding: '6px', background: C.parchment, transform: `rotate(${[-5, 1.5, 6][i]}deg)`,
      boxShadow: '0 18px 40px rgba(0,0,0,0.55)'
    }, [img(src, { width: '300px', height: '200px', objectFit: 'cover' })])
  ));

/** Category: the branch's three newest studies, folio first. */
const branchList = (color, rows) =>
  div({ flexDirection: 'column', width: '470px', padding: '20px 24px 10px', background: 'rgba(15,15,16,0.86)', border: `1px solid ${C.rule}`, borderTop: `3px solid ${color}` }, [
    label('Latest in this branch', { color: C.ash, size: 13, spacing: '0.12em' }),
    ...rows.map((r) =>
      div({ alignItems: 'flex-start', gap: '16px', padding: '12px 0', borderBottom: `1px solid ${C.ruleSoft}` }, [
        text({ fontFamily: 'Cormorant', fontWeight: 700, fontSize: 34, lineHeight: 1, color: C.goldDim, width: '58px' }, r.folio),
        text({ fontFamily: 'Serif', fontWeight: 600, fontSize: 19, lineHeight: 1.3, color: C.parchment, width: '350px' }, clip(r.title, 72))
      ])
    )
  ]);

const clip = (s, max) => (s.length > max ? `${s.slice(0, max - 1).replace(/[\s,:;]+\S*$/, '')}…` : s);

/** Collection: a parchment slip with the edition's own extent. */
const collectionSlip = (vol, count) =>
  div({ padding: '7px', background: C.parchment, width: '300px' }, [
    div({ flexDirection: 'column', width: '100%', padding: '18px 22px', border: '1px solid rgba(26,23,21,0.28)' }, [
      div({ justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid rgba(26,23,21,0.32)' }, [
        label('Collection', { color: C.inkGold, size: 14, spacing: '0.14em' }),
        text({ fontFamily: 'Plex', fontWeight: 500, fontSize: 14, color: C.inkSoft }, `Vol. ${vol}`)
      ]),
      text({ fontFamily: 'Cormorant', fontWeight: 700, fontSize: 72, lineHeight: 1, color: C.ink, marginTop: '14px' }, n(count)),
      text({ fontFamily: 'Serif', fontSize: 19, color: C.inkSoft, marginTop: '4px' }, 'narrations, in source order')
    ])
  ]);

// ------------------------------------------------------------------ cards

function card({ art, logo, kicker, title, accent, arabicTitle, size, titleWidth, factsList, signature, sigPos }) {
  return frame({
    art,
    logo,
    body: [
      masthead({ kicker, title, accent, arabicTitle, size, width: titleWidth }),
      div({ flexGrow: 1 }),
      ...(factsList ? [div({ marginBottom: '-30px' }, [facts(factsList)])] : []),
      // Signatures stand clear of the address line in the footer row.
      ...(signature ? [div({ position: 'absolute', right: '0px', ...(sigPos ?? { bottom: '30px' }) }, [signature])] : [])
    ]
  });
}

async function main() {
  const fonts = await loadFonts();
  const data = loadData();
  const { library, articles } = data;
  const logo = await pngData('public/images/brand/hc-logo-transparent-192.png', 44, 64);
  const art = (name, width = 820) => raster(`public/images/platform/${name}.webp`, width, H);
  const editorial = (name, width = 820) => raster(`public/images/editorial/${name}-hero.webp`, width, H);

  /** The dither ground of a project's own page, enlarged without smoothing, for a project that has no engraving. */
  const groundArt = async (id) => {
    const cells = await sharp(`public/images/projects/ground-${id}-hero.png`).resize(1500, 1000, { kernel: 'nearest' }).extract({ left: 420, top: 0, width: 820, height: H }).png().toBuffer();
    return `data:image/png;base64,${cells.toString('base64')}`;
  };

  const only = process.argv[2];
  if (!only) fs.rmSync(OUT, { recursive: true, force: true });
  let count = 0;
  let bytes = 0;
  /* Each card is drawn only when it is wanted, so one card can be built on its own. */
  const emit = async (draw, rel) => {
    if (only && rel !== only) return;
    const svg = await satori(await draw(), { width: W, height: H, fonts });
    const jpg = await sharp(Buffer.from(svg)).flatten({ background: C.ground }).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
    const file = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, jpg);
    count += 1;
    bytes += jpg.length;
    process.stdout.write(`  ${rel} ${(jpg.length / 1024).toFixed(0)} KB\n`);
  };

  const folio = (a) => String(articles.length - articles.indexOf(a)).padStart(3, '0');

  // ---- site and editorial pages -----------------------------------------
  await emit(async () => card({
    art: await art('home', 840), logo,
    kicker: 'Independent source criticism', title: 'Tracing the origins of', accent: 'early traditions.', size: 80, titleWidth: 640,
    factsList: [`${articles.length} studies`, `${n(library.narrations)} narrations`]
  }), 'default.jpg');

  const latestArt = articles.slice(0, 3).map((a) => {
    const stem = a.id.split('/').pop().match(/^(\d+)-/)?.[1];
    const file = stem && fs.readdirSync('public/images/blog/editorial').find((f) => f.startsWith(`${stem}-`) && f.endsWith('-720.webp'));
    return file ? `public/images/blog/editorial/${file}` : null;
  }).filter(Boolean);
  await emit(async () => card({
    art: await editorial('academia', 700), logo,
    kicker: 'From the archive', title: 'Research, analysis, and', accent: 'critical inquiry.', size: 74, titleWidth: 600,
    factsList: [`${articles.length} studies`, '4 research branches'],
    signature: proofFan(await Promise.all(latestArt.map((f) => raster(f, 600, 400, { position: 'right', zoom: 1.35 })))), sigPos: { bottom: '30px' }
  }), 'blogs.jpg');

  await emit(async () => card({
    art: await editorial('projects', 840), logo,
    kicker: 'Projects', title: 'Tools for reading', accent: 'transmission.', size: 80, titleWidth: 620
  }), 'projects.jpg');

  // Pages that carry no art: a drawing of the page's own opening.
  await emit(async () => card({
    art: await groundArt('resources'), logo, kicker: 'Resources', title: 'The study', accent: 'shelf.', size: 104, titleWidth: 420,
    signature: catalogShelf(articles.length)
  }), 'resources.jpg');
  await emit(async () => card({
    art: await groundArt('youtube'), logo, kicker: 'Lectures and debates', title: 'HadithCritic', accent: 'on YouTube', size: 84, titleWidth: 480,
    signature: channelSkylineCard()
  }), 'youtube.jpg');
  await emit(async () => card({
    logo, kicker: 'Contact', title: 'Write to', accent: 'HadithCritic', size: 92, titleWidth: 560,
    signature: letterHead(), sigPos: { top: '44px' }
  }), 'contact.jpg');
  await emit(async () => card({
    logo, kicker: 'Site policy', title: 'Privacy', accent: 'and terms', size: 104, titleWidth: 440,
    signature: dataTable(), sigPos: { top: '44px' }
  }), 'legal.jpg');

  // ---- categories -------------------------------------------------------
  for (const name of Object.keys(C.category)) {
    const inBranch = articles.filter((a) => a.category === name);
    const [first, ...rest] = name.split(' & ');
    await emit(async () => card({
      art: await art('home', 760), logo,
      kicker: 'Research branch', title: `${first} &`, accent: rest.join(' & '), size: 76, titleWidth: 560,
      factsList: [`${inBranch.length} studies`, `Latest ${inBranch[0].date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`],
      signature: branchList(C.category[name], inBranch.slice(0, 3).map((a) => ({ folio: folio(a), title: a.title }))),
      sigPos: { bottom: '30px' }
    }), `category/${categorySlug(name)}.jpg`);
  }

  // ---- research projects ------------------------------------------------
  await emit(async () => card({
    art: await art('corpus'), logo,
    kicker: 'Early hadith collections', title: 'The Hadith', accent: 'Library', arabicTitle: 'الحديث', size: 78, titleWidth: 560,
    factsList: ['Facing Arabic and English', 'No authenticity grading'],
    signature: catalogueCard({
      head: 'Catalogue card', headRight: 'Local editions', lead: 'Narrations', figure: n(library.narrations),
      rows: [['Collections', library.collections.length]]
    })
  }), 'hadith.jpg');

  await emit(async () => card({
    art: await art('tafsir'), logo,
    kicker: 'Verse-first reading framework', title: 'Tafsir', accent: 'Reader', arabicTitle: 'التفسير', size: 96, titleWidth: 480,
    factsList: [`${data.tafsir.suras} suras`, `${n(data.tafsir.verses)} verses`],
    signature: verseCard(data.tafsir.opening), sigPos: { bottom: '40px' }
  }), 'tafsir.jpg');

  await emit(async () => card({
    art: await art('atlas'), logo,
    kicker: 'Research atlas', title: 'Islamic Studies', accent: 'Atlas', arabicTitle: 'الدراسات الإسلامية', size: 80, titleWidth: 560,
    factsList: [`${data.atlas.works} works`, `${data.atlas.scholars} scholars`, `${n(data.atlas.citations)} citations`],
    signature: decadeBars(data.atlas.decades), sigPos: { bottom: '30px' }
  }), 'atlas.jpg');

  await emit(async () => card({
    art: await art('icma'), logo,
    kicker: 'Isnād-cum-matn studies', title: 'The ICMA', accent: 'Register', arabicTitle: 'الإسناد والمتن', size: 88, titleWidth: 520,
    factsList: ['Common link and dating on every study'],
    signature: familyMix(data.icma)
  }), 'icma.jpg');

  await emit(async () => card({
    art: await groundArt('qiraat'), logo,
    kicker: 'The ten canonical readings', title: 'Qira’at', accent: 'Atlas', arabicTitle: 'القراءات', size: 96, titleWidth: 520,
    factsList: [`${data.qiraat.readers} readers`, `${n(data.qiraat.words)} words compared`],
    signature: collationCard(data.qiraat)
  }), 'qiraat.jpg');

  // ---- collections ------------------------------------------------------
  const corpusArt = await art('corpus', 760);
  const collections = [...library.collections].sort((a, b) => b.hadith_count - a.hadith_count);
  for (const [i, b] of collections.entries()) {
    await emit(async () => card({
      art: corpusArt, logo,
      kicker: 'Hadith collection', title: b.title_en, arabicTitle: b.title_ar,
      size: b.title_en.length > 26 ? 64 : b.title_en.length > 18 ? 74 : 86, titleWidth: 620,
      factsList: ['Facing Arabic and English', 'No authenticity grading'],
      signature: collectionSlip(String(i + 1).padStart(2, '0'), b.hadith_count)
    }), `collection/${b.slug}.jpg`);
  }

  if (only) {
    if (!count) throw new Error(`No card is called ${only}.`);
    return;
  }

  // The manifest src/lib/seo.ts checks before pointing a collection page at a
  // card, so a collection added after this ran falls back to the corpus card.
  const slugs = JSON.stringify(collections.map((b) => b.slug).sort());
  fs.writeFileSync('src/lib/og-cards.ts', `// Generated by scripts/og/build-og-images.mjs. Do not edit by hand.
// Regenerate with \`npm run build:og\` after adding a collection.
export const COLLECTION_CARDS: ReadonlySet<string> = new Set(${slugs});
`);
  process.stdout.write(`\n${count} cards, ${(bytes / 1024 / 1024).toFixed(1)} MB total\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
