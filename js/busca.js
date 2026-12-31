// Entende o que a pessoa escreveu na pesquisa: separa carro, modelo, ano e peça. "lâmpada de farol do gol g5" vira peça + carro.
import { D, semAcento } from './dados.js';

// ---- jeitos diferentes de escrever a mesma coisa viram um só, na pesquisa e no texto das fichas
const JUNTA = [[/\bpara[- ]?(choque|brisa|lama|barro)s?\b/g, 'para$1'], [/\bp[/.\- ]?choque/g, 'parachoque'], [/\bpch\b/g, 'parachoque'], [/\bporta[- ]?malas?\b/g, 'portamala'], [/\bporta[- ]?luvas?\b/g, 'portaluva'], [/\b(?:auto|alto)[- ]?falantes?\b/g, 'altofalante'],
  [/\bguarda[- ]?po\b/g, 'guardapo'], [/\bar[- ]condicionado\b/g, 'arcondicionado'], [/\b(quebra|para)[- ]?sol\b/g, 'quebrasol'], [/\btapa[- ]sol\b/g, 'tapasol'], [/\bd ?['’´`] ?agua\b|\bdagua\b/g, 'agua'], [/\bsemi[- ]?eixo/g, 'semieixo'], [/\bcatalizador/g, 'catalisador'],
  [/\blamp\b\.?/g, 'lampada'], [/\blampadas?\b/g, 'lampada'], [/\bseda[on]?\b/g, 'sedan'], [/\bhatch(back)?\b/g, 'hatch'], [/\bpick[- ]?up\b/g, 'pickup'], [/\bbrake[- ]light\b/g, 'brakelight'], [/\bwd[- ]?40\b/g, 'desengripante'], [/\baro ?(\d\d)\b/g, 'aro $1'], [/\b(\d+)w[- ](\d\d)\b/g, '$1w$2']];
export const norma = s => JUNTA.reduce((t, [a, b]) => t.replace(a, b), semAcento(s));
export const pedacos = s => norma(s).split(/[^a-z0-9]+/).filter(Boolean);
export const compacto = s => semAcento(s).replace(/[^a-z0-9]/g, '');
const VAZIAS = new Set('a o as os um uma de do da dos das e em no na nos nas que com por para pra p pro se meu minha seu sua carro veiculo peca pecas quero preciso comprar tem ver qual original novo nova jogo par unidade c'.split(' '));
// o pedaço da palavra que não muda entre singular e plural, masculino e feminino
export function raiz(w) {
  if (w.length < 5 || /\d/.test(w)) return w;
  if (/^diant/.test(w)) return 'diant'; if (/^tras(eir|$)/.test(w)) return 'tras'; if (/^esquerd/.test(w)) return 'esq'; if (/^direit/.test(w)) return 'direit';
  const q = w.replace(/(?:ol|ois)$/, 'o').replace(/(?:el|eis)$/, 'e').replace(/(?:al|ais)$/, 'a'); if (q !== w) return q;
  const s = w.replace(/(?:ao|oes|aes)$/, '').replace(/([rz])es$/, '$1').replace(/ns$/, 'm').replace(/s$/, ''); return s.length > 4 ? s.replace(/[aeo]$/, '') : s;
}
const temPalavra = (texto, w) => (w.length < 4 || /^\d+$/.test(w) && w.length < 5 ? texto.includes(` ${w} `) : texto.includes(` ${raiz(w)}`));

// ---- carros
const NUNCA = new Set(['van', 'sport', 'ev', 'cross', '3x', 'mini', 'novo', 'nova']), SO_COM_MARCA = new Set(['tipo', '500', '147', '150', '850', 'ram', 'asia', 'seat', 'face']);
const MARCA = { vw: 'vw', volks: 'vw', volkswagen: 'vw', volkswagem: 'vw', gm: 'gm', chevrolet: 'gm', chevy: 'gm', mercedes: 'mercedes', mb: 'mercedes', landrover: 'landrover', caoa: 'chery', chrysler: 'dodge' };
const OUTRO_NOME = { stepway: 'sandero', weekend: 'palioweekend', triton: 'l200triton', dakar: 'pajerosportedakar', corola: 'corolla', fusquinha: 'fusca', golzinho: 'gol', celtinha: 'celta', paliowekend: 'palioweekend', corcel2: 'corcel', gols: 'gol', d20: 'd20' };
const GENERICO = new Set('frente nova novo antiga unica todas todos primeira geracao fase nacional importado em diante belga americano'.split(' '));
let I = null;
function indice() {
  if (I) return I; const nomes = new Map(), marcas = new Map(Object.entries(MARCA)), voc = new Set();
  const por = (k, v) => { if (k.length > 1 && !NUNCA.has(k)) (nomes.get(k) || nomes.set(k, new Set()).get(k)).add(v.id); };
  for (const v of D.veiculos) { por(compacto(v.n), v); for (const p of semAcento(v.n).split(/,| e /)) por(compacto(p), v); }
  for (const [a, b] of Object.entries(OUTRO_NOME)) if (nomes.has(b)) nomes.set(a, nomes.get(b));
  nomes.set('mille', new Set(D.veiculos.filter(v => v.n === 'Uno' && /Mille/.test(v.g)).map(v => v.id)));
  for (const m of D.marcas) for (const p of semAcento(m.nome).split(/ e /)) { const k = compacto(p); if (!NUNCA.has(k)) marcas.set(k, m.id); }
  for (const p of D.pecas) for (const w of pedacos(p.n)) if (w.length > 3) voc.add(w);
  for (const k of [...nomes.keys(), ...marcas.keys()]) if (k.length > 3) voc.add(k);
  'gasolina neblina milha pisca escapamento arranque embreagem macaneta espelho escape emblema acelerador carburador homocinetica chuveirinho carregador celular traseiro dianteiro esquerdo direito externo interno eletrico hidraulica combustivel cabecote parachoque parabrisa paralama limpador'.split(' ').forEach(w => voc.add(w));
  return (I = { nomes, marcas, voc, pecas: D.pecas.map((p, n) => ({ id: p.id, n, w: pedacos(p.n).filter(w => !VAZIAS.has(w)) })) });
}
const modeloTem = v => pedacos(v.g).filter(w => w.length > 1 && !GENERICO.has(w));
function acharCarro(ps) {
  const { nomes, marcas } = indice(), usado = new Set(), ids = new Set(); let marca = '', nome = false;
  ps.forEach((w, i) => { const dois = w + (ps[i + 1] || ''); if (marcas.has(dois) && !marcas.has(w)) { marca ||= marcas.get(dois); usado.add(i).add(i + 1); } else if (marcas.has(w) && (!SO_COM_MARCA.has(w) || ps.length === 1)) { marca ||= marcas.get(w); usado.add(i); } });
  const letras = ps.filter((w, i) => !usado.has(i) && /[a-z]{3}/.test(w) && !VAZIAS.has(w)).length; let fim = -1, ini = -1;
  for (let i = 0; i < ps.length; i++) {
    for (let n = Math.min(3, ps.length - i); n; n--) {
      const k = ps.slice(i, i + n).join(''), so = /^\d+$/.test(k); if (usado.has(i) || !nomes.has(k)) continue;
      if (SO_COM_MARCA.has(k) && !marca) continue; if (so && !marca && (!letras || nome)) continue;                 // "2008" depois de um carro é o ano
      if (nome && ps.slice(i, i + n).every(w => [...ids].some(id => modeloTem(D.v.get(id)).includes(w)))) continue;      // "corsa classic": classic é o modelo
      let l = [...nomes.get(k)]; if (marca && l.some(id => D.v.get(id).m === marca)) l = l.filter(id => D.v.get(id).m === marca);
      l.forEach(id => ids.add(id)); nome = true; for (let j = i; j < i + n; j++) usado.add(j); if (ini < 0) ini = i; fim = i + n; i += n - 1; break;
    }
  }
  let alvo = ids, ano = null, mod = false;
  if (nome) {
    ps.forEach((w, i) => { if (usado.has(i)) return; const l = [...alvo].filter(id => modeloTem(D.v.get(id)).includes(w)); if (l.length) { alvo = new Set(l); usado.add(i); mod = true; } });
    for (const k of [fim, ini - 1]) if (/^nov[oa]$/.test(ps[k] || '')) { const l = [...alvo].filter(id => /\bnov[oa]\b/i.test(D.v.get(id).g)); if (l.length) { alvo = new Set(l); usado.add(k); mod = true; } }
  }
  ps.forEach((w, i) => { if (!usado.has(i) && (nome || marca) && /^(19[5-9]\d|20[0-3]\d)$/.test(w)) { ano = +w; usado.add(i); } });
  if (nome && ano) { const l = [...alvo].filter(id => D.v.get(id).de <= ano && D.v.get(id).ate >= ano); if (l.length) alvo = new Set(l); }
  if (!nome && marca) D.veiculos.forEach(v => { if (v.m === marca) alvo.add(v.id); });
  return { ids: nome || marca ? alvo : null, marca, nome, mod, ano, resto: ps.filter((w, i) => !usado.has(i)) };
}

// ---- peças: como se pede no balcão -> peças do app, da mais provável para a menos. Vale a primeira linha que bater.
const P = (r, l) => [new RegExp(`(?:^|\\b)(?:${r})(?:\\b|$)`), l.split(' ')];
const L = '(?:lampadas?|luz(?:es)?|leds?|bulbos?)', F = '(?:farol|farois)';
const BALCAO = [
  P(`${L}(?: led)? (?:${F} )?(?:milha|neblina|auxiliar)|${F} (?:milha|neblina|auxiliar) ${L}`, 'lamp-milha kit-led farol-milha'),
  P(`(?:kit )?(?:super |ultra )?(?:led|leds|xenon|xenonio) (?:para )?(?:${F}|h\\d+|hb\\d)|xenon|xenonio`, 'kit-led lamp-farol'),
  P(`${L}(?: led)? (?:dianteir[ao] |principal )?${F}(?: (?:baixo|alto))?|lampada (?:baix[ao]|alt[ao]|dianteira)|${F} ${L}|lampada super branca|super branca`, 'lamp-farol kit-led'),
  P(`${L}(?: led)? (?:seta|pisca|pisca alerta|re|marcha re)`, 'lamp-seta'), P('terceira luz(?: freio)?|brakelight|luz freio (?:alta|vidro)', 'brake-light'), P(`${L}(?: led)? (?:freio|lanterna|traseira)(?: (?:freio|traseira))?`, 'lamp-freio brake-light'),
  P(`${L}(?: led)? placa`, 'lamp-placa luz-placa'), P(`${L}(?: led)? (?:teto|interna|interno|cabine|cortesia|salao|portamala)`, 'lamp-placa luz-teto'), P(`${L}(?: led)? (?:painel|instrumentos?)|pinguinho`, 'lamp-painel'), P(`(?:${L} )?(?:pingo|pingao|farolete|esmagadinha|esmagada|t10)`, 'lamp-farolete'), P(`(?:${L} )?torpedo`, 'lamp-placa'),
  P('luz diurna|drl|daylight', 'daylight'), P(`${F} (?:de )?(?:milha|neblina|auxiliar|longo alcance)|milhas?|neblina`, 'farol-milha moldura-milha lamp-milha'), P(`(?:lentes?|vidro) (?:${F}|lanterna)`, 'lente-farol'), P(`(?:mascara|bloco|conjunto) (?:${F}|optico)|bloco optico`, 'farol'), P(`${F}`, 'farol farol-milha lamp-farol lente-farol farol-led-aux'),
  P('lanterna (?:tras\\w*|freio)|sinaleira(?: tras\\w*)?', 'lanterna-t'), P('lanterna diant\\w*|pisca(?: pisca)?(?: diant\\w*)?|seta(?: diant\\w*)?', 'pisca-diant lant-lateral lamp-seta'), P('lanterna lateral|pisca lateral|seta lateral', 'lant-lateral'), P('lanterna placa', 'luz-placa'), P('lanternas?', 'lanterna-t pisca-diant lant-lateral luz-placa'),
  P('(?:vidro|lente|refil) retrovisor', 'refil-retrov'), P('retrovisor intern\\w*|espelho intern\\w*', 'retrov-int'), P('(?:espelhos? )?retrovisor(?:es)?(?: extern\\w*)?|espelhos?(?: extern\\w*)?', 'retrovisor refil-retrov capa-retrov retrov-int'),
  P('amortecedor(?:es)? (?:tampa|portamala|mala|porta mala|capo|tras\\w* tampa)(?: tras\\w*)?', 'amort-tampa'), P('(?:batente|coifa|kit|coxim) amortecedor(?:es)?', 'kit-amort'), P('amortecedor(?:es)?', 'amortecedor kit-amort amort-tampa'),
  P('(?:limpador(?:es)?|palhetas?|rodo)(?: parabrisa| vidro)? tras\\w*', 'palheta-t'), P('motor(?:zinho)? limpador|maquina limpador', 'motor-limp galhada'), P('braco limpador|haste limpador', 'braco-limp'), P('(?:palhetas?|limpador(?:es)?|rodo)(?: limpador)?(?: parabrisa| vidro)?(?: diant\\w*)?', 'palheta-d palheta-t braco-limp motor-limp'),
  P('chuveirinho|brucutu|esguicho|bico (?:lavador|parabrisa|agua)', 'esguicho'), P('bagagito|tampao(?: portamala)?', 'tampao'), P('bagageiro|rack|travessas? teto', 'rack'), P('spoiler|asa traseira', 'aerofolio defletor'), P('logo|logotipo|simbolo|emblemas?|letreiros?', 'emblema-t emblema-d'),
  P('(?:botao|botoes|interruptor|comando) (?:vidro|vidro eletrico)', 'botao-vidro'), P('motor (?:vidro|maquina vidro)(?: eletrico)?', 'motor-vidro maq-vidro'), P('(?:maquinas?|levantador|vidro eletrico|elevador)(?: (?:vidro|eletric[ao]|porta))*|vidro eletrico', 'maq-vidro maq-vidro-t motor-vidro botao-vidro'), P('manivela(?: vidro)?', 'manivela manivela-t'), P('trinco|puxador porta', 'mac-int mac-ext puxador fechadura'),
  P('(?:borracha|guarnicao|vedacao) (?:portamala|mala|tampa)', 'borracha-porta batente-mala'), P('(?:borracha|guarnicao|vedacao) portas?', 'borracha-porta pestana canaleta'), P('fechadura (?:portamala|mala|tampa)', 'fechadura-mala'), P('presilhas?|prendedor(?:es)?', 'grampo-porta grampo-frente grampo-tras grampo-teto grampo-lateral'),
  P('(?:motor )?arranque|motor partida|burrinho partida', 'motor-partida pecas-partida'), P('filtro (?:gasolina|combustivel|diesel|alcool)', 'filtro-comb pre-filtro'), P('filtro (?:arcondicionado|cabine|polen|ar condicionado)', 'filtro-cabine'), P('filtro oleo', 'filtro-oleo'), P('filtro ar(?: motor)?', 'filtro-ar mang-ar filtro-cabine'), P('oleo (?:cambio|caixa|transmissao|direcao|hidraulic\\w*|atf)|fluido (?:cambio|direcao)|atf', 'oleo-cambio'),
  P('(?:oleo|fluido|liquido) freio|dot ?[345]', 'fluido-freio'), P('(?:tampa|bujao) oleo', 'tampa-oleo bujao'), P('(?:sensor|interruptor|luz) (?:pressao )?oleo|cebolinha', 'interruptor-oleo'), P('oleo(?: lubrificante)?(?: motor)?|lubrificante|\\d+w\\d\\d', 'oleo-motor filtro-oleo'), P('aditivo(?: radiador)?|anticongelante|(?:agua|liquido) (?:radiador|arrefecimento)', 'aditivo'),
  P('ventoinha|eletroventilador|ventilador(?: radiador)?|helice', 'ventoinha'), P('tampa (?:reservatorio|radiador)(?: agua)?', 'tampa-reserv'), P('reservatorio (?:agua|expansao|radiador)', 'reservatorio-agua tampa-reserv'), P('reservatorio (?:limpador|parabrisa|lavador)', 'reserv-limp bomba-limp'), P('cabos? velas?', 'cabo-vela'), P('chave velas?', 'chave-vela'), P('velas?(?: ignicao)?', 'vela cabo-vela'),
  P('correia (?:dentada|comando)', 'correia-dentada tensor capa-correia'), P('correia(?: (?:alternador|acessorios?|poly|ar|direcao))+|poly v|micro v', 'correia-acess tensor'), P('correias?', 'correia-dentada correia-acess tensor'), P('bomba (?:gasolina|combustivel|eletrica|diesel)', 'bomba-comb pre-filtro ved-bomba'), P('boia(?: (?:tanque|combustivel|gasolina))?|sensor nivel', 'boia'), P('corpo borboleta|motor passo|marcha lenta|tbi', 'tbi'),
  P('bico(?:s)?(?: injetor(?:es)?| injecao)', 'bico-injetor reparo-inj'), P('mangueiras?', 'mangueira-rad mang-ar'), P('coxim(?: motor| cambio)?', 'coxim-motor kit-amort'), P('regulador voltagem', 'regulador'),
  P('(?:kit |plato |disco |colar )+embreagem|embreagem|plato', 'kit-embr cabo-embr atuador-embr'), P('cabo embreagem', 'cabo-embr'), P('discos?(?: freio)?', 'disco pastilha'), P('pastilhas?(?: freio)?', 'pastilha'), P('lonas?(?: freio)?|sapatas?(?: freio)?', 'lona tambor kit-freio'), P('cilindro (?:mestre|freio)', 'valv-freio cilindro-roda'), P('(?:mangueira|flexivel) freio', 'flexivel'), P('freio mao', 'cabo-freio freio-mao'), P('sensor abs', 'sensor-abs'), P('freios?', 'pastilha disco lona tambor pinca cilindro-roda flexivel cabo-freio fluido-freio kit-freio'),
  P('balanca|bandejas?(?: suspensao)?', 'bandeja bucha-band pivo'), P('barra estabilizadora|bieletas?', 'bieleta kit-estab'), P('homocinetica|junta homocinetica|tulipa|trizeta|semieixos?', 'semi-eixo'), P('rolamento(?: roda)?|cubo(?: roda)?', 'rolamento'), P('barra axial|terminal(?:is)? direcao|ponteira direcao', 'terminal-dir'), P('molas?(?: suspensao)?', 'mola calco-mola'),
  P('bola cambio|manopla(?: cambio)?|pomo', 'manopla coifa-cambio'), P('(?:cano )?(?:escapamento|escape|descarga|surdina|abafador|silenciosos?)', 'silencioso borracha-esc ponteira catalisador'), P('radiador', 'radiador mangueira-rad ventoinha aditivo'), P('bateria', 'bateria terminal-bat sup-bateria cabo-chupeta'), P('alternador', 'alternador regulador pecas-altern correia-acess'),
  P('som(?: automotivo)?|aparelho som|radio|toca cd|dvd|central(?: multimidia)?|multimidia', 'falante-d falante-t modulo-som subwoofer tweeter multimidia moldura-radio cabo-som antena'), P('altofalante|falantes?', 'falante-d falante-t tweeter subwoofer'), P('modulo(?: som)?|amplificador|potencia', 'modulo-som'), P('camera(?: (?:re|estacionamento))?', 'camera-re dashcam'), P('sensor (?:re|estacionamento|marcha re)', 'sensor-re'),
  P('sirene|alarme(?: automotivo)?', 'alarme controle'), P('chave canivete|capa chave|controle(?: alarme)?', 'controle'), P('carregador(?: (?:celular|usb|veicular))?|tomada usb|usb|acendedor(?: cigarro)?', 'usb'), P('suporte (?:celular|telefone)', 'suporte-cel'), P('cheirinho|aromatizante|perfume|cheiro', 'perfume'), P('chave (?:seta|limpador)|alavanca seta', 'chave-seta'), P('miolo(?: (?:chave|ignicao))?|chave ignicao|cilindro ignicao|comutador(?: ignicao)?', 'comutador cilindro'),
  P('capas? volante', 'capa-volante'), P('volante', 'volante capa-volante botao-buzina'), P('capas? bancos?', 'capa-banco'), P('tapetes?|carpete', 'tapete'), P('buzina', 'buzina botao-buzina'), P('antenas?(?: (?:teto|externa|carro))?', 'antena antena-int antena-deco'), P('cabo (?:bateria|chupeta)|chupeta', 'cabo-chupeta terminal-bat'), P('shampoo|xampu|lava autos?', 'lavagem'), P('cera|polidor|pretinho', 'cera'), P('capa (?:cobrir|carro|cobrir carro)', 'capa-carro'), P('parafusos? rodas?|porca rodas?', 'parafuso-roda'), P('calotas?|roda aro|aro', 'calota centro-roda'),
  P('calhas?(?: chuva)?', 'calha calha-t'), P('engate|reboque', 'engate tomada-reboque'), P('santo antonio|capota(?: maritima)?', 'capota'), P('grades?(?: (?:diant\\w*|radiador))?', 'grade'), P('acessorios?', 'capa-volante tapete capa-banco calha usb suporte-cel antena'),
];
const LADO = /^(diant|tras|esq|direit|extern|intern|lado|superior|inferior|complet|eletric|manual|led|kit|\d+v|\d+p)/;
function acharPeca(ws) {
  if (!ws.length) return { pecas: [], resto: [] }; const s = ws.join(' '), nome = porNome(ws);
  for (const [r, l] of BALCAO) {
    const m = r.exec(s); if (!m) continue; const resto = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.split(' ').filter(Boolean), pecas = ordenaLado(l.filter(x => D.p.has(x)), s);
    if (resto.length && nome.pecas.length && !nome.resto.length) return { pecas: [...new Set([...nome.pecas, ...pecas])], resto: [] };        // "farol de LED auxiliar", "cabo do freio de mão": o nome inteiro bateu
    if (m.index > 0 && !LADO.test(ws[0])) { const c = porNome([ws[0]]); if (c.pecas.length && c.primeira) return { ...c, resto: ws.slice(1) }; }      // "chicote do farol": quem manda é o chicote
    return { pecas, resto };
  }
  return nome;
}
// compara com o nome de cada peça
function porNome(ws) {
  const rs = ws.map(raiz), notas = indice().pecas.map(p => { const bate = rs.map(r => p.w.findIndex(w => (r.length < 4 ? w === r : w.startsWith(r)))), n = bate.filter(x => x >= 0).length; return { p, n, bate, nota: n * 10 + (bate[0] >= 0 ? 6 : 0) + (bate.includes(0) ? 5 : 0) - p.w.length * .4 }; }).filter(x => x.n).sort((a, b) => b.nota - a.nota || a.p.n - b.p.n);
  if (!notas.length) return { pecas: [], resto: ws }; const top = notas[0], l = notas.filter(x => x.n === top.n && x.bate.every((q, i) => (q >= 0) === (top.bate[i] >= 0)));
  if (top.bate.every((q, i) => q < 0 || LADO.test(ws[i]))) return { pecas: [], resto: ws };                                           // só bateu "dianteiro", "kit"…: não é peça
  // "lâmpada", "grampo": várias peças empatam, e quem decide a ordem é o resto da pesquisa
  return { pecas: l.map(x => x.p.id), resto: ws.filter((w, i) => top.bate[i] < 0), primeira: top.bate.includes(0), iguais: l.filter(x => x.bate.includes(0) === top.bate.includes(0)).length };
}
const ordenaLado = (l, s) => (/\btras/.test(s) && !/\bdiant/.test(s) ? [...l].sort((a, b) => /-t$/.test(b) - /-t$/.test(a)) : l);

// "luz de freio", "farol baixo": qual das lâmpadas do carro a pessoa quer
const POSICOES = [[/\bfreio/, ['freio']], [/\bre\b/, ['re']], [/\bplaca/, ['placa']], [/\b(teto|intern|cabine|cortesia|salao)/, ['teto']], [/\b(seta|pisca)/, ['setaD', 'setaL', 'setaT']], [/\blanterna/, ['lanterna']], [/\bbaix[ao]/, ['baixo']], [/\balt[ao]\b/, ['alto']]];
export function entender(q) {
  const ps = pedacos(q), motor = (String(q).match(/\b\d[.,]\d\b/g) || []).map(x => x.replace(',', '.')), c = acharCarro(ps.filter((w, i) => !(motor.length && /^\d$/.test(w)))), ws = c.resto.filter(w => !VAZIAS.has(w)), { pecas, resto, iguais = 1 } = acharPeca(ws), cod = compacto(q), t = ws.join(' ');
  return { ...c, ws, pecas, iguais, pos: POSICOES.filter(([r]) => r.test(t)).flatMap(x => x[1]), resto: resto.filter(w => w.length > 1 || /\d/.test(w)), motor, cod: cod.length > 3 && /\d/.test(cod) ? cod : '' };
}
// erro de digitação: só entra quando a pesquisa não achou nada
export function corrigir(q, conhecidas = []) {
  const { voc } = indice(), tem = new Set(conhecidas.flatMap(pedacos)); let trocou = false;
  const r = pedacos(q).map(w => { if (w.length < 4 || /\d/.test(w) || VAZIAS.has(w) || voc.has(w) || tem.has(w) || [...voc].some(v => v.startsWith(raiz(w)))) return w; let m = w, d = w.length > 7 ? 2 : 1; for (const v of voc) { if (Math.abs(v.length - w.length) > d) continue; const k = distancia(w, v, d); if (k < d || (k === d && m === w)) { m = v; d = k; } } if (m !== w) trocou = true; return m; });
  return trocou ? r.join(' ') : null;
}
function distancia(a, b, max) {
  let l = Array.from({ length: b.length + 1 }, (_, i) => i), p = null;
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let k = 1; k <= b.length; k++) { n[k] = Math.min(l[k] + 1, n[k - 1] + 1, l[k - 1] + (a[i - 1] !== b[k - 1])); if (p && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) n[k] = Math.min(n[k], p[k - 2] + 1); } if (Math.min(...n) > max) return 99; p = l; l = n; }
  return l[b.length];
}
export { temPalavra };
