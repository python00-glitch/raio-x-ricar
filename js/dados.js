// Tudo que o app sabe sobre carros e peças. Sem telas aqui: só perguntas e respostas.
import { aAr, eletrico } from './forma.js';

export const D = {};
export const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const num = (n, casas = 1) => (Math.round(n * 10 ** casas) / 10 ** casas).toFixed(casas).replace('.', ',').replace(/,0+$/, '');
const paraNum = s => parseFloat(String(s).replace(',', '.'));

export function preparar({ veiculos, pecas, fichas, fotos, logos, caras = {} }) {
  for (const v of veiculos.veiculos) v.cara = caras[v.id];
  Object.assign(D, { marcas: veiculos.marcas, veiculos: veiculos.veiculos, zonas: pecas.zonas, pecas: pecas.pecas, fichas, fotos, logos });
  D.v = new Map(D.veiculos.map(v => [v.id, v])); D.p = new Map(D.pecas.map(p => [p.id, p])); D.ordem = new Map(D.pecas.map((p, i) => [p.id, i])); D.z = new Map(D.zonas.map(z => [z.id, z])); D.m = new Map(D.marcas.map(m => [m.id, m]));
  D.indice = D.pecas.map(p => ({ p, n: palavras(p.n), s: palavras(p.s || ''), q: palavras(p.q || '') }));
}
export async function carregar(base = './data/') {
  const nomes = ['veiculos', 'pecas', 'fichas', 'fotos', 'logos', 'caras'];
  const pegar = async (n, vez = 0) => {
    try { const x = await fetch(`${base}${n}.json`); if (x.status === 404 && n === 'fotos') return []; if (!x.ok) throw new Error(`${n}: ${x.status}`); return await x.json(); }
    catch (e) { if (vez > 2) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** vez)); return pegar(n, vez + 1); }   // internet fraca: tenta de novo
  };
  const r = await Promise.all(nomes.map(n => pegar(n)));
  preparar(Object.fromEntries(nomes.map((n, i) => [n, r[i]])));
}

export const nomeCarro = v => `${v.n}${/^(Única|Todas|Todos|Geração única)$/i.test(v.g) ? '' : ' ' + v.g}`;
export const anosCarro = v => (v.ate >= 2026 ? `${v.de} até hoje` : v.de === v.ate ? `${v.de}` : `${v.de} a ${v.ate}`);
export const placaOk = s => /^[A-Z]{3}\d[A-Z\d]\d{2}$/.test(s);
export const limpaPlaca = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);

const ficha = c => D.fichas[c.v.id] || {};
const noAno = (de, ate, ano) => !ano || ((!de || ano >= de) && (!ate || ano <= ate));
export const motores = c => (ficha(c).o || []).filter(o => noAno(o[1], o[2], c.ano));
export const oleos = c => { const l = motores(c); return c.motor ? l.filter(o => o[0] === c.motor) : l; };
export const radiador = c => ficha(c).a || [];
export const roda = c => ficha(c).r || null;
const TIPO = /\b(?:HB\d|HS\d|D\dS|D\dR|H\d{1,2})\b/gi;
const tipos = s => [...new Set((String(s || '').toUpperCase().match(TIPO) || []))];
export function lampadas(c) { const l = (ficha(c).l || []).filter(x => noAno(x[1], x[2], c.ano)); return (l.length ? l : []).map(x => ({ nome: x[0], de: x[1], ate: x[2], baixo: x[3], alto: x[4], milha: x[5] })); }
// tabela completa: cada posição com os tipos que servem no ano escolhido
export const POSICAO = ['baixo', 'alto', 'milha', 'farolete', 'setaD', 'setaL', 'lanterna', 'setaT', 'freio', 're', 'teto', 'placa'];
export function todasLampadas(c) {
  const h = (ficha(c).h || []).filter(x => noAno(x[0], x[1], c.ano)), l = h.length || !c.ano ? h : (ficha(c).h || []); if (!l.length) return null;
  const r = Object.fromEntries(POSICAO.map((k, i) => [k, [...new Set(l.flatMap(x => (i < 3 ? x[3][i].split('/') : [x[3][i]])).filter(Boolean))]])); r.duvida = l.every(x => x[2]); return r;
}
export const aros = c => ficha(c).j || [];
export function palhetas(c) {
  const w = (ficha(c).w || []).filter(x => noAno(x[0], x[1], c.ano)); if (!w.length) return null;
  const cur = w.find(x => x[3] === 2), di = cur || w.find(x => x[3] === 0), tr = w.find(x => x[3] === 1);
  return { frente: di ? di[2].slice(0, 2).filter(x => x) : [], sabeLado: !!cur, uma: !!(cur && !cur[2][1]), tras: cur?.[2][2] || tr?.[2][0] || null };
}
const diesel = c => (c.motor ? /diesel|CRDi|TDI|HDi/i.test(c.motor) : motores(c).length > 0 && motores(c).every(o => /diesel|CRDi|TDI|HDi/i.test(o[0])));
const podeDiesel = c => diesel(c) || (!c.motor && motores(c).some(o => /diesel|CRDi|TDI|HDi/i.test(o[0]))) || (!motores(c).length && 'dvp'.includes(c.v.c) && c.v.d[0] > 4600);

