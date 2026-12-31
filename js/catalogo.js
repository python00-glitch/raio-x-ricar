// Catálogo dos fabricantes: 45 mil fichas em pacotes por montadora, baixados só quando alguém precisa deles.
import { D, medida, daPosicao, queixa } from './dados.js';
import { CONJUNTOS } from './montagem.js';
import { entender, corrigir, pedacos, compacto, temPalavra, raiz } from './busca.js';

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
// a ficha pode ter mudado de peça ou de pacote depois de um acerto no catálogo: fabricante e código continuam os mesmos
export const mesma = (a, b) => a === b || a.replace(/\|[^|]*$/, '') === b.replace(/\|[^|]*$/, '');
export const acharChave = async (m, k) => { for (const p of [m, 'geral']) { const l = await pacote(p), i = l.find(x => chave(x) === k) || l.find(x => mesma(chave(x), k)); if (i) return i; } return null; };

// ---- fichas que não citam carro: servem pela medida (H4, 16", aro 14…) ou em qualquer um
export const semCarro = i => i.uni || (!i.carros.length && !i.marcas.length);
const dizer = i => (i.mt ??= `${i.n} ${i.cods} ${i.txt} ${i.esp}`.replace(/(\d+W)-(\d+)/gi, '$1$2'));
export function serveNaMedida(i, alvo) { const s = dizer(i); return !(/\b24 ?V/i.test(s) && !/\b12 ?V|bivolt/i.test(s)) && alvo.some(a => rx(a).test(s)); }      // 24 V é de caminhão
const RX = new Map(), rx = a => RX.get(a) || RX.set(a, new RegExp(`(^|[^0-9A-Z])${String(a).replace(/[^\w]/g, '.')}([^0-9]|$)`, 'i')).get(a);

// quais fichas servem neste carro, por peça
const noCarro = new Map();
async function doCarro(v) {
  if (noCarro.has(v.id)) return noCarro.get(v.id); const [a, b] = await Promise.all([pacote(v.m), pacote('geral')]), m = new Map(), por = (p, x) => (m.get(p) || m.set(p, []).get(p)).push(x);
  for (const i of a) for (const c of i.carros) if ((c[0] ?? c) === v.id) { const e = { i, de: c[1] || 0, ate: c[2] || 0, duvida: !!c[3] }; por(i.p, e); for (const x of i.mais) if (x !== i.p) por(x, e); break; }
  const g = new Map(); for (const i of b) if (semCarro(i)) for (const p of new Set([i.p, ...i.mais])) (g.get(p) || g.set(p, []).get(p)).push(i);
  const r = { m, g }; if (noCarro.size > 4) noCarro.delete(noCarro.keys().next().value); noCarro.set(v.id, r); return r;
}
export async function pecasDoCarro(c, pid) {
  const { m, g } = await doCarro(c.v), dele = (m.get(pid) || []).filter(e => !c.ano || !e.de || (c.ano >= e.de && c.ano <= e.ate)), alvo = medida[pid] ? [...new Set(medida[pid](c))] : [], ger = g.get(pid) || [];
  dele.sort((a, b) => a.duvida - b.duvida || (b.i.foto >= 0) - (a.i.foto >= 0));
  const pelaMedida = alvo.length ? ger.filter(i => serveNaMedida(i, alvo)) : [], outroTipo = alvo.length && /^lamp-|^kit-led|^palheta/.test(pid);
  return { dele, pelaMedida, universais: outroTipo ? [] : ger.filter(i => i.uni && !pelaMedida.includes(i)) };
}
export const quantas = (v, pid) => { const k = D.ordem.get(pid); return C.carros[v.id]?.[k] || 0; };
export const totalDoCarro = v => Object.values(C.carros[v.id] || {}).reduce((a, b) => a + b, 0);

// ---- pesquisa em todo o catálogo
// peças que se compram sem saber o carro: a ficha geral vale para qualquer um
const GERAIS = new Set(`lamp-univ fusivel rele porta-fusivel chave-geral fio terminal conector abracadeira terminal-bat bateria cabo-chupeta cabo-som modulo-som subwoofer tweeter falante-d falante-t alarme controle antena antena-deco multimidia usb suporte-cel buzina
  kit-led fita-led farol-led-aux giroflex aditivo fluido-freio oleo-motor oleo-cambio desengripante lavagem cera cola tinta perfume macaco triangulo extintor chave-roda chave-vela ferramenta parafusos capa-volante capa-banco capa-carro tapete tapa-sol espelho-aux friso-univ bico-pneu
  tomada-reboque sensor-re camera-re dashcam adaptadores bandeira pedal-capa manopla cinto quick`.split(/\s+/)), PESADO = /\b(MB ?\d|Scania|Volvo|Iveco|Agrale|caminh|carreta|moto(s|cicleta)?|CG ?\d|CBX|Titan|Biz|trator)\b/i;
