// Frente e traseira de cada carro, a partir da ficha dele em data/caras.json (origem: ferramentas/caras.txt).
// z em % da meia-largura, medido pelo contorno do para-choque; alturas em cm abaixo da linha do capô ou da tampa.
const mix = (a, b, t) => a + (b - a) * t, seg = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const corte = (poly, a) => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; if ((x0 <= a && x1 >= a) || (x1 <= a && x0 >= a)) for (const q of Math.abs(x1 - x0) < 1e-9 ? [y0, y1] : [y0 + (y1 - y0) * (a - x0) / (x1 - x0)]) { lo = Math.min(lo, q); hi = Math.max(hi, q); } }
  return lo > hi ? null : [lo, hi];
};
// cantos arredondados, em metros
function redondo(p, r) {
  const out = [];
  p.forEach((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * .45, lc * .45);
    const A = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], C = [b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc];
    for (let t = 0; t <= 1.001; t += .25) out.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * b[0] + t * t * C[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * b[1] + t * t * C[1]]);
  });
  return out;
}
const curva = p => { const o = [], n = p.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]]; for (let k = 0; k < 6; k++) { const t = k / 6, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } } return o; };

export function desenharCara({ v, f, fr, tr, por, lin, mats, malha, tubos, limite }) {
  const { A: H, P, meia } = f, c = v.cara, era = v.de, novo = v.ate >= 2017 && era >= 2012;
  const yF = Math.min(P.ny, f.yt(.03)) * H, yT = ('scpd'.includes(v.c) ? P.dy : Math.min(P.gy, P.dy + .09)) * H;
  // tudo em metros no plano [contorno, altura]; pr() leva para a lataria
  const pt = (pr, z, y, o) => pr(Math.max(-limite, Math.min(limite, z / meia)), y / H, o);
  const forma2 = (q, y0) => {
    const Z = k => k / 100 * meia, Y = k => y0 - k / 100, t = q[0];
    if (t === 'r') return Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832, r = q[3] / 100; return [Z(q[1]) + Math.cos(a) * r, Y(q[2]) + Math.sin(a) * r]; });
    const [zi, zo, ti, bi, to, bo] = q.slice(1); if (t === 'q') return redondo([[Z(zi), Y(ti)], [Z(zo), Y(to)], [Z(zo), Y(bo)], [Z(zi), Y(bi)]], era < 1990 ? .008 : .022);
    const m = (a, b, k) => mix(a, b, k), hi = bi - ti;
    return curva([[Z(zi), Y(ti + hi * .42)], [Z(m(zi, zo, .3)), Y(m(ti, to, .3) - .4)], [Z(m(zi, zo, .72)), Y(m(ti, to, .76) - .2)], [Z(zo), Y(to + .8)], [Z(m(zi, zo, .97)), Y(m(to, bo, .7))], [Z(m(zi, zo, .72)), Y(m(bi, bo, .7) + .4)], [Z(m(zi, zo, .3)), Y(m(bi, bo, .3) + .3)]]);
  };
  const cheio = (pg, pr, s, o, za = 0, zb = 1, ka = 0, kb = 1) => { const zs = pg.map(p => p[0]), a = Math.min(...zs) + 1e-4, b = Math.max(...zs) - 1e-4, n = Math.max(8, Math.ceil((b - a) * (zb - za) / .03)); return malha(n, 5, (i, j) => { const z = mix(a, b, mix(za, zb, i)), [lo, hi] = corte(pg, z) || [pg[0][1], pg[0][1]]; return pt(pr, s * z, mix(lo, hi, mix(ka, kb, j)), o); }, (pr === fr) === (s > 0)); };
  const volta = (pg, pr, s, o) => { const q = []; pg.forEach((p, i) => { const n = pg[(i + 1) % pg.length], N = Math.max(1, Math.ceil(Math.hypot(n[0] - p[0], n[1] - p[1]) / .035)); for (let k = 0; k < N; k++) q.push(pt(pr, s * mix(p[0], n[0], k / N), mix(p[1], n[1], k / N), o)); }); q.push(q[0]); return q; };
  const cir = (z, y, r, pr, o) => seg(24, t => pt(pr, z + Math.cos(t * 6.2832) * r, y + Math.sin(t * 6.2832) * r, o));
  const faixa = (pg, pr, s, o, za, zb, k) => { const zs = pg.map(p => p[0]), a = Math.min(...zs), b = Math.max(...zs); return seg(14, t => { const z = mix(a, b, mix(za, zb, t)), [lo, hi] = corte(pg, z) || [0, 0]; return pt(pr, s * z, mix(lo, hi, k), o); }); };
  const caixa = pg => { const z = pg.map(p => p[0]), y = pg.map(p => p[1]); return [Math.min(...z), Math.max(...z), Math.min(...y), Math.max(...y)]; };
  const cromo = { frente: [], traseira: [] };

  // ---- faróis
  for (const q of c.f) {
    const pg = forma2(q, yF), [z0, z1, y0, y1] = caixa(pg), h = y1 - y0, w = z1 - z0;
    for (const s of [1, -1]) {
      por('frente', cheio(pg, fr, s, .008), mats.luz); lin.frente.push(volta(pg, fr, s, .011));
      if (q[0] === 'r') { lin.frente.push(cir(s * (z0 + z1) / 2, (y0 + y1) / 2, h * .3, fr, .013)); cromo.frente.push(volta(pg, fr, s, .012)); }
      else if (h > .07 && w > .16) for (const [k, r] of era < 1995 ? [[.42, .34]] : [[.36, .32], [.66, .26]]) { const z = mix(z0, z1, k), [lo, hi] = corte(pg, z); lin.frente.push(cir(s * z, (lo + hi) / 2, Math.min((hi - lo) * r, .07), fr, .013)); }
      if (novo && q[0] !== 'r' && h > .06) lin.frente.push(faixa(pg, fr, s, .0125, .06, .95, .14));
      if (q[7]) { const [, , zo, , , to, bo] = q, p2 = forma2(['q', zo + 1, zo + q[7], to, bo, to, bo], yF); por('frente', cheio(p2, fr, s, .008), mats.seta); lin.frente.push(volta(p2, fr, s, .011)); }
    }
  }
  // ---- grades
  let fundoGrade = false;
  for (const [t, n, wz, a, b] of c.g) {
    const W = wz / 100 * meia, y1 = yF - a / 100, y0 = Math.max(yF - b / 100, f.yb * H + .04), h = y1 - y0; if (h < .015) continue; if (b > 36) fundoGrade = true;
    const lados = t === 'k' ? [[.012, W], [-W, -.012]] : [[-W, W]], fecho = b > 24 && a > 14 ? 1.12 : era > 2005 && h > .1 ? .84 : 1;
    for (const [e, d] of lados) {
      const larg = (y, z) => { const k = mix(fecho, 1, (y - y0) / h); return t === 'k' ? z : z * k; }, pg = redondo([[larg(y1, e), y1], [larg(y1, d), y1], [larg(y0, d), y0], [larg(y0, e), y0]], Math.min(era < 1990 ? .008 : .03, h * .4));
      if (t !== 'v' || n > 7) por('frente', cheio(pg, fr, 1, .006), mats.preto);
      (a < 15 && (era > 1995 || v.cara.e?.includes('C')) ? cromo.frente : lin.frente).push(volta(pg, fr, 1, .01));
      const barra = (y, onde) => { const zs = [larg(y, e), larg(y, d)]; onde.push(seg(14, k => pt(fr, mix(zs[0], zs[1], mix(.01, .99, k)), y, .011))); };
      const pe = z => { const q = corte(pg, z); return q && [q[0] + .006, q[1] - .006]; };
      if (t === 'h') for (let i = 1; i <= n; i++) barra(mix(y0, y1, i / (n + 1)), lin.frente);
      else if (t === 's' || (t === 'm' && n)) for (let i = 1; i <= n; i++) barra(mix(y0, y1, n === 1 ? .52 : i / (n + 1)), cromo.frente);
      if (t === 'v' && n <= 7) for (let i = 0; i < n; i++) { const z = mix(e, d, (i + .5) / n), l = (d - e) / n * .3, p2 = redondo([[z - l, y1 - .012], [z + l, y1 - .012], [z + l, y0 + .012], [z - l, y0 + .012]], .02); por('frente', cheio(p2, fr, 1, .007), mats.preto); lin.frente.push(volta(p2, fr, 1, .011)); }
      else if (t === 'v' || t === 'k') { const N = t === 'k' ? 6 : n * 2; for (let i = 1; i < N; i++) { const z = mix(e, d, i / N), q = pe(z); if (q) lin.frente.push([pt(fr, z, q[0], .011), pt(fr, z, q[1], .011)]); } }
      else if (t === 'm') { const p = Math.max(.05, h / 4); for (const k of [1, -1]) for (let z = e - h; z < d + h; z += p) { const l = []; for (let i = 0; i <= 8; i++) { const y = mix(y0, y1, i / 8), zz = z + k * (y - (y0 + y1) / 2), q = corte(pg, zz); if (q && y >= q[0] && y <= q[1]) l.push(pt(fr, zz, y, .0095)); } if (l.length > 1) lin.frente.push(l); } }
    }
  }
  // ---- lanternas
  for (const q of c.t) {
    const pg = forma2(q, yT), [z0, z1, y0, y1] = caixa(pg), h = y1 - y0, w = z1 - z0, alta = h > w, barraLed = era >= 2017 || (v.ate >= 2022 && era >= 2015);
    for (const s of [1, -1]) {
      por('traseira', cheio(pg, tr, s, .009), mats.freio); lin.traseira.push(volta(pg, tr, s, .012));
      if (q[0] === 'r') lin.traseira.push(cir(s * (z0 + z1) / 2, (y0 + y1) / 2, h * .28, tr, .013));
      else if (barraLed) { if (h > .05) lin.traseira.push(faixa(pg, tr, s, .013, .04, .96, .75), ...(h > .1 ? [faixa(pg, tr, s, .013, .04, .96, .3)] : [])); }
      else if (h > .06 && w > .08) {
        if (alta) { por('traseira', cheio(pg, tr, s, .012, .12, .88, .52, .7), mats.seta); por('traseira', cheio(pg, tr, s, .012, .12, .88, .32, .48), mats.luz); }
        else if (era < 1996) { por('traseira', cheio(pg, tr, s, .012, .66, .97, .06, .94), mats.seta); por('traseira', cheio(pg, tr, s, .012, .06, .3, .06, .94), mats.luz); for (const k of [.33, .64]) { const z = mix(z0, z1, k), a = corte(pg, z); lin.traseira.push([pt(tr, s * z, a[0], .014), pt(tr, s * z, a[1], .014)]); } }
        else { por('traseira', cheio(pg, tr, s, .012, .44, .8, .56, .86), mats.seta); por('traseira', cheio(pg, tr, s, .012, .08, .32, .2, .62), mats.luz); }
      }
    }
  }
  for (const k of ['frente', 'traseira']) if (cromo[k].length) por(k, tubos(cromo[k], .0062), mats.aro);
  const e = c.e || '';
  return { milha: !e.includes('N'), estepe: e.includes('E'), placaBaixa: e.includes('P'), yT: yT / H, choque: e.includes('C') ? 'aro' : e.includes('B') ? 'preto' : null, fundoGrade };
}