// ---- o que existe em cada carro
const NAO_ELETRICO = new Set(['filtro-oleo', 'filtro-ar', 'filtro-comb', 'vela', 'cabo-vela', 'bobina', 'correia-dentada', 'correia-acess', 'tampa-oleo', 'alternador', 'motor-partida', 'junta', 'interruptor-oleo', 'bico-injetor', 'oleo-motor', 'kit-embr', 'cabo-embr', 'atuador-embr', 'cabo-acel', 'coifa-cambio', 'cabo-cambio', 'silencioso', 'catalisador', 'sonda', 'borracha-esc', 'ponteira', 'bomba-comb', 'boia', 'tampa-tanque', 'tanque-partida', 'bujao', 'protetor-carter', 'velocimetro']);
const NAO_AR = new Set(['radiador', 'ventoinha', 'reservatorio-agua', 'tampa-reserv', 'mangueira-rad', 'bomba-agua', 'termostatica', 'aditivo', 'correia-dentada']);
export function serve(p, c) {
  const { v } = c, ano = c.ano || v.ate;
  if (eletrico(v) && NAO_ELETRICO.has(p.id)) return false;
  if (aAr(v) && NAO_AR.has(p.id)) return false;
  if (p.id === 'gancho-cacamba') return 'pd'.includes(v.c);
  if (['tampao', 'cortina-mala'].includes(p.id)) return !'pd'.includes(v.c);
  if (['cabo-vela', 'vela', 'bobina', 'tanque-partida'].includes(p.id) && diesel(c)) return false;
  if (['cabo-acel', 'velocimetro'].includes(p.id)) return ano <= 2012;
  if (['sensor-abs', 'lamp-milha', 'farol-milha', 'camera-re-orig'].includes(p.id)) return ano >= 1990;
  if (p.id === 'tanque-partida') return ano >= 1980 && ano <= 2016;
  if (p.id === 'sonda' || p.id === 'catalisador' || p.id === 'bico-injetor' || p.id === 'sensor-motor') return ano >= 1989;
  if (p.id === 'palheta-t') return !'scpd'.includes(v.c);
  return true;
}
export const temPortaTras = v => v.p >= 4 || (v.p === 3 && /Kombi|Van|Besta|Eurovan|Towner|Topic/i.test(v.n));
export const zonasDe = c => D.zonas.filter(z => z.id !== 'porta-t' || temPortaTras(c.v));
export const pecasDe = (c, z) => D.pecas.filter(p => p.z === z && serve(p, c));

