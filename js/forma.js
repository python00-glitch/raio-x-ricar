// Forma de cada carro: transforma medidas reais (comprimento, largura, altura, entre-eixos)
// e um punhado de pontos de perfil numa "pele" contínua. Tudo que aparece em 3D
// (vidros, portas, faróis, linhas) é desenhado em cima dessa pele.
// Não usa three.js: a mesma conta desenha a miniatura em SVG da lista de modelos.

const mix = (a, b, t) => a + (b - a) * t;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Perfis de base: [valor em 1980, valor em 2015]. x em fração do comprimento, y em fração da altura.
const BASE = {
  h: { ny: [.585, .545], nx: [.012, .035], cx: [.325, .245], cy: [.675, .67], wx: [.445, .42], wy: [.965, .965], pk: [.55, .5], rx: [.8, .87], ry: [.965, .935], gx: [.945, .968], gy: [.7, .705], dx: [.986, .99], dy: [.64, .62], cp: [.075, .06], fo: [.52, .54] },
  s: { ny: [.6, .535], nx: [.01, .035], cx: [.305, .262], cy: [.66, .66], wx: [.405, .415], wy: [.965, .965], pk: [.53, .49], rx: [.665, .7], ry: [.965, .945], gx: [.78, .862], gy: [.705, .745], dx: [.988, .985], dy: [.67, .7], cp: [.06, .055], fo: [.44, .46] },
  w: { ny: [.59, .54], nx: [.012, .035], cx: [.31, .25], cy: [.665, .66], wx: [.42, .41], wy: [.965, .965], pk: [.55, .5], rx: [.9, .925], ry: [.965, .95], gx: [.972, .982], gy: [.68, .69], dx: [.988, .992], dy: [.63, .62], cp: [.03, .035], fo: [.45, .47] },
  c: { ny: [.585, .53], nx: [.01, .035], cx: [.34, .3], cy: [.665, .655], wx: [.45, .46], wy: [.965, .965], pk: [.56, .53], rx: [.67, .72], ry: [.955, .95], gx: [.84, .915], gy: [.7, .7], dx: [.988, .986], dy: [.665, .665], cp: [.075, .06], fo: [.45, .46] },
  u: { ny: [.6, .585], nx: [.012, .03], cx: [.27, .25], cy: [.675, .685], wx: [.375, .4], wy: [.97, .965], pk: [.5, .5], rx: [.93, .895], ry: [.98, .94], gx: [.978, .968], gy: [.665, .7], dx: [.988, .99], dy: [.62, .635], cp: [.03, .05], fo: [.46, .48] },
  m: { ny: [.5, .52], nx: [.02, .035], cx: [.2, .2], cy: [.62, .635], wx: [.375, .385], wy: [.955, .96], pk: [.5, .5], rx: [.9, .92], ry: [.975, .965], gx: [.975, .98], gy: [.62, .65], dx: [.988, .992], dy: [.58, .59], cp: [.03, .03], fo: [.5, .5] },
  v: { ny: [.42, .4], nx: [.02, .03], cx: [.15, .14], cy: [.5, .49], wx: [.27, .265], wy: [.92, .92], pk: [.5, .5], rx: [.965, .97], ry: [.985, .985], gx: [.985, .987], gy: [.5, .5], dx: [.992, .994], dy: [.45, .45], cp: [.02, .02], fo: [.44, .42] },
  p: { ny: [.6, .56], nx: [.01, .03], cx: [.285, .25], cy: [.665, .665], wx: [.38, .365], wy: [.965, .965], pk: [.44, .43], rx: [.515, .505], ry: [.965, .955], gx: [.545, .545], gy: [.66, .68], dx: [.99, .99], dy: [.62, .655], cp: [.02, .025], fo: [.4, .42] },
  d: { ny: [.6, .6], nx: [.01, .025], cx: [.255, .25], cy: [.675, .69], wx: [.345, .36], wy: [.965, .965], pk: [.44, .46], rx: [.6, .6], ry: [.97, .955], gx: [.63, .645], gy: [.66, .69], dx: [.99, .99], dy: [.625, .665], cp: [.02, .028], fo: [.39, .4] },
  j: { ny: [.6, .6], nx: [.02, .02], cx: [.345, .335], cy: [.64, .64], wx: [.395, .4], wy: [.97, .965], pk: [.6, .6], rx: [.94, .945], ry: [.985, .985], gx: [.975, .975], gy: [.6, .61], dx: [.985, .985], dy: [.56, .57], cp: [.03, .03], fo: [.45, .45] },
};
const FUSCA = { topo: [[.03, .4, .03], [.075, .555, .06], [.2, .655, .08], [.335, .675, .02], [.42, .93, .05], [.5, 1, .08], [.62, .98, .09], [.75, .84, .1], [.875, .62, .1], [.965, .4, .05]], ny: .4, nx: .03, cx: .335, cy: .675, wx: .42, wy: .93, pk: .5, rx: .6, ry: .97, gx: .74, gy: .79, dx: .965, dy: .4, cp: .1, fo: .47, corpo: .76, paral: 1, bel: [.67, .67], n: 3.2, tum: .16, rnd: .9 };
const KOMBI = { topo: [[0, .47, .02], [.014, .54, .02], [.052, .93, .035], [.1, .985, .05], [.5, 1, .1], [.93, .985, .05], [.975, .93, .03], [.99, .52, .02]], ny: .47, nx: 0, cx: .018, cy: .56, wx: .05, wy: .92, pk: .5, rx: .955, ry: .97, gx: .985, gy: .62, dx: .99, dy: .52, cp: .03, fo: .47, bel: [.565, .565], n: 5, tum: .1, rnd: .22, porta: .84 };

