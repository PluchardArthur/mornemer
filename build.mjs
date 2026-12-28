// dist/ : client autonome. Avec CDN=1, three.js est chargé depuis jsDelivr au lieu d'être inclus.
import { build } from 'esbuild'; import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
const cdn = !!process.env.CDN, v = JSON.parse(readFileSync('node_modules/three/package.json')).version; rmSync('dist', { recursive: true, force: true }); mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/client/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', outfile: 'dist/app.js', external: cdn ? ['three', 'three/*'] : [], legalComments: 'none' });
const imap = cdn ? `<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@${v}/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@${v}/examples/jsm/"}}</script>` : '';
writeFileSync('dist/index.html', readFileSync('src/client/index.html', 'utf8').replace('<!--APP-->', imap + '<script type="module" src="./app.js"></script>'));
