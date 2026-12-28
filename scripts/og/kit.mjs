/** Raster stamp, brand mark, and locally typeset text for the share cards. */
import fs from 'node:fs/promises';
import path from 'node:path';
import opentype from '@shuding/opentype.js';
import satori from 'satori';
import sharp from 'sharp';

export const W = 1200;
export const H = 630;
export const PANORAMA = 'scripts/og/art/copper-pass.webp';

const stamp = { x: 50, y: 40, width: 1100, height: 550, split: 325, plateStart: 344 };
const palette = { charcoal: [36, 34, 32], cream: [247, 240, 224], copper: [221, 135, 83] };
const ink = '#251c17';
const fontsOnDisk = [
  ['Title', 400, 'SourceSerif4-Regular.ttf', 'https://github.com/adobe-fonts/source-serif/raw/release/TTF/SourceSerif4-Regular.ttf'],
  ['Title', 600, 'SourceSerif4-Semibold.ttf', 'https://github.com/adobe-fonts/source-serif/raw/release/TTF/SourceSerif4-Semibold.ttf'],
  ['Label', 500, 'IBMPlexSans-Medium.ttf', 'https://github.com/IBM/plex/raw/master/packages/plex-sans/fonts/complete/ttf/IBMPlexSans-Medium.ttf'],
  ['Label', 600, 'IBMPlexSans-SemiBold.ttf', 'https://github.com/IBM/plex/raw/master/packages/plex-sans/fonts/complete/ttf/IBMPlexSans-SemiBold.ttf'],
];

async function loadFonts() {
  const cache = '.cache/fonts';
  await fs.mkdir(cache, { recursive: true });
  return Promise.all(fontsOnDisk.map(async ([name, weight, file, url]) => {
    const target = path.join(cache, file);
    let data;
    try {
      data = await fs.readFile(target);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Could not fetch ${file}: ${response.status}`);
      data = Buffer.from(await response.arrayBuffer());
      await fs.writeFile(target, data);
    }
    return { name, weight, style: 'normal', data };
  }));
}

// Keep the paper grain deterministic so regenerating a card produces identical pixels.
async function paper(width, height, colorAt, strength) {
  const pixels = Buffer.alloc(width * height * 3);
  let seed = 31;
  for (let y = 0; y < height; y++) {
    const base = colorAt(y);
    for (let x = 0; x < width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const variation = Math.round((seed / 2 ** 32 - .5) * strength);
      const offset = (y * width + x) * 3;
      for (let i = 0; i < 3; i++) pixels[offset + i] = Math.min(255, Math.max(0, base[i] + variation));
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

function perforationMask({ width, height }) {
  const radius = 10;
  const hole = (x, y) => `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 -${radius * 2} 0z`;
  const holes = [];
  const columns = 36;
  const rows = 18;
  for (let col = 0; col <= columns; col++) {
    const x = width * col / columns;
    holes.push(hole(x, 0), hole(x, height));
  }
  for (let row = 1; row < rows; row++) {
    const y = height * row / rows;
    holes.push(hole(0, y), hole(width, y));
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="#fff" fill-rule="evenodd" d="M0 0H${width}V${height}H0z ${holes.join(' ')}"/></svg>`);
}

const box = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const type = (content, style) => box({ color: ink, ...style }, content);
const fontBuffer = ({ data }) => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);

function titleLayout(title, font) {
  for (const size of [76, 70, 64, 58, 52, 46, 42, 38, 34, 30]) {
    const maxLines = size >= 58 ? 2 : 3;
    const lines = [''];
    for (const word of title.split(/\s+/)) {
      const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (font.getAdvanceWidth(next, size) <= 992) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    if (lines[0] && lines.length <= maxLines && lines.every(line => font.getAdvanceWidth(line, size) <= 992)) {
      return { lines, size };
    }
  }
  throw new Error(`Share title does not fit: ${title}`);
}

function overlay({ title, section, subtitle }, titleFace, logo) {
  const { lines, size } = titleLayout(title, titleFace);
  const lineHeight = Math.round(size * 1.035);
  const titleHeight = lines.length * lineHeight;
  return box({ position: 'relative', width: stamp.width, height: stamp.height }, [
    box({ position: 'absolute', top: 29, left: 49, right: 53, height: 54, alignItems: 'center', justifyContent: 'space-between' }, [
      box({ alignItems: 'center', gap: 13 }, [
        { type: 'img', props: { src: logo, width: 22, height: 48 } },
        type('HadithCritic', { fontFamily: 'Title', fontSize: 39, fontWeight: 600, letterSpacing: -1.55 }),
      ]),
      type(section.toUpperCase(), { fontFamily: 'Label', fontSize: 18, fontWeight: 600, letterSpacing: 1.7, color: '#7c3c24' }),
    ]),
    box({ position: 'absolute', top: 102, left: 52, right: 53, height: 1, background: '#c7a892' }, []),
    box({ position: 'absolute', top: 113 + Math.round((161 - titleHeight) / 2), left: 50, right: 49, flexDirection: 'column' },
      lines.map(line => type(line, { fontFamily: 'Title', fontSize: size, fontWeight: 400, lineHeight: `${lineHeight}px`, letterSpacing: -size * 0.028, whiteSpace: 'nowrap' }))),
    type(subtitle, { position: 'absolute', top: 283, left: 53, right: 48, fontFamily: 'Label', fontWeight: 500, fontSize: 20, color: '#5a4436' }),
    type('hadithcriticblog.com', { position: 'absolute', top: 493, left: 53, fontFamily: 'Label', fontWeight: 600, fontSize: 23, letterSpacing: -.4 }),
  ]);
}

async function logoData() {
  // Use the actual three-link emblem from the site header, with fuller ink on light paper.
  const emblem = 'public/images/brand/geometric-emblem-96.webp';
  const { data, info } = await sharp(emblem).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 129; data[i + 1] = 59; data[i + 2] = 34;
  }
  const png = await sharp(data, { raw: info }).trim({ background: '#00000000', threshold: 8 })
    .resize(22, 48, { fit: 'contain', background: '#00000000' }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

export async function createStampRenderer() {
  const [fonts, logo, ground, paperStock] = await Promise.all([
    loadFonts(),
    logoData(),
    paper(W, H, () => palette.charcoal, 11),
    paper(stamp.width, stamp.height, (y) => y < stamp.split ? palette.cream : palette.copper, 9),
  ]);
  const titleFace = opentype.parse(fontBuffer(fonts[0]));
  const mask = perforationMask(stamp);
  const plates = new Map();
  const artWidth = stamp.width - stamp.plateStart;
  const artHeight = stamp.height - stamp.split;

  function plate(art) {
    if (!plates.has(art)) {
      plates.set(art, sharp(art)
        .resize(artWidth, artHeight, { fit: 'cover', position: art === PANORAMA ? 'centre' : sharp.strategy.attention })
        .png().toBuffer());
    }
    return plates.get(art);
  }

  return async (card) => {
    const [painting, svg] = await Promise.all([
      plate(card.art ?? PANORAMA),
      satori(overlay(card, titleFace, logo), { width: stamp.width, height: stamp.height, fonts }),
    ]);
    const surface = await sharp(paperStock)
      .composite([
        { input: painting, left: stamp.plateStart, top: stamp.split },
        { input: Buffer.from(svg), left: 0, top: 0 },
      ]).png().toBuffer();
    const impression = await sharp(surface).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    return sharp(ground).composite([{ input: impression, left: stamp.x, top: stamp.y }])
      .jpeg({ quality: 87, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
  };
}
