// Fichas do carro: fluidos com litros e mistura, lâmpadas, palhetas, roda e tamanho.
import { D, num, nomeCarro, motores, oleos, radiador, roda, lampadas, todasLampadas, aros, palhetas, litros, fluidosDe, lampadaEm, LAMPADA_EM } from './dados.js';
import { S, esc } from './base.js';

export const nomeMotor = o => { const t = String(o || '').split(/\s*·\s*/).filter(x => x && !/^G\.?\d$/.test(x)).join(', ').replace(/Gas\.\/Álc\.|Gasalc/, 'gasolina ou álcool').replace(/Gas\./, 'gasolina').replace(/Álc\./, 'álcool').replace(/Carb\./, 'carburador').replace(/Man\./, 'câmbio manual').replace(/Aut\./, 'câmbio automático').replace(/(\d)CV/, '$1 cv').replace(/Todos OS Modelos/i, 'todos os modelos').replace(/L4 |\s*\((F|G)\)/g, (x, y) => (y ? (y === 'F' ? ', flex' : ', gasolina') : '')); return t.charAt(0).toUpperCase() + t.slice(1); };

// como cada lâmpada é chamada no balcão
const APELIDO = { W5W: 'pingo, T10', WY5W: 'pingo âmbar, T10', P21W: '1 polo, 1141', PY21W: '1 polo âmbar, pinos desencontrados', 'P21/5W': '2 polos, 1034', 'P21/4W': '2 polos, pinos desencontrados', R5W: '1 polo pequena, 67', R10W: '1 polo pequena, 10 W', C5W: 'torpedo, 36 mm', C10W: 'torpedo, 41 mm', T4W: 'baioneta pequena, 69', W16W: 'base de vidro, T15', 921: 'base de vidro, T15', W21W: 'base de vidro grande, T20', WY21W: 'base de vidro âmbar, T20', 'W21/5W': 'base de vidro 2 polos, T20', H6W: 'halógena pequena', W3W: 'pingo pequeno, 3 W' };
const OUTRAS = [['farolete', 'Farolete (posição)'], ['setaD', 'Seta dianteira'], ['setaL', 'Seta lateral'], ['lanterna', 'Lanterna traseira'], ['setaT', 'Seta traseira'], ['freio', 'Freio'], ['re', 'Ré'], ['placa', 'Placa'], ['teto', 'Teto']];
const linhaLamp = (n, l) => `<div class="medida"><span>${n}${l.length === 1 && APELIDO[l[0]] ? `<small>${APELIDO[l[0]]}</small>` : ''}</span><b>${esc(l.join(' ou '))}</b></div>`;
export function tabelaLampadas(c, so) {
  const l = lampadas(c), h = todasLampadas(c); if (!l.length && !h) return `<h3>Lâmpadas do farol</h3><p>Ainda não temos a tabela deste carro. O tipo vem escrito na base da lâmpada antiga (H1, H4, H7…).</p>`;
  const sep = x => String(x || '').split('/').map(y => y.trim()).filter(y => y && y !== '-'), un = [...new Map(l.map(x => [x.baixo + x.alto + x.milha, x])).values()], blocos = un.length > 1 ? un.map(x => ({ ...x, tit: `${x.nome}, ${x.de} a ${x.ate >= 2026 ? 'hoje' : x.ate}` })) : [un[0] || {}];
  const junta = (a, k) => [...new Set([...sep(a), ...(un.length > 1 ? [] : h?.[k] || [])])], briga = un.length === 1 && h?.baixo.length && sep(un[0].baixo).length && !sep(un[0].baixo).some(x => h.baixo.includes(x));
  const farol = blocos.map(x => { const q = [['Farol baixo', junta(x.baixo, 'baixo')], ['Farol alto', junta(x.alto, 'alto')], ['Milha ou neblina', junta(x.milha, 'milha')]].filter(y => y[1].length); return q.length ? `${x.tit ? `<p class="leve">${esc(x.tit)}</p>` : ''}${q.map(y => linhaLamp(...y)).join('')}` : ''; }).join('');
  const resto = h ? OUTRAS.filter(([k]) => h[k].length).map(([k, n]) => linhaLamp(n, h[k])).join('') : '';
  return `${farol && so !== 'resto' ? `<h3>Lâmpadas do farol</h3>${farol}<p class="fonte">${briga ? 'As tabelas dos fabricantes não combinam neste carro.' : 'Quando aparecem dois tipos, depende do farol: simples ou dupla parábola.'} Olhe a base da lâmpada antiga.</p>` : ''}${resto ? `<h3>Outras lâmpadas</h3>${resto}<p class="fonte">Tabela de aplicação da Hella${h.duvida ? ', sem o ano exato deste modelo' : ''}. Confira na lâmpada antiga.</p>` : ''}`;
}
export function tabelaPalhetas(c) {
  const w = palhetas(c); if (!w) return `<h3>Palhetas</h3><p>Ainda não temos a medida deste carro. Meça a palheta antiga de ponta a ponta: 1 polegada tem 2,5 cm.</p>`;
  const li = (n, p) => `<div class="medida"><span>${n}</span><b>${p}" (${Math.round(p * 2.54)} cm)</b><div class="regua" style="width:${(p / 28 * 100).toFixed(0)}%"></div></div>`, f = w.frente;
  return `<h3>Palhetas</h3>${w.uma ? li('Dianteira', f[0]) : f.length ? li(w.sabeLado ? 'Motorista' : 'Dianteira maior', f[0]) + (f[1] ? li(w.sabeLado ? 'Passageiro' : 'Dianteira menor', f[1]) : '') : ''}${w.tras ? li('Traseira', w.tras) : ''}${w.uma ? '<p class="fonte">Este carro usa um limpador só na frente.</p>' : ''}`;
}
export function tabelaRoda(c) {
  const r = roda(c); if (!r) return `<h3>Chave de roda</h3><p>Ainda não temos a medida deste carro. As mais comuns são 17 mm e 19 mm.</p>`;
  const h = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return `${(58 + 33 * Math.cos(a)).toFixed(1)},${(52 + 33 * Math.sin(a)).toFixed(1)}`; }).join(' ');
  return `<h3>Chave de roda</h3><div class="sextavado"><svg viewBox="0 0 116 116" aria-hidden="true"><polygon points="${h}" fill="#dff0ff"/><circle cx="58" cy="52" r="13" fill="#0b2a86"/><path d="M29.4 94h57.2M29.4 87v14M86.600 87v14" transform="translate(0 4)" stroke="#dff0ff" stroke-width="3" fill="none"/></svg><div><b>${r[1]} mm</b><span>Rosca ${esc(r[0])}${r[2] ? `<br>Aperto de ${esc(r[2])} Nm` : ''}</span></div></div><p class="fonte">${r[3] ? 'Medida do parafuso original.' : 'Medida mais comum neste modelo. Confira no parafuso, principalmente se a roda não for a original.'}</p>`;
}

