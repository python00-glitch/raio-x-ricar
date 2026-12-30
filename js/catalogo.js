// Catálogo dos fabricantes: 45 mil fichas em pacotes por montadora, baixados só quando alguém precisa deles.
import { D, semAcento, medida } from './dados.js';
import { CONJUNTOS } from './montagem.js';

export const C = { ok: false, fabricantes: [], fontes: [], carros: {}, pacotes: {} };
const j = (z, ...k) => k.flatMap(n => CONJUNTOS[z].find(c => c[0] === n)[2]), l = s => s.split(' ');
// a primeira linha que cita a peça fica com ela
const ORDEM = [
  ['lampadas', 'Lâmpadas e LED', 'bulbo', D => l('lamp-farol lamp-farolete lamp-seta lamp-milha lamp-freio lamp-painel lamp-univ lamp-placa kit-led fita-led soquete farol-led-aux giroflex')],
  ['farois', 'Faróis e lanternas', 'farol', () => [...j('frente', 'farol', 'milha'), ...j('traseira', 'lanterna'), 'luz-teto']],
  ['grampos', 'Grampos e fixação', 'grampopino', () => [...D.pecas.filter(p => p.id.startsWith('grampo')).map(p => p.id), ...l('parafusos parafuso-motor abracadeira suporte-div')]],
  ['calotas', 'Calotas, rodas e aros', 'calota', () => [...j('roda', 'roda'), 'capa-estepe']],
  ['frisos', 'Frisos, calhas e emblemas', 'friso', () => l('friso-porta friso-teto friso-univ calha calha-t emblema-d emblema-t aerofolio antena-deco estribo soleira defletor churrasqueira rack')],
  ['parachoques', 'Para-choques e grades', 'grade', () => [...j('frente', 'parachoque'), ...l('parachoque-t guia-pch-t engate tomada-reboque')]],
  ['chicotes', 'Chicotes e conectores', 'chicote', () => l('chicote conector terminal fio adaptadores cabo-som')],
  ['fusiveis', 'Fusíveis e relés', 'fusivel', () => l('fusivel rele porta-fusivel chave-geral')],
  ['botoes', 'Interruptores e chaves', 'botao', () => l('botao-vidro botao-farol botao-buzina interruptor-porta interruptor-oleo int-freio int-re chave-seta comutador')],
  ['sensores', 'Sensores e câmeras', 'sensor', () => l('sensor-motor sensor-abs sensor-re camera-re sonda boia dashcam')],
  ['retrovisores', 'Retrovisores', 'retrov', () => [...j('porta-d', 'retrovisor'), ...l('retrov-int espelho-aux')]],
  ['limpador', 'Limpador e palhetas', 'palheta', () => [...j('parabrisa', 'limpador'), 'palheta-t']],
  ['lataria', 'Capô, lataria e tampas', 'paralama', () => [...j('frente', 'capo'), ...j('traseira', 'tampa', 'cacamba')]],
  ['portas', 'Portas e vidros', 'macext', () => [...j('porta-d', 'vidro', 'fechadura', 'forro'), ...j('porta-t', 'vidro', 'macaneta'), 'vidro-parabrisa', 'borracha-pb']],
  ['interior', 'Acabamento interno', 'moldura', () => [...j('interior', 'banco', 'teto'), ...l('volante capa-volante difusor porta-luvas moldura-radio instrumento manopla coifa-cambio pedal-capa alavanca-cambio')]],
  ['ignicao', 'Ignição e injeção', 'vela', () => [...j('motor', 'ignicao', 'combustivel')]],
  ['eletrica', 'Bateria, alternador e partida', 'alternador', () => j('motor', 'bateria')],
  ['arrefecimento', 'Arrefecimento', 'radiador', () => [...j('motor', 'arrefecimento').filter(x => x !== 'aditivo'), 'caixa-ar', 'filtro-cabine']],
  ['motor', 'Motor, correias e juntas', 'correia', () => [...j('motor', 'correias', 'oleo').filter(x => !['oleo-motor', 'fluido-freio'].includes(x)), 'bujao', 'protetor-carter']],
  ['freios', 'Freios', 'disco', () => j('roda', 'disco', 'tambor')],
  ['suspensao', 'Suspensão e direção', 'amortecedor', () => j('suspensao', 'amortecedor', 'direcao')],
  ['cambio', 'Câmbio, embreagem e cabos', 'embreagem', () => j('cambio', 'embreagem', 'alavanca').filter(x => x !== 'oleo-cambio')],
  ['escape', 'Escapamento e tanque', 'silencioso', () => j('embaixo', 'escape', 'tanque')],
  ['som', 'Som, alarme e acessórios', 'falante', () => [...j('som', 'som', 'alarme'), ...l('antena multimidia usb suporte-cel buzina tapete capa-banco')]],
  ['cuidados', 'Fluidos, ferramentas e cuidados', 'galao', () => [...l('oleo-motor aditivo fluido-freio oleo-cambio'), ...j('kit', 'emergencia', 'cuidados')]],
];
export const GRUPOS = [];
export function montarGrupos() {
  const dono = new Map(); GRUPOS.length = 0;
  for (const [id, n, f, ps] of ORDEM) { const p = ps(D).filter(x => D.p.has(x) && !dono.has(x)); p.forEach(x => dono.set(x, id)); GRUPOS.push({ id, n, f, p: new Set(p) }); }
  const solta = D.pecas.filter(p => !dono.has(p.id)); if (solta.length) { solta.forEach(p => { dono.set(p.id, 'som'); GRUPOS.find(g => g.id === 'som').p.add(p.id); }); }
  C.grupoDe = dono; return solta.map(p => p.id);
}