// Ajustes finos por modelo, com base no perfil lateral de cada carro.
export const PERFIS = {
  golg1: { ny: .6, cx: .335, wx: .455, rx: .775, gx: .93, gy: .7, dy: .655, cp: .1, rnd: .16 },
  golg2: { ny: .545, cx: .275, cy: .655, wx: .435, pk: .54, rx: .82, ry: .945, gx: .957, gy: .7, dy: .62, cp: .085, rnd: .75 },
  golg3: { ny: .55, cx: .28, cy: .655, wx: .435, pk: .54, rx: .825, ry: .945, gx: .957, gy: .7, dy: .62, cp: .085, rnd: .62 },
  golg4: { ny: .555, cx: .28, cy: .655, wx: .432, pk: .54, rx: .83, ry: .945, gx: .958, gy: .7, dy: .62, cp: .085, rnd: .58 },
  golg5: { ny: .56, cx: .245, cy: .66, wx: .42, pk: .5, rx: .85, ry: .942, gx: .962, gy: .705, dy: .62, cp: .07, rnd: .55 },
  golg6: { ny: .565, cx: .245, cy: .66, wx: .42, pk: .5, rx: .85, ry: .942, gx: .962, gy: .705, dy: .62, cp: .07, rnd: .45 },
  voyageg1: { ny: .605, cx: .31, wx: .42, rx: .665, gx: .785, gy: .71, dy: .68, rnd: .14 },
  voyageg5: { ny: .56, cx: .228, cy: .66, wx: .388, rx: .68, gx: .845, gy: .75, dy: .72, rnd: .5 },
  saveirog1: { ny: .58, cx: .3, wx: .41, rx: .54, gx: .565, dy: .635, rnd: .16 },
  saveirog5: { ny: .54, cx: .212, cy: .64, wx: .365, rx: .505, gx: .54, dy: .64, rnd: .5 },
  fusca: FUSCA,
  brasilia: { ny: .56, nx: .02, cx: .265, cy: .655, wx: .395, rx: .79, ry: .955, gx: .952, gy: .67, dy: .6, cp: .06, rnd: .3 },
  kombi1: { ...KOMBI, rnd: .5 }, kombi2: KOMBI,
  polo9n: { ny: .555, cx: .25, cy: .655, wx: .415, rx: .865, ry: .945, gx: .965, gy: .69, rnd: .6 },
  polo6: { ny: .565, cx: .262, cy: .67, wx: .43, rx: .86, ry: .93, gx: .965, gy: .72, rnd: .35 },
  golf4: { ny: .56, cx: .268, cy: .665, wx: .425, rx: .835, ry: .945, gx: .952, gy: .705, dy: .64, cp: .095, rnd: .5 },
  fox: { ny: .54, cx: .205, cy: .64, wx: .385, pk: .52, rx: .9, ry: .95, gx: .975, gy: .68, rnd: .5 },
  up: { ny: .565, cx: .205, cy: .66, wx: .375, pk: .52, rx: .93, ry: .955, gx: .985, gy: .69, rnd: .35 },
  f147: { ny: .575, cx: .29, cy: .66, wx: .405, rx: .84, ry: .96, gx: .952, gy: .68, dy: .61, rnd: .16 },
  uno: { ny: .57, cx: .255, cy: .655, wx: .395, pk: .52, rx: .915, ry: .962, gx: .977, gy: .675, dy: .61, cp: .05, rnd: .1 },
  unofire: { ny: .575, cx: .255, cy: .655, wx: .395, pk: .52, rx: .915, ry: .962, gx: .977, gy: .675, dy: .61, cp: .05, rnd: .14 },
  unonovo: { ny: .555, cx: .212, cy: .655, wx: .38, pk: .5, rx: .915, ry: .955, gx: .98, gy: .68, dy: .6, cp: .05, rnd: .4 },
  paliog1: { ny: .52, cx: .25, cy: .635, wx: .425, pk: .53, rx: .86, ry: .95, gx: .963, gy: .675, dy: .6, cp: .065, rnd: .72 },
  paliog2: { ny: .53, cx: .25, cy: .638, wx: .425, pk: .53, rx: .862, ry: .95, gx: .964, gy: .675, dy: .6, cp: .065, rnd: .6 },
  paliog3: { ny: .54, cx: .255, cy: .64, wx: .425, pk: .53, rx: .862, ry: .95, gx: .965, gy: .675, dy: .6, cp: .065, rnd: .5 },
  palionovo: { ny: .55, cx: .225, cy: .65, wx: .405, pk: .5, rx: .885, ry: .94, gx: .97, gy: .69, dy: .61, rnd: .6 },
  strada: { ny: .52, cx: .215, cy: .625, wx: .365, rx: .5, ry: .955, gx: .54, gy: .63, dy: .61, rnd: .5 },
  stradanova: { ny: .565, cx: .22, cy: .655, wx: .36, rx: .64, ry: .955, gx: .675, gy: .69, dy: .665, rnd: .4 },
  stilo: { ny: .545, cx: .25, cy: .655, wx: .415, rx: .89, ry: .955, gx: .965, gy: .7, dy: .62, cp: .055, rnd: .32 },
  punto: { ny: .53, cx: .24, cy: .655, wx: .42, rx: .845, ry: .925, gx: .965, gy: .7, rnd: .7 },
  mobi: { ny: .565, cx: .2, cy: .665, wx: .37, rx: .915, ry: .945, gx: .98, gy: .7, rnd: .45 },
  argo: { ny: .56, cx: .245, cy: .67, wx: .42, rx: .87, ry: .925, gx: .967, gy: .72, rnd: .45 },
  toro: { ny: .59, cx: .225, cy: .67, wx: .36, rx: .62, ry: .945, gx: .665, gy: .71, dy: .68, rnd: .5 },
  opala: { ny: .575, nx: .006, cx: .365, cy: .655, wx: .455, pk: .56, rx: .68, ry: .955, gx: .795, gy: .7, dy: .655, fo: .41, rnd: .32 },
  chevette: { ny: .585, cx: .335, cy: .66, wx: .435, rx: .66, ry: .96, gx: .775, gy: .7, dy: .66, fo: .4, rnd: .3 },
  monza: { ny: .585, cx: .285, cy: .66, wx: .41, rx: .685, ry: .955, gx: .845, gy: .715, dy: .69, rnd: .26 },
  kadett: { ny: .54, cx: .283, cy: .65, wx: .43, rx: .8, ry: .94, gx: .955, gy: .695, dy: .635, cp: .07, rnd: .4 },
  vectrab: { ny: .515, cx: .262, cy: .645, wx: .42, rx: .68, ry: .945, gx: .855, gy: .735, dy: .7, rnd: .72 },
  corsa94: { ny: .525, cx: .25, cy: .645, wx: .43, rx: .83, ry: .94, gx: .963, gy: .67, dy: .59, cp: .08, rnd: .85 },
  corsased: { ny: .525, cx: .232, cy: .645, wx: .395, rx: .665, ry: .94, gx: .845, gy: .725, dy: .69, rnd: .75 },
  corsa02: { ny: .545, cx: .245, cy: .655, wx: .42, rx: .87, ry: .94, gx: .965, gy: .69, dy: .62, rnd: .5 },
  celta: { ny: .54, cx: .25, cy: .65, wx: .42, rx: .845, ry: .945, gx: .963, gy: .7, dy: .62, cp: .085, rnd: .55 },
  celta2: { ny: .55, cx: .25, cy: .65, wx: .418, rx: .845, ry: .945, gx: .963, gy: .7, dy: .62, cp: .085, rnd: .48 },
  astra: { ny: .54, cx: .258, cy: .655, wx: .425, rx: .835, ry: .935, gx: .958, gy: .705, dy: .64, cp: .075, rnd: .5 },
  montana: { ny: .525, cx: .215, cy: .63, wx: .365, rx: .5, gx: .54, gy: .65, dy: .635, rnd: .55 },
  agile: { ny: .595, cx: .235, cy: .675, wx: .405, rx: .88, ry: .945, gx: .97, gy: .7, rnd: .35 },
  onix: { ny: .565, cx: .24, cy: .67, wx: .415, rx: .87, ry: .93, gx: .967, gy: .71, rnd: .55 },
  onix2: { ny: .56, cx: .25, cy: .665, wx: .425, rx: .865, ry: .92, gx: .967, gy: .715, rnd: .45 },
  s10: { ny: .585, cx: .262, cy: .665, wx: .36, rx: .6, gx: .628, dy: .63, rnd: .5 },
  d20: { ny: .635, nx: .006, cx: .305, cy: .69, wx: .38, rx: .5, gx: .52, dy: .64, rnd: .16 },
  corcel2: { ny: .58, cx: .335, cy: .655, wx: .435, rx: .64, ry: .955, gx: .825, gy: .7, dy: .67, rnd: .22 },
  maverick: { ny: .575, cx: .375, cy: .66, wx: .47, rx: .64, ry: .95, gx: .87, gy: .71, dy: .67, fo: .43, rnd: .4 },
  escort: { ny: .57, cx: .29, cy: .655, wx: .42, rx: .79, ry: .95, gx: .925, gy: .71, dy: .665, cp: .07, rnd: .2 },
  fiesta96: { ny: .535, cx: .25, cy: .65, wx: .42, rx: .835, ry: .945, gx: .963, gy: .69, dy: .62, rnd: .7 },
  fiesta03: { ny: .56, cx: .25, cy: .66, wx: .415, rx: .875, ry: .945, gx: .967, gy: .69, rnd: .42 },
  ka97: { ny: .52, cx: .235, cy: .64, wx: .42, pk: .52, rx: .78, ry: .935, gx: .963, gy: .655, dy: .57, cp: .08, rnd: .95 },
  ka08: { ny: .55, cx: .235, cy: .65, wx: .405, rx: .85, ry: .935, gx: .965, gy: .68, dy: .6, rnd: .5 },
  ka15: { ny: .56, cx: .23, cy: .66, wx: .405, rx: .875, ry: .94, gx: .972, gy: .69, rnd: .5 },
  eco03: { ny: .585, cx: .235, cy: .67, wx: .375, rx: .9, ry: .965, gx: .955, gy: .68, dx: .968, dy: .62, estepe: 1, rnd: .35 },
  focus: { ny: .53, cx: .25, cy: .65, wx: .42, rx: .86, ry: .935, gx: .965, gy: .67, rnd: .5 },
  ranger: { ny: .58, cx: .268, cy: .665, wx: .36, rx: .605, gx: .63, dy: .625, rnd: .35 },
  civic8: { ny: .505, cx: .215, cy: .64, wx: .43, pk: .52, rx: .71, ry: .94, gx: .88, gy: .745, dy: .725, rnd: .55 },
  fit: { ny: .51, cx: .175, cy: .63, wx: .39, pk: .52, rx: .9, ry: .95, gx: .975, gy: .675, rnd: .45 },
  bandeirante: { ny: .6, cx: .36, cy: .64, wx: .405, rnd: .16 },
  corolla03: { ny: .53, cx: .262, cy: .655, wx: .42, rx: .685, ry: .95, gx: .85, gy: .74, dy: .705, rnd: .6 },
  corolla08: { ny: .53, cx: .255, cy: .655, wx: .42, rx: .685, ry: .95, gx: .855, gy: .745, dy: .71, rnd: .5 },
  etios: { ny: .56, cx: .228, cy: .66, wx: .4, rx: .88, ry: .945, gx: .968, gy: .69, rnd: .45 },
  hilux: { ny: .59, cx: .245, cy: .67, wx: .355, rx: .595, gx: .635, dy: .64, rnd: .5 },
  hb20: { ny: .55, cx: .245, cy: .66, wx: .42, rx: .855, ry: .925, gx: .966, gy: .715, rnd: .6 },
  tucson: { ny: .575, cx: .25, cy: .665, wx: .39, rx: .885, ry: .95, gx: .968, gy: .675, rnd: .5 },
  clio: { ny: .535, cx: .245, cy: .65, wx: .42, rx: .845, ry: .945, gx: .96, gy: .69, dy: .61, rnd: .7 },
  logan: { ny: .555, cx: .238, cy: .655, wx: .39, rx: .69, ry: .955, gx: .82, gy: .74, dy: .71, rnd: .3 },
  sandero: { ny: .56, cx: .238, cy: .66, wx: .4, rx: .88, ry: .945, gx: .967, gy: .695, rnd: .45 },
  duster: { ny: .605, cx: .235, cy: .675, wx: .38, rx: .89, ry: .955, gx: .968, gy: .685, rnd: .4 },
  kwid: { ny: .6, cx: .22, cy: .68, wx: .385, rx: .885, ry: .94, gx: .972, gy: .7, rnd: .4 },
  p206: { ny: .52, cx: .228, cy: .635, wx: .415, rx: .845, ry: .94, gx: .963, gy: .68, dy: .6, rnd: .78 },
  picasso: { ny: .48, cx: .16, cy: .6, wx: .385, pk: .52, rx: .82, ry: .95, gx: .965, gy: .66, dy: .57, rnd: .9 },
  c3: { ny: .54, cx: .2, cy: .64, wx: .4, pk: .53, rx: .82, ry: .93, gx: .967, gy: .66, dy: .58, rnd: .95 },
  march: { ny: .55, cx: .215, cy: .65, wx: .395, pk: .52, rx: .855, ry: .935, gx: .968, gy: .675, rnd: .75 },
  renegade: { ny: .625, cx: .255, cy: .69, wx: .375, wy: .97, rx: .925, ry: .965, gx: .977, gy: .7, dy: .64, rnd: .28 },
  compass: { ny: .6, cx: .262, cy: .69, wx: .41, rx: .885, ry: .935, gx: .965, gy: .715, rnd: .45 },
  triton: { ny: .575, cx: .24, cy: .665, wx: .36, rx: .6, ry: .95, gx: .645, gy: .68, dy: .635, rnd: .7 },
  classea: { ny: .52, cx: .17, cy: .635, wx: .365, rx: .87, ry: .95, gx: .968, gy: .67, rnd: .6 },
  mini: { ny: .595, cx: .275, cy: .675, wx: .37, rx: .89, ry: .955, gx: .96, gy: .69, dy: .63, cp: .04, rnd: .45 },
};

