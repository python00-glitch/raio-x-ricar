// Junta os desenhos de formas.js com materiais de verdade (plástico, aço, cromo, vidro, borracha...).
import { T, juntar } from './carro3d.js';
import { F } from './formas.js';

const VERT = `varying vec3 vN, vV, vL; void main(){ vL = position; vec4 m = modelViewMatrix * vec4(position, 1.); vV = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }`;
// luz de estúdio calculada na hora: duas caixas de luz, piso azul e contorno claro
const FRAG = `precision highp float; varying vec3 vN, vV, vL; uniform vec3 cor; uniform float metal, rug, alfa, acesa, trama, apaga;
vec3 sala(vec3 r, float g){
  float e = mix(.05, .5, g);
  vec3 c = mix(vec3(.12, .17, .3), vec3(.5, .57, .68), smoothstep(-.5 - e, .7 + e, r.y));
  c += vec3(1., .99, .96) * smoothstep(.62 - e, .74 + e, dot(r, normalize(vec3(-.45, .75, .5)))) * mix(1.25, .7, g);
  c += vec3(.8, .89, 1.) * smoothstep(.72 - e, .84 + e, dot(r, normalize(vec3(.85, .25, .35)))) * mix(.8, .4, g);
  c *= mix(mix(.42, 1., smoothstep(0., .1, abs(r.y + .06))), 1., g);
  return c;
}
void main(){
  vec3 N = normalize(vN), V = normalize(vV); float nv = dot(N, V); if (nv < 0.) { N = -N; nv = -nv; }
  vec3 k = cor;
  if (trama > .5 && trama < 1.5) { vec3 q = vL * 900.; float t = sin(q.x + q.z) * sin(q.y + q.z * .7); float f = 1. - smoothstep(.6, 2.2, fwidth(q.x) + fwidth(q.y) + fwidth(q.z)); k *= 1. + t * .22 * f; }
  float d1 = max(0., dot(N, normalize(vec3(-.45, .75, .5)))), d2 = max(0., dot(N, normalize(vec3(.85, .25, .35))));
  vec3 dif = k * (vec3(.3, .36, .48) + N.y * .1 + vec3(1., .98, .94) * d1 * .85 + vec3(.55, .72, 1.) * d2 * .3);
  float fr = pow(1. - nv, 4.);
  vec3 esp = sala(reflect(-V, N), rug);
  vec3 F0 = mix(vec3(.05), k, metal);
  vec3 c = dif * (1. - metal * .82) + esp * mix(F0, vec3(1.), fr * (1. - rug * .75)) * mix(1., 1.05, metal);
  c += vec3(.3, .52, .95) * pow(1. - nv, 2.6) * .42 * (1. - metal * .7);
  c = mix(c, k * (1.05 + .3 * nv), acesa);
  float a = alfa < 1. ? min(1., alfa + fr * .7 + dot(esp, vec3(.12)) * step(rug, .3)) : 1.;
  gl_FragColor = vec4(mix(c, vec3(.2, .42, .85), apaga * .55), a * mix(1., .13, apaga));
}`;
//            cor       metal rug alfa  extras
const MAT = {
  plast: [0x23272f, 0, .5], escuro: [0x14171d, 0, .32], borr: [0x17181b, 0, .85], atrito: [0x3a332e, .1, .95, 1, { trama: 1 }], metal: [0xaab2bd, 1, .38], alu: [0xc3cad3, .85, .6], cromo: [0xeef3f8, 1, .02], prata: [0xc9d0d9, .7, .3],
  cobre: [0xd08a4c, 1, .3], ceram: [0xeef0ee, 0, .25], cinza: [0xa7adb5, 0, .55], papel: [0xf0e4c4, 0, .9], tec: [0x3b414c, 0, .95, 1, { trama: 1 }], couro: [0x25262b, 0, .55, 1, { trama: 1 }], pint: [0x1a66d8, .25, .08],
  verm: [0xd8202c, 0, .2], amb: [0xff8a12, 0, .12, .88], amar: [0xffcb1f, 0, .4], azul: [0x2470d8, 0, .35], verde: [0x1d8a55, 0, .4], rosa: [0xf0538e, 0, .15, .8], luz: [0xfff6dc, 0, .3, 1, { acesa: .85 }], tela: [0x2f8dff, 0, .2, 1, { acesa: .6 }], linha: [0xdfeeff, 0, .5],
  vidro: [0xbfe0ff, 0, .04, .2], fume: [0x141a26, 0, .06, .72], fume2: [0xe8433a, 0, .1, .7], leite: [0xe9eef2, 0, .35, .55], espelho: [0xdfeaf5, 1, 0],
};
export function matsPeca(apaga = 0) {
  return Object.fromEntries(Object.entries(MAT).map(([k, [cor, metal, rug, alfa = 1, x = {}]]) => {
    const c = new T.Color().setHex(cor, T.LinearSRGBColorSpace), some = alfa < 1 || apaga;
    return [k, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, transparent: !!some, depthWrite: !some, uniforms: { cor: { value: new T.Vector3(c.r, c.g, c.b) }, metal: { value: metal }, rug: { value: rug }, alfa: { value: alfa }, acesa: { value: x.acesa || 0 }, trama: { value: x.trama || 0 }, apaga: { value: apaga } } })];
  }));
}
export const FORMAS = Object.keys(F);
const EIXO = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, guarda = new Map();

