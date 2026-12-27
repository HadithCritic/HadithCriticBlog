import { copyFile, link, mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../../manuscripts/', import.meta.url);
const ASSET_PATH = 'projects/variants/manuscripts';
const EXTENSIONS = { photos: 'jpg', text: 'json' };
const FILE = /^\/projects\/variants\/manuscripts\/(photos|text)\/(\d+)\/([A-Za-z0-9._-]+)\.(jpg|json)$/;
const TYPES = { jpg: 'image/jpeg', json: 'application/json; charset=utf-8' };

async function publishFolios(kind, extension, dir) {
  const source = fileURLToPath(new URL(`${kind}/`, ROOT));
  const output = fileURLToPath(new URL(`${ASSET_PATH}/${kind}/`, dir));
  for (const manuscript of await readdir(source, { withFileTypes: true })) {
    if (!manuscript.isDirectory() || !/^\d+$/.test(manuscript.name)) continue;
    const folder = path.join(source, manuscript.name);
    const target = path.join(output, manuscript.name);
    await mkdir(target, { recursive: true });
    for (const file of await readdir(folder, { withFileTypes: true })) {
      if (!file.isFile() || !/^[A-Za-z0-9._-]+$/.test(file.name) || path.extname(file.name) !== `.${extension}`) continue;
      const from = path.join(folder, file.name);
      const to = path.join(target, file.name);
      try {
        // Folios are static assets. A hard link avoids a second copy of the photographs.
        await link(from, to);
      } catch (error) {
        if (!['EXDEV', 'EPERM', 'ENOTSUP'].includes(error.code)) throw error;
        await copyFile(from, to);
      }
    }
  }
}

/** Put the folio assets beside the built Atlas, using their existing source folders. */
export function manuscriptAssets() {
  return {
    name: 'hadithcritic:manuscript-assets',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        await Promise.all(Object.entries(EXTENSIONS).map(([kind, extension]) => publishFolios(kind, extension, dir)));
      },
    },
  };
}

/** Serve the same folio URLs during development. */
export function devManuscripts() {
  return {
    name: 'hadithcritic-dev-manuscripts',
    apply: 'serve',
    config: () => ({ server: { watch: { ignored: ['**/manuscripts/**'] } } }),
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const [, kind, id, name, type] = FILE.exec((request.url ?? '').split('?')[0]) ?? [];
        if (!kind || EXTENSIONS[kind] !== type) {
          next();
          return;
        }
        try {
          const file = await readFile(path.join(server.config.root, 'manuscripts', kind, id, `${name}.${type}`));
          response.statusCode = 200;
          response.setHeader('Content-Type', TYPES[type]);
          response.setHeader('X-Robots-Tag', 'noindex, nofollow');
          response.end(file);
        } catch {
          response.statusCode = 404;
          response.end();
        }
      });
    }
  };
}