export const A_AR = /Fusca\|Clássico|Brasília|Variant|TL\||Karmann|SP2|Kombi\|(Corujinha|Clipper)|Gurgel|X-12|BR-800/;
export const motorTraseiro = v => A_AR.test(`${v.n}|${v.g}`) || (v.n === 'Kombi') || /911/.test(v.n);
export const aAr = v => A_AR.test(`${v.n}|${v.g}`) && !/BR-800/.test(v.n);
export const eletrico = v => /elétrico/i.test(v.g) || /^(Bolt|Leaf|Dolphin|Seal|Yuan|Ora|E-JS|EX30|500e|Megane E)/.test(v.n);

// polilinha com cantos arredondados (raio em fração do comprimento)
function arredondar(p, asp) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const [x, y, r = 0] = p[i];
    if (!i || i === p.length - 1 || r <= 0) { out.push([x, y]); continue; }
    const a = p[i - 1], b = p[i + 1];
    const la = Math.hypot(x - a[0], (y - a[1]) * asp), lb = Math.hypot(b[0] - x, (b[1] - y) * asp);
    const ta = Math.min(.48, r / la), tb = Math.min(.48, r / lb);
    const A = [mix(x, a[0], ta), mix(y, a[1], ta)], B = [mix(x, b[0], tb), mix(y, b[1], tb)];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, u = 1 - t;
      out.push([u * u * A[0] + 2 * u * t * x + t * t * B[0], u * u * A[1] + 2 * u * t * y + t * t * B[1]]);
    }
  }
  for (let i = 1; i < out.length; i++) if (out[i][0] <= out[i - 1][0]) out[i][0] = out[i - 1][0] + 1e-4;
  return out;
}
const inter = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  let a = 0, b = pts.length - 1;
  if (x >= pts[b][0]) return pts[b][1];
  while (b - a > 1) { const m = (a + b) >> 1; pts[m][0] <= x ? a = m : b = m; }
  const [x0, y0] = pts[a], [x1, y1] = pts[b];
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
};