let abrindo = null;
export const abrirIndice = () => (abrindo ??= fetch('./data/catalogo.json').then(r => { if (!r.ok) throw new Error('catálogo ' + r.status); return r.json(); }).then(x => { Object.assign(C, x, { ok: true }); return C; }).catch(e => { abrindo = null; throw e; }));
const pac = new Map(), todos = new Map();
export async function pacote(m) {
  await abrirIndice(); if (!C.pacotes[m]) return []; if (pac.has(m)) return pac.get(m);
  const pr = (async () => {
    for (let vez = 0; ; vez++) {
      try {
        const r = await fetch(`./data/cat/${m}.bin`); if (!r.ok) throw new Error(m + ' ' + r.status);
        const x = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());
        return x.i.map(a => { const v = todos.get(a[0]); if (v) return v; const i = ficha(a, x.t, m); todos.set(i.id, i); return i; });
      } catch (e) { if (vez > 1) { pac.delete(m); throw e; } await new Promise(z => setTimeout(z, 500 * (vez + 1))); }
    }
  })();
  pac.set(m, pr); return pr;
}
function ficha(a, t, m) {
  const [id, k, pg, f, p, n, cods, txt, esp, orig, foto, carros, marcas = [], uni = 0, mais = [], sec = -1] = a;
  return { id, m, k, pg, fab: C.fabricantes[f] || '', p: D.pecas[p]?.id || '', n: t[n] || D.pecas[p]?.n || 'Peça', cods, txt, esp, orig, foto, carros, marcas: marcas.map(x => D.marcas[x]?.id), uni: !!uni, mais: mais.map(x => D.pecas[x]?.id), sec: t[sec] || '' };
}
export const codigos = i => i.cods.split('|').map(x => { const [c, o] = x.split('~'); return { c, o: o || '' }; });
export const especs = i => (i.esp ? i.esp.split('|').map(x => { const k = x.indexOf('='); return k < 0 ? ['', x.trim()] : [x.slice(0, k).trim(), x.slice(k + 1).trim()]; }).filter(x => x[1]) : []);
export const originais = i => (i.orig ? i.orig.split('|').filter(Boolean) : []);
export const fornecedor = i => C.fontes[i.k]?.[0] || '';
export const fonteDe = i => C.fontes[i.k]?.[1] || '';
export const chave = i => `${i.k}|${i.cods.split(/[|~]/)[0]}|${i.p}`;
export const achar = (m, id) => pacote(m).then(l => l.find(i => i.id === +id) || null);
export const acharChave = (m, k) => pacote(m).then(l => l.find(i => chave(i) === k) || null);

// quais fichas servem neste carro, por peça
const noCarro = new Map();
async function doCarro(v) {
  if (noCarro.has(v.id)) return noCarro.get(v.id); const [a, b] = await Promise.all([pacote(v.m), pacote('geral')]), m = new Map(), por = (p, x) => (m.get(p) || m.set(p, []).get(p)).push(x);
  for (const i of a) for (const c of i.carros) if ((c[0] ?? c) === v.id) { const e = { i, de: c[1] || 0, ate: c[2] || 0, duvida: !!c[3] }; por(i.p, e); for (const x of i.mais) if (x !== i.p) por(x, e); break; }
  const g = new Map(); for (const i of b) if (i.uni || (!i.carros.length && !i.marcas.length)) (g.get(i.p) || g.set(i.p, []).get(i.p)).push(i);
  const r = { m, g }; if (noCarro.size > 4) noCarro.delete(noCarro.keys().next().value); noCarro.set(v.id, r); return r;
}
export async function pecasDoCarro(c, pid) {
  const { m, g } = await doCarro(c.v), dele = (m.get(pid) || []).filter(e => !c.ano || !e.de || (c.ano >= e.de && c.ano <= e.ate)), alvo = medida[pid] ? [...new Set(medida[pid](c))] : [], ger = g.get(pid) || [];
  dele.sort((a, b) => a.duvida - b.duvida || (b.i.foto >= 0) - (a.i.foto >= 0));
  const serveMedida = i => { const s = `${i.n} ${i.cods} ${i.txt} ${i.esp}`.replace(/(\d+W)-(\d+)/gi, '$1$2'); return alvo.some(a => new RegExp(`(^|[^0-9A-Z])${String(a).replace(/[^\w]/g, '.')}([^0-9]|$)`, 'i').test(s)); };
  const pelaMedida = alvo.length ? ger.filter(serveMedida) : [];
  return { dele, pelaMedida, universais: ger.filter(i => i.uni && !pelaMedida.includes(i)) };
}
export const quantas = (v, pid) => { const k = D.ordem.get(pid); return C.carros[v.id]?.[k] || 0; };
export const totalDoCarro = v => Object.values(C.carros[v.id] || {}).reduce((a, b) => a + b, 0);

