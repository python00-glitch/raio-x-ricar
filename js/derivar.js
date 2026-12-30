// Carro sem modelo 3D pronto: pega a malha real mais parecida e leva cada ponto para o perfil do carro certo.
// Depois alisa a frente e a traseira, que recebem farol, grade e lanterna desenhados para ele.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, suave = t => { t = lim(t); return t * t * (3 - 2 * t); };
// interpolação que não ondula nem volta para trás (Fritsch-Carlson)
function mono(xs, ys) {
  const p = xs.map((x, i) => [x, ys[i]]).sort((a, b) => a[0] - b[0]).filter((q, i, l) => !i || q[0] - l[i - 1][0] > .004), n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push(Math.max(.02, (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0])));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= p[0][0]) return p[0][1] + (x - p[0][0]) * m[0]; if (x >= p[n - 1][0]) return p[n - 1][1] + (x - p[n - 1][0]) * m[n - 1];
    let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = p[i][1], b = p[i + 1][1];
    return a * (1 + 2 * t) * (1 - t) ** 2 + h * m[i] * t * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + h * m[i + 1] * t * t * (t - 1);
  };
}
const RODA = new Set([6, 7]);                             // classes aro e pneu

export function derivar(M, vb, lm, v, f, op = {}) {
  const [Lb, Wb, Ab] = vb.d.map(k => k / 1000), { L, La, A, P } = f, e = M.esc, nv = M.nv, pos = new Float32Array(nv * 3), U = x => x / Lb + .5;
  const xfb = U(M.r[0]), xrb = U(M.r[1]), rb = M.r[2], db = M.d.length ? M.d : [.3, .57, .78], gt = f.cacamba ? P.gx : P.gx;
  // ---- para onde vai cada altura do carro, da roda ao teto
  const dt = [f.d0, f.d1, f.d2 > f.d1 + .02 ? f.d2 : null];
  const ab = rb * 1.2 / Lb, an = f.rr * 1.2 / L;
  const baixo = mono([0, xfb - ab, xfb, xfb + ab, Math.max(db[1], xfb + ab + .06), xrb - ab, xrb, xrb + ab, 1], [0, f.xf - an, f.xf, f.xf + an, Math.max(dt[1], f.xf + an + .06), f.xr - an, f.xr, f.xr + an, 1]);
  const meio = mono([0, lm.cx, db[1], lm.gx, 1], [0, P.cx, dt[1], Math.min(P.gx, .985), 1]);
  const teto = mono([0, lm.wx, db[1], lm.rx, 1], [0, P.wx, mix(dt[1], (P.wx + P.rx) / 2, .15), P.rx, 1]);
  const topoB = u => { const q = lim(u) * (lm.t.length - 1), i = Math.min(lm.t.length - 2, q | 0); return mix(lm.t[i], lm.t[i + 1], q - i); };
  const cinB = u => mix(lm.b0, lm.b1, lim((u - lm.cx) / (lm.gx - lm.cx))), roofB = Math.max(...lm.t), kr = f.rr / rb;
  const levar = (x, y, z, roda) => {
    const u = U(x), h = y / Ab;
    if (roda) { const fr = Math.abs(u - xfb) < Math.abs(u - xrb), c = fr ? M.r[0] : M.r[1], n = ((fr ? f.xf : f.xr) - .5) * L, s = Math.sign(z), b = Wb / 2 - Math.abs(z); return [n + (x - c) * kr, rb * kr + (y - rb) * kr, s * (La / 2 - b * Math.min(1.15, La / Wb))]; }
    const s = lim((h - cinB(u)) / (roofB - cinB(u))), a = lim((h - .4) / .22), un = mix(mix(baixo(u), meio(u), suave(a)), teto(u), h > cinB(u) ? s : 0);
    const tb = Math.max(topoB(u), .3), cb = Math.min(cinB(u), tb - .03), tt = f.yt(lim(un)), ct = Math.min(f.cintura(un), tt - .03), ra = rb * 1.2 / Ab, ro = f.rr * 1.2 / A; let yn;
    // perto da roda a altura também segue o arco novo
    const yb = .13, pe = [[yb, f.yb], [Math.min(ra + rb / Ab, cb - .06), Math.min(ro + f.rr / A, ct - .06)], [cb, ct], [tb, tt]];
    if (h > tb) yn = tt + (h - tb) * .7; else if (h < yb) yn = h * f.yb / yb; else { let i = 0; while (i < 2 && h > pe[i + 1][0]) i++; yn = mix(pe[i][1], pe[i + 1][1], (h - pe[i][0]) / Math.max(1e-4, pe[i + 1][0] - pe[i][0])); }
    return [(un - .5) * L, yn * A, z * La / Wb];
  };
  const ehRoda = new Uint8Array(nv); for (const [z, c, s, v0, n] of M.g) if (z === 'roda') ehRoda.fill(1, v0, v0 + n);
  for (let i = 0; i < nv; i++) { const p = levar(M.pos[i * 3] * e, M.pos[i * 3 + 1] * e, M.pos[i * 3 + 2] * e, ehRoda[i]); pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; }
  // ---- casca lisa da frente e da traseira, medida em ângulo e altura a partir de um eixo dentro do carro
  const NT = 72, NY = 60, H1 = A * .85;
  const casca = lado => {                                 // lado -1 frente, 1 traseira
    const fundo = lado < 0 ? .62 : f.cacamba ? .3 : .52, xc = lado * (L / 2 - fundo), r = new Float32Array((NT + 1) * (NY + 1)), marca = (x, y, z) => { const dx = (x - xc) * lado, t = Math.atan2(Math.abs(z), dx) / (Math.PI / 2); if (t > 1.02 || y < 0 || y > H1) return; const i = Math.round(t * NT), j = Math.round(y / H1 * NY), d = Math.hypot(dx, z), k = Math.min(i, NT) * (NY + 1) + j; if (d > r[k]) r[k] = d; };
    for (const [z, c, s, v0, n, i0, ni] of M.g) {
      if (z === 'roda' || RODA.has(c)) continue;
      for (let i = i0; i < i0 + ni; i += 3) {
        const a = (v0 + M.ind[i]) * 3, b = (v0 + M.ind[i + 1]) * 3, d = (v0 + M.ind[i + 2]) * 3; if ((pos[a] - xc) * lado < -.05 && (pos[b] - xc) * lado < -.05) continue;
        const tam = Math.max(Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]), Math.hypot(pos[a] - pos[d], pos[a + 1] - pos[d + 1], pos[a + 2] - pos[d + 2])), N = Math.min(40, Math.ceil(tam / .014));
        for (let p = 0; p <= N; p++) for (let q = 0; q <= N - p; q++) { const w1 = p / N, w2 = q / N, w0 = 1 - w1 - w2; marca(pos[a] * w0 + pos[b] * w1 + pos[d] * w2, pos[a + 1] * w0 + pos[b + 1] * w1 + pos[d + 1] * w2, pos[a + 2] * w0 + pos[b + 2] * w1 + pos[d + 2] * w2); }
      }
    }
    const at = (i, j) => r[i * (NY + 1) + j];
    for (let i = 0; i <= NT; i++) for (let vez = 0; vez < 2; vez++) for (let j = vez ? NY - 1 : 1; vez ? j >= 0 : j <= NY; j += vez ? -1 : 1) { const k = i * (NY + 1) + j; if (!r[k]) r[k] = r[k + (vez ? 1 : -1)]; }
    let g = r; const passo = (di, dj) => { const n = new Float32Array(g.length); for (let i = 0; i <= NT; i++) for (let j = 0; j <= NY; j++) { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { let a = Math.abs(i + di * k), b = lim(j + dj * k, 0, NY); if (a > NT) a = 2 * NT - a; const q = Math.exp(-k * k / 5); s += g[a * (NY + 1) + b] * q; w += q; } n[i * (NY + 1) + j] = s / w; } g = n; };
    passo(1, 0); passo(0, 1); passo(1, 0); passo(0, 1);
    const raio = (t, y) => { const a = lim(t) * NT, b = lim(y / H1) * NY, i = Math.min(NT - 1, a | 0), j = Math.min(NY - 1, b | 0), p = a - i, q = b - j, G = (m, n) => g[m * (NY + 1) + n]; return mix(mix(G(i, j), G(i, j + 1), q), mix(G(i + 1, j), G(i + 1, j + 1), q), p); };
    const ponto = (t, y, o = 0) => { const R = raio(t, y) + o, an = t * Math.PI / 2; return [xc + lado * R * Math.cos(an), y, R * Math.sin(an)]; };
    // contorno por comprimento: s = 0 no meio do carro, cresce até dar a volta no canto
    const fila = new Map(), contorno = y => { const j = Math.round(y / H1 * 120); let c = fila.get(j); if (!c) { c = [[0, 0]]; let ant = ponto(0, y), s = 0; for (let i = 1; i <= 60; i++) { const p = ponto(i / 60, y); s += Math.hypot(p[0] - ant[0], p[2] - ant[2]); c.push([s, i / 60]); ant = p; } fila.set(j, c); } return c; };
    return { xc, lado, raio, ponto, contorno, em: (z, y, o) => { const c = contorno(y), s = Math.abs(z); let i = 1; while (i < c.length - 1 && c[i][0] < s) i++; const t = mix(c[i - 1][1], c[i][1], lim((s - c[i - 1][0]) / Math.max(1e-6, c[i][0] - c[i - 1][0]))), p = ponto(t, y, o); if (z < 0) p[2] = -p[2]; return p; } };
  };
  const cf = casca(-1), ct = casca(1), topoF = Math.min(P.ny, f.yt(.03)) * A - .015, topoT = (f.cacamba || 'sc'.includes(v.c) ? P.dy - .01 : Math.min(P.dy + .03, P.gy - .02)) * A;
  const peso = (c, x, y, z) => { const dx = (x - c.xc) * c.lado; if (dx < -.02) return 0; const t = Math.atan2(Math.abs(z), dx) / (Math.PI / 2), top = c === cf ? topoF : topoT; return (1 - suave((t - .72) / .2)) * suave((y - A * .1) / .05) * (1 - suave((y - top) / .035)); };
  const alisa = (c, i) => { const x = pos[i], y = pos[i + 1], z = pos[i + 2], w = peso(c, x, y, z); if (w < .01) return 0; const dx = (x - c.xc) * c.lado, d = Math.hypot(dx, z), t = Math.atan2(Math.abs(z), dx) / (Math.PI / 2), R = c.raio(t, y); if (d < R - .13) return 0; const n = mix(d, R, d > R ? Math.min(1, w * 5) : w) / d; pos[i] = c.xc + c.lado * dx * n; pos[i + 2] = z * n; return w; };
  const mexido = new Float32Array(nv); for (let i = 0; i < nv; i++) if (!ehRoda[i]) mexido[i] = Math.max(alisa(cf, i * 3), alisa(ct, i * 3));
  // ---- normais novas, com vinco de 40 graus só onde a malha já tinha
  const nor = new Float32Array(nv * 3); for (const [z, c, s, v0, n, i0, ni] of M.g) for (let i = i0; i < i0 + ni; i += 3) {
    const a = (v0 + M.ind[i]) * 3, b = (v0 + M.ind[i + 1]) * 3, d = (v0 + M.ind[i + 2]) * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[d] - pos[a], wy = pos[d + 1] - pos[a + 1], wz = pos[d + 2] - pos[a + 2]; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, q = ux * wy - uy * wx;
    for (const k of [a, b, d]) { const ref = M.nor[k] * x + M.nor[k + 1] * y + M.nor[k + 2] * q < 0 ? -1 : 1; nor[k] += x * ref; nor[k + 1] += y * ref; nor[k + 2] += q * ref; }
  }
  for (let i = 0; i < nv; i++) {
    const k = i * 3; let l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= l; nor[k + 1] /= l; nor[k + 2] /= l;
    if (mexido[i] > .5) { // na casca lisa a normal vem da própria casca, sem emendas
      const c = pos[k] < 0 ? cf : ct, dx = (pos[k] - c.xc) * c.lado, t = Math.atan2(Math.abs(pos[k + 2]), dx) / (Math.PI / 2), y = pos[k + 1], a = c.ponto(Math.max(0, t - .02), y), b = c.ponto(Math.min(1, t + .02), y), d = c.ponto(t, y - .03), g = c.ponto(t, y + .03), sz = pos[k + 2] < 0 ? -1 : 1;
      const p = [b[0] - a[0], 0, (b[2] - a[2]) * sz], q = [g[0] - d[0], g[1] - d[1], (g[2] - d[2]) * sz]; const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; l = Math.hypot(...n) || 1; const s = n[0] * c.lado < 0 ? -1 : 1; for (let j = 0; j < 3; j++) nor[k + j] = n[j] / l * s;
    }
  }
  // ---- farol, lanterna e grade da base viram lataria: o desenho deste carro entra por cima
  // restos de emblema, moldura e barra da base saem; o que ficar embaixo da soleira também
  const duas = v.p <= 2 && M.d.length > 2, Z = z => (duas && z === 'porta-t' ? 'traseira' : z);   // base de 4 portas para carro de 2: a de trás vira lateral fixa
  const g = [], ind = [], chao = (f.yb - .035) * A;
  for (const [z, c, s, v0, n, i0, ni] of M.g) {
    if (z === 'roda') continue; const ponta = z === 'frente' || z === 'traseira' || z === 'motor', de = ind.length;
    for (let i = i0; i < i0 + ni; i += 3) {
      const q = [M.ind[i], M.ind[i + 1], M.ind[i + 2]], k = q.map(a => (v0 + a) * 3), cx = (pos[k[0]] + pos[k[1]] + pos[k[2]]) / 3, cy = (pos[k[0] + 1] + pos[k[1] + 1] + pos[k[2] + 1]) / 3, cz = (pos[k[0] + 2] + pos[k[1] + 2] + pos[k[2] + 2]) / 3;
      if (Math.max(pos[k[0] + 1], pos[k[1] + 1], pos[k[2] + 1]) < chao) continue;
      if (ponta && c >= 2 && c <= 6 && (Math.max(peso(cf, cx, cy, cz), peso(ct, cx, cy, cz)) > .5 || (Math.abs(cz) < .2 && Math.abs(cx) > L * .36))) continue;
      ind.push(...q);
    }
    if (ind.length > de) g.push([Z(z), ponta && !s && c > 1 && c < 7 ? 0 : c > 2 && c < 6 ? 0 : c, s, v0, n, de, ind.length - de]);
  }
  const l = [], lin = []; let o = 0;
  for (const [z, s, ns] of M.l) {
    const novo = [], ini = lin.length; for (const n of ns) {
      let at = []; const fecha = () => { if (at.length > 1) { novo.push(at.length); for (const p of at) lin.push(...p); } at = []; };
      for (let i = 0; i < n; i++, o += 3) { const X = M.lin[o] * e, Y = M.lin[o + 1] * e, Z = M.lin[o + 2] * e, p = levar(X, Y, Z, z === 'roda'); const w = z === 'roda' ? 0 : Math.max(peso(cf, ...p), peso(ct, ...p)); if (w > .25) fecha(); else at.push(p); } fecha();
    } if (z === 'roda' || (duas && z === 'porta-t')) lin.length = ini; else if (novo.length) l.push([z, s, novo]);
  }
  const d = (duas ? db.slice(0, 2) : db).map((u, i) => mix(baixo(u), meio(u), .4)), pd = M.p.filter(q => !duas || q[0] !== 'porta-t').map(([z, s, x, zz]) => [z, s, (mix(baixo(U(x)), meio(U(x)), .3) - .5) * L, zz * La / Wb]);
  return { ...M, ind: new Uint16Array(ind), topoF, topoT, sr: 1, esc: 1, pos, nor, unit: 1, lin: new Float32Array(lin), l, g, p: pd, d, r: [(f.xf - .5) * L, (f.xr - .5) * L, f.rr], cf, ct, meia: La / 2, A };
}
