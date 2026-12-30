// Monta o carro holográfico em cima da pele calculada em forma.js
import { desenharCara } from './cara.js';
import { montarReal, lateral } from './reais.js';
import { derivar } from './derivar.js';
import * as T from '../vendor/three.js';
import { forma, mix, lim, motorTraseiro, aAr, eletrico } from './forma.js';

export const CORES = { fundo: 0x020b4a, corpo: 0x2f7fd6, escuro: 0x06206e, borda: 0xa9dcff, linha: 0xbfe6ff, vidro: 0x0a2a80, foco: 0xffd21f, luz: 0xffffff, freio: 0xff4b5c, seta: 0xffa62b };

const VERT = `
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vL;
void main(){ vL = position; vec4 w = modelMatrix * vec4(position,1.); vP = w.xyz;
  vec4 mv = viewMatrix * w; vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`;
const FRAG = `
precision highp float;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vL;
uniform vec3 cor, escuro, borda; uniform float alfa, raiox, tempo, revela, brilho, furos, meioL;
uniform vec4 arcos; uniform vec4 cacamba; uniform float vidro, grade, fraco;
void main(){
  if (furos > .5) {
    if (abs(vL.z) > arcos.w && vL.y < arcos.z * 2.35) {
      if (distance(vL.xy, vec2(arcos.x, arcos.z)) < arcos.z * 1.17 || distance(vL.xy, vec2(arcos.y, arcos.z)) < arcos.z * 1.17) discard;
    }
    if (cacamba.w > 0. && vL.x > cacamba.x && vL.x < cacamba.y && abs(vL.z) < cacamba.z && vL.y > cacamba.w) discard;
  }
  float corte = mix(-meioL - .3, meioL + .3, revela);
  if (vP.x > corte) discard;
  vec3 N = normalize(vN), V = normalize(vV); if (dot(N, V) < 0.) N = -N;
  float f = abs(dot(N, V)), fres = pow(1. - f, 2.1);
  vec3 K = normalize(vec3(-.45, .8, .55));
  float d = dot(N, K) * .5 + .5; d = d * d;
  float esp = pow(max(0., dot(reflect(-K, N), V)), 26.);
  vec3 c = mix(escuro, cor, d) + borda * (fres * .75 + esp * .38) * brilho;
  vec2 q = vec2(vL.x, vL.y + abs(vL.z) * .0) / .13, w2 = fwidth(q), lg = 1. - smoothstep(w2 * .6, w2 * 1.5, abs(fract(q - .5) - .5));
  c += borda * max(lg.x, lg.y) * grade * mix(.075, .3, raiox) * step(max(w2.x, w2.y), .35);
  float tr = sin(vP.y * 260. - tempo * 1.4) * .5 + .5;
  c += borda * tr * .035;
  c += borda * smoothstep(.16, 0., corte - vP.x) * (1. - step(.999, revela)) * 1.2;
  if (vidro > .5) { float g = sin((vL.x * .8 + vL.y * 1.7) * 5.) * .5 + .5; c = mix(escuro, cor, .25 + d * .5) + borda * (fres * .7 + esp * .5 + pow(g, 7.) * .2); }
  float a = mix(alfa, .035 + fres * .5, raiox);
  gl_FragColor = vec4(c, a * alfa * mix(1., .42, fraco));
}`;

export function novoMat(comum, { cor = CORES.corpo, escuro = CORES.escuro, borda = CORES.borda, alfa = 1, brilho = 1, furos = 0, vidro = 0, grade = 0, lado = T.FrontSide, prof = true } = {}) {
  const hx = h => { const k = new T.Color(); k.setHex(h, T.LinearSRGBColorSpace); return new T.Vector3(k.r, k.g, k.b); };
  return new T.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: lado, depthWrite: prof,
    uniforms: { ...comum, cor: { value: hx(cor) }, escuro: { value: hx(escuro) }, borda: { value: hx(borda) }, alfa: { value: alfa }, brilho: { value: brilho }, furos: { value: furos }, vidro: { value: vidro }, grade: { value: grade } },
  });
}
export const novoComum = () => ({ raiox: { value: 0 }, fraco: { value: 0 }, tempo: { value: 0 }, revela: { value: 1 }, arcos: { value: new T.Vector4() }, cacamba: { value: new T.Vector4() }, meioL: { value: 2.5 } });