const passos = l => `<ul class="passos">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const MANUAL = 'Valores de tabela técnica de aplicação. O manual do carro é quem manda.', OFICINA = 'Medida de tabela de oficina, já com a troca do filtro. O manual do carro é quem manda.';
function tabelaAros(c) {
  const a = aros(c); if (!a.length) return '';
  return `<h3>Aro da roda</h3><div class="medida"><span>Calotas para este carro</span><b>${a.length > 1 ? `${a.slice(0, -1).join(', ')} ou ${a.at(-1)}` : a[0]}</b></div><p class="fonte">São os aros dos catálogos de calota. O do seu carro está na lateral do pneu, depois do R: 175/70 R<strong>14</strong> é aro 14.</p>`;
}
function verOleo(c) {
  const todos = motores(c), sel = oleos(c), um = c.motor && sel.length ? sel : todos.length === 1 ? todos : null; let h = '';
  if (um) {
    const o = um[0], L = litros(o[3]);
    h = `<p class="leve">Motor ${esc(nomeMotor(o[0]))}</p><div class="numerao"><b>${num(L)} L</b>${o[4].length ? `<span>${o[4].map(esc).join('<br>ou ')}</span>` : ''}</div>${o[5] ? `<p>Norma na embalagem: <strong>${esc(o[5].replace(/\b(50\d)(\d\d)\b/g, 'VW $1 $2').replace(/ · /g, ' ou ').replace(/^(9\.55535)/, 'Fiat $1'))}</strong></p>` : ''}
      <p>Leve ${Math.ceil(L)} ${Math.ceil(L) > 1 ? 'frascos' : 'frasco'} de 1 litro${Math.ceil(L) - L > .05 ? ` e guarde a sobra de ${num(Math.ceil(L) - L)} L para completar` : ''}.</p>${o[7] ? `<p class="aviso">Outra tabela traz ${esc(o[7])} L. Comece por ${num(L)} L e termine olhando a vareta.</p>` : ''}${o[4].length ? '' : '<p>A viscosidade não veio na tabela: confira no manual.</p>'}`;
  } else if (todos.length) h = `<p>Qual é o motor do seu carro?</p>`;
  else h = `<p>Ainda não temos a medida deste carro. Procure “capacidades” no manual ou pergunte a quem cuida do seu carro.</p>`;
  const esc2 = todos.length > 1 ? `<div class="opcoes">${todos.map(o => `<button type="button" class="opcao" data-motor="${esc(o[0])}" aria-pressed="${o[0] === c.motor}">${esc(nomeMotor(o[0]))}<small>${num(litros(o[3]))} L${o[4].length ? ', ' + esc(o[4].map(x => x.split(' ')[0]).join(' ou ')) : ''}</small></button>`).join('')}</div>` : '';
  return `${h}${um ? '' : esc2}<h3>Como completar</h3>${passos(['Carro em lugar plano, motor desligado há 10 minutos.', 'Coloque aos poucos e olhe a vareta. O nível fica entre as marcas de mínimo e máximo.', 'Troque o filtro de óleo junto.', 'Não misture viscosidades diferentes.'])}${um && esc2 ? `<h3>Outro motor?</h3>${esc2}` : ''}<p class="fonte">${todos.some(o => o[6] === 4) ? OFICINA : MANUAL}</p>`;
}
function verRadiador(c) {
  const a = radiador(c), i = Math.min(S.rad, Math.max(0, a.length - 1)), L = a.length ? +a[i][1] : null, p = S.pct;
  const op = a.length > 1 ? `<div class="opcoes">${a.map((x, k) => `<button type="button" class="opcao" data-rad="${k}" aria-pressed="${k === i}">${esc(x[0])}<small>${num(+x[1])} L no total</small></button>`).join('')}</div>` : '';
  return `${L ? `<div class="numerao"><b>${num(L)} L</b><span>no sistema inteiro${a.length === 1 ? `<br>${esc(a[0][0])}` : ''}</span></div>${op}` : '<p>Ainda não temos o total de litros deste carro. Veja “capacidades” no manual. A proporção abaixo vale do mesmo jeito.</p>'}
    <h3>Quanto misturar</h3><div id="mistura">${mistura(L, p)}</div>
    <label for="pct">Aditivo concentrado: <strong id="pct-v">${p}%</strong></label><input type="range" id="pct" min="30" max="70" step="5" value="${p}" data-l="${L || ''}">
    <p class="leve">Metade de cada é o mais usado no Brasil. Só mude se o manual ou a tampa do reservatório pedir outra proporção.</p>
    <h3>Como fazer</h3>${passos(['Motor frio. Nunca abra a tampa com o motor quente.', 'Use água desmineralizada. Água da torneira enferruja o sistema.', 'Se o aditivo for “pronto para uso”, não coloque água.', 'Não misture tipos ou cores diferentes: esvazie e limpe antes.', 'Para só completar, use a mesma mistura que já está lá.'])}<p class="fonte">${a.some(x => x[2]) ? 'Medida de tabela de oficina. O manual do carro é quem manda.' : MANUAL}</p>`;
}
export function mistura(L, p) {
  const ad = L ? L * p / 100 : null, ag = L ? L - ad : null, d = x => num(x, 2);
  return `<div class="mistura"><div class="tanque" role="img" aria-label="${p}% de aditivo e ${100 - p}% de água"><div class="agua" style="flex:0 0 ${100 - p}%">${100 - p}%</div><div class="aditivo" style="flex:0 0 ${p}%">${p}%</div></div><dl class="receita"><dt><span class="cor" style="background:#e0317c"></span>Aditivo concentrado</dt><dd>${L ? d(ad) + ' L' : p + '%'}</dd><dt><span class="cor" style="background:#bfe3fb"></span>Água desmineralizada</dt><dd>${L ? d(ag) + ' L' : 100 - p + '%'}</dd></dl></div>`;
}
const FLUIDO = {
  freio: () => `<p>A maioria dos carros usa <strong>DOT 4</strong>. Alguns antigos pedem DOT 3. O tipo certo vem escrito na tampa do reservatório.</p>${passos(['Use fluido de frasco lacrado: aberto, ele puxa água do ar e perde força.', 'Troque tudo a cada 2 anos ou como diz o manual.', 'Nível baixando quer dizer pastilha gasta ou vazamento. Procure a causa antes de completar.', 'Nunca coloque óleo. Ele destrói as borrachas e o carro fica sem freio.', 'Fluido de freio mancha a pintura. Pingou, lave na hora.'])}`,
  embreagem: () => `<p>Só existe nos carros com embreagem hidráulica. Usa o <strong>mesmo fluido do freio</strong> e, em muitos modelos, o mesmo reservatório.</p>${passos(['Se o seu carro tem cabo de embreagem, não há fluido para colocar.', 'Pedal baixo ou mole pode ser vazamento no atuador.'])}`,
  direcao: () => `<p>Existem dois tipos que <strong>não se misturam</strong>: o vermelho (ATF) e o verde (mineral ou sintético). O certo está na tampa ou na etiqueta do reservatório.</p>${passos(['Direção elétrica não tem reservatório nem fluido.', 'Confira o nível com o motor desligado, entre mínimo e máximo.', 'Barulho ao virar o volante costuma ser nível baixo.'])}`,
  lavador: () => `<p><strong>Água limpa e detergente próprio</strong> para para-brisa, na proporção do rótulo.</p>${passos(['Nunca use aditivo de radiador: mancha a pintura e o vidro.', 'Evite detergente de cozinha: a espuma entope o esguicho.', 'Não esguicha? Veja se há água, depois a bombinha e o esguicho.'])}`,
  cambio: () => `<p>O tipo e a quantidade mudam de câmbio para câmbio: manual, automático e CVT usam óleos diferentes. <strong>Siga o código que está no manual.</strong></p>${passos(['Câmbio automático e CVT exigem o fluido exato. Um parecido pode quebrar o câmbio.', 'A troca é feita em oficina, com o nível medido na temperatura certa.', 'Mancha de óleo no chão perto da roda pode ser retentor.'])}`,
  partida: () => `<p><strong>Gasolina</strong>, de preferência aditivada. Só existe nos carros flex e a álcool que têm o tanquinho no cofre do motor.</p>${passos(['Gasolina velha entope o sistema. Troque se ficou meses parada.', 'Carros flex com partida aquecida não têm esse tanquinho.'])}`,
  arla: () => `<p><strong>Arla 32</strong>, só em veículos a diesel que têm o bocal azul ao lado do tanque.</p>${passos(['Nunca coloque no tanque de diesel, nem diesel no tanque de Arla.', 'Não dilua e não reaproveite galões de outros produtos.'])}`,
  ar: () => `<p>O gás e a quantidade estão na etiqueta debaixo do capô. A recarga precisa de máquina e é feita <strong>em oficina de ar-condicionado</strong>.</p>${passos(['Gás não acaba sozinho. Se o ar parou de gelar, peça o teste de vazamento.', 'Ar fraco também pode ser filtro de cabine sujo: troque uma vez por ano.'])}`,
};

export const verFluido = (c, f) => `<h2>${esc(f.n)}</h2>${f.id === 'oleo' ? verOleo(c) : f.id === 'radiador' ? verRadiador(c) : FLUIDO[f.id]()}`;
export function verMedidas(c) {
  const d = c.v.d, m = x => num(x / 1000, 2) + ' m';
  return `<h2>Medidas do ${esc(nomeCarro(c.v))}</h2>${tabelaLampadas(c)}${tabelaPalhetas(c)}${tabelaAros(c)}${tabelaRoda(c)}
    <h3>Tamanho do carro</h3><div class="medida"><span>Comprimento</span><b>${m(d[0])}</b></div><div class="medida"><span>Largura</span><b>${m(d[1])}</b></div><div class="medida"><span>Altura</span><b>${m(d[2])}</b></div><p class="fonte">Medidas aproximadas. Servem para escolher capa de cobrir carro, por exemplo.</p>`;
}
// a medida desta peça neste carro, em uma ou duas linhas: [[onde, medida]]. Vazio quando a tabela não tem.
const ou = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ou ${l.at(-1)}` : l[0] || '');
export function medidaCurta(c, pid, pos = []) {
  const lamp = l => (l.some(x => pos.includes(x[0])) ? l.filter(x => pos.includes(x[0])) : l).map(([k, n]) => [n, ou(lampadaEm(c, k).map(x => (APELIDO[x] ? `${x} (${APELIDO[x].split(',')[0]})` : x)))]).filter(x => x[1]);
  if (pid === 'lamp-farol' || pid === 'kit-led') return lamp([['baixo', 'Baixo'], ['alto', 'Alto'], ...(pid === 'kit-led' ? [['milha', 'Milha']] : [])]); if (pid === 'lamp-milha') return lamp([['milha', 'Milha']]); if (LAMPADA_EM[pid]) return lamp(LAMPADA_EM[pid]);
  const w = palhetas(c), pol = l => l.map(x => `${x}"`).join(' e '); if (pid === 'palheta-d') return w?.frente.length ? [['Dianteiras', pol(w.frente)]] : []; if (pid === 'palheta-t') return w?.tras ? [['Traseira', `${w.tras}"`]] : [];
  if (pid === 'calota') return aros(c).length ? [['Aro', ou(aros(c).map(String))]] : []; if (pid === 'chave-roda') return roda(c) ? [['Chave', `${roda(c)[1]} mm`]] : [];
  if (pid === 'oleo-motor') { const v = [...new Set(oleos(c).flatMap(o => o[4]).map(s => (s.match(/\d+W-?\d+/i) || [''])[0]).filter(Boolean))], f = fluidosDe(c).find(x => x.id === 'oleo'); return f && v.length ? [['Óleo', ou(v)], ['Quantidade', f.resumo]] : []; }
  if (pid === 'aditivo') { const f = fluidosDe(c).find(x => x.id === 'radiador'); return f && radiador(c).length ? [['Sistema todo', f.resumo]] : []; }
  return [];
}
// ficha técnica que ajuda a escolher cada peça
export function especifico(c, p) {
  if (['lamp-farol', 'lamp-milha', 'farol', 'kit-led', 'farol-milha', 'soquete'].includes(p.id)) return tabelaLampadas(c);
  if (['lamp-farolete', 'lamp-seta', 'lamp-freio', 'lamp-placa', 'lanterna-t', 'luz-teto', 'luz-placa', 'pisca-diant', 'lant-lateral', 'circuito-lant'].includes(p.id)) return tabelaLampadas(c, 'resto');
  if (['palheta-d', 'palheta-t', 'braco-limp'].includes(p.id)) return tabelaPalhetas(c);
  if (['chave-roda', 'parafuso-roda', 'calota', 'centro-roda', 'capa-parafuso', 'roda', 'sobre-aro'].includes(p.id)) return tabelaAros(c) + tabelaRoda(c);
  const f = { 'oleo-motor': 'oleo', aditivo: 'radiador', 'fluido-freio': 'freio', 'oleo-cambio': 'cambio', 'filtro-oleo': 'oleo', radiador: 'radiador', 'reservatorio-agua': 'radiador', 'bomba-dir': 'direcao', 'reserv-limp': 'lavador', 'tanque-partida': 'partida' }[p.id];
  const x = f && fluidosDe(c).find(y => y.id === f); return x ? `<h3>Fluido desta parte</h3><a class="linha" href="#fluido/${f}"><span><strong>${esc(x.n)}</strong><small>${esc(x.resumo)}</small></span></a>` : '';
}