export function forma(v) {
  const [Lm, Wm, Hm, Em] = v.d.map(k => k / 1000);
  const t = lim((v.de - 1980) / 35), b = BASE[v.c] || (v.c === 'b' ? FUSCA : v.c === 'k' ? KOMBI : BASE.h);
  const P = {};
  for (const k in b) P[k] = Array.isArray(b[k]) && b[k].length === 2 && typeof b[k][0] === 'number' && k !== 'bel' ? mix(b[k][0], b[k][1], t) : b[k];
  const era = v.de;
  P.rnd ??= era < 1987 ? .16 : era < 1994 ? .3 : era < 2003 ? .7 : era < 2012 ? .55 : .45;
  if (v.c === 'j') P.rnd = Math.min(P.rnd, .22);
  Object.assign(P, PERFIS[v.x] || {}, v.cara?.p || {});
  if (v.cara?.p) P.pk = mix(P.wx, P.rx, .42);
  P.n ??= mix(6.5, 4.2, P.rnd);
  P.tum ??= ({ v: .09, u: .17, j: .06, m: .15 })[v.c] ?? mix(.17, .21, P.rnd);
  P.corpo ??= v.c === 'j' && era < 1995 ? .82 : 1;
  P.paral ??= v.c === 'j' ? 1 : 0;
  if (P.rnd < .35 && !P.topo) { P.wy = Math.max(P.wy, .978); P.ry = Math.max(P.ry, .972); }
  const R = mix(.012, .07, P.rnd), asp = Hm / Lm;
  // furgões pequenos: frente de carro e baú alto atrás
  if (/^Fiorino/.test(v.n) && v.c === 'v') {
    P.topo = [[P.nx, .43, .01], [.215, .5, .02], [.335, .735, .03], [.4, .76, .02], [.425, .97, .03], [.6, 1, .05], [.965, .985, .02], [.985, .5, .01], [.99, .46, .01]];
    Object.assign(P, { ny: .43, cx: .215, cy: .5, wx: .335, wy: .735, rx: .965, gx: .985, gy: .5, dy: .46, teto: .76 });
  }
  const topo = P.topo || [
    [P.nx, P.ny, 0], [mix(P.nx, P.cx, .45), mix(P.ny, P.cy, .58), .12], [P.cx, P.cy, R * .5], [P.wx, P.wy, R * 1.1], [P.pk, 1, .14], [P.rx, P.ry, R * .9],
    ...(v.c === 'p' || v.c === 'd' ? [[P.gx, P.dy + .012, .004], [P.gx + .004, P.dy, .003]] : [[P.gx, P.gy, R * .7]]), [P.dx, P.dy, R * .35]];
  const curva = arredondar(topo, asp);
  const yt = u => inter(curva, u);                       // topo da carroceria (fração)
  const cacamba = v.c === 'p' || v.c === 'd';
  const bel = P.bel || [P.cy - .012, cacamba ? P.dy + .005 : Math.max(P.gy - .005, P.cy + .012)];
  const cintura = u => mix(bel[0], bel[1], lim((u - P.cx) / Math.max(.05, (cacamba ? P.gx : P.rx) - P.cx)));
  const cap = mix(.03, .06, P.rnd);
  const ys = u => {                                       // altura do ombro (onde a lateral vira para dentro)
    const a = yt(u) - cap * (u < P.cx ? lim(.5 + u * 3) : 1), c = cintura(u), k = .012;
    return -k * Math.log(Math.exp(-a / k) + Math.exp(-c / k));
  };
  const yb = v.c === 'u' || v.c === 'd' || v.c === 'j' ? .185 : v.c === 'v' || v.c === 'k' ? .13 : .135;
  // planta: cantos arredondados na frente e atrás
  const rf = mix(.045, .17, P.rnd), rt = mix(.035, .12, P.rnd) * (v.c === 'w' || cacamba || v.c === 'v' ? .7 : 1), pf = mix(2.6, 2.35, P.rnd);
  const planta = u => {
    let f = 1;
    if (u < rf) f = Math.pow(Math.max(0, 1 - Math.pow(1 - u / rf, pf)), 1 / pf);
    if (u > 1 - rt) f = Math.pow(Math.max(0, 1 - Math.pow(1 - (1 - u) / rt, pf)), 1 / pf);
    const af = 1 - mix(.03, .075, P.rnd) * Math.pow(lim((.36 - u) / .36), 1.6) - mix(.025, .07, P.rnd) * Math.pow(lim((u - .66) / .34), 1.6);
    return f * af;
  };
  const meia = Wm / 2 * P.corpo;
  // nariz e traseira vistos de lado: recuo em x (fração) conforme a altura
  const pc = mix(.018, .012, t);                          // quanto o para-choque avança
  const nariz = P.paral && v.c === 'b' ? [[.1, .05], [.3, .03], [.42, .045]] :
    [[yb, .022], [yb + .05, .004], [.24, 0], [.33, .001], [.375, era < 1990 ? pc : .006], [P.ny - .02, P.nx * .8], [P.ny + .1, P.nx * 1.5]];
  const cauda = [[yb, .02], [yb + .05, .004], [.25, 0], [.36, .001], [.4, era < 1990 ? .012 : .005], [P.dy, 1 - P.dx], [P.dy + .15, (1 - P.dx) * 1.6]];
  const xn = y => inter(nariz, y), xt = y => 1 - inter(cauda, y);
  const X = (u, y) => xn(y) + u * (xt(y) - xn(y));
  const U = (x, y) => (x - xn(y)) / (xt(y) - xn(y));
  // meia-largura na posição u e altura y (metros)
  const W = (u, y) => {
    const p = planta(lim(u)), s = ys(u), top = yt(u);
    if (y >= top) return 0;
    if (y <= s) {
      const q = (s - y) / (s - yb);
      const barriga = 1 - .035 * Math.pow(Math.abs(q - .38) / .62, 2) - .05 * Math.pow(lim((q - .7) / .3), 2);
      return meia * p * barriga;
    }
    const q = (y - s) / (top - s), n = u < P.cx ? mix(P.n, 3, .5) : P.n;
    return meia * p * (1 - .035 * .376) * Math.pow(Math.max(0, 1 - Math.pow(q, n)), 1 / n) * (1 - P.tum * lim((y - s) / (1 - bel[0])));
  };
  const Y = (u, z) => {                                   // altura do topo na posição u, z (metros)
    z = Math.abs(z);
    let a = ys(u), b = yt(u);
    if (W(u, a) <= z) return a;
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; W(u, m) > z ? a = m : b = m; }
    return a;
  };
  const face = (y, z, tras) => {                          // u da frente (ou traseira) na altura y e lateral z
    z = Math.abs(z);
    let a = 0, b = tras ? .3 : .34;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; W(tras ? 1 - m : m, y) < z ? a = m : b = m; }
    return tras ? 1 - b : b;
  };
  // rodas
  const grande = { u: .345, d: .375, p: .33, v: .34, j: .37, k: .325, b: .32 }[v.c] ?? .295;
  let rr = grande + (era > 2010 ? .018 : era > 1998 ? .008 : 0) + (v.c === 'u' ? (Hm - 1.65) * .12 : 0);
  if (v.c === 'p' && Lm < 4.6) rr = .295 + (era > 2008 ? .012 : 0);
  if (v.c === 'v' && Hm < 2) rr = .29;
  const xf = P.fo * (Lm - Em) / Lm, xr = xf + Em / Lm;
  // vidros laterais: a mesma curva do teto, recuada pelas colunas
  const ap = .03 + .012 * P.rnd, trilho = v.c === 'v' || v.c === 'k' ? .05 : mix(.038, .048, P.rnd);
  const vidroTopo = u => {
    const lt = P.teto ? Math.min(P.teto, yt(u)) : yt(u);
    return Math.min(yt(u - ap), yt(u + P.cp), lt) - trilho;
  };
  const vidroBase = u => cintura(u) + .01;
  let vi = P.cx, vf = 1;
  const alt = u => vidroTopo(u) - vidroBase(u);
  while (vi < .6 && alt(vi) < .012) vi += .002;
  while (vf > vi && alt(vf) < .012) vf -= .002;
  // portas
  const rarco = rr * 1.17 / Lm;
  const avancada = v.c === 'k' || P.av;                           // cabine em cima da roda
  if (avancada) vi = Math.max(vi, .062);
  const d0 = avancada ? .055 : Math.max(P.cx - .012, xf + rarco + .008, vi - .03);
  const longa = v.p <= 2 || (v.c === 'c') ? 1.2 : v.p === 3 ? .95 : lim(Em * .395, .9, 1.12);
  let d1 = d0 + (P.porta || longa) / Lm;
  if (avancada) d1 = P.av ? P.gx - .022 : .262;
  const fimCabine = cacamba ? P.gx - .012 : xr + .015;
  if (cacamba && v.p <= 2) d1 = Math.min(d1, P.gx - .02);
  const quatro = v.p >= 4;
  let d2 = quatro ? Math.min(d1 + lim(Em * .335, .78, .98) / Lm, fimCabine) : v.p === 3 ? d1 + 1.05 / Lm : d1;
  if (v.p === 3 && !/Kombi|Eurovan/.test(v.n)) vf = Math.min(vf, d1 - .01);
  if (/^Fiorino/.test(v.n)) vf = Math.min(vf, d1 - .01);
  return { v, L: Lm, A: Hm, La: Wm, E: Em, P, era, yt, ys, yb, cintura, W, X, U, Y, face, xf, xr, rr, rarco, vidroTopo, vidroBase, vi, vf, d0, d1, d2, quatro, cacamba, curva, bel, meia, xn, xt };
}