// forma -> componentes separados, com caixas fechada e aberta
export function geometria(f) {
  if (guarda.has(f)) return guarda.get(f);
  let def; try { const d = F[f] || F.suporte; def = [d[0], d[1]()]; } catch (e) { console.error('forma', f, e); def = [F.suporte[0], F.suporte[1]()]; }
  const [eixo, lista] = def, u = EIXO[eixo], total = new T.Box3(), aberta = new T.Box3(), t = new T.Box3(), v = new T.Vector3();
  const comps = lista.map(([n, d, ...partes]) => {
    const caixa = new T.Box3(); for (const p of partes) { p[1].computeBoundingBox(); caixa.union(p[1].boundingBox); }
    total.union(caixa); return { n: n.trim(), d: typeof d === 'number' ? u.map(k => k * d) : d, partes: partes.filter(p => p[1].attributes.position.count), caixa };
  });
  const c = total.getCenter(new T.Vector3()), s = total.getSize(new T.Vector3());
  for (const k of comps) { for (const [, g] of k.partes) g.translate(-c.x, -c.y, -c.z); k.caixa.translate(v.copy(c).negate()); k.meio = k.caixa.getCenter(new T.Vector3()); aberta.union(t.copy(k.caixa).translate(v.set(...k.d))); }
  total.translate(v.copy(c).negate());
  const r = { eixo, comps, tam: Math.max(s.x, s.y, s.z), dim: s, fechada: total, aberta }; guarda.set(f, r); return r;
}
// peça montada: uma malha por material
const inteiras = new Map();
export function peca3d(f, mats) {
  const geo = geometria(f), g = new T.Group();
  if (!inteiras.has(f)) { const por = {}; for (const c of geo.comps) for (const [m, q] of c.partes) (por[m] ??= []).push(q); inteiras.set(f, Object.entries(por).map(([m, l]) => [m, l.length > 1 ? juntar(l) : l[0]])); }
  for (const [m, q] of inteiras.get(f)) { const k = new T.Mesh(q, mats[m]); k.renderOrder = mats[m].transparent ? 8 : 7; g.add(k); }
  g.userData.tam = geo.tam; return g;
}
// peça separada nos componentes, cada um num grupo que se afasta
export function peca3dAberta(f, mats) {
  const geo = geometria(f), g = new T.Group();
  const partes = geo.comps.map((c, i) => { const k = new T.Group(); k.userData.i = i; for (const [m, q] of c.partes) { const o = new T.Mesh(q, mats[m]); o.userData = { m, i }; o.renderOrder = mats[m].transparent ? 8 : 7; k.add(o); } g.add(k); return k; });
  return { g, partes, geo };
}