// ---- o que se compra pela medida: tipo da lâmpada, polegada da palheta, chave da roda, viscosidade do óleo
const ACERTA = { '7440NA': 'WY21W', '2827NA': 'WY5W', '2827A': 'WY5W', '3157A': 'P27/7W', 'P27/7': 'P27/7W', PY21WSV: 'PY21W', R10: 'R10W', RW5: 'R5W', 'W5W/R5W': 'W5W', 'PR21/5W': 'P21/5W' };
const posicoes = (c, ...ks) => { const h = todasLampadas(c); return h ? [...new Set(ks.flatMap(k => h[k]).map(x => ACERTA[x] || x).filter(x => /\d/.test(x)))] : []; };
const doFarol = (c, ...ks) => [...new Set([...lampadas(c).flatMap(l => ks.flatMap(k => tipos(l[k]))), ...ks.flatMap(k => tipos((todasLampadas(c)?.[k] || []).join(' ')))])];
export const LAMPADA_EM = { 'lamp-farolete': [['farolete', 'Farolete']], 'lamp-seta': [['setaD', 'Seta dianteira'], ['setaL', 'Seta lateral'], ['setaT', 'Seta traseira'], ['re', 'Ré']], 'lamp-freio': [['freio', 'Freio'], ['lanterna', 'Lanterna']], 'lamp-placa': [['placa', 'Placa'], ['teto', 'Teto']] };
export const daPosicao = (c, pid, pos) => (/^lamp-/.test(pid) && pos?.length ? [...new Set(pos.filter(k => (pid === 'lamp-farol' ? ['baixo', 'alto'] : (LAMPADA_EM[pid] || []).map(x => x[0])).includes(k)).flatMap(k => lampadaEm(c, k)))] : []);
export const lampadaEm = (c, k) => (['baixo', 'alto', 'milha'].includes(k) ? doFarol(c, k) : posicoes(c, k));
export const medida = {
  'lamp-farol': c => doFarol(c, 'baixo', 'alto'), 'lamp-milha': c => doFarol(c, 'milha'), 'kit-led': c => doFarol(c, 'baixo', 'alto', 'milha'), ...Object.fromEntries(Object.entries(LAMPADA_EM).map(([p, l]) => [p, c => posicoes(c, ...l.map(x => x[0]))])),
  calota: c => aros(c).map(a => `aro ${a}`),
  'palheta-d': c => palhetas(c)?.frente || [], 'palheta-t': c => (palhetas(c)?.tras ? [palhetas(c).tras] : []), 'chave-roda': c => (roda(c) ? [roda(c)[1]] : []), 'oleo-motor': c => oleos(c).flatMap(o => o[4]).map(s => (s.match(/\d+W-?\d+/i) || [''])[0].replace('-', '').toUpperCase()).filter(Boolean),
};

const LADO = { LE: 'lado esquerdo', LD: 'lado direito', DE: 'dianteira esquerda', DD: 'dianteira direita', TE: 'traseira esquerda', TD: 'traseira direita' };
export const codigosDe = (c, pid) => (ficha(c).c?.[pid] || []).map(([cod, obs, cert]) => ({ cod, obs: LADO[obs] || obs, certo: cert === 2 }));
export function fotosDe(c, pid) {
  const t = pid === 'lamp-farol' ? medida['lamp-farol'](c) : pid === 'lamp-milha' ? medida['lamp-milha'](c) : null;
  return D.fotos.filter(f => f.p === pid && (!f.v || f.v.includes(c.v.id)) && (!f.t || !t?.length || t.includes(f.t))).sort((a, b) => (b.v ? 1 : 0) - (a.v ? 1 : 0)).slice(0, 4).map(f => ({ src: `img/pecas/${f.a}`, exata: !!f.v, tipo: f.t }));
}

