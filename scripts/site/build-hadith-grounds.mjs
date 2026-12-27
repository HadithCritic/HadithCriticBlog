/* Per-work colors for the existing ordered-dither hadith mast. The shape,
 * cell geometry and Bayer matrix match the original project ground. */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeDither } from './lib/dither.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'public/images/hadith-grounds');
const palettes = JSON.parse(readFileSync(resolve(root, 'src/data/hadith/hero-palettes.json'), 'utf8'));
mkdirSync(out, {recursive:true});
for (const [slug, stops] of Object.entries(palettes)) {
  await writeDither({file:resolve(out,slug+'-hero.png'),width:300,height:200,stops,toneAt:(x,y)=>0.8*x/299+0.2*y/199});
  await writeDither({file:resolve(out,slug+'-hero-tall.png'),width:120,height:280,stops,toneAt:(x,y)=>(0.1*x/119+0.9*y/279-0.35)/0.55});
}
console.log('Generated '+Object.keys(palettes).length+' matching desktop/mobile grounds.');