// grade de pontos -> geometria com normais
export function malha(n, m, fn, inverter = false) {
  const pos = new Float32Array((n + 1) * (m + 1) * 3), idx = [];
  let k = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = fn(i / n, j / m, i, j); pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1;
    inverter ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// várias linhas -> um único tubo fino (linha de 1 px some no celular)
export function tubos(linhas, r = .0045, lados = 4) {
  const pos = [], nor = [], idx = [], t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3();
  for (const L of linhas) {
    const pts = L.filter((p, i) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1], p[2] - L[i - 1][2]) > 1e-5);
    if (pts.length < 2) continue;
    const ini = pos.length / 3;
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      up.set(0, 1, 0); if (Math.abs(t.y) > .9) up.set(0, 0, 1);
      a.crossVectors(t, up).normalize(); b.crossVectors(t, a);
      for (let k = 0; k < lados; k++) {
        const an = k / lados * Math.PI * 2, c = Math.cos(an), s = Math.sin(an);
        const n = [a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s];
        pos.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r); nor.push(...n);
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < lados; k++) {
      const p = ini + i * lados + k, q = ini + i * lados + (k + 1) % lados;
      idx.push(p, p + lados, q, q, p + lados, q + lados);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
export function macia(w, h, d, r = .02, n = 3) {
  const g = new T.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, q = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.set(lim(a.x, -w / 2 + r, w / 2 - r), lim(a.y, -h / 2 + r, h / 2 - r), lim(a.z, -d / 2 + r, d / 2 - r)); a.sub(b); if (a.lengthSq() < 1e-12) a.fromBufferAttribute(q, i); a.normalize(); q.setXYZ(i, a.x, a.y, a.z); p.setXYZ(i, b.x + a.x * r, b.y + a.y * r, b.z + a.z * r); }
  return g;
}
export function juntar(gs) {
  const pos = [], nor = [];
  for (let g of gs) { if (!g) continue; const h = g.index ? g.toNonIndexed() : g; pos.push(h.attributes.position.array); nor.push(h.attributes.normal.array); }
  const n = pos.reduce((s, a) => s + a.length, 0), P = new Float32Array(n), N = new Float32Array(n);
  let o = 0; pos.forEach((a, i) => { P.set(a, o); N.set(nor[i], o); o += a.length; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
  return g;
}

// desenhos de farol e lanterna no plano frontal: [z (fração da meia-largura), y (fração da altura)]
function desenhoFarol(f) {
  const { P, v, A, meia } = f, h = P.ny, cir = (z, y, r) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [z + Math.cos(a) * r / meia, y + Math.sin(a) * r / A]; });
  const topo = h - .012;
  switch (v.f) {
    case 'O': return v.c === 'b' ? null : [cir(v.c === 'k' ? .72 : .7, v.c === 'k' ? .405 : v.c === 'j' ? .5 : topo - .06, v.c === 'k' ? .1 : f.era < 1990 ? .085 : .105)];
    case 'R': return [[[.5, topo], [.83, topo], [.83, topo - .095], [.5, topo - .095]], [[.845, topo], [.985, topo + .004], [.985, topo - .09], [.845, topo - .095]]];
    case 'D': return [[[.46, topo - .005], [.82, topo + .012], [.95, topo + .008], [.985, topo - .03], [.93, topo - .088], [.5, topo - .09]]];
    case 'S': return [[[.42, topo - .03], [.7, topo + .004], [.95, topo + .035], [.99, topo + .02], [.95, topo - .045], [.62, topo - .072], [.44, topo - .066]]];
    case 'L': return [[[.4, topo], [.95, topo + .02], [.985, topo + .004], [.95, topo - .026], [.42, topo - .03]], [[.6, topo - .1], [.92, topo - .09], [.94, topo - .16], [.64, topo - .17]]];
    default: return [[[.45, topo - .035], [.62, topo + .002], [.88, topo + .035], [.975, topo + .045], [.985, topo + .005], [.9, topo - .07], [.66, topo - .1], [.48, topo - .09]]];
  }
}
function desenhoLanterna(f) {
  const { P, v } = f, b = P.dy, hatch = !(v.c === 's' || v.c === 'c' || f.cacamba), g = hatch ? Math.min(P.gy, b + .09) : b;
  if (v.c === 'b') return [[[.6, .44], [.72, .47], [.84, .44], [.86, .36], [.74, .32], [.62, .36]]];
  if (v.c === 'k') return [[[.84, .47], [.95, .47], [.95, .3], [.84, .3]]];
  switch (v.l) {
    case 'v': return f.cacamba ? [[[.84, b - .01], [.985, b - .01], [.985, b - .27], [.84, b - .27]]] :
      v.c === 'v' ? [[[.86, .5], [.97, .5], [.97, .24], [.86, .24]]] :
        [[[.76, g - .002], [.94, g + .012], [.985, g - .02], [.985, b - .17], [.9, b - .19], [.74, b - .16]]];
    case 'w': return [[[.55, b - .015], [.95, b + (hatch ? .035 : -.005)], [.99, b + (hatch ? .02 : -.015)], [.985, b - .12], [.86, b - .145], [.58, b - .115]]];
    case 'a': return [[[.62, b], [.9, b + .015], [.985, b - .03], [.96, b - .12], [.76, b - .15], [.62, b - .1]]];
    case 'c': return [[[.5, b - .02], [.95, b + .02], [.985, b - .02], [.985, b - .15], [.78, b - .17], [.78, b - .13], [.9, b - .11], [.9, b - .055], [.52, b - .055]]];
    case 'b': return [[[0, b - .035], [.6, b - .03], [.97, b - .002], [.99, b - .02], [.98, b - .1], [.62, b - .08], [0, b - .07]]];
    case 'o': return [[[.6, b - .04], [.7, b], [.84, b], [.93, b - .04], [.93, b - .1], [.84, b - .14], [.7, b - .14], [.6, b - .1]]];
    case 't': return [[[.6, b], [.985, b + .02], [.985, b - .15]]];
    default: return [[[.52, b - .02], [.985, b - .015], [.985, b - .135], [.52, b - .135]]];
  }
}
const corte = (poly, a) => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    if ((x0 <= a && x1 >= a) || (x1 <= a && x0 >= a)) {
      const y = Math.abs(x1 - x0) < 1e-9 ? [y0, y1] : [y0 + (y1 - y0) * (a - x0) / (x1 - x0)];
      for (const q of y) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    }
  }
  return lo > hi ? null : [lo, hi];
};