const texto = i => (i.tx ??= ` ${pedacos(`${i.n} ${D.p.get(i.p)?.n || ''} ${i.fab} ${i.cods.replace(/[~|]/g, ' ')} ${i.txt} ${i.esp.replace(/[|=]/g, ' ')} ${i.orig.replace(/\|/g, ' ')} ${i.sec} ${i.carros.map(c => { const v = D.v.get(c[0] ?? c); return v ? `${D.m.get(v.m).nome} ${v.n}` : ''; }).join(' ')}`).join(' ')} `);
const numeros = i => (i.nu ??= `|${compactos(i.cods)}|${compactos(i.orig)}`), compactos = s => s.split('|').map(x => compacto(x.split('~')[0])).join('|');
const tem = (i, w) => temPalavra(texto(i), w) || (/\d/.test(w) && w.length > 2 && numeros(i).includes(w));
export async function pesquisar(f, aoAndar = () => {}, vale = () => true) {
  await abrirIndice(); const r = await uma(f, f.q || '', aoAndar, vale); if (!r || (r.l.length && !r.perto) || !(f.q || '').trim()) return r;
  if (queixa(f.q, null).length) return r.perto ? { ...r, l: [], perto: false } : r;                  // "farol fraco" é queixa, não erro de digitação: quem responde são as peças sugeridas
  const q = corrigir(f.q, C.fabricantes); if (q) { const s = await uma(f, q, aoAndar, vale); if (!s) return null; if ((s.l.length && !s.perto) || (s.e.pecas.length && !r.e.pecas.length)) return { ...s, trocou: q }; }
  return r;
}
async function uma(f, q, aoAndar, vale) {
  const e = entender(q), g = f.g && GRUPOS.find(x => x.id === f.g), palavras = e.ws; let ids = e.ids, conflito = null;
  // o filtro manda; o carro escrito na pesquisa vale quando não há filtro
  if (f.m) { ids = new Set(D.veiculos.filter(v => (f.d ? v.id === +f.d : v.m === f.m && (!f.v || v.n === f.v))).map(v => v.id)); if (e.nome && ![...e.ids].some(x => ids.has(x))) conflito = e.ids; else if (e.nome) ids = new Set([...ids].filter(x => e.ids.has(x))); }
  const vs = ids ? [...ids].map(x => D.v.get(x)) : [], marcas = new Set(vs.map(v => v.m)), soMarca = ids && !f.v && !e.nome, ano = e.ano, pecas = f.p ? [f.p] : e.pecas, ordem = new Map(pecas.map((p, n) => [p, !f.p && n < e.iguais ? 0 : n])), procura = pecas.length > 0 || palavras.length > 0 || !!g, alvos = new Map();
  const alvo = p => { if (!alvos.has(p)) alvos.set(p, ids && medida[p] ? [...new Set(vs.flatMap(v => { const c = { v, ano, motor: null }, q = daPosicao(c, p, e.pos); return q.length ? q : medida[p](c); }))] : []); return alvos.get(p); };
  const lugar = i => { let m = ordem.has(i.p) ? ordem.get(i.p) : 99; for (const x of i.mais) if (ordem.has(x)) m = Math.min(m, ordem.get(x) + .5); return m; };
  // 3: cita o carro; 2: serve pela medida; 1: serve em qualquer um; 0: não serve
  const encaixe = i => {
    if (!ids) return { nv: 3 }; let d = null; for (const c of i.carros) if (ids.has(c[0] ?? c)) { if (ano && c[1] && (ano < c[1] || ano > c[2])) continue; d = { nv: 3, duvida: !!c[3] }; if (!c[3]) break; }
    if (d) return d; if (soMarca && i.marcas.some(m => marcas.has(m))) return { nv: 3 }; if (!semCarro(i)) return { nv: 0 };
    const p = [i.p, ...i.mais].filter(x => !ordem.size || ordem.has(x)), comMedida = p.filter(x => alvo(x).length); if (comMedida.some(x => serveNaMedida(i, alvo(x)))) return { nv: 2 };
    if (comMedida.length && p.every(x => /^lamp-|^kit-led|^palheta/.test(x))) return { nv: 0 };                                          // a medida deste carro é outra
    if (procura && (i.uni || p.some(x => GERAIS.has(x) || (medida[x] && !alvo(x).length))) && !PESADO.test(`${i.n} ${i.txt}`)) return { nv: 1 }; return { nv: 0 };
  };
  const nomes = ids ? [...new Set([...marcas].filter(m => C.pacotes[m])), 'geral'] : ['geral', ...Object.keys(C.pacotes).filter(x => x !== 'geral').sort((a, b) => C.pacotes[b] - C.pacotes[a])], visto = new Set(), r = [], quase = [];
  const passa = i => {
    if (visto.has(i.id)) return; visto.add(i.id); if (f.f && i.fab !== f.f && fornecedor(i) !== f.f) return; if (g && !g.p.has(i.p) && !i.mais.some(x => g.p.has(x))) return; const l = lugar(i); if (f.p && l > 90) return;
    if (e.cod && numeros(i).includes(e.cod)) { r.push({ i, nv: 3, o: numeros(i).includes(`|${e.cod}|`) || numeros(i).endsWith(`|${e.cod}`) ? -2 : -1, falta: 0 }); return; }
    const c = encaixe(i); if (!c.nv || (conflito && !i.carros.some(x => conflito.has(x[0] ?? x)))) return; if (!palavras.length) { r.push({ i, ...c, o: l, falta: 0 }); return; }
    const naPeca = e.pecas.length && (f.p ? e.pecas.includes(i.p) || i.mais.some(x => e.pecas.includes(x)) : l < 90), falta = (naPeca ? e.resto : palavras).filter(w => !tem(i, w)).length;
    if (!falta) r.push({ i, ...c, o: naPeca ? l : 60, falta }); else if (naPeca) quase.push({ i, ...c, o: l, falta });
  };
  for (let k = 0; k < nomes.length; k += 6) { const ls = await Promise.all(nomes.slice(k, k + 6).map(m => pacote(m).catch(() => []))); if (!vale()) return null; ls.forEach(l => l.forEach(passa)); aoAndar({ e, l: r, ids }, Math.min(1, (k + 6) / nomes.length)); await new Promise(z => setTimeout(z)); if (!vale()) return null; }
  let l = r, perto = false; if (!r.length && quase.length) { const m = Math.min(...quase.map(x => x.falta)); l = quase.filter(x => x.falta === m); perto = true; }
  // o nome da ficha começa pela peça pedida ("Farol principal") ou é só um acessório dela ("Mancal de fixação do farol")?
  const cabeca = new Set([...palavras.map(raiz), ...pecas.slice(0, 1).flatMap(p => [raiz(pedacos(D.p.get(p)?.n || '')[0] || ''), raiz(p.split('-')[0])])].filter(w => w.length > 3)), comeca = i => { const w = pedacos(i.n).filter(x => !/^(kit|jogo|par|led|comum|super|bloco|conjunto|de|do|da|d|\d+)$/.test(x)); return [...cabeca].some(c => w[0]?.startsWith(c)) ? 0 : [...cabeca].some(c => w.some(x => x.startsWith(c))) ? 25 : 40; };
  const nota = new Map(l.map(x => [x, x.o * 1000 + (3 - x.nv) * 100 + (x.duvida ? 20 : 0) + (/\b24 ?V/i.test(dizer(x.i)) && !/12 ?V/i.test(dizer(x.i)) ? 60 : 0) + (e.motor.length && !e.motor.some(m => x.i.txt.replace(',', '.').includes(m)) ? 30 : 0) + (cabeca.size ? comeca(x.i) : 0) + (x.i.foto >= 0 ? 0 : 4)]));
  l.sort((a, b) => nota.get(a) - nota.get(b) || a.i.id - b.i.id); const c = (k, o) => l.sort((a, b) => a.i[k].localeCompare(b.i[k], 'pt-BR', o)); if (f.o === 'fab') c('fab'); else if (f.o === 'nome') c('n'); else if (f.o === 'cod') c('cods', { numeric: true });
  if (!f.p && e.iguais > 1 && l.length && e.resto.length && pecas.slice(0, e.iguais).includes(l[0].i.p)) pecas.sort((a, b) => (b === l[0].i.p) - (a === l[0].i.p));      // "lâmpada 1141": a resposta é a peça da ficha achada
  return { l, e, ids, perto, pecas };
}

// ---- fotos: cada folha tem 160 miniaturas; só baixa a folha quando a foto chega perto da tela
const olho = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); pintar(e.target); } }, { rootMargin: '260px' });
function pintar(el) {
  const n = +el.dataset.f, fl = Math.floor(n / C.por), c = n % C.por, x = c % C.col, y = Math.floor(c / C.col), lin = fl === C.folhas - 1 ? C.linhas[0] : C.por / C.col;
  el.style.cssText += `;background-image:url(img/cat/${fl}.webp);background-size:${C.col * 100}% ${lin * 100}%;background-position:${x / (C.col - 1) * 100}% ${lin > 1 ? y / (lin - 1) * 100 : 0}%`;
}
export const verFotos = raiz => raiz.querySelectorAll('[data-f]:not([data-ok])').forEach(e => { e.dataset.ok = 1; olho ? olho.observe(e) : pintar(e); });