// ---- busca por nome ou pelo sintoma
const PARAR = new Set('a o as os um uma de do da dos das e em no na nos nas que com por para pra se ele ela esta estou meu minha carro peca quando fica ficando muito mais nao tem ta to eu ao aos quero preciso problema'.split(' '));
const NEGA = /\b(nao|sem|parou|quebr|estrag|ruim)\w*/;
function palavras(s) { return semAcento(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !PARAR.has(w)).map(raiz); }
const raiz = w => w.replace(/(oes|ao)$/, 'a').replace(/(ando|endo|indo|ado|ido|ada|ida|ar|er|ir|as|os|es|s|a|o|e)$/, '').slice(0, 7) || w;
const SIN = { barulh: ['ruido', 'range', 'chi', 'estal', 'bat'], fre: ['fre', 'frei'], esquent: ['ferv', 'temper', 'aquec'], limpador: ['palhet', 'limp'], luz: ['lampad', 'farol', 'lantern'], lampad: ['luz'], queim: ['apag', 'fraco'], chuv: ['calh', 'palhet'], port: ['port'], gasolin: ['combust'], cheir: ['cheir', 'vaz'], volant: ['volant', 'direca'], vibr: ['trem', 'trepid', 'vibr'], trem: ['vibr', 'trepid'], som: ['falant', 'som'], marc: ['cambi', 'engat', 'embrea'], partid: ['arranq', 'bater', 'peg'], peg: ['arranq', 'bater', 'partid'] };
// Queixas comuns: a ordem é a de quem costuma ser o culpado
const QUEIXAS = [
  [/(barulh|assobi|chia|rang).*fre[ai]|fre.*(barulh|assobi|chia)/, 'pastilha disco lona kit-freio pinca'],
  [/vidro.*(nao|sobe|desce|trav|cai|lent)/, 'maq-vidro motor-vidro botao-vidro fusivel manivela'],
  [/(motor|carro|agua).*(esquent|ferv|temperatura)/, 'aditivo radiador ventoinha termostatica bomba-agua tampa-reserv mangueira-rad'],
  [/farol.*(frac|escur|amarel|apag|queim)/, 'lamp-farol farol soquete alternador fusivel'],
  [/porta.*(nao abre|nao fecha|trav).*|nao abre.*porta(?!.?mala)/, 'mac-int mac-ext cabo-porta fechadura'],
  [/(mala|tampa|capo).*(nao (para|segura|fica)|cai|desce)/, 'amort-tampa batente-mala fechadura-mala'],
  [/(volante|direcao|carro).*(trem|vibr|trepid)/, 'disco terminal-dir pivo bandeja rolamento semi-eixo'],
  [/(carro|motor).*nao (pega|liga)|nao (pega|liga)/, 'bateria motor-partida terminal-bat vela bomba-comb fusivel'],
  [/agua.*(porta|dentro|teto)|(molha|entrando agua)/, 'borracha-porta pestana calha borracha-pb'],
  [/para.?choque.*(solt|cai|pendur)|solt.*para.?choque/, 'grampo-frente guia-pch-d grampo-tras parachoque-d'],
  [/(barulh|bat|estal|panc).*(burac|lomb|quebra)|(burac|lomb).*(barulh|bat)/, 'amortecedor kit-amort bieleta pivo bucha-band bandeja mola'],
  [/chei.*gasolin|gasolin.*(chei|vaz)/, 'tampa-tanque bico-injetor filtro-comb bomba-comb'],
  [/(marcha|cambio|embre).*(dur|arranh|patin|escap|nao entra)/, 'kit-embr cabo-embr atuador-embr cabo-cambio oleo-cambio alavanca-cambio'],
  [/(limpador|palheta).*(risc|barulh|nao limp|trem|borr)|chuva.*nao (vejo|enxerg)/, 'palheta-d palheta-t braco-limp motor-limp'],
  [/(vaz|ping).*oleo|oleo.*(chao|vaz|ping)/, 'junta bujao tampa-oleo filtro-oleo interruptor-oleo'],
  [/(ronc|zumb).*(roda|veloc)|roda.*(ronc|zumb)/, 'rolamento semi-eixo pastilha'],
  [/escap.*(barulh|ronc|alto)|barulh.*(alto|escap)/, 'silencioso borracha-esc catalisador ponteira'],
  [/bateria.*(descarreg|frac|arri)/, 'bateria alternador terminal-bat'],
];
export function queixa(q, c) {
  const t = semAcento(q).replace(/[^a-z0-9]+/g, ' '); return [...new Set(QUEIXAS.filter(([r]) => r.test(t)).flatMap(([, l]) => l.split(' ')))].map(id => D.p.get(id)).filter(p => p && (!c || serve(p, c)));
}
export function buscar(q, c) {
  const direto = queixa(q, c);
  if (direto.length) return direto;
  return porPalavra(q, c);
}
function porPalavra(q, c) {
  const ws = palavras(q); if (!ws.length) return [];
  const bate = (l, w) => l.some(x => x === w || (w.length > 2 && x.startsWith(w)) || (x.length > 3 && w.startsWith(x)));
  const r = [];
  for (const { p, n, s, q: d } of D.indice) {
    if (c && (!serve(p, c) || (p.z === 'porta-t' && !temPortaTras(c.v)))) continue; let t = 0, ok = 0;
    for (const w of ws) { const sin = Object.entries(SIN).filter(([k]) => w.startsWith(k) || k.startsWith(w) && w.length > 3).flatMap(([, v]) => v); let g = 0; if (bate(n, w)) g = 6; else if (bate(s, w)) g = 4; else if (sin.some(x => bate(s, raiz(x)) || s.some(y => y.startsWith(x)))) g = 2.6; else if (sin.some(x => n.some(y => y.startsWith(x)))) g = 2.4; else if (bate(d, w)) g = 2; if (g) ok++; t += g; }
    if (ok) r.push([t * (ok / ws.length) ** 1.5 + (NEGA.test(semAcento(q)) && s.length ? .1 : 0), p]);
  }
  r.sort((a, b) => b[0] - a[0]); const topo = r[0]?.[0] || 0; return r.filter(x => x[0] >= topo * .42).slice(0, 14).map(x => x[1]);
}

