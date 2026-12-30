// Estúdio: usa o motor 3D do próprio app para gravar cenas quadro a quadro (sem relógio: tudo depende do tempo pedido).
import { T, montarCarro, raioX } from '../../js/carro3d.js';
import { peca3dAberta, matsPeca } from '../../js/pecas3d.js';
import { malhaDe } from '../../js/reais.js';
import { D, carregar } from '../../js/dados.js';
export { T, D, raioX };
export const RAD = Math.PI / 180, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const suave = k => { k = lim(k); return k * k * (3 - 2 * k); }, forte = k => { k = lim(k); return k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; }, chega = k => 1 - (1 - lim(k)) ** 4;
export const trecho = (t, a, b, f = suave) => f((t - a) / (b - a));                        // 0 antes de a, 1 depois de b
export const mola = (t, a, f = 2.6, q = 6) => t < a ? 0 : 1 - Math.exp(-(t - a) * q) * Math.cos((t - a) * f * 2 * Math.PI * .5);
export const pronto = () => Promise.all([carregar('/data/'), document.fonts.load('800 40px "Saira Estreita"'), document.fonts.load('600 20px Saira')]);

export function criarPalco(W, H, ss = 2) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  r.setPixelRatio(ss); r.setSize(W, H, false); r.setClearColor(0, 0); r.autoClear = false; const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, .02, 200);
  return { r, cena, cam, W, H, tela: r.domElement };
}
export function mirar(cam, [x, y, z], th, ph, d, rol = 0) {
  const a = th * RAD, b = ph * RAD; cam.position.set(x + Math.sin(a) * Math.cos(b) * d, y + Math.sin(b) * d, z + Math.cos(a) * Math.cos(b) * d); cam.up.set(0, 1, 0); cam.lookAt(x, y, z); if (rol) cam.rotateZ(rol * RAD); cam.updateMatrixWorld();
}
export function criarChao(L) {
  const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tempo: { value: 0 }, forca: { value: 1 }, abre: { value: 1 } },
    vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float tempo, forca, abre;
      float anel(float r, float a, float e){ float w = fwidth(r); return 1. - smoothstep(e, e + w * 1.5, abs(r - a)); }
      void main(){ float r = length(p) / max(.001, abre), an = atan(p.y, p.x) / 6.28318 + .5; if (r > 1.) discard; float ag = fract(an + tempo * .006);
        float g = exp(-r * r * 5.5) * .55, t = fract(ag * 120.), wt = fwidth(an * 120.); float reg = step(.87, r) * step(r, fract(ag * 24.) < .2 ? .93 : .9) * (1. - smoothstep(.1, .1 + min(wt, .5), abs(t - .5)));
        float k = anel(r, .96, .002) + anel(r, .84, .0012) * .6 + anel(r, .6, .001) * .3 + reg * .7; float o = fract(tempo * .22); k += anel(r, o * .95, .004) * .5 * (1. - o);
        gl_FragColor = vec4(mix(vec3(.12, .42, .95), vec3(.66, .87, 1.), min(1., k)), (g + k * .62) * forca); }` }));
  m.renderOrder = -2; m.scale.set(L * 1.36, 1, L * 1.36); return m;
}
export async function porCarro(id) {
  const v = D.v.get(id), { M, base } = await malhaDe(v, D), c = montarCarro(v, M, base); c.com.revela.value = 1; raioX(c, 0); return c;
}
export function pintarCarro(c, t, { rx = 0, revela = 1, fraco = 0, porta = 0 } = {}) {
  c.com.tempo.value = t; c.com.revela.value = revela; c.com.fraco.value = fraco; raioX(c, rx); c.linhaInt.opacity = mix(.5, .16, lim(fraco)) * rx; for (const p of c.portas) p.rotation.y = -p.userData.s * (p.userData.s > 0 ? .85 : 0) * porta;
}
const mats = matsPeca(); const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0);
/** peça que abre: por(x, y, z, tamanho, quanto abriu, giro, inclinação) */
export function porPeca(f) {
  const o = peca3dAberta(f, mats), geo = o.geo, g = new T.Group(); g.add(o.g); const v = new T.Vector3(), c = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
  const caixa = t => { const b = new T.Box3(); geo.comps.forEach(p => { v.set(...p.d).multiplyScalar(t); b.union(p.caixa.clone().translate(v)); }); return b; }, ab = caixa(1), fe = caixa(0), tam = b => b.getSize(new T.Vector3()).length();
  return { g, geo, nomes: geo.comps.map(k => k.n), por(x, y, z, s, t, ya, pi) {
    geo.comps.forEach((k, i) => { o.partes[i].position.set(...k.d).multiplyScalar(t); }); const e = s / mix(tam(fe), tam(ab), t * .8); fe.getCenter(c).lerp(ab.getCenter(v), t);
    o.g.position.copy(c).multiplyScalar(-1); g.scale.setScalar(e); g.quaternion.copy(q1.setFromAxisAngle(X, pi * RAD).multiply(q2.setFromAxisAngle(Y, ya * RAD))); g.position.set(x, y, z); g.updateMatrixWorld(true);
  }, meio(i, cam, W, H) { const k = geo.comps[i]; v.copy(k.meio).applyMatrix4(o.partes[i].matrixWorld).project(cam); return [(v.x * .5 + .5) * W, (.5 - v.y * .5) * H]; } };
}