// miniatura lateral em SVG, na mesma escala entre os carros
export function silhueta(v, larg = 132) {
  const f = forma(v), teto = Math.max(2.12, f.A + .06), esc = larg / Math.max(5.4, f.L + .1, teto * 2.35), px = x => (x * f.L * esc).toFixed(1), py = y => ((teto - y * f.A) * esc).toFixed(1);
  const c = f.curva, cima = [];
  for (let i = 0; i <= 90; i++) { const u = mix(f.P.nx, f.P.dx, i / 90); cima.push(`${px(u)} ${py(f.yt(u))}`); }
  const yb = f.yb, arco = (x) => `L${px(x + f.rarco)} ${py(yb)}A${(f.rarco * f.L * esc).toFixed(1)} ${(f.rarco * f.L * esc).toFixed(1)} 0 0 0 ${px(x - f.rarco)} ${py(yb)}`;
  const corpo = `M${px(.02)} ${py(yb)}L${px(.002)} ${py(.24)}L${px(.004)} ${py(.36)}L${cima.join('L')}L${px(.998)} ${py(.38)}L${px(.985)} ${py(yb)}${arco(f.xr)}${arco(f.xf)}Z`;
  const vid = [];
  const faixas = [[f.vi, f.d1 - .012], [f.d1 + .012, f.quatro ? f.d2 - .01 : f.vf], ...(f.quatro ? [[f.d2 + .008, f.vf]] : [])];
  for (const [a, b] of faixas) {
    const fim = Math.min(b, f.vf);
    if (fim - a < .025) continue;
    const t = [], n = 14;
    for (let i = 0; i <= n; i++) { const u = mix(a, fim, i / n); t.push(`${px(u)} ${py(Math.max(f.vidroTopo(u), f.vidroBase(u)))}`); }
    vid.push(`M${t.join('L')}L${px(fim)} ${py(f.vidroBase(fim))}L${px(a)} ${py(f.vidroBase(a))}Z`);
  }
  const roda = x => `<circle cx="${px(x)}" cy="${py(f.rr / f.A)}" r="${(f.rr * esc).toFixed(1)}"/>`;
  const alt = ((teto + .06) * esc).toFixed(0);
  return `<svg class="mini" viewBox="0 0 ${larg} ${alt}" width="${larg}" height="${alt}" aria-hidden="true"><path class="mini-corpo" d="${corpo}"/><path class="mini-vidro" d="${vid.join('')}"/><g class="mini-roda">${roda(f.xf)}${roda(f.xr)}</g></svg>`;
}
export { mix, lim };