// ---- pesquisa em todo o catálogo
const texto = i => (i.tx ??= semAcento(`${i.n} ${D.p.get(i.p)?.n || ''} ${i.fab} ${i.cods.replace(/[~|]/g, ' ')} ${i.cods.replace(/[^\w|]/g, '')} ${i.txt} ${i.orig.replace(/\|/g, ' ')} ${i.orig.replace(/[^\w|]/g, '')} ${i.sec} ${i.carros.map(c => { const v = D.v.get(c[0] ?? c); return v ? `${D.m.get(v.m).nome} ${v.n}` : ''; }).join(' ')}`));
export async function pesquisar(f, aoAndar = () => {}, vale = () => true) {
  await abrirIndice(); const v = f.v ? D.veiculos.filter(x => x.m === f.m && x.n === f.v) : null, ids = v && new Set(v.map(x => x.id)), g = f.g && GRUPOS.find(x => x.id === f.g), ws = semAcento(f.q || '').split(/\s+/).filter(Boolean).map(w => (/^\w[\w.\-/]*\d[\w.\-/]*$/.test(w) ? w.replace(/[^\w]/g, '') : w));
  const nomes = f.m ? [f.m] : ['geral', ...Object.keys(C.pacotes).filter(x => x !== 'geral').sort((a, b) => C.pacotes[b] - C.pacotes[a])], visto = new Set(), r = [];
  const passa = i => {
    if (visto.has(i.id)) return; visto.add(i.id);
    if (f.p && i.p !== f.p && !i.mais.includes(f.p)) return; if (g && !g.p.has(i.p)) return; if (f.f && i.fab !== f.f && fornecedor(i) !== f.f) return;
    if (ids && !i.carros.some(c => ids.has(c[0] ?? c))) return; if (ws.length) { const t = texto(i); if (!ws.every(w => t.includes(w))) return; }
    r.push(i);
  };
  for (let k = 0; k < nomes.length; k += 6) { const ls = await Promise.all(nomes.slice(k, k + 6).map(m => pacote(m).catch(() => []))); if (!vale()) return null; ls.forEach(l => l.forEach(passa)); aoAndar(r, Math.min(1, (k + 6) / nomes.length)); await new Promise(z => setTimeout(z)); if (!vale()) return null; }
  const q = semAcento(f.q || '').replace(/[^\w]/g, ''), peso = i => (q && i.cods.toLowerCase().split(/[|~]/).some(c => c.replace(/[^\w]/g, '') === q) ? 0 : q && semAcento(i.n).startsWith(ws[0]) ? 1 : 2);
  if (q) { const w = new Map(r.map(i => [i, peso(i)])); r.sort((a, b) => w.get(a) - w.get(b) || a.id - b.id); } else r.sort((a, b) => a.id - b.id);
  if (f.o === 'fab') r.sort((a, b) => a.fab.localeCompare(b.fab, 'pt-BR')); else if (f.o === 'nome') r.sort((a, b) => a.n.localeCompare(b.n, 'pt-BR')); else if (f.o === 'cod') r.sort((a, b) => a.cods.localeCompare(b.cods, 'pt-BR', { numeric: true }));
  return r;
}

// ---- fotos: cada folha tem 160 miniaturas; só baixa a folha quando a foto chega perto da tela
const olho = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); pintar(e.target); } }, { rootMargin: '260px' });
function pintar(el) {
  const n = +el.dataset.f, fl = Math.floor(n / C.por), c = n % C.por, x = c % C.col, y = Math.floor(c / C.col), lin = fl === C.folhas - 1 ? C.linhas[0] : C.por / C.col;
  el.style.cssText += `;background-image:url(img/cat/${fl}.webp);background-size:${C.col * 100}% ${lin * 100}%;background-position:${x / (C.col - 1) * 100}% ${lin > 1 ? y / (lin - 1) * 100 : 0}%`;
}
export const verFotos = raiz => raiz.querySelectorAll('[data-f]:not([data-ok])').forEach(e => { e.dataset.ok = 1; olho ? olho.observe(e) : pintar(e); });