// ---- reservatórios e fluidos
export function fluidosDe(c) {
  const { v } = c, ano = c.ano || v.ate, L = [], por = (id, n, f, p, peca, resumo) => L.push({ id, n, f, p, z: 'motor', peca, resumo });
  const o = oleos(c), lt = [...new Set(o.map(x => paraNum(x[3])).filter(Boolean))].sort((a, b) => a - b), a = radiador(c), la = [...new Set(a.map(x => +x[1]))].sort((x, y) => x - y), faixa = l => (l.length > 1 ? `${num(l[0])} a ${num(l.at(-1))} L` : `${num(l[0])} L`);
  if (!eletrico(v)) por('oleo', 'Óleo do motor', 'galao', [.14, .5, .05], 'oleo-motor', lt.length ? faixa(lt) : 'Ver no manual');
  if (!aAr(v)) por('radiador', eletrico(v) ? 'Líquido de arrefecimento' : 'Água do radiador', 'radiador', [.05, .42, 0], 'aditivo', la.length ? faixa(la) : 'Ver no manual');
  por('freio', 'Fluido de freio', 'cilindromec', [.22, .62, .38], 'fluido-freio', ano < 1990 ? 'DOT 3 ou DOT 4' : 'DOT 4 na maioria');
  if (!eletrico(v) && !aAr(v) && ano >= 1992) por('embreagem', 'Embreagem hidráulica', 'cilindromec', [.23, .6, .2], 'atuador-embr', 'Só se não for a cabo');
  if (!eletrico(v) && ano >= 1985) por('direcao', 'Direção hidráulica', 'copo', [.13, .55, .55], 'bomba-dir', 'Conferir a tampa');
  por('lavador', 'Água do para-brisa', 'reservatorio', [.12, .5, .8], 'reserv-limp', 'Água e detergente próprio');
  por('cambio', eletrico(v) ? 'Óleo do redutor' : 'Óleo do câmbio', 'planetaria', [.2, .3, -.3], 'oleo-cambio', 'Ver no manual');
  if (!eletrico(v) && !diesel(c) && ano >= 2003 && ano <= 2016) por('partida', 'Partida a frio', 'reservatorio', [.17, .58, .7], 'tanque-partida', 'Gasolina, só nos flex');
  if (podeDiesel(c) && ano >= 2012) por('arla', 'Arla 32', 'galao', [.72, .4, .7], null, 'Só diesel');
  if (ano >= 1980 && !/Fusca|Kombi|Gurgel|X-12/.test(v.n)) por('ar', 'Gás do ar-condicionado', 'frasco', [.08, .5, .5], null, 'Só em oficina');
  return L;
}
export const litros = paraNum;
