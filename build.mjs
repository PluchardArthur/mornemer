// dist/ : client autonome (page, script, styles avec polices incluses).
import { build } from 'esbuild'; import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/client/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', outfile: 'dist/app.js', loader: { '.woff2': 'dataurl', '.woff': 'empty' }, legalComments: 'none' });
const v = Date.now().toString(36); writeFileSync('dist/index.html', readFileSync('src/client/index.html', 'utf8').replace('<!--APP-->', () => `<link rel="stylesheet" href="./app.css?v=${v}"><script type="module" src="./app.js?v=${v}"></script>`));
