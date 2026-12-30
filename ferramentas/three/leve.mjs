// Gera vendor/three.js só com as partes do three.js que o app usa (de 2,1 MB para 0,6 MB).
// Rode de novo se algum arquivo de js/ passar a usar um nome novo de "T.":  npm i esbuild && node ferramentas/three/leve.mjs
import fs from 'node:fs'; import { buildSync } from 'esbuild'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const aqui = path.dirname(fileURLToPath(import.meta.url)), app = path.join(aqui, '../..');
const ler = d => fs.readdirSync(d).filter(f => /\.(js|html)$/.test(f)).map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n');
const nomes = [...new Set((ler(path.join(app, 'js')) + ler(path.join(app, 'ferramentas/teste'))).match(/\bT\.[A-Za-z_0-9]+/g).map(x => x.slice(2)))].sort();
buildSync({ stdin: { contents: `export { ${nomes.join(', ')} } from './three.module.js';`, resolveDir: aqui }, bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'none',
  banner: { js: '/*! three.js 0.188.0, (c) 2010-2026 Three.js Authors, licença MIT (vendor/three-LICENSE.txt). Só as partes que o app usa. */' }, outfile: path.join(app, 'vendor/three.js') });
console.log(nomes.length, 'nomes,', fs.statSync(path.join(app, 'vendor/three.js')).size, 'bytes');
