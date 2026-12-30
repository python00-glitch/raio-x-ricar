// Carros com modelo 3D de verdade (modelos/<id>.bin). Carrega só quando o carro é aberto.
let lista = null, marcos = null; const guardados = new Map();
export async function listaReais() { try { lista ??= await (await fetch('./data/modelos.json')).json(); } catch { lista = null; return {}; } return lista; }
export async function carregarReal(id) {
  const l = await listaReais(); if (!l[id]) return null; id = l[id].f; if (guardados.has(id)) return guardados.get(id);
  for (let n = 0; ; n++) {
    try {
      const r = await fetch(`./modelos/${id}.bin`); if (!r.ok) throw new Error(r.status);
      const m = abrir(await r.arrayBuffer()); if (guardados.size > 3) guardados.delete(guardados.keys().next().value); guardados.set(id, m); return m;
    } catch (e) { if (n > 1) { console.warn('modelo', id, e); return null; } await new Promise(r => setTimeout(r, 600 * (n + 1))); }
  }
}
// a malha de um carro: a dele mesmo, ou a mais parecida já com os pontos de referência para virar o carro certo
export async function malhaDe(v, D) {
  const M = v.cara ? null : await carregarReal(v.id); if (M) return { M, base: null };
  const b = v.cara?.b; if (!b) return { M: null, base: null };
  try { marcos ??= await (await fetch('./data/bases.json')).json(); } catch { return { M: null, base: null }; }
  const B = await carregarReal(b); return B && marcos[b] ? { M: B, base: { v: D.v.get(b), lm: marcos[b] } } : { M: null, base: null };
}
export async function credito(v) { const l = await listaReais(), id = l[v.id] ? v.id : v.cara?.b; return l[id] ? { ...l[id], proprio: !!l[v.id] } : null; }
function abrir(buf) {
  const tam = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, tam))); let o = 4 + tam;
  const pegar = (Tipo, n) => { const a = new Tipo(buf, o, n); o += Math.ceil(n * Tipo.BYTES_PER_ELEMENT / 4) * 4; return a; };
  h.pos = pegar(Int16Array, h.nv * 3); h.nor = pegar(Int8Array, h.nv * 3); h.lin = pegar(Int16Array, h.nl * 3); h.ind = pegar(Uint16Array, h.ni); return h;
}
const CLASSES = ['painel', 'vidro', 'preto', 'luz', 'freio', 'seta', 'aro', 'pneu'];
// monta as malhas do modelo dentro do carro: partes clicáveis, portas que abrem na dobradiça e linhas
export function montarReal(T, M, { raiz, mats, por, tubos, portas }) {
  const e = M.esc, dob = new Map(M.p.map(([z, s, x, zz]) => { const g = new T.Group(); g.position.set(x, 0, zz); g.userData = { zona: z, s }; raiz.add(g); portas.push(g); return [z + s, g]; }));
  for (const [z, c, s, v0, nv, i0, ni] of M.g) {
    const pai = s && dob.get(z + s) || raiz, d = pai.position, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { const k = (v0 + i) * 3; pos[i * 3] = M.pos[k] * e - d.x; pos[i * 3 + 1] = M.pos[k + 1] * e; pos[i * 3 + 2] = M.pos[k + 2] * e - d.z; for (let j = 0; j < 3; j++) nor[i * 3 + j] = M.nor[k + j] / (M.unit || 127); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(new T.BufferAttribute(M.ind.slice(i0, i0 + ni), 1));
    por(z, g, mats[z ? CLASSES[c] : c ? CLASSES[c] : 'corpo'], pai);
  }
  let o = 0;
  for (const [z, s, ns] of M.l) {
    const pai = s && dob.get(z + s) || raiz, d = pai.position, L = ns.map(n => { const a = []; for (let i = 0; i < n; i++, o += 3) a.push([M.lin[o] * e - d.x, M.lin[o + 1] * e, M.lin[o + 2] * e - d.z]); return a; });
    por(z, tubos(L, .0036, 3), mats.linha, pai).userData.linha = 1;
  }
}
// ponto da lataria mais para fora perto de (x, y)
export function lateral(M, x, y) { let m = 0; const e = M.esc; for (let i = 0; i < M.pos.length; i += 3) if (Math.abs(M.pos[i] * e - x) < .14 && Math.abs(M.pos[i + 1] * e - y) < .14) m = Math.max(m, M.pos[i + 2] * e); return m; }
