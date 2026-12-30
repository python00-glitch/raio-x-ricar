// Palco 3D: girar o carro, tocar numa parte, ver o conjunto desmontado e abrir cada peça por dentro.
import { T, montarCarro, raioX, novoMat } from './carro3d.js';
import { peca3d, peca3dAberta, geometria, matsPeca } from './pecas3d.js';
import { giroDe } from './montagem.js';
import { lim, mix } from './forma.js';

const FOV = 30, TAN = Math.tan(FOV / 2 * Math.PI / 180), RAD = Math.PI / 180;
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// de onde a câmera olha cada parte: [giro, altura, distância em relação ao comprimento]
const VISTA = {
  frente: [-62, 13, .62], motor: [-48, 30, .62], parabrisa: [-52, 26, .7], 'porta-d': [-16, 10, .6], 'porta-t': [16, 10, .6], traseira: [62, 14, .62], roda: [-26, 10, .52],
  suspensao: [-34, 14, .72], cambio: [-30, 18, .66], embaixo: [34, 14, .8], painel: [58, 22, .6], interior: [52, 24, .74], som: [36, 24, .78], eletrica: [-34, 22, .66], kit: [54, 26, .74],
};
export const FORA = ['frente', 'motor', 'parabrisa', 'porta-d', 'porta-t', 'roda', 'traseira'];
export const DENTRO = ['motor', 'painel', 'interior', 'cambio', 'suspensao', 'embaixo', 'eletrica', 'som', 'kit'];
// giro inicial da peça aberta, conforme o eixo em que ela desmonta
const POSE = { x: [-32, 26], y: [-34, 20], z: [-46, 26] };
const curto = n => { const a = n.replace(/\s*\(.*$/, ''); return a.length > 26 ? a.split(/ ou |, /)[0] : a; };
const suave = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;

export function criarCena(el, { aoTocarZona = () => {}, aoTocarPeca = () => {}, aoTocarParte = () => {}, nomes = {} } = {}) {
  let r;
  try { r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  r.setClearColor(0, 0); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.autoClear = false;
  const tela = r.domElement; tela.className = 'tela3d'; tela.setAttribute('role', 'img'); el.append(tela);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'guias'); svg.setAttribute('aria-hidden', 'true'); el.append(svg);
  const placas = document.createElement('div'); placas.className = 'marcas'; el.append(placas);
  const cena = new T.Scene(), palco = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .05, 80);
  let carro = null, W = 1, H = 1, modo = 'geral', zonaAtual = null, dentro = 0, itens = [], aberta = null, vivo = true, sujo = 40, ult = 0, inicio = 0, girou = false, tempo = 0;
  const alvo = { th: -38, ph: 13, d: 8, c: new T.Vector3(0, .6, 0), rx: 0, fraco: 0, abre: 0 }, at = { th: -90, ph: 22, d: 11, c: new T.Vector3(0, .6, 0), rx: 0, fraco: 0, abre: 0 };
  let zoom = 1, matAtivo = null, mt = 0, mb = 0, dorme = false; const uH = () => Math.max(80, H - mt - mb), cy0 = () => mt + uH() / 2; const mP = matsPeca(), mA = matsPeca(1);

  // chão: anéis e régua de graus, como uma mesa de projeção
  const chao = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tempo: { value: 0 }, fraco: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float tempo, fraco;
      float anel(float r, float a, float e){ float w = fwidth(r); return 1. - smoothstep(e, e + w * 1.5, abs(r - a)); }
      void main(){ float r = length(p), an = atan(p.y, p.x) / 6.28318 + .5; if (r > 1.) discard;
        float g = exp(-r * r * 5.5) * .5, t = fract(an * 120.), wt = fwidth(an * 120.);
        float reg = step(.87, r) * step(r, fract(an * 24.) < .2 ? .93 : .9) * (1. - smoothstep(.1, .1 + min(wt, .5), abs(t - .5)));
        float k = anel(r, .96, .002) + anel(r, .84, .0012) * .6 + anel(r, .6, .001) * .3 + reg * .7;
        k += anel(r, fract(tempo * .07) * .95, .004) * .22 * (1. - fract(tempo * .07));
        gl_FragColor = vec4(mix(vec3(.12, .42, .95), vec3(.66, .87, 1.), min(1., k)), (g + k * .62) * mix(1., .3, fraco)); }`,
  }));
  chao.renderOrder = -2; cena.add(chao);
  const fios = new T.LineSegments(new T.BufferGeometry(), new T.LineDashedMaterial({ color: 0x9fd4ff, transparent: true, opacity: .5, dashSize: .035, gapSize: .028 }));
  fios.frustumCulled = false; fios.renderOrder = 5; palco.add(fios);

  const descartar = o => o.traverse(k => { k.geometry?.dispose(); });
  const olhar = (th, ph) => { const a = th * RAD, b = ph * RAD; return new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); };
  const eixos = (th, ph) => { const e = olhar(th, ph), dir = new T.Vector3(0, 1, 0).cross(e).normalize(); return { e, dir, cima: e.clone().cross(dir) }; };
  function limparItens() { for (const i of itens) { palco.remove(i.g); i.tag.remove(); } itens = []; fios.geometry.dispose(); fios.geometry = new T.BufferGeometry(); fechar(); }
  function fechar() { if (!aberta) return; palco.remove(aberta.o.g); aberta.placas.forEach(b => b.remove()); svg.textContent = ''; aberta = null; }
  function distGeral() { const f = carro.f, raio = f.L * .5 + .28; return Math.max(raio / TAN / Math.min(1.25, W / H), f.A * 1.35 / TAN * H / uH()) + .6; }

  function porCarro(v, M, base) {
    limparItens(); if (carro) { cena.remove(carro.raiz); descartar(carro.raiz); carro = null; }
    if (!v) { modo = 'geral'; placas.textContent = ''; placas._z = null; chao.visible = false; acordar(); return; }
    chao.visible = true;
    try { carro = montarCarro(v, M, base); } catch (e) { console.error('modelo', v.id, e); carro = montarCarro(v); } cena.add(carro.raiz);
    matAtivo = novoMat({ ...carro.com, raiox: { value: .25 }, fraco: { value: 0 } }, { cor: 0x7cc4ff, escuro: 0x1b55b8, alfa: .8, lado: T.DoubleSide, prof: false });
    chao.scale.setScalar(carro.f.L * 1.36); chao.scale.y = 1;
    tela.setAttribute('aria-label', `Modelo 3D: ${v.n} ${v.g}`);
    carro.com.revela.value = calmo() ? 1 : 0; inicio = performance.now(); girou = false;
    Object.assign(at, { th: -96, ph: 24, d: distGeral() * 1.25 }); at.c.set(0, carro.f.A * .42, 0);
    dentro = 0; geral();
  }
  function ativar(z) {
    if (!carro) return;
    for (const l of Object.values(carro.zonas)) for (const m of l) if (m.userData.mat || m.userData.orig) { m.userData.orig ??= m.material; m.material = z && m.userData.zona === z && !m.userData.linha ? matAtivo : m.userData.orig; }
  }
  function geral() {
    modo = 'geral'; zonaAtual = null; zoom = 1; limparItens(); if (!carro) return; ativar(null);
    Object.assign(alvo, { th: girou ? alvo.th : -38, ph: 13, d: distGeral(), rx: dentro, fraco: 0, abre: 0 }); alvo.c.set(0, carro.f.A * .42, 0);
    if (at.th > 120 || at.th < -240) at.th = ((at.th + 180) % 360 + 360) % 360 - 180;
    if (Math.abs(alvo.th) > 180) alvo.th = ((alvo.th + 180) % 360 + 360) % 360 - 180;
    pontos(); acordar();
  }
  function pontos() {
    placas.textContent = '';
    const l = (dentro ? DENTRO : FORA).filter(z => z !== 'porta-t' || carro.f.quatro || carro.v.p === 3);
    placas._z = l.map(z => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ponto'; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = nomes[z] || z;
      b.onclick = () => aoTocarZona(z); placas.append(b); return { z, b, p: carro.pontos[z] };
    });
  }
  const vistaDe = z => { const v = VISTA[z] || VISTA.motor; return carro?.mt && z === 'motor' ? [58, v[1], v[2]] : v; };

  // ---- conjunto desmontado: cada peça sai do lugar dela no carro e para onde dá para ver
  const canto = new T.Vector3(), centro = new T.Vector3();
  function medida(caixa, giro, ax) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const c = Math.cos(giro), s = Math.sin(giro);
    for (let i = 0; i < 8; i++) { const x = i & 1 ? caixa.max.x : caixa.min.x, y = i & 2 ? caixa.max.y : caixa.min.y, z = i & 4 ? caixa.max.z : caixa.min.z; canto.set(x * c + z * s, y, -x * s + z * c); const X = canto.dot(ax.dir), Y = canto.dot(ax.cima); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    return [x1 - x0, y1 - y0];
  }
  // lugares em fileiras desencontradas; cada peça fica com o lugar mais perto de onde ela mora no carro
  function lugares(n) {
    const u = uH(), cols = Math.max(Math.min(2, n), Math.min(6, Math.round(Math.sqrt(n * W / u * .9)))), l = []; let r = n, k = 0, menor = cols > 2 ? cols - 1 : cols;
    while (r > 0) { const q = Math.min(r, k % 2 ? menor : cols); l.push(q); r -= q; k++; }
    const ch = u / l.length, cw = (W - 8) / cols, L = []; l.forEach((q, a) => { for (let b = 0; b < q; b++) L.push([W / 2 + (b - (q - 1) / 2) * cw * (q < cols ? Math.min(1.16, cols / q) : 1) + (q === cols && cols === 2 ? (a % 2 ? .06 : -.06) * cw : 0), mt + ch * (a + .5)]); });
    return { L, ch, cw };
  }
  function arrumar() {
    if (!itens.length) return;
    const v = vistaDe(zonaAtual), ax = eixos(v[0], v[1]), n = itens.length, wpp = 2 * TAN * alvo.d / H, { L, ch, cw } = lugares(n);
    for (const it of itens) { [it.w, it.h] = medida(it.geo.fechada, it.giro, ax); canto.copy(it.anc).sub(alvo.c); it.ix = canto.dot(ax.dir) / wpp; it.iy = -canto.dot(ax.cima) / wpp; }
    const norma = k => { const l = itens.map(i => i[k]), m = l.reduce((a, b) => a + b, 0) / n, e = Math.max(12, ...l.map(x => Math.abs(x - m))); return i => (i[k] - m) / e; }, nx = norma('ix'), ny = norma('iy'), q = itens.map(i => [W / 2 + nx(i) * W * .34, mt + uH() / 2 + ny(i) * uH() * .36]);
    const ord = q.map((_, i) => i).sort((a, b) => q[a][1] - q[b][1] || q[a][0] - q[b][0]), custo = (i, k) => (q[i][0] - L[k][0]) ** 2 + (q[i][1] - L[k][1]) ** 2, de = []; ord.forEach((i, k) => { de[i] = k; });
    for (let t = 0, muda = true; muda && t < 30; t++) { muda = false; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (custo(a, de[b]) + custo(b, de[a]) < custo(a, de[a]) + custo(b, de[b]) - 1) { [de[a], de[b]] = [de[b], de[a]]; muda = true; } }
    const maior = Math.max(...itens.map(i => i.geo.tam));
    itens.forEach((it, i) => {
      const [x, y] = L[de[i]], cabeH = ch - 40, cabeW = cw * .88, f = Math.min(cabeW / it.w, cabeH / it.h) * lim((it.geo.tam / maior) ** .22, .62, 1);
      it.f = f; it.bw = cw - 4; it.bh = Math.min(ch, it.h * f + 34); it.x = x; it.y = y;
      it.pos.copy(alvo.c).addScaledVector(ax.dir, (x - W / 2) * wpp).addScaledVector(ax.cima, -(y - 14 - cy0()) * wpp).addScaledVector(ax.e, ((i % 3) - 1) * .03 * alvo.d); it.s = f * wpp; it.tag.style.width = it.bw.toFixed(0) + 'px';
    });
  }
  function zona(z, lista) {
    if (!carro) return; limparItens(); placas.textContent = ''; placas._z = null;
    const muda = zonaAtual !== z || modo !== 'zona'; modo = 'zona'; zonaAtual = z; zoom = 1;
    const v = vistaDe(z);
    Object.assign(alvo, { th: v[0], ph: v[1], d: Math.max(carro.f.L * v[2] / TAN / Math.min(1.15, W / H) * .62, 3.2), rx: 1, fraco: 1, abre: z.startsWith('porta') ? 1 : 0 });
    alvo.c.copy(carro.pontos[z]); girou = true;
    while (at.th - alvo.th > 180) at.th -= 360; while (at.th - alvo.th < -180) at.th += 360;
    ativar(z);
    itens = lista.map((p, i) => {
      const g = peca3d(p.f, mP); g.visible = false; palco.add(g);
      const tag = document.createElement('button'); tag.type = 'button'; tag.className = 'nome'; tag.textContent = curto(p.n); tag.onclick = () => aoTocarPeca(p.id); placas.append(tag);
      return { id: p.id, f: p.f, g, tag, geo: geometria(p.f), giro: giroDe(z, p.id), anc: carro.ancora({ ...p, z: p.z || z }), pos: new T.Vector3(), s: 1, u: 0, some: 0, nasc: performance.now() + (calmo() ? 0 : (muda ? 420 : 60) + i * 55) };
    });
    arrumar(); acordar(200);
  }

  // ---- peça aberta por dentro
  function peca(f, id = null, giroAntes = 0) {
    if (!f) { if (!aberta) return; aberta.sai = true; const it = itens.find(i => i.id === aberta.id); if (!it) fechar(); else fechar(); for (const i of itens) i.tag.hidden = false; zoom = 1; if (carro) alvo.fraco = modo === 'zona' ? 1 : 0; acordar(); return; }
    if (aberta && aberta.f === f && aberta.id === id) return;
    fechar(); zoom = 1; const o = peca3dAberta(f, mP), it = itens.find(i => i.id === id), geo = o.geo, [ya, pi] = POSE[geo.eixo];
    palco.add(o.g); for (const i of itens) i.tag.hidden = true;
    aberta = { f, id, o, geo, de: it && it.u > .5 ? { p: it.g.position.clone(), q: it.g.quaternion.clone(), s: it.g.scale.x } : null, u: calmo() ? 1 : 0, t: 0, quer: geo.comps.length > 1 ? 1 : 0, nasc: performance.now(), ya, pi, yaA: ya, piA: pi, parte: -1, mexeu: false, esc: 0, cx: 0, cy: 0 };
    aberta.placas = geo.comps.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'parte'; b.textContent = c.n; b.onclick = () => aoTocarParte(aberta?.parte === i ? -1 : i); placas.append(b); return b; });
    aberta.linhas = geo.comps.map(() => { const l = document.createElementNS(svg.namespaceURI, 'polyline'), b = document.createElementNS(svg.namespaceURI, 'circle'); b.setAttribute('r', 2.6); svg.append(l, b); return [l, b]; });
    aberta.lado = geo.comps.map(() => 0); aberta.ly = geo.comps.map(() => null);
    if (carro) alvo.fraco = 1.55; acordar(260);
  }
  function abrir(v) { if (aberta) { aberta.quer = v ? 1 : 0; acordar(200); } }
  function parte(i) {
    if (!aberta) return; aberta.parte = i;
    aberta.o.partes.forEach((g, k) => g.children.forEach(m => { m.material = (i < 0 || i === k ? mP : mA)[m.userData.m]; m.renderOrder = m.material.transparent ? 8 : 7; }));
    aberta.placas.forEach((b, k) => { b.classList.toggle('vale', i === k); b.classList.toggle('apaga', i >= 0 && i !== k); }); aberta.linhas.forEach(([l, b], k) => { const c = i === k ? 'vale' : i >= 0 ? 'apaga' : ''; l.setAttribute('class', c); b.setAttribute('class', c); }); acordar();
  }
  const qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), X1 = new T.Vector3(1, 0, 0), Y1 = new T.Vector3(0, 1, 0), pos = new T.Vector3(), v3 = new T.Vector3();
  function quadroAberta(dt, agora) {
    const a = aberta, geo = a.geo; a.u = Math.min(1, a.u + dt / .75); const vai = agora - a.nasc > 520 || calmo();
    if (vai) a.t = calmo() ? a.quer : lim(a.t + Math.sign(a.quer - a.t) * dt / 1.15); if (Math.abs(a.quer - a.t) < .01) a.t = a.quer;
    const t = suave(a.t), vaiv = a.mexeu || calmo() ? 0 : Math.sin(tempo * .55) * 9, k = 1 - Math.exp(-dt * 9); a.yaA += (a.ya + vaiv - a.yaA) * k; a.piA += (a.pi - a.piA) * k;
    qa.setFromAxisAngle(X1, a.piA * RAD).multiply(qb.setFromAxisAngle(Y1, a.yaA * RAD));
    // enquadra o que está na tela agora
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; a.meios ??= geo.comps.map(() => new T.Vector3());
    a.ret ??= []; geo.comps.forEach((c, i) => { const R = a.ret[i] = [1e9, -1e9, 1e9, -1e9]; a.o.partes[i].position.set(c.d[0] * t, c.d[1] * t, c.d[2] * t); for (let q = 0; q < 8; q++) { v3.set(q & 1 ? c.caixa.max.x : c.caixa.min.x, q & 2 ? c.caixa.max.y : c.caixa.min.y, q & 4 ? c.caixa.max.z : c.caixa.min.z).add(a.o.partes[i].position).applyQuaternion(qa); x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y); R[0] = Math.min(R[0], v3.x); R[1] = Math.max(R[1], v3.x); R[2] = Math.min(R[2], v3.y); R[3] = Math.max(R[3], v3.y); } });
    const dist = 3, alt = 2 * TAN * dist * uH() / H, asp = W / uH(), margem = mix(.86, geo.eixo === 'y' ? .62 : .84, t), sAlvo = Math.min(alt * .84 / (y1 - y0), alt * asp * margem / (x1 - x0)) * zoom, kk = a.esc ? 1 - Math.exp(-dt * 7) : 1;
    a.esc += (sAlvo - a.esc) * kk; a.cx += ((x0 + x1) / 2 - a.cx) * kk; a.cy += ((y0 + y1) / 2 - a.cy) * kk;
    qc.copy(cam.quaternion).multiply(qa); pos.set(-a.cx * a.esc, -a.cy * a.esc, -dist).applyQuaternion(cam.quaternion).add(cam.position);
    const g = a.o.g, u = suave(a.u);
    if (a.de && u < 1) { g.position.lerpVectors(a.de.p, pos, u); g.quaternion.copy(a.de.q).slerp(qc, u); g.scale.setScalar(Math.exp(mix(Math.log(a.de.s), Math.log(a.esc), u))); }
    else { g.position.copy(pos); g.quaternion.copy(qc); g.scale.setScalar(a.esc * (a.de ? 1 : mix(.4, 1, u))); }
    g.updateMatrixWorld(true); nomesDasPartes(a, t);
    return a.u < 1 || a.t !== a.quer || Math.abs(sAlvo - a.esc) > sAlvo * .002 || !a.mexeu;
  }
  // nome de cada componente numa coluna de cada lado, com linha até ele
  function nomesDasPartes(a, t) {
    const mostra = a.geo.comps.length > 1 && t > .55, lados = [[], []]; svg.style.opacity = mostra ? 1 : 0;
    a.geo.comps.forEach((c, i) => {
      v3.copy(c.meio).applyMatrix4(a.o.partes[i].matrixWorld).project(cam); const x = (v3.x * .5 + .5) * W, y = (.5 - v3.y * .5) * H;
      a.placas[i].style.opacity = mostra ? '' : 0; a.placas[i].style.pointerEvents = mostra ? '' : 'none'; a.p ??= []; a.p[i] = [x, y];
    });
    if (!mostra) return;
    const xs = a.p.map(p => p[0]), junto = Math.max(...xs) - Math.min(...xs) < W * .24, ordem = a.p.map((_, i) => i).sort((i, j) => a.p[i][1] - a.p[j][1]), px1 = uH() / (2 * TAN * 3), col = W * .3;
    ordem.forEach((i, k) => { const x = a.p[i][0]; let q = junto ? (k % 2 ? 1 : -1) : x > W / 2 ? 1 : -1; if (a.lado[i] && (junto || Math.abs(x - W / 2) < W * .07)) q = a.lado[i]; a.lado[i] = q; lados[q < 0 ? 0 : 1].push(i); });
    lados.forEach((l, e) => {
      l.sort((i, j) => a.p[i][1] - a.p[j][1]); const hs = l.map(i => a.altB?.[i] ?? ((a.altB ??= [])[i] = a.placas[i].offsetHeight || 24)), ys = [], topo = mt + 4, base = H - mb - 4, soma = hs.reduce((x, y) => x + y + 5, 0);
      // o que a peça ocupa nesta coluna: os nomes vão para o lado livre, em cima ou embaixo dela
      let s0 = 1e9, s1 = -1e9; for (const R of a.ret) { const xa = W / 2 + (R[0] - a.cx) * a.esc * px1 * H / uH(), xb = W / 2 + (R[1] - a.cx) * a.esc * px1 * H / uH(); if (e ? xb > W - col : xa < col) { s0 = Math.min(s0, cy0() - (R[3] - a.cy) * a.esc * px1 * H / uH()); s1 = Math.max(s1, cy0() - (R[2] - a.cy) * a.esc * px1 * H / uH()); } }
      const cima = s0 - topo, baixo = base - s1; let y = topo;
      if (s0 < s1 && Math.max(cima, baixo) >= soma * .8) { y = cima > baixo ? Math.max(topo, s0 - soma) : Math.min(s1 + 6, base - soma); l.forEach((i, k) => { ys[k] = y; y += hs[k] + 5; }); }
      else l.forEach((i, k) => { ys[k] = Math.max(y, a.p[i][1] - hs[k] / 2); y = ys[k] + hs[k] + 5; });
      let fim = base; for (let k = l.length - 1; k >= 0; k--) { if (ys[k] + hs[k] > fim) ys[k] = fim - hs[k]; fim = ys[k] - 5; }
      l.forEach((i, k) => {
        a.ly[i] = a.ly[i] === null ? ys[k] : a.ly[i] + (ys[k] - a.ly[i]) * .25; const b = a.placas[i], larg = (a.largB ??= [])[i] ??= b.offsetWidth, bx = e ? W - 8 - larg : 8, yy = a.ly[i], [px, py] = a.p[i];
        b.style.transform = `translate(${bx.toFixed(1)}px,${yy.toFixed(1)}px)`; const lx = e ? bx - 2 : bx + larg + 2, my = yy + hs[k] / 2, dob = e ? Math.max(px, lx - 14) : Math.min(px, lx + 14);
        a.linhas[i][0].setAttribute('points', `${lx.toFixed(1)},${my.toFixed(1)} ${dob.toFixed(1)},${my.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`); a.linhas[i][1].setAttribute('cx', px.toFixed(1)); a.linhas[i][1].setAttribute('cy', py.toFixed(1));
      });
    });
  }
  function margens([a, b]) { if (a === mt && b === mb) return; mt = a; mb = b; if (carro) { if (modo === 'geral') alvo.d = distGeral(); else arrumar(); } acordar(); }
  function dormir(v) { if (dorme !== v) { dorme = v; if (!v) acordar(); } }
  function raiox(l) { dentro = l ? 1 : 0; if (modo === 'geral' && carro) { alvo.rx = dentro; pontos(); } acordar(); }
  function acordar(n = 90) { sujo = Math.max(sujo, n); }

  // ---- quadro a quadro
  function quadro(agora) {
    if (!vivo) return; requestAnimationFrame(quadro);
    const dt = Math.min(.14, (agora - ult) / 1000 || .016);
    if ((!carro && !aberta) || dorme || document.hidden || W < 4) { ult = agora; if (!carro && !aberta && sujo > 0) { sujo = 0; r.clear(); } return; }
    if (sujo <= 0 && (calmo() || agora - ult < 48)) return;      // parado: poupa bateria
    ult = agora; sujo--; tempo += dt;
    const k = calmo() ? 1 : 1 - Math.exp(-dt * 5.2);
    if (carro && !girou && modo === 'geral' && !calmo() && agora - inicio > 1500) alvo.th += dt * 7;
    for (const c of ['th', 'ph', 'rx', 'fraco', 'abre']) at[c] += (alvo[c] - at[c]) * k;
    at.d += (alvo.d * (modo === 'geral' ? zoom : 1) - at.d) * k; at.c.lerp(alvo.c, k);
    if (carro) {
      const com = carro.com; com.tempo.value = tempo; chao.material.uniforms.tempo.value = tempo; com.fraco.value = at.fraco; chao.material.uniforms.fraco.value = Math.min(1, at.fraco);
      if (com.revela.value < 1) { com.revela.value = lim((agora - inicio - 250) / 1500); sujo = Math.max(sujo, 3); }
      raioX(carro, at.rx); carro.linhaInt.opacity = Math.max(0, mix(.5, .16, at.fraco)) * at.rx;
      for (const p of carro.portas) p.rotation.y = -p.userData.s * (p.userData.zona === zonaAtual && p.userData.s > 0 ? .62 : 0) * at.abre;
    }
    const o = olhar(at.th, at.ph); cam.aspect = W / H; cam.setViewOffset(W, H, 0, H / 2 - cy0(), W, H);
    cam.position.copy(at.c).addScaledVector(o, at.d); cam.lookAt(at.c); cam.updateMatrixWorld();
    if (itens.length) {
      const linhas = []; let mexe = false;
      for (const it of itens) {
        if (agora >= it.nasc && it.u < 1) { it.u = calmo() ? 1 : Math.min(1, it.u + dt / .95); mexe = true; }
        const quer = aberta ? 1 : 0; if (it.some !== quer) { it.some = calmo() ? quer : lim(it.some + (quer ? dt / .28 : -dt / .4)); mexe = true; }
        const u = suave(it.u), vis = it.u > 0 && it.some < 1 && it.id !== aberta?.id; it.g.visible = vis;
        if (vis) { it.g.position.lerpVectors(it.anc, it.pos, u); it.g.rotation.y = it.giro + (calmo() ? 0 : Math.sin(tempo * .7 + it.x) * .1); it.g.scale.setScalar(Math.max(1e-4, mix(Math.min(1, it.s), it.s, u) * (1 - it.some))); if (!aberta) linhas.push(it.anc.x, it.anc.y, it.anc.z, it.g.position.x, it.g.position.y, it.g.position.z); }
        const mostra = it.u > .8 && !aberta; it.tag.style.opacity = mostra ? 1 : 0;
        if (mostra) { v3.copy(it.pos).project(cam); const x = (v3.x * .5 + .5) * W, y = (.5 - v3.y * .5) * H + (it.bh - 32) / 2 + 3; it.tag.style.transform = `translate(${(x - it.bw / 2).toFixed(1)}px,${y.toFixed(1)}px)`; }
      }
      fios.visible = linhas.length > 0; if (linhas.length) { const p = fios.geometry.getAttribute('position'); if (p && p.array.length === linhas.length) { p.array.set(linhas); p.needsUpdate = true; } else { fios.geometry.dispose(); fios.geometry = new T.BufferGeometry(); fios.geometry.setAttribute('position', new T.Float32BufferAttribute(linhas, 3)); } fios.computeLineDistances(); }
      if (mexe) sujo = Math.max(sujo, 4);
    } else fios.visible = false;
    if (aberta && quadroAberta(dt, agora)) sujo = Math.max(sujo, 3);
    if (placas._z) etiquetas();
    if (['th', 'ph', 'd', 'rx', 'fraco'].some(c => Math.abs(alvo[c] * (c === 'd' && modo === 'geral' ? zoom : 1) - at[c]) > .004)) sujo = Math.max(sujo, 2);
    r.clear(); r.render(cena, cam); if (itens.length || aberta) { r.clearDepth(); r.render(palco, cam); }
  }
  function etiquetas() {
    const l = placas._z.map(e => { v3.copy(e.p); const d = v3.distanceTo(cam.position); v3.project(cam); return { ...e, d, x: (v3.x * .5 + .5) * W, y: (.5 - v3.y * .5) * H, e }; }).sort((a, b) => a.d - b.d);
    const cheio = [], meio = at.d, bolas = l.filter(m => dentro || m.d <= meio + .55), mostra = carro.com.revela.value > .9;
    for (const m of l) {
      const larg = m.e.larg ||= m.b.lastChild.offsetWidth, atras = !dentro && m.d > meio + .55; let lugar = null;
      // tenta a etiqueta ao lado, depois em cima e embaixo do ponto
      if (!atras) for (const [dx, dy] of m.x > W / 2 ? [[-larg - 13, 0], [13, 0], [-larg / 2, -27], [-larg / 2, 27], [-larg * .8, -27], [-larg * .8, 27], [-larg * .2, -27], [-larg * .2, 27], [-larg / 2, -52], [-larg / 2, 52]] : [[13, 0], [-larg - 13, 0], [-larg / 2, -27], [-larg / 2, 27], [-larg * .2, -27], [-larg * .2, 27], [-larg * .8, -27], [-larg * .8, 27], [-larg / 2, -52], [-larg / 2, 52]]) {
        const c = [m.x + dx, m.y + dy - 13, m.x + dx + larg, m.y + dy + 13];
        if (c[0] > 3 && c[2] < W - 3 && c[1] > 3 && c[3] < H - (c[2] > W - 175 ? 60 : 3) && !cheio.some(o => c[0] < o[2] + 3 && c[2] > o[0] - 3 && c[1] < o[3] + 2 && c[3] > o[1] - 2) && !bolas.some(b => b.b !== m.b && b.x > c[0] - 22 && b.x < c[2] + 22 && b.y > c[1] - 8 && b.y < c[3] + 8)) { lugar = [dx, dy]; cheio.push(c); break; }
      }
      m.b.className = 'ponto' + (!lugar ? ' so' : lugar[1] < -30 ? ' cima longe' : lugar[1] < 0 ? ' cima' : lugar[1] > 30 ? ' baixo longe' : lugar[1] > 0 ? ' baixo' : '') + (atras || !mostra ? ' some' : ''); m.b.tabIndex = atras ? -1 : 0;
      if (lugar) m.b.lastChild.style.transform = `translate(${lugar[0].toFixed(1)}px,${lugar[1] - 13}px)`;
      m.b.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`;
    }
  }
  // ---- toque
  const dedos = new Map(); let ini = null;
  const sep = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); const g = aberta || alvo; if (dedos.size === 1) ini = { x: e.clientX, y: e.clientY, t: performance.now(), a: aberta ? g.ya : g.th, b: aberta ? g.pi : g.ph, andou: 0 }; else ini = { ...ini, pinca: sep(), z: zoom, andou: 99 }; });
  tela.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId) || !ini) return; const a = dedos.get(e.pointerId); ini.andou += Math.hypot(e.clientX - a[0], e.clientY - a[1]); dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2 && ini.pinca) { zoom = aberta ? lim(ini.z * sep() / ini.pinca, .6, 3) : lim(ini.z * ini.pinca / sep(), .42, 1.25); acordar(); return; }
    if (dedos.size === 1 && ini.andou > 6 && !ini.pinca) {
      const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
      if (aberta) { if (!aberta.mexeu) { aberta.mexeu = true; ini.a = aberta.yaA - dx * .5; } aberta.ya = ini.a + dx * .5; aberta.pi = lim(ini.b + dy * .4, -80, 80); }
      else { girou = true; const v = vistaDe(zonaAtual); alvo.th = ini.a - dx * .42; if (modo === 'zona') alvo.th = lim(alvo.th, v[0] - 50, v[0] + 50); alvo.ph = lim(ini.b + dy * .25, 2, 78); }
      acordar();
    }
  });
  const solta = e => {
    if (!dedos.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && ini && ini.andou < 9 && performance.now() - ini.t < 600) tocar(e);
    if (!dedos.size) ini = null; else { const p = [...dedos.values()][0]; ini = { ...ini, x: p[0], y: p[1], a: aberta ? aberta.ya : alvo.th, b: aberta ? aberta.pi : alvo.ph, pinca: 0 }; }
  };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
  tela.addEventListener('wheel', e => { e.preventDefault(); zoom = aberta ? lim(zoom / (1 + e.deltaY * .001), .6, 3) : lim(zoom * (1 + e.deltaY * .001), .42, 1.25); acordar(); }, { passive: false });
  const raio = new T.Raycaster();
  function tocar(e) {
    const c = tela.getBoundingClientRect(), x = e.clientX - c.left, y = e.clientY - c.top; raio.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam);
    if (aberta) { const h = raio.intersectObjects(aberta.o.g.children, true)[0], i = h ? h.object.userData.i : -1; return aoTocarParte(i === aberta.parte ? -1 : i); }
    if (!carro) return;
    if (modo === 'zona') {
      let m = null, md = 1e9; for (const it of itens) { v3.copy(it.pos).project(cam); const dx = Math.abs((v3.x * .5 + .5) * W - x), dy = Math.abs((.5 - v3.y * .5) * H - y); if (dx < it.bw / 2 + 6 && dy < it.bh / 2 + 6) { const d = Math.hypot(dx / it.bw, dy / it.bh); if (d < md) { md = d; m = it; } } }
      if (m) aoTocarPeca(m.id); return;
    }
    const alvoR = dentro ? carro.dentro.children.filter(o => o.isMesh) : carro.clic, h = raio.intersectObjects(alvoR, false)[0]; if (!h) return;
    let z = h.object.userData.zona;
    if (!z) { const f = carro.f, u = h.point.x / f.L + .5; z = h.point.y > f.A * .9 ? 'parabrisa' : u < f.d0 ? 'frente' : u < f.d1 ? 'porta-d' : u < f.d2 && f.quatro ? 'porta-t' : 'traseira'; }
    aoTocarZona(z);
  }
  function medir() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; r.setSize(w, h, false); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); if (carro) { if (modo === 'geral') alvo.d = distGeral(); else arrumar(); } if (aberta) { aberta.largB = aberta.altB = undefined; aberta.lado.fill(0); } acordar(); }
  const ro = new ResizeObserver(medir); ro.observe(el); medir();
  tela.addEventListener('webglcontextlost', e => e.preventDefault());
  tela.addEventListener('webglcontextrestored', () => acordar());
  requestAnimationFrame(quadro);
  return { carro: porCarro, geral, zona, peca, abrir, parte, raiox, margens, dormir, acordar, get modo() { return modo; }, estado: () => ({ modo, zonaAtual, sel: aberta?.id ?? null, aberta: aberta && { f: aberta.f, t: aberta.t, parte: aberta.parte }, n: itens.length, tri: r.info.render.triangles, calls: r.info.render.calls }), fim() { vivo = false; ro.disconnect(); r.dispose(); } };
}

// fotinho 3D de cada tipo de peça, para as listas
let mr, mc, mm; const fotos = new Map();
export const componentes = f => { try { return geometria(f).comps.map(c => c.n); } catch { return []; } };
export function miniatura(f) {
  if (fotos.has(f)) return fotos.get(f);
  try {
    if (!mr) { mr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); mr.setSize(128, 128); mr.setClearColor(0, 0); mc = new T.PerspectiveCamera(24, 1, .001, 40); mm = matsPeca(); }
    const s = new T.Scene(), g = peca3d(f, mm), geo = geometria(f), [ya, pi] = POSE[geo.eixo]; g.rotation.set(pi * RAD, 0, 0); g.children.forEach(m => { m.rotation.y = ya * RAD; }); s.add(g); g.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), d = b.getSize(new T.Vector3()), D = Math.max(d.x, d.y) / 2 / Math.tan(12 * RAD) * 1.08 + d.z / 2;
    mc.position.set(c.x, c.y, c.z + D); mc.near = D / 40; mc.far = D * 4; mc.updateProjectionMatrix(); mr.render(s, mc);
    const u = mr.domElement.toDataURL('image/webp', .86); fotos.set(f, u); return u;
  } catch { return ''; }
}
