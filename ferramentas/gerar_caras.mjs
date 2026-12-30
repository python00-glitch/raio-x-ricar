// caras.txt -> data/caras.json: frente, traseira e malha de partida de cada carro sem modelo 3D pronto.
// uso: node ferramentas/gerar_caras.mjs
import fs from 'node:fs';
import { forma } from '../js/forma.js';
const lê = n => JSON.parse(fs.readFileSync(new URL('../data/' + n, import.meta.url), 'utf8'));
const { veiculos } = lê('veiculos.json'), modelos = lê('modelos.json'), marcos = lê('bases.json'), V = new Map(veiculos.map(v => [v.id, v]));
const cab = id => { const b = fs.readFileSync(new URL(`../modelos/${id}.bin`, import.meta.url)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString('utf8').replace(/\0+$/, '')); };
const L = {}, erros = [];
for (const l of fs.readFileSync(new URL('./caras.txt', import.meta.url), 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const c = l.split('|'); if (c.length !== 6) erros.push(`${c[0]}: ${c.length} campos`); L[+c[0]] = c; }
const campo = (id, k, n = 0) => { const t = L[id]?.[k]?.trim(); if (t === undefined) { erros.push(`${id}: referência sem ficha`); return ''; } if (t[0] === '=') { if (n > 5) { erros.push(id + ': volta'); return ''; } return campo(+t.slice(1), k, n + 1); } return t; };
const formas = (id, t) => t.split(',').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(/\s+/), seta = p[p.length - 1][0] === '+' ? +p.pop() : 0, n = p.slice(1).map(Number); if (!'qar'.includes(p[0]) || p[0].length > 1 || n.length !== (p[0] === 'r' ? 3 : 6) || n.some(isNaN)) erros.push(`${id}: forma "${s}"`); return [p[0], ...n, ...(seta ? [seta] : [])]; });
const grades = (id, t) => t.split(',').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(/\s+/), n = p.slice(1).map(Number); if (!/^[hvmsk]\d*$/.test(p[0]) || n.length !== 3 || n.some(isNaN) || n[2] <= n[1]) erros.push(`${id}: grade "${s}"`); return [p[0][0], +p[0].slice(1) || 0, ...n]; });

// ---- malha de partida: a mais parecida de perfil, com o mesmo número de portas
const PARECE = { h: 'hbm', s: 's', w: 'wu', c: 'ch', u: 'u', m: 'mu', v: 'v', p: 'p', d: 'd', j: 'ju', k: 'k', b: 'b' };
const FORA = new Set([66, 187, 416, 21, 28, 29, 30, 217, 363, 364, 477, 331, 164, 485, 469]), CARO = { 120: .5, 80: .05, 370: .25, 275: .15, 49: .1, 374: .45, 419: .1, 294: .1, 334: .1, 62: 0 };
const B = Object.keys(marcos).map(Number).filter(id => !FORA.has(id)).map(id => { const c = cab(id), v = V.get(id); return { id, v, m: marcos[id], p: c.d.length >= 3 ? 4 : 2, r: c.r }; });
const topoB = (t, u) => { const q = Math.min(.9999, Math.max(0, u)) * (t.length - 1), i = q | 0; return t[i] + (t[i + 1] - t[i]) * (q - i); };
function escolhe(v) {
  const f = forma(v), P = f.P, quer = PARECE[v.c] || 'h', portas = v.p >= 4 ? 4 : 2; let melhor = null; const lista = [];
  for (const b of B) {
    let c = b.v.c === 'k' ? 'v' : b.v.c, k = quer.indexOf(c); if (k < 0) continue; let e = k * .35 + (CARO[b.id] || 0);
    const m = b.m; for (const [a, w] of [['cx', 2], ['wx', 2], ['rx', 2.5], ['gx', 2.5]]) e += Math.abs(m[a] - Math.min(P[a], .985)) * w;
    let s = 0; for (let i = 1; i < 20; i++) s += Math.abs(topoB(m.t, i / 20) - f.yt(i / 20)); e += s / 19 * 3;
    const lb = b.v.d[0] / 1000; e += (Math.abs(b.r[0] / lb + .5 - f.xf) + Math.abs(b.r[1] / lb + .5 - f.xr)) * 1.5 + Math.abs(b.v.d[2] / b.v.d[0] - v.d[2] / v.d[0]) * 2;
    if (v.c !== 'v' && v.c !== 'k' && b.p !== portas) e += b.p > portas ? .22 : .5;
    e += Math.min(1, Math.abs((b.v.de + b.v.ate) / 2 - (v.de + v.ate) / 2) / 30) * .35 - (b.v.m === v.m ? .06 : 0);
    lista.push([e, b.id]);
  }
  lista.sort((a, b) => a[0] - b[0]); return lista;
}
const sai = {}, uso = {};
for (const id of Object.keys(L).map(Number)) {
  const v = V.get(id); if (!v) { erros.push(id + ': não existe'); continue; }
  const perfil = L[id][1].trim(), c = {}; let base = null;
  for (const t of perfil.split(';').map(s => s.trim()).filter(Boolean)) { if (t.startsWith('b=')) base = +t.slice(2); else if (/^[a-z]+=/.test(t) && !t.startsWith('topo=')) { for (const q of t.split(' ')) { const [k, n] = q.split('='); (c.p ??= {})[k] = +n / 100; } } else if (t.startsWith('topo=')) { const n = t.slice(5).split(/[ ,]+/).map(Number); (c.p ??= {}).topo = Array.from({ length: n.length / 3 }, (_, i) => [n[i * 3] / 100, n[i * 3 + 1] / 100, n[i * 3 + 2] / 100]); } else { const n = t.split(',').map(Number); if (n.length !== 4 || n.some(isNaN)) { erros.push(`${id}: perfil "${t}"`); continue; } c.p = { ...c.p, cx: n[0] / 100, wx: n[1] / 100, rx: n[2] / 100, gx: n[3] / 100 }; } }
  c.f = formas(id, campo(id, 2)); c.g = grades(id, campo(id, 3)); c.t = formas(id, campo(id, 4)); const e = L[id][5].trim(); if (e) c.e = e;
  v.cara = c; const l = base ? [[0, base]] : escolhe(v); if (l[0]) { c.b = l[0][1]; if (!c.b) delete c.b; (uso[c.b || 0] ??= []).push(id); } else if (base === null) erros.push(`${id} ${v.n}: sem malha de partida`);
  if (process.argv[2] === 'v') console.log(id, v.n, v.g, '->', l.slice(0, 3).map(([e, i]) => `${i} ${V.get(i).n} ${e.toFixed(2)}`).join(' | '));
  sai[id] = c;
}
for (const v of veiculos) if (!sai[v.id] && !modelos[v.id]) erros.push(`${v.id} ${v.n}: sem ficha`);
fs.writeFileSync(new URL('../data/caras.json', import.meta.url), JSON.stringify(sai));
console.log(Object.keys(sai).length, 'carros;', (JSON.stringify(sai).length / 1024).toFixed(0), 'KB; malhas:', Object.entries(uso).sort((a, b) => b[1].length - a[1].length).map(([k, l]) => `${k} ${+k ? V.get(+k).n : 'sem malha'}:${l.length}`).join(', ')); if (erros.length) console.log('ERROS\n' + erros.join('\n'));