export function montarCarro(v, M = null, base = null) {
  const f = forma(v); if (base) M = derivar(M, base.v, base.lm, v, f); if (M) { const [xf, xr, rr] = M.r, u = x => x / f.L + .5; Object.assign(f, { xf: u(xf), xr: u(xr), rr, rarco: rr * 1.17 / f.L }); if (M.d.length) Object.assign(f, { d0: M.d[0], d1: M.d[1], d2: M.d[2] ?? M.d[1] }); }
  const { L, A: H, La, P } = f, com = novoComum();
  com.arcos.value.set((f.xf - .5) * L, (f.xr - .5) * L, f.rr, La * P.corpo / 2 - .3);
  com.meioL.value = L / 2;
  const raiz = new T.Group(), dentro = new T.Group(), zonas = {}, clic = [];
  const mats = { corpo: novoMat(com, { furos: 1, grade: 1 }), painel: novoMat(com, { grade: 1 }), vidro: novoMat(com, { cor: 0x0d3a9e, escuro: 0x010733, alfa: .97, vidro: 1 }), linha: novoMat(com, { cor: 0xe6f6ff, escuro: 0x9ad4ff, alfa: 1, brilho: .6 }), preto: novoMat(com, { cor: 0x0d2f86, escuro: 0x030f45, brilho: .5 }), pneu: novoMat(com, { cor: 0x0e2b78, escuro: 0x030d40, brilho: .75 }), aro: novoMat(com, { cor: 0xcfe9ff, escuro: 0x3f7cc9, brilho: .8 }), luz: novoMat(com, { cor: 0xffffff, escuro: 0x9fd0ff, brilho: 1.1 }), freio: novoMat(com, { cor: 0xff5a68, escuro: 0x8e1238, borda: 0xffc2c8, brilho: .8 }), seta: novoMat(com, { cor: 0xffb347, escuro: 0xb4600c, borda: 0xffe2b0, brilho: .8 }), miolo: novoMat({ ...com, raiox: { value: .55 } }, { cor: 0x59aef5, escuro: 0x123a99, alfa: .9, prof: false, lado: T.DoubleSide }) };
  const Pt = (u, y, z) => [(f.X(u, y) - .5) * L, y * H, z];
  const lado = (u, y, s, o = .004) => Pt(u, y, s * (f.W(u, y) + o));
  const cima = (u, z, o = .004) => { const y = f.Y(u, z), p = Pt(u, y, z); p[1] += o; return p; };
  const fr = M?.cf ? (z, y, o = .004) => M.cf.em(z * f.meia, y * H, o) : (z, y, o = .004) => { const u = f.face(y, z * f.meia * .97, false), p = Pt(u, y, z * f.meia * .97); p[0] -= o; return p; };
  const tr = M?.ct ? (z, y, o = .004) => M.ct.em(z * f.meia, y * H, o) : (z, y, o = .004) => { const u = f.face(y, z * f.meia * .97, true), p = Pt(u, y, z * f.meia * .97); p[0] += o; return p; };
  const por = (zona, geo, mat, pai = raiz) => { const m = new T.Mesh(geo, mat); m.userData.zona = zona; m.userData.mat = mat; (zonas[zona] ??= []).push(m); if (zona) clic.push(m); pai.add(m); return m; };
  const seg = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

  // caixas de roda e rodas
  const roda = (xc, s, traseira) => {
    const g = new T.Group(), r = f.rr, larg = lim(.13 + (r - .27) * .75, .14, .26), z = s * (La / 2 - larg * .5 - .012);
    const poco = new T.Mesh(new T.CylinderGeometry(r * 1.17, r * 1.17, .34, 28, 1, true, 0, Math.PI * 2).rotateX(Math.PI / 2), novoMat(com, { cor: 0x0b2a80, escuro: 0x020a38, brilho: .2, lado: T.BackSide }));
    poco.position.set((xc - .5) * L, r, s * (La / 2 - .2)); raiz.add(poco);
    const w = larg / 2, ri = r * (f.era > 2010 ? .68 : f.era > 1995 ? .62 : .58);
    const pn = new T.LatheGeometry([[ri, -w * .9], [r * .93, -w], [r * .99, -w * .75], [r, -w * .3], [r, w * .3], [r * .99, w * .75], [r * .93, w], [ri, w * .9]].map(p => new T.Vector2(...p)), 36).rotateX(Math.PI / 2);
    const m = por('roda', pn, mats.pneu, g);
    const novo = f.era > 2008, n = f.era < 1986 ? 0 : [5, 6, 7, 8, 10][v.id % 5], gs = [];
    gs.push(new T.TorusGeometry(ri * .97, r * .035, 8, 40), new T.CylinderGeometry(ri, ri * .9, w * .8, 32).rotateX(Math.PI / 2).translate(0, 0, -s * w * .15));
    gs.push(new T.CylinderGeometry(r * .13, r * .15, .03, 18).rotateX(Math.PI / 2).translate(0, 0, s * .014));
    for (let i = 0; i < n; i++) {
      const b = new T.BoxGeometry(ri * .84, r * (n > 7 ? .07 : .12), .022); b.translate(ri * .52, 0, 0); b.rotateZ(i / n * Math.PI * 2 + (novo ? .06 : 0)); b.translate(0, 0, s * .006); gs.push(b);
    }
    const furos = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * 6.283; return new T.CylinderGeometry(.009, .009, .02, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * r * .2, Math.sin(a) * r * .2, s * .016); });
    const disco = juntar(gs.filter((_, i) => i !== 1)); disco.translate(0, 0, s * w * .62);
    const fundo = gs[1]; fundo.translate(0, 0, s * w * .3);
    por('roda', fundo, mats.preto, g); por('roda', disco, mats.aro, g); por('roda', juntar(furos).translate(0, 0, s * w * .62), mats.preto, g);
    g.position.set((xc - .5) * L, r, z); raiz.add(g); g.userData.x = xc;
    return g;
  };
  const portas = [], yS = Math.max(f.yb + .035, .17); let rodas = [];
  const lin = { frente: [], motor: [], parabrisa: [], 'porta-d': [], 'porta-t': [], traseira: [], geral: [] };
  if (M) {
    for (const k in mats) mats[k].side = T.DoubleSide; mats.corpo.uniforms.furos.value = 0;
    montarReal(T, M, { raiz, mats, por, tubos, portas }); if (M.sr) rodas = [roda(f.xf, 1), roda(f.xf, -1), roda(f.xr, 1, 1), roda(f.xr, -1, 1)];
  } else {
  // ---- pele
  const us = new Set([0, 1]), rf = .18, rt = .16;
  for (let i = 1; i <= 16; i++) { us.add(rf * (i / 16) ** 2); us.add(1 - rt * (i / 14 > 1 ? 1 : i / 14) ** 2); }
  for (let i = 0; i <= 62; i++) us.add(mix(rf, 1 - rt, i / 62));
  for (const k of [P.cx, P.wx, P.rx, P.gx]) { us.add(k - .004); us.add(k + .004); }
  const U = [...us].sort((a, b) => a - b), S = 20, baixo = 8;
  const secao = (u, j) => {                               // j de -S..S : lateral direita -> teto -> lateral esquerda
    const s = Math.sign(j) || 1, k = S - Math.abs(j), ys = f.ys(u), top = f.yt(u);
    const y = k <= baixo ? mix(f.yb, ys, k / baixo) : ys + (top - ys) * Math.pow(Math.sin((k - baixo) / (S - baixo) * Math.PI / 2), 2 / 4.2);
    return Pt(u, Math.min(y, top), k === S ? 0 : -s * f.W(u, y));
  };
  const pele = malha(U.length - 1, 2 * S, (a, b, i, j) => secao(U[i], j - S), true);
  const corpo = new T.Mesh(pele, mats.corpo); corpo.userData.corpo = true; raiz.add(corpo); clic.push(corpo);
  raiz.add(new T.Mesh(malha(40, 1, (a, b) => { const u = mix(.02, .98, a); return Pt(u, f.yb + .004, mix(-1, 1, b) * f.W(u, f.yb)); }), mats.preto));

  rodas = [roda(f.xf, 1), roda(f.xf, -1), roda(f.xr, 1, 1), roda(f.xr, -1, 1)];

  // para-lamas destacados (Fusca e jipes)
  if (P.paral) for (const s of [1, -1]) for (const [xc, fr0] of [[f.xf, 1], [f.xr, 0]]) {
    const r = f.rr, b = v.c === 'b', R1 = r * (b ? 1.42 : 1.3), z0 = f.meia - .04, z1 = La / 2;
    por(fr0 ? 'frente' : 'traseira', malha(26, 10, (a, q) => {
      const an = mix(b ? -.12 : .05, b ? Math.PI + .3 : Math.PI - .05, a), k = Math.sin(q * Math.PI / 2), alt = b ? R1 * (1 - .16 * k * k) : R1;
      const pend = fr0 ? (an > Math.PI / 2 ? 1 : 1.04) : (an > Math.PI / 2 ? 1.04 : 1.1);
      return [(xc - .5) * L + Math.cos(an) * alt * pend, Math.max(.16, r + Math.sin(an) * alt * (b ? 1.02 : .98)), s * mix(z0 - .1, z1, b ? k : q)];
    }, s < 0), novoMat(com, { lado: T.DoubleSide }));
    if (b && fr0) {
      const far = new T.Mesh(new T.SphereGeometry(.088, 20, 12).scale(.7, 1, 1), mats.luz); far.position.set((xc - .5) * L - r * 1.12, .66, s * (La / 2 - .17)); far.userData.zona = 'frente'; far.userData.mat = mats.luz; (zonas.frente ??= []).push(far); clic.push(far); raiz.add(far);
      raiz.add(new T.Mesh(new T.TorusGeometry(.092, .009, 8, 28).rotateY(Math.PI / 2).translate(far.position.x - .02, .66, far.position.z), mats.aro));
    }
  }
  if (v.c === 'b') for (const s of [1, -1]) raiz.add(new T.Mesh(new T.BoxGeometry((f.xr - f.xf) * L - f.rr * 2.5, .03, .2).translate(((f.xf + f.xr) / 2 - .5) * L, .3, s * (f.meia + .02)), mats.preto));

  // ---- faixas de linhas por zona
  const topoPorta = u => u >= f.vi && u <= f.vf ? f.vidroTopo(u) + .022 : f.cintura(u);
  const uArco = y => { const h = Math.min(0, 0) + (y * H - f.rr) / L, k = f.rarco * f.rarco - h * h; return k > 0 ? f.xr - Math.sqrt(k) - .008 : 9; };
  const yP = u => { const k = f.rarco * f.rarco - (u - f.xf) ** 2; return k > 0 ? Math.max(yS, (f.rr + Math.sqrt(k) * L) / H + .012) : yS; };
  const fimT = y => Math.min(f.d2, uArco(y));
  for (const s of [1, -1]) {
    const abre = (zona, u0, fim, dob) => {
      const g = new T.Group(), dobra = Pt(dob, .4, s * f.W(dob, .4)); g.position.set(dobra[0], 0, dobra[2]);
      const rel = p => [p[0] - dobra[0], p[1], p[2] - dobra[2]];
      por(zona, malha(22, 10, (a, b) => { const c1 = f.cintura(u0) + .004, y0 = mix(yS, c1, b), u = mix(u0, fim(y0), a); return rel(lado(u, mix(yP(u), c1, b), s, .005)); }, s > 0), mats.painel, g);
      const a0 = Math.max(u0 + .012, f.vi), a1 = Math.min(fim(.8) - .012, f.vf);
      if (a1 - a0 > .02) {
        por(zona, malha(18, 6, (a, b) => { const u = mix(a0, a1, a), lo = f.vidroBase(u); return rel(lado(u, mix(lo, Math.max(lo, f.vidroTopo(u)), b), s, .007)); }, s > 0), mats.vidro, g);
        lin[zona].push(...[]);
      }
      const y1 = f.cintura(u0) + .004, ct = [
        ...seg(10, t => { const y = mix(topoPorta(Math.min(fim(.8), f.vf)), yP(fim(yS)), t); return rel(lado(Math.min(fim(y), y > y1 ? f.vf + .01 : 9), y, s, .008)); }),
        ...seg(v.c === 'k' ? 30 : 12, t => { const u = mix(fim(yS), u0, t); return rel(lado(u, yP(u), s, .008)); }),
        ...seg(6, t => rel(lado(u0, mix(yP(u0), y1, t), s, .008))),
        ...seg(16, t => { const u = mix(u0, Math.min(fim(.8), f.vf), t); return rel(lado(u, Math.max(topoPorta(u), y1), s, .008)); })];
      const vinco = seg(14, t => { const u = mix(u0 + .006, fim(.5) - .006, t); return rel(lado(u, f.cintura(u) - .11, s, .007)); });
      const contorno = por(zona, tubos([ct, vinco], .0042), mats.linha, g); contorno.userData.linha = 1;
      if (a1 - a0 > .02) por(zona, tubos([[...seg(16, t => { const u = mix(a0, a1, t); return rel(lado(u, Math.max(f.vidroTopo(u), f.vidroBase(u)), s, .009)); }), ...seg(8, t => { const u = mix(a1, a0, t); return rel(lado(u, f.vidroBase(u), s, .009)); })]], .0035), mats.linha, g);
      // maçaneta
      const um = fim(.55) - .06, ym = f.cintura(um) - .062, c = rel(lado(um, ym, s, .012));
      por(zona, new T.CapsuleGeometry(.012, .11, 4, 8).rotateZ(Math.PI / 2).translate(...c), mats.aro, g);
      if (zona === 'porta-d') {                          // retrovisor
        const ur = Math.max(f.vi + .012, u0 + .01), q = rel(lado(ur, f.vidroBase(ur) + .035, s, .085));
        por(zona, new T.SphereGeometry(1, 18, 12).scale(.065, .06 + (f.era < 1990 ? -.005 : .012), .095).translate(...q), mats.painel, g);
        por(zona, tubos([[rel(lado(ur, f.vidroBase(ur) + .005, s, 0)), [q[0], q[1] - .02, q[2]]]], .014), mats.preto, g);
      }
      g.userData = { zona, s }; raiz.add(g); portas.push(g);
    };
    abre('porta-d', f.d0, () => f.d1 - .003, f.d0);
    if (f.quatro && f.d2 - f.d1 > .06) abre('porta-t', f.d1 + .003, fimT, f.d1);
    else if (v.p === 3 && s < 0) abre('porta-t', f.d1 + .003, y => Math.min(f.d2, uArco(y)), f.d1);
    // vidro fixo de trás
    const q0 = (f.quatro ? f.d2 : f.d1) + .012;
    if (f.vf - q0 > .022) {
      por('traseira', malha(12, 5, (a, b) => { const u = mix(q0, f.vf, a), lo = f.vidroBase(u); return lado(u, mix(lo, Math.max(lo, f.vidroTopo(u)), b), s, .006); }, s > 0), mats.vidro);
      lin.geral.push([...seg(12, t => { const u = mix(q0, f.vf, t); return lado(u, Math.max(f.vidroTopo(u), f.vidroBase(u)), s, .008); }), ...seg(6, t => { const u = mix(f.vf, q0, t); return lado(u, f.vidroBase(u), s, .008); }), lado(q0, f.vidroTopo(q0), s, .008)]);
    }
    if (v.c === 'k') for (const u of [mix(q0, f.vf, .34), mix(q0, f.vf, .67)]) lin.geral.push(seg(6, t => lado(u, mix(f.vidroBase(u), f.vidroTopo(u), t), s, .012)));
    // arcos, soleira, vinco
    for (const xc of [f.xf, f.xr]) if (!P.paral) lin.geral.push(seg(26, t => { const an = mix(-.18, Math.PI + .18, t), x = xc + Math.cos(an) * f.rarco, y = Math.max(f.yb, (f.rr + Math.sin(an) * f.rarco * L) / H); return lado(f.U(x, y), y, s, .006); }));
    lin.geral.push(seg(20, t => lado(mix(f.xf + f.rarco, f.xr - f.rarco, t), f.yb + .012, s, .005)));
    if (v.c === 'u' || /Adventure|Cross|Way|Stepway|Aircross/.test(v.n + v.g)) for (const xc of [f.xf, f.xr]) por('roda', malha(24, 2, (a, b) => { const an = mix(-.1, Math.PI + .1, a), R = f.rarco * mix(1.0, 1.13, b), x = xc + Math.cos(an) * R, y = Math.max(f.yb, (f.rr + Math.sin(an) * R * L) / H); return lado(f.U(x, y), y, s, .012); }, s < 0), mats.preto);
    if (f.era < 2008 && !P.paral && v.c !== 'k' && !f.cacamba) lin.geral.push(seg(30, t => { const u = mix(f.xf + f.rarco + .01, f.xr - f.rarco - .01, t); return lado(u, f.cintura(u) - .23, s, .012); }));
    if (v.c === 'k') lin.geral.push(seg(40, t => { const u = mix(.03, .985, t); return lado(u, .5, s, .008); }));
    if (f.cacamba) lin.geral.push(seg(6, t => lado(P.gx + .004, mix(f.yb + .02, P.dy, t), s, .006)));
  }

  // ---- capô, para-brisa, teto, vidro traseiro, tampa
  const zTopo = (u, k) => { const y = mix(f.ys(u), f.yt(u), .82); return f.W(u, y) * k; };
  const placaTopo = (u0, u1, k, o, n = 16, m = 14) => malha(n, m, (a, b) => { const u = mix(u0, u1, a); return cima(u, mix(-1, 1, b) * zTopo(u, k), o); });
  const contTopo = (u0, u1, k, o) => [...seg(16, t => cima(mix(u0, u1, t), zTopo(mix(u0, u1, t), k), o)), ...seg(16, t => cima(u1, mix(1, -1, t) * zTopo(u1, k), o)), ...seg(16, t => cima(mix(u1, u0, t), -zTopo(mix(u1, u0, t), k), o)), ...seg(16, t => cima(u0, mix(-1, 1, t) * zTopo(u0, k), o))];
  const temCapo = v.c !== 'k' && P.cx - P.nx > .08;
  if (temCapo) {
    const c0 = P.nx + .035, c1 = P.cx - .012;
    por(motorTraseiro(v) ? 'frente' : 'motor', placaTopo(c0, c1, .93, .005), mats.painel);
    lin.motor.push(contTopo(c0, c1, .94, .008));
    if (f.era > 1990 && v.c !== 'b') for (const s of [1, -1]) lin.motor.push(seg(12, t => { const u = mix(c0 + .01, c1 - .01, t); return cima(u, s * zTopo(u, mix(.5, .66, t)), .007); }));
  } else {
    por('frente', malha(14, 12, (a, b) => fr(mix(-.93, .93, a), mix(f.yb + .02, P.cy - .03, b), .005), true), mats.painel);
  }
  const p0 = P.cx + .006, p1 = P.wx - .004;
  por('parabrisa', placaTopo(p0, p1, .9, .006, 16, 18), mats.vidro);
  lin.parabrisa.push(contTopo(p0, p1, .91, .009));
  for (const [z0, z1] of /^uno(fire)?$/.test(v.x) ? [[-.45, .62]] : [[-.62, -.02], [.02, .66]]) { const lx = p1 - p0; lin.parabrisa.push(seg(8, t => { const u = p0 + lx * mix(.06, .16, t); return cima(u, mix(z0, z1, t) * zTopo(u, 1), .018); })); }
  const t0 = P.wx + .01, t1 = P.rx - .008;
  if (t1 - t0 > .03) { por('parabrisa', placaTopo(t0, t1, .86, .005), mats.painel); if (f.era > 2005 && 'huswm'.includes(v.c)) lin.parabrisa.push(contTopo(mix(t0, t1, .1), mix(t0, t1, .48), .62, .008)); }
  if ('uwm'.includes(v.c) && f.era > 1996) for (const s of [1, -1]) lin.parabrisa.push(seg(14, t => { const u = mix(t0 + .02, t1 - .01, t), p = cima(u, s * zTopo(u, .9), .045 * Math.min(1, Math.sin(t * Math.PI) * 5)); return p; }));
  { const u = v.c === 'c' || f.era < 1995 ? P.wx + .02 : P.rx - .04, z = f.era < 1995 ? zTopo(u, .8) : 0, b = cima(u, z, 0); if (!/Toro|Rampage/.test(v.n)) lin.parabrisa.push([b, [b[0] + (f.era < 1995 ? .14 : .13), b[1] + (f.era < 1995 ? .42 : .17), b[2]]]); }
  if (P.gx - P.rx > .012 && !/^Fiorino/.test(v.n) && !(v.c === 'v' && H > 2)) {
    const g0 = P.rx + (P.gx - P.rx) * .14, g1 = P.rx + (P.gx - P.rx) * (f.cacamba ? .8 : .9);
    por('traseira', placaTopo(g0, g1, .84, .007, 18, 16), mats.vidro); lin.traseira.push(contTopo(g0, g1, .85, .01));
    if (f.era > 1988 && !f.cacamba) for (let i = 1; i < 6; i++) { const u = mix(g0, g1, i / 6); lin.traseira.push(seg(10, t => cima(u, mix(-1, 1, t) * zTopo(u, .78), .009))); }
  }
  if ((v.c === 's' || v.c === 'c' || v.c === 'b') && P.dx - P.gx > .04) { const zt = motorTraseiro(v) ? 'motor' : 'traseira', a = P.gx + .012, b = P.dx - .012; por(zt, placaTopo(a, b, .9, .005), mats.painel); lin.traseira.push(contTopo(a, b, .91, .008)); }
  if (f.cacamba) {
    const x0 = (P.gx + .016 - .5) * L, x1 = (P.dx - .022 - .5) * L, zl = f.W(.75, P.dy - .04) - .075, pf = .44 * H;
    com.cacamba.value.set(x0, x1, zl, (P.dy - .03) * H);
    const cx = new T.BoxGeometry(x1 - x0, P.dy * H - pf, zl * 2).translate((x0 + x1) / 2, (P.dy * H + pf) / 2, 0);
    const mc = new T.Mesh(cx, novoMat(com, { cor: 0x1a4fae, escuro: 0x04134f, lado: T.BackSide, brilho: .5 })); mc.userData.semCara = 1; raiz.add(mc);
    lin.traseira.push([[x0, P.dy * H, zl], [x1, P.dy * H, zl], [x1, P.dy * H, -zl], [x0, P.dy * H, -zl], [x0, P.dy * H, zl]]);
    const cx2 = new T.BoxGeometry(.02, .02, zl * 2); for (let i = 1; i < 7; i++) raiz.add(new T.Mesh(cx2.clone().translate(mix(x0, x1, i / 7), pf + .008, 0), mats.linha));
  }

  }
  if (!M || M.cf) {
  // ---- frente
  const poli = (pg, pr, s, o) => { const a = Math.min(...pg.map(p => p[0])), b = Math.max(...pg.map(p => p[0])); return malha(16, 5, (i, j) => { const z = mix(a + 1e-4, b - 1e-4, i), [lo, hi] = corte(pg, z) || [0, 0]; return pr(s * z, mix(lo, hi, j), o); }, (pr === fr) === (s > 0)); };
  const borda = (pg, pr, s, o) => { const q = []; pg.forEach((p, i) => { const n = pg[(i + 1) % pg.length]; for (let k = 0; k < 5; k++) q.push(pr(s * mix(p[0], n[0], k / 5), mix(p[1], n[1], k / 5), o)); }); q.push(q[0]); return q; };
  const cir = (z, y, r, pr, o) => seg(24, t => pr(z + Math.cos(t * 6.2832) * r / f.meia, y + Math.sin(t * 6.2832) * r / H, o));
  if (!M) por('frente', malha(20, 10, (a, b) => fr(mix(-.97, .97, a), mix(f.yb + .015, P.ny - .012, b), .003), true), mats.painel);
  // painel liso por cima da malha: esconde vincos do carro que serviu de base
  if (M?.cf) for (const [c, z, topo] of [[M.cf, 'frente', M.topoF], [M.ct, 'traseira', M.topoT]]) por(z, malha(40, 14, (a, b) => { const t = mix(-.74, .74, a), k = Math.abs(t), q = Math.max(0, (k - .6) / .14), p = c.ponto(k, mix(Math.max(H * .1 + .05, f.yb * H + .015), topo - .03, b), .0045 * (1 - q * q) - .012 * q * q); if (t < 0) p[2] = -p[2]; return p; }, z === 'frente'), mats.corpo);
  const cara = v.cara ? desenharCara({ v, f, fr, tr, por, lin, mats, malha, tubos, limite: M?.cf ? 1.4 : .985 }) : null, chq = cara?.choque;
  const far = cara ? null : desenhoFarol(f), yG = P.ny - .02;
  far?.forEach((pg, i) => { for (const s of [1, -1]) {
    por('frente', poli(pg, fr, s, .009), v.f === 'R' && i ? mats.seta : mats.luz); lin.frente.push(borda(pg, fr, s, .012));
    const zc = pg.reduce((q, p) => q + p[0], 0) / pg.length, yc = pg.reduce((q, p) => q + p[1], 0) / pg.length;
    if (!(v.f === 'R' && i) && v.f !== 'O') lin.frente.push(cir(s * (zc - (v.f === 'R' ? 0 : .06)), yc, .04, fr, .013), ...(v.f === 'R' ? [] : [cir(s * (zc + .1), yc + .006, .03, fr, .013)]));
    if (v.f === 'O') lin.frente.push(cir(s * zc, yc, .05, fr, .014));
  } });
  if (!cara && v.c !== 'b' && v.c !== 'k') {
    const zg = v.f === 'R' || v.f === 'O' ? .47 : v.f === 'S' || v.f === 'L' ? .4 : .42, alto = f.era < 1995 ? .09 : f.era < 2010 ? .055 : .085, jp = v.m === 'jeep';
    por('frente', malha(14, 4, (a, b) => fr(mix(-zg, zg, a), mix(yG - alto, yG, b), .007), true), mats.preto);
    const barras = jp ? 0 : f.era < 1995 ? 5 : f.era < 2010 ? 2 : 4;
    for (let i = 0; i <= barras; i++) lin.frente.push(seg(12, t => fr(mix(-zg, zg, t), yG - alto * i / (barras || 1), .011)));
    if (jp) for (let i = -3; i <= 3; i++) for (const k of [-.022, .022]) lin.frente.push([fr(i * .12 + k, yG - alto, .011), fr(i * .12 + k, yG, .011)]);
  }
  if (v.c === 'k') lin.frente.push(seg(16, t => { const z = mix(-.93, .93, t); return fr(z, v.x === 'kombi1' ? .5 - .3 * (1 - Math.abs(z)) ** 1.4 : .5, .008); }));
  // para-choques
  const ypc = f.era < 1990 ? .315 : .36;
  for (const [pr, z] of [[fr, 'frente'], [tr, 'traseira']]) {
    if (chq || f.era < 1991 || v.c === 'k' || v.c === 'b' || v.c === 'j') por(z, malha(22, 5, (a, b) => { const y = mix(ypc - .09, ypc + .015, b), lz = M?.cf ? 1.2 : .985; return pr(mix(-lz, lz, a), y, .03 + .02 * Math.sin(b * Math.PI)); }, pr === fr), chq ? mats[chq] : v.c === 'b' || f.era < 1982 ? mats.aro : mats.preto);
    else lin[z].push(seg(22, t => pr(mix(-.97, .97, t), P[pr === fr ? 'ny' : 'dy'] - (pr === fr ? .135 : .19), .007)), seg(22, t => pr(mix(-.95, .95, t), f.yb + .06, .007)));
    const yp = pr === fr ? .27 : cara?.placaBaixa ? .3 : cara && !f.cacamba && !'vkjb'.includes(v.c) && f.era >= 1995 ? cara.yT - ('sc'.includes(v.c) ? .22 : .27) / H : f.cacamba || f.era < 1995 ? .33 : 'huwm'.includes(v.c) ? P.dy - .12 : P.dy - .11, pg = [[-.2 / f.meia, yp], [.2 / f.meia, yp], [.2 / f.meia, yp + .125 / H], [-.2 / f.meia, yp + .125 / H]];
    por(z, malha(8, 3, (a, b) => pr(mix(pg[0][0], pg[1][0], a), mix(yp, yp + .125 / H, b), .024), pr === fr), mats.aro); lin[z].push(borda(pg, pr, 1, .027));
  }
  if (f.era > 1992 && v.c !== 'k') {
    if (!cara?.fundoGrade) por('frente', malha(14, 3, (a, b) => { const k = mix(.52, .44, b); return fr(mix(-k, k, a), mix(f.yb + .035, f.yb + .105, b), .006); }, true), mats.preto);
    if (!cara || cara.milha) for (const s of [1, -1]) { por('frente', poli(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832; return [.72 + Math.cos(a) * .05 / f.meia, f.yb + .085 + Math.sin(a) * .045 / H]; }), fr, s, .009), mats.luz); lin.frente.push(cir(s * .72, f.yb + .085, .052, fr, .011)); }
  }
  // ---- traseira
  const topT = Math.max(P.dy - .01, f.yb + .2);
  if (!M) por('traseira', malha(20, 10, (a, b) => tr(mix(-.97, .97, a), mix(f.yb + .015, topT, b), .003)), mats.painel);
  (cara ? [] : desenhoLanterna(f)).forEach(pg => { for (const s of [1, -1]) {
    por('traseira', poli(pg, tr, s, .01), mats.freio); lin.traseira.push(borda(pg, tr, s, .013));
    const ys2 = pg.map(p => p[1]), zs = pg.map(p => p[0]), y0 = Math.min(...ys2), y1 = Math.max(...ys2), z0 = Math.min(...zs), z1 = Math.max(...zs);
    if (v.l !== 'b' && v.l !== 'c') { const alta = (y1 - y0) * H > (z1 - z0) * f.meia, pq = alta ? [[z0 + .03, mix(y0, y1, .3)], [z1 - .04, mix(y0, y1, .3)], [z1 - .04, mix(y0, y1, .52)], [z0 + .03, mix(y0, y1, .52)]] : [[mix(z0, z1, .5), mix(y0, y1, .25)], [mix(z0, z1, .72), mix(y0, y1, .25)], [mix(z0, z1, .72), mix(y0, y1, .75)], [mix(z0, z1, .5), mix(y0, y1, .75)]]; por('traseira', poli(pq, tr, s, .014), mats.seta); }
  } });
  if ('huwm'.includes(v.c)) { const k = .78, yb1 = P.dy - .2; lin.traseira.push([...seg(8, t => tr(-k, mix(Math.min(P.gy, P.dy) - .005, yb1, t), .008)), ...seg(14, t => tr(mix(-k, k, t), yb1, .008)), ...seg(8, t => tr(k, mix(yb1, Math.min(P.gy, P.dy) - .005, t), .008))]); }
  if (v.c === 'v' || v.c === 'k') lin.traseira.push(v.c === 'v' ? seg(10, t => tr(0, mix(.2, .9, t), .008)) : seg(14, t => tr(mix(-.8, .8, t), .52, .008)));
  if (cara ? cara.estepe : P.estepe || v.c === 'j') { const r = f.rr * .98, p = tr(0, .5, .12); por('kit', new T.TorusGeometry(r * .78, r * .24, 12, 32).rotateY(Math.PI / 2).translate(p[0], .56 * H, 0), mats.pneu); por('kit', new T.CylinderGeometry(r * .62, r * .62, .08, 28).rotateZ(Math.PI / 2).translate(p[0] + .02, .56 * H, 0), mats.painel); }
  for (const z of Object.keys(lin)) if (lin[z].length) { const m = por(z === 'geral' ? '' : z === 'motor' && motorTraseiro(v) ? 'frente' : z, tubos(lin[z], .0042), mats.linha); m.userData.linha = 1; }

  }

  // ---- por dentro (aparece no raio-x)
  const mm = mats.miolo, B = (zona, w, h, d, x, y, z, r = 0) => { const g = macia(w, h, d, Math.min(.03, h * .3), 2); if (r) g.rotateZ(r); g.translate((x - .5) * L, y, z); return pin(zona, g); };
  const grupos = {}, pin = (zona, g) => { (grupos[zona] ??= []).push(g); };
  const linhaInt = new T.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .5 });
  const mt = motorTraseiro(v), xm = mt ? mix(f.xr, 1, .45) : mix(f.xf, .02, .28), ym = Math.max(.42, H * .33), lm = La * .34;
  const hp = Math.min(H * .43, .62), xs1 = mix(f.d0, f.d1, .62), xs2 = f.quatro ? mix(f.d1, f.d2, .72) : Math.min(f.d1 + .16, .74);
  if (!eletrico(v)) {
    B('motor', .42, .34, lm, xm, ym, 0); B('motor', .3, .13, lm * .8, xm, ym + .23, 0); B('motor', .3, .1, lm * .7, xm, ym - .2, 0);
    pin('motor', new T.CylinderGeometry(.075, .075, .05, 18).rotateX(Math.PI / 2).translate((xm - .5) * L - .1, ym, lm / 2 + .04)); pin('motor', new T.CylinderGeometry(.06, .06, .05, 18).rotateX(Math.PI / 2).translate((xm - .5) * L + .08, ym + .15, lm / 2 + .04));
    if (!aAr(v)) B('motor', .05, .38, La * .4, mt ? .06 : Math.max(.035, f.xf - f.rarco - .015), ym + .02, 0);
    pin('cambio', new T.CylinderGeometry(.09, .15, .36, 16).rotateX(Math.PI / 2).translate((xm - .5) * L, ym - .08, -lm / 2 - .19));
    const esc = [[(mix(xm, .5, .15) - .5) * L, .26, .05], [(.45 - .5) * L, .22, .1], [(.66 - .5) * L, .22, .12], [(.8 - .5) * L, .3, .3], [(.965 - .5) * L, .26, .42]];
    pin('embaixo', tubos([mt ? esc.slice(3) : esc], .024, 8)); pin('embaixo', new T.CapsuleGeometry(.085, .34, 6, 14).rotateZ(Math.PI / 2).scale(1, .75, 1.2).translate((.86 - .5) * L, .3, .36)); pin('embaixo', new T.CapsuleGeometry(.06, .22, 6, 12).rotateZ(Math.PI / 2).translate((.42 - .5) * L, .23, .08));
    B('embaixo', .5, .2, La * .52, mt ? .13 : mix(f.d2, f.xr, .35), .36, 0);
  } else { B('motor', .36, .3, lm, xm, ym, 0); B('embaixo', (f.xr - f.xf) * L * .72, .14, La * .7, (f.xf + f.xr) / 2, .25, 0); }
  B('motor', .24, .19, .17, mt ? .3 : Math.max(.09, f.xf - .01), mt ? .4 : ym + .16, La * .3);
  for (const s of [1, -1]) for (const xw of [f.xf, f.xr]) {
    const x = (xw - .5) * L, z = s * (La / 2 - .3), y0 = f.rr + .02, y1 = Math.min(H * .56, f.rr + .4);
    pin('suspensao', new T.CylinderGeometry(.022, .028, y1 - y0, 12).translate(x, (y0 + y1) / 2, z));
    pin('suspensao', tubos([seg(64, t => [x + Math.cos(t * 34) * .06, mix(y0 + .06, y1 - .02, t), z + Math.sin(t * 34) * .06])], .009, 5));
    pin('suspensao', tubos([[[x, f.rr, z + s * .05], [x + .12, f.rr - .04, s * .28], [x - .1, f.rr - .04, s * .28], [x, f.rr, z + s * .05]]], .016, 5));
  }
  pin('suspensao', tubos([[[(f.xf - .5) * L + .1, f.rr + .04, -La * .36], [(f.xf - .5) * L + .1, f.rr + .04, La * .36]]], .02, 8));
  const banco = (x, z, larg) => { B('interior', .48, .13, larg, x, hp * .72, z); const enc = macia(.13, .58, larg * .94, .05).rotateZ(-.2).translate((x - .5) * L + .3, hp * .72 + .3, z); pin('interior', enc); if (f.era > 1985) pin('interior', macia(.08, .15, Math.min(.26, larg * .5), .035).rotateZ(-.2).translate((x - .5) * L + .39, hp * .72 + .66, z)); };
  if (P.gx > .5) { banco(xs1, La * .2, La * .27); banco(xs1, -La * .2, La * .27); if (!(f.cacamba && v.p <= 2) && v.c !== 'v') banco(xs2, 0, La * .66); }
  const xp = f.d0 + .02, yp = f.cintura(P.cx) * H - .07;
  pin('painel', malha(8, 10, (a, b) => { const an = mix(-.3, 2.2, a); return [(xp - .5) * L - .02 + Math.cos(an) * .16, yp - .13 + Math.sin(an) * .15, mix(-1, 1, b) * La * .39]; }));
  const vol = new T.TorusGeometry(.185, .014, 8, 32).rotateY(Math.PI / 2 - .0).rotateZ(-.42).translate((xp - .5) * L + .36, yp - .04, La * .2);
  pin('painel', vol); pin('painel', tubos([[[(xp - .5) * L + .36, yp - .04, La * .2], [(xp - .5) * L + .05, yp - .2, La * .2]]], .022, 6)); B('painel', .03, .13, .2, xp + .03, yp - .1, 0);
  B('cambio', .1, .05, .1, mix(f.d0, f.d1, .45), .36, 0); pin('cambio', tubos([[[(mix(f.d0, f.d1, .45) - .5) * L, .36, 0], [(mix(f.d0, f.d1, .45) - .5) * L + .03, .58, 0]]], .01, 6)); pin('cambio', new T.SphereGeometry(.03, 12, 8).translate((mix(f.d0, f.d1, .45) - .5) * L + .03, .6, 0));
  for (const s of [1, -1]) pin('som', new T.CylinderGeometry(.08, .05, .05, 20).rotateX(s * Math.PI / 2).translate((mix(f.d0, f.d1, .2) - .5) * L, .42, s * (La / 2 - .16)));
  B('kit', .3, .1, .14, .9, .42, -.2);
  for (const [zona, gs] of Object.entries(grupos)) { const m = new T.Mesh(juntar(gs), mm); m.userData = { zona, dentro: 1, mat: mm }; (zonas[zona] ??= []).push(m); dentro.add(m); const e = new T.LineSegments(new T.EdgesGeometry(m.geometry, 38), linhaInt); e.userData.zona = zona; dentro.add(e); }
  raiz.add(dentro);

  // posição real de cada peça no carro
  const ancora = p => {
    const [x, y, z] = p.p, s = 1;
    if (p.z === 'porta-d' || p.z === 'porta-t') {
      const u0 = p.z === 'porta-d' ? f.d0 : f.d1, u1 = p.z === 'porta-d' ? f.d1 : f.quatro ? f.d2 : f.d1 + .2, u = mix(u0, u1, x), Y1 = y > .62 ? mix(f.cintura(u), Math.max(f.cintura(u), f.vidroTopo(u)), (y - .62) / .38) : mix(yS, f.cintura(u), y / .62);
      const k = lado(u, Y1, s, 0); if (M) k[2] = lateral(M, k[0], k[1]) || k[2];
      return new T.Vector3(...k);
    }
    let X0 = x; if (mt && p.z === 'motor') X0 = 1 - x * .9; if (mt && p.z === 'cambio' && x < .35) X0 = 1 - x;
    return new T.Vector3((X0 - .5) * L, y * H, z * La / 2);
  };
  const ponto = { frente: [.0, .45, .55], motor: [mt ? .94 : .13, mt ? .55 : P.cy + .02, 0], parabrisa: [mix(P.cx, P.wx, .5), .93, 0], 'porta-d': [mix(f.d0, f.d1, .5), .47, 1], 'porta-t': [mix(f.d1, f.quatro ? f.d2 : f.d1 + .2, .5), .5, 1], traseira: [1, .56, .5], roda: [f.xf, f.rr / H, 1.02], suspensao: [f.xr, .5, .95], cambio: [.36, .2, .6], embaixo: [.78, .14, .7], painel: [f.d0 + .04, .74, .2], interior: [xs1, .8, 0], som: [.72, .95, 0], eletrica: [f.d0 - .03, .6, .62], kit: [.92, .8, 0] };
  const pontos = Object.fromEntries(Object.entries(ponto).map(([k, [x, y, z]]) => [k, new T.Vector3((x - .5) * L, y * H, z * La / 2)]));
  return { v, f, raiz, dentro, zonas, clic, com, mats, portas, rodas, ancora, pontos, real: !!M, centro: new T.Vector3(0, H * .45, 0), mt, linhaInt, ar: aAr(v), eletrico: eletrico(v) };
}
export function raioX(c, v) { c.com.raiox.value = v; c.dentro.visible = v > .02; for (const k of ['corpo', 'painel', 'vidro', 'preto', 'pneu', 'aro', 'luz', 'freio', 'seta', 'linha']) c.mats[k].depthWrite = v < .3; }
export { T };
