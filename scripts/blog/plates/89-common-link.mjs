/* Cover for study 89, "Is the Prophet a Common Link?".
 *
 * The painting (sources/89-moonlit-study.webp, supplied for this study) is
 * pulled back under a dithered night wash, and the network the study
 * corrects is drawn into its sky: Muslim 1371a (Zāʾida → al-Aʿmash → Abū
 * Ṣāliḥ → Abū Hurayra), 1371b (Sufyān → al-Aʿmash, "with this isnād"),
 * 1370a (Abū Muʿāwiya → al-Aʿmash → Ibrāhīm al-Taymī → his father → ʿAlī)
 * and al-Bayhaqī 9953 (Abū Muʿāwiya → al-Aʿmash → Abū Ṣāliḥ → Abū
 * Hurayra). The Abū Hurayra strand is ivory and the ʿAlī strand blue; both
 * meet at al-Aʿmash, drawn in gold. The dashed lines to the Prophet are the
 * attribution the study says still needs testing. Like the painted
 * thumbnails beside it, the cover carries no title. */

export const slug = '89-common-link';
export const alt = 'A candlelit study opens onto a moonlit city; in the night sky an isnād is drawn in light, where the Abū Hurayra and ʿAlī sanctuary chains meet at al-Aʿmash beneath a dashed attribution to the Prophet.';

export const width = 1920;
export const height = 1080;
export const painting = 'sources/89-moonlit-study.webp';
/* The night wash: one dither cell is 8 pixels at full size. */
export const cells = { width: 240, height: 135 };
export const stops = ['#0c0e1f', '#161a33', '#232748', '#33365a', '#4a4a6e'];
export const along = (x, y) => 0.25 * x + 0.75 * y;

const IVORY = '#f4ead8';
const BLUE = '#9db7e0';
const GOLD = '#e2ac4a';
const HALO = '#0d1022';

const curve = ([x1, y1], [x2, y2], dx = 0) => {
  const mid = (y1 + y2) / 2;
  return `M${x1 + dx} ${y1}C${x1 + dx} ${mid} ${x2 + dx} ${mid} ${x2 + dx} ${y2}`;
};

const P = [1370, 74];
const AH = [1205, 168];
const ALI = [1528, 172];
const AS = [1222, 262];
const FA = [1516, 244];
const IT = [1486, 314];
const AM = [1352, 386];
const ZA = [1210, 462];
const SU = [1318, 476];
const MU = [1430, 462];

const label = (x, y, text, { size = 30, weight = 600, anchor = 'start', fill = IVORY, italic = false, family = 'Public Sans' } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="'${family}', 'Source Serif 4'" font-size="${size}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''} fill="${fill}" stroke="${HALO}" stroke-width="${(size / 5).toFixed(1)}" stroke-opacity="0.78" stroke-linejoin="round" paint-order="stroke">${text}</text>`;

const dot = ([x, y], r, fill, stroke = HALO) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;

function network() {
  const ivory = [curve(AH, AS), curve(AS, AM), curve(AM, ZA), curve(AM, SU), curve(AM, MU, -4)];
  const blue = [curve(ALI, FA), curve(FA, IT), curve(IT, AM), curve(AM, MU, 4)];
  const stubs = [curve(ZA, [1170, 540]), curve(ZA, [1240, 540]), curve(SU, [1300, 548]), curve(MU, [1410, 540], -4), curve(MU, [1470, 540], 4)];
  const path = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  return `
  <g>
    ${[curve(P, AH), curve(P, ALI)].map((d) => path(d, IVORY, 3, ' stroke-dasharray="3 11" opacity="0.85"')).join('')}
    ${[...ivory, ...blue].map((d) => path(d, HALO, 11, ' opacity="0.55"')).join('')}
    ${ivory.map((d) => path(d, IVORY, 4.5)).join('')}
    ${blue.map((d) => path(d, BLUE, 4.5)).join('')}
    ${stubs.map((d) => path(d, IVORY, 3, ' opacity="0.5" stroke-dasharray="2 9"')).join('')}

    <circle cx="${P[0]}" cy="${P[1]}" r="21" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="4 7"/>
    ${dot(P, 9, GOLD)}
    ${dot(AH, 9, IVORY)} ${dot(ALI, 9, BLUE)}
    ${dot(AS, 7, IVORY)} ${dot(FA, 7, BLUE)} ${dot(IT, 7, BLUE)}
    <circle cx="${AM[0]}" cy="${AM[1]}" r="25" fill="none" stroke="${GOLD}" stroke-width="4"/>
    ${dot(AM, 13, GOLD)}
    ${dot(ZA, 7, IVORY)} ${dot(SU, 7, IVORY)} ${dot(MU, 7, IVORY)}

    ${label(P[0] + 36, P[1] + 10, 'the Prophet', { size: 36, family: 'Newsreader', italic: true, weight: 500 })}
    ${label(P[0] + 36, P[1] + 40, 'attributed, not demonstrated', { size: 21, weight: 500, fill: '#d8cdb8' })}
    ${label(AH[0] - 22, AH[1] + 10, 'Abū Hurayra', { anchor: 'end' })}
    ${label(ALI[0] + 22, ALI[1] + 10, 'ʿAlī')}
    ${label(AS[0] - 20, AS[1] + 9, 'Abū Ṣāliḥ', { size: 25, weight: 500, anchor: 'end' })}
    ${label(FA[0] + 20, FA[1] + 9, 'his father', { size: 25, weight: 500 })}
    ${label(IT[0] + 20, IT[1] + 9, 'Ibrāhīm al-Taymī', { size: 25, weight: 500 })}
    ${label(AM[0] - 40, AM[1] + 2, 'al-Aʿmash', { size: 36, weight: 700, anchor: 'end', fill: '#f3c66e' })}
    ${label(AM[0] - 52, AM[1] + 36, 'Kufa · the shared transmitter', { size: 21, weight: 500, anchor: 'end', fill: '#d8cdb8' })}
  </g>`;
}

/** Full-frame HTML for the renderer: painting, masked dither wash, drawing. */
export function html({ paintingHref, washHref }) {
  const mask = 'radial-gradient(ellipse 700px 470px at 1350px 270px,#000 45%,transparent 100%)';
  return `<div style="position:relative;width:${width}px;height:${height}px;overflow:hidden;background:#0c0e1f">
  <img src="${paintingHref}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.84) saturate(.88) contrast(1.02)">
  <div style="position:absolute;inset:0;background:radial-gradient(ellipse 620px 430px at 1350px 270px, rgba(10,12,28,.72), rgba(10,12,28,.42) 55%, rgba(10,12,28,0) 100%)"></div>
  <img src="${washHref}" style="position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;mix-blend-mode:soft-light;opacity:.75;-webkit-mask-image:${mask};mask-image:${mask}">
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;inset:0">${network()}</svg>
</div>`;
}
