import { D, carregar, nomeCarro, placaOk, limpaPlaca, motores, pecasDe, fluidosDe } from './dados.js';
import { malhaDe, credito, listaReais } from './reais.js';
import { C, GRUPOS, mesma, montarGrupos, abrirIndice, pecasDoCarro, pesquisar, achar, acharChave, chave, codigos, verFotos } from './catalogo.js';
import { S, IC, $, $$, esc, guardar, ler, carroAtual, quando } from './base.js';
import { verFluido, verMedidas, mistura } from './fichas.js';
import * as TELA from './telas.js';

const tela = $('#tela'), palco = $('#palco'), corpo = document.body;
const ir = r => { if (location.hash === '#' + r) mostrar(); else location.hash = r; };
const pilha = [], rolagem = new Map();              // caminho percorrido e onde a pessoa estava em cada tela

// ------------------------------------------------------------ cena 3D (carrega depois do texto)
let cena = null, miniatura = null, componentes = () => [], quer = null, cenaCarro = null, cenaChave = '', vez = 0, montando = false;
async function abrirCena() {
  try {
    const m = await import('./cena.js'); miniatura = m.miniatura; componentes = m.componentes;
    cena = m.criarCena(palco, { nomes: Object.fromEntries(D.zonas.map(z => [z.id, z.n])), aoTocarZona: z => ir('zona/' + z), aoTocarPeca: id => ir((S.rota.startsWith('fluido') ? 'fluido/' : 'peca/') + id), aoTocarParte: marcarParte });
  } catch (e) { console.error(e); }
  if (!cena) { const p = document.createElement('p'); p.className = 'sem3d'; p.textContent = 'Este aparelho não conseguiu abrir o 3D. As peças, os códigos e os fluidos continuam aqui embaixo.'; palco.append(p); return; }
  aplicar(); desenhar();
}
async function aplicar() {
  const e = quer; if (!cena || !e) return;
  if (e.v && cenaCarro !== e.v.id) {
    cenaCarro = e.v.id; cenaChave = ''; montando = true; const n = ++vez, t = setTimeout(() => palco.classList.add('montando'), 160), { M, base } = await malhaDe(e.v, D).catch(() => ({ M: null, base: null }));
    clearTimeout(t); if (n !== vez) return; palco.classList.remove('montando'); montando = false; cena.carro(e.v, M, base); return aplicar();
  }
  if (montando && e.v) return;
  if (e.k !== cenaChave) { cenaChave = e.k; if (e.z) cena.zona(e.z, e.l); else { cena.raiox(S.visao); cena.geral(); } }
  cena.margens(innerWidth >= 900 ? [20, 20] : [66, e.fundo ?? 34]); cena.peca(e.peca?.f || null, e.peca?.id ?? null); if (e.peca && !S.aberta) cena.abrir(false);
}
function porCena(tipo, e) { corpo.dataset.palco = tipo; palco.classList.toggle('olhar', tipo === 'inicio'); if (tipo === 'nao') { cena?.dormir(true); return; } quer = { k: 'geral', ...e }; aplicar(); vigiar(); }
const vigiar = () => cena?.dormir(corpo.dataset.palco === 'nao' || (innerWidth < 900 && scrollY > $('#vaga').offsetHeight - 40));   // palco coberto não gasta bateria
function marcarParte(i) { cena?.parte(i); $$('[data-parte]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.parte === i)); }

// desenhinhos 3D das listas: só quando chegam perto da tela
const fila = []; let pintando = false;
const olho = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); fila.push(e.target); } if (fila.length && !pintando) { pintando = true; requestAnimationFrame(pintar); } }, { rootMargin: '200px' });
function pintar() { const t = performance.now(); while (fila.length && performance.now() - t < 9) { const el = fila.shift(); if (el.isConnected) el.src = miniatura(el.dataset.fig) || el.src; } if (fila.length) requestAnimationFrame(pintar); else pintando = false; }
function desenhar() { if (miniatura) $$('[data-fig]:not([data-ok])').forEach(e => { e.dataset.ok = 1; olho.observe(e); }); verFotos(document); }

// ------------------------------------------------------------ moldura: barra, abas e menu
const LOGO = $('#quem').innerHTML, ABAS = [['inicio', 'Início', IC.inicio], ['carro', 'Meu carro', IC.carro], ['buscar', 'Pesquisar', IC.buscar], ['favoritos', 'Favoritos', IC.favoritos]];
let abaAtual = -1;
function moldura(aba, t, sub, pai) {
  $('#quem').innerHTML = t ? `<strong>${esc(t)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}` : LOGO;
  const b = $('#volta'); b.innerHTML = pai ? IC.volta : IC.menu; b.setAttribute('aria-label', pai ? 'Voltar' : 'Abrir o menu'); b.dataset.pai = pai || '';
  const k = ABAS.findIndex(a => a[0] === aba), nav = $('#abas'), n = S.fav.length;
  if (!nav.querySelector('a')) nav.insertAdjacentHTML('beforeend', ABAS.map(([r, nome, i]) => `<a href="#${r}">${i}<span>${nome}</span></a>`).join(''));
  $$('a', nav).forEach((a, i) => { i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (i === 3) { a.querySelector('b')?.remove(); if (n) a.insertAdjacentHTML('beforeend', `<b aria-label="${n} guardados">${n}</b>`); } });
  const g = $('.gota', nav); if (k !== abaAtual) {
    if (abaAtual >= 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const d = k > abaAtual ? 1 : -1, de = abaAtual * 100, ate = k * 100; g.animate([{ transform: `translateX(${de}%) scale(1)` }, { transform: `translateX(${de + (ate - de) * .5}%) scale(1.28, .8)`, offset: .42, easing: 'ease-out' }, { transform: `translateX(${ate + d * 5}%) scale(.92, 1.07)`, offset: .76 }, { transform: `translateX(${ate}%) scale(1)` }], { duration: 430, easing: 'ease-in' }); }
    g.style.setProperty('--i', k); abaAtual = k;
  }
}
function menu() {
  const r = S.rota.split('/')[0], l = [['inicio', 'Início'], ['carro', 'Meu carro'], ['buscar', 'Pesquisar peças'], ['favoritos', 'Favoritos'], ['fabricantes', 'Fabricantes e fornecedores'], ['sobre', 'Sobre a RiCar'], ['creditos', 'Créditos dos modelos 3D']], c = carroAtual();
  $('#menu').innerHTML = `<form method="dialog"><button class="redondo" aria-label="Fechar o menu">${IC.fechar}</button></form><img src="img/logo-ricar.webp" alt="RiCar" width="840" height="234"><nav>${l.map(([h, n]) => `<a href="#${h}"${h === r ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>${c ? `<p class="leve">${esc(nomeCarro(c.v))}, ${esc(quando(c))}</p>` : ''}`; $('#menu').showModal();
}
let tRecado; function recado(t) { const r = $('#recado'); r.textContent = t; r.classList.add('sim'); clearTimeout(tRecado); tRecado = setTimeout(() => r.classList.remove('sim'), 1800); }
const seletor = (nome, l, sel) => `<div class="seletor" role="group">${l.map(([v, n]) => `<button type="button" data-${nome}="${v}" aria-pressed="${v === sel}">${n}</button>`).join('')}</div>`;

// ------------------------------------------------------------ rotas
const POR_VEZ = 20; let maxPeca = POR_VEZ, maxBusca = POR_VEZ, achadosBusca = { l: [] }, pedido = 0;
function mostrar() {
  if (!S.ok) return;
  const r = decodeURIComponent(location.hash.slice(1)) || 'inicio', [tipo, a, b] = r.split('/'), antes = S.rota, c = carroAtual();
  if (antes && antes !== r) rolagem.set(antes, scrollY);
  const voltando = pilha.at(-2) === r; if (pilha.at(-1) !== r) { if (voltando) pilha.pop(); else pilha.push(r); }
  if (tipo === 'grupo' || tipo === 'fabricante' || tipo === 'pesquisar') { S.f = tipo === 'grupo' ? { g: a } : tipo === 'fabricante' ? { f: r.slice(11) } : { p: a, m: b }; pilha.pop(); return location.replace('#buscar'); }
  if (antes !== r) S.digitada = null; if (tipo !== 'marca' && tipo !== 'modelo') S.trocando = false;
  S.rota = r; const anterior = pilha.at(-2) || 'inicio', por = h => { tela.innerHTML = h; }, meu = c ? [nomeCarro(c.v), quando(c) + (S.placa ? `, placa ${S.placa}` : '')] : []; let aba = 'carro'; $('#controles').innerHTML = ''; corpo.dataset.rota = tipo; const minha = ++pedido;
  const precisa = ['carro', 'motor', 'zona', 'peca', 'fluidos', 'fluido', 'medidas'].includes(tipo);
  if (precisa && !c) { moldura('carro', 'Meu carro', '', ''); porCena('nao'); por(TELA.telaMarca()); }
  else if (tipo === 'marca' || tipo === 'modelo' || tipo === 'motor') {
    porCena('nao');
    if (tipo === 'marca') { moldura('carro', 'Escolher o carro', '', 'inicio'); por(TELA.telaMarca()); }
    else if (tipo === 'modelo') { const m = D.m.get(S.m); if (!m) return ir('marca'); moldura('carro', m.nome, '', 'marca'); por(TELA.telaModelo(m)); }
    else { moldura('carro', 'Dados do carro', '', /^(inicio|carro)$/.test(anterior) ? anterior : 'modelo'); por(TELA.telaMotor(c)); }
  } else if (tipo === 'carro') {
    moldura(aba, ...meu, ''); por(TELA.telaCarro(c)); porCena('alto', { v: c.v }); $('#controles').innerHTML = seletor('visao', [[0, 'Por fora'], [1, 'Raio-X']], S.visao); origem(c.v);
  } else if (tipo === 'zona' && D.z.has(a)) {
    const z = D.z.get(a), ks = TELA.conjuntosDe(c, a), k = ks.find(x => x.id === b) || ks[0]; if (!k) return ir('carro');
    moldura(aba, ...meu, 'carro'); por(TELA.telaZona(c, z, k, ks)); porCena('zona', { v: c.v, z: a, l: k.l, k: `${c.v.id}|${a}|${k.id}|${c.ano}` });
  } else if (tipo === 'peca' && D.p.has(a)) {
    const p = D.p.get(a), ks = TELA.conjuntosDe(c, p.z), k = ks.find(x => x.l.includes(p)) || ks[0]; if (antes.split('/')[1] !== a) { S.fabPeca = ''; maxPeca = POR_VEZ; } S.aberta = true;
    moldura(aba, ...meu, /^(zona|buscar|favoritos|item)/.test(anterior) ? anterior : `zona/${p.z}/${k?.id}`); por(TELA.telaPeca(c, p)); porCena('peca', { v: c.v, z: p.z, l: k?.l || [p], k: `${c.v.id}|${p.z}|${k?.id}|${c.ano}`, peca: { f: p.f, id: p.id }, fundo: 84 }); dentro(p.f);
    catalogoDaPeca(c, p, minha);
  } else if (tipo === 'fluidos' || (tipo === 'fluido' && fluidosDe(c).some(f => f.id === a))) {
    const l = fluidosDe(c), f = l.find(x => x.id === a); moldura(aba, ...meu, f ? 'fluidos' : ''); por(f ? verFluido(c, f) : TELA.telaFluidos(c)); S.aberta = false; porCena('zona', { v: c.v, z: 'motor', l, k: `${c.v.id}|fluidos|${c.ano}|${c.motor}`, peca: f && { f: f.f, id: f.id } }); if (f) corpo.dataset.palco = 'item';
  } else if (tipo === 'medidas') { moldura(aba, ...meu, ''); por(TELA.partes('medidas') + verMedidas(c)); porCena('alto', { v: c.v }); }
  else if (tipo === 'item') {
    aba = 'buscar'; moldura(/^(peca|zona)/.test(anterior) ? 'carro' : 'buscar', 'Ficha da peça', '', /^(peca|buscar|favoritos|item)/.test(anterior) ? anterior : 'buscar'); por('<p class="espera">Abrindo a ficha…</p>'); S.aberta = true;
    achar(a, b).then(i => { if (minha !== pedido) return; if (!i) return por('<p class="aviso">Esta ficha não está mais no catálogo.</p>'); por(TELA.telaItem(i, c)); $('#quem').innerHTML = `<strong>${esc(codigos(i)[0].c)}</strong><span>${esc(i.fab)}</span>`; const p = D.p.get(i.p), f = p?.f || 'suportes'; porCena('item', { ...(quer?.v ? quer : { v: null, k: 'nada' }), peca: { f, id: 'ficha' }, fundo: 84 }); dentro(f); desenhar(); rolar(voltando, r); }).catch(() => por(semRede));
  } else if (tipo === 'buscar') { moldura('buscar', 'Pesquisar peças', '', ''); porCena('nao'); por(TELA.telaBuscar()); if (!voltando) maxBusca = POR_VEZ; procurar(voltando ? r : null); abrirIndice().then(() => { if (minha === pedido) { const x = $('.filtros'); if (x) x.outerHTML = TELA.filtros(); } }).catch(() => {}); }
  else if (tipo === 'favoritos') { moldura('favoritos', 'Favoritos', '', ''); porCena('nao'); por(TELA.telaFavoritos()); const cs = S.fav.filter(x => x.t === 'i'); if (cs.length) Promise.all(cs.map(x => acharChave(x.m, x.k))).then(l => { if (minha === pedido) { por(TELA.telaFavoritos(l.filter(Boolean))); desenhar(); } }).catch(() => {}); }
  else if (tipo === 'fabricantes') { moldura('inicio', 'Fabricantes', '', 'inicio'); porCena('nao'); por('<p class="espera">Abrindo…</p>'); abrirIndice().then(() => { if (minha === pedido) por(TELA.telaFabricantes()); }).catch(() => por(semRede)); }
  else if (tipo === 'sobre') { moldura('inicio', 'Sobre', '', 'inicio'); porCena('nao'); por(TELA.telaSobre()); ofertaOffline(); }
  else if (tipo === 'creditos') { moldura('inicio', 'Créditos', '', anterior === 'carro' ? 'carro' : 'sobre'); porCena('nao'); listaReais().then(l => { if (minha === pedido) por(TELA.telaCreditos(l)); }); }
  else { moldura('inicio', '', '', ''); por(TELA.inicio()); S.visao = 0; porCena('inicio', { v: carroAtual()?.v || D.veiculos.find(v => v.x === 'golg5'), k: 'inicio' }); }
  if (noSite && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && $('#instalar')) $('#instalar').hidden = false;
  desenhar(); rolar(voltando, r, tipo === 'zona' && antes.startsWith('zona/' + a));
}
const semRede = '<p class="aviso">Não foi possível baixar o catálogo. Confira a internet e tente de novo.</p>';
const rolar = (voltando, r, ficar) => { if (!ficar) scrollTo({ top: voltando ? rolagem.get(r) || 0 : 0, behavior: 'instant' }); vigiar(); };
function origem(v) {
  credito(v).then(k => { const o = $('#origem3d'); if (o && S.vid === v.id) o.innerHTML = `${!k ? 'Desenho deste carro feito pela RiCar, com as medidas de fábrica e o perfil do modelo.' : k.proprio ? `Modelo 3D deste carro feito por ${esc(k.a)} (${esc(k.l)}) e adaptado para o app.${k.x ? ` ${esc(k.x)}` : ''}` : `Desenho deste carro feito pela RiCar: medidas de fábrica, frente e traseira próprias, sobre um modelo 3D de ${esc(k.a)} (${esc(k.l)}).`} Detalhes pequenos podem mudar no carro de verdade. <a href="#creditos">Créditos</a>`; });
  abrirIndice().then(() => { const c = carroAtual(); if (S.rota === 'carro' && c?.v.id === v.id && !$('.zonas + p.fonte:not(#origem3d), .zonas + .aviso')) { const y = scrollY; tela.innerHTML = TELA.telaCarro(c); origem(v); scrollTo(0, y); } }).catch(() => {});
}
function dentro(f) {
  const l = componentes(f), d = $('#dentro'); if (l.length > 1) $('#controles').innerHTML = seletor('abrir', [[1, 'Aberta'], [0, 'Montada']], +S.aberta);
  if (d && l.length > 1) d.innerHTML = `<div class="fichas quebra" role="group" aria-label="O que vai dentro">${l.map((n, i) => `<button type="button" data-parte="${i}" aria-pressed="false">${esc(n)}</button>`).join('')}</div>`;
}
let doCat = null;
async function catalogoDaPeca(c, p, minha) {
  try { const r = await pecasDoCarro(c, p.id); if (minha !== pedido) return; doCat = { c, p, r }; $('#do-catalogo').innerHTML = TELA.doCatalogo(c, p, r, maxPeca); desenhar(); const y = pilha.at(-1) === S.rota && rolagem.get(S.rota); if (y && scrollY === 0 && voltou) scrollTo(0, y); voltou = false; }
  catch (e) { console.error(e); if (minha === pedido) $('#do-catalogo').innerHTML = semRede; }
}
let voltou = false;

// ------------------------------------------------------------ pesquisa
let nBusca = 0, tBusca;
async function procurar(voltandoA) {
  const n = ++nBusca, q = (S.f.q || '').trim(), alvo = $('#resp'); if (!alvo) return;
  if (q.length < 2 && !TELA.temFiltro()) { alvo.innerHTML = TELA.semBusca(); desenhar(); return; }
  alvo.innerHTML = `<div id="sugere">${q ? TELA.sugeridas(q) : ''}</div><div id="achou"><p class="espera">Procurando em 45 mil fichas…</p></div>`; let ultimo = 0;
  const por = (x, fim) => { achadosBusca = x; const a = $('#achou'), s = $('#sugere'); if (!a) return; if (fim && q) s.innerHTML = TELA.sugeridas(x.trocou || q, x); a.innerHTML = TELA.resultados(x, maxBusca, !fim, !!s.innerHTML, q); desenhar(); };
  try { const l = await pesquisar({ ...S.f, q }, (x, k) => { if (n === nBusca && k < 1 && x.l.length && performance.now() - ultimo > 500) { ultimo = performance.now(); por(x, false); } }, () => n === nBusca); if (l && n === nBusca) { por(l, true); if (voltandoA) scrollTo(0, rolagem.get(voltandoA) || 0); } }
  catch (e) { console.error(e); if (n === nBusca && $('#achou')) $('#achou').innerHTML = semRede; }
}
const filtrou = () => { maxBusca = POR_VEZ; $('.filtros').outerHTML = TELA.filtros(); procurar(); };

// ------------------------------------------------------------ toques
function copiar(t, aviso = 'Copiado') {
  const velho = () => { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); let foi = false; try { foi = document.execCommand('copy'); } catch { /* não copiou */ } x.remove(); recado(foi ? aviso : 'Não foi possível copiar'); };
  try { navigator.clipboard.writeText(t).then(() => recado(aviso), velho); } catch { velho(); }
}
function favoritar(b, novo, igual) { const i = S.fav.findIndex(igual); if (i < 0) S.fav.push(novo); else S.fav.splice(i, 1); guardar(); b.setAttribute('aria-pressed', i < 0); recado(i < 0 ? 'Guardado nos favoritos' : 'Tirado dos favoritos'); const n = $('#abas a:last-child'); n.querySelector('b')?.remove(); if (S.fav.length) n.insertAdjacentHTML('beforeend', `<b aria-label="${S.fav.length} guardados">${S.fav.length}</b>`); if (S.rota === 'favoritos') mostrar(); }
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (a && a.closest('#menu')) $('#menu').close();
  const b = e.target.closest('button'); if (e.target === $('#menu')) return $('#menu').close(); if (!b) return; const d = b.dataset;
  if (b.id === 'volta') { if (!d.pai) return menu(); voltou = true; if (pilha.at(-2) === d.pai) history.back(); else ir(d.pai); }
  else if ('guardartudo' in d) guardarTudo(b);
  else if ('trocar' in d) { S.trocando = true; ir('marca'); }      // o carro atual só sai quando outro é escolhido
  else if (d.m) { S.m = d.m; ir('modelo'); }
  else if (d.v && b.closest('.modelos')) { const v = D.v.get(+d.v); if (S.trocando) S.placa = ''; if (S.trocando || S.vid !== v.id) { S.ano = S.motor = null; S.rad = 0; } S.vid = v.id; S.m = v.m; if (v.de === v.ate) S.ano = v.de; guardar(); ir('motor'); }
  else if (d.ano) { S.ano = S.ano === +d.ano ? null : +d.ano; if (S.motor && !motores(carroAtual()).some(o => o[0] === S.motor)) S.motor = null; guardar(); const y = scrollY; tela.innerHTML = TELA.telaMotor(carroAtual()); scrollTo(0, y); $(`[data-ano="${d.ano}"]`)?.focus({ preventScroll: true }); }
  else if ('motor' in d) { S.motor = d.motor || null; guardar(); const y = scrollY; mostrar(); scrollTo(0, y); }
  else if (d.rad) { S.rad = +d.rad; const y = scrollY; mostrar(); scrollTo(0, y); }
  else if (d.visao) { S.visao = +d.visao; $$('[data-visao]').forEach(x => x.setAttribute('aria-pressed', x === b)); cena?.raiox(S.visao); }
  else if (d.abrir) { S.aberta = d.abrir === '1'; $$('[data-abrir]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (!S.aberta) marcarParte(-1); cena?.abrir(S.aberta); }
  else if (d.parte) { marcarParte(b.getAttribute('aria-pressed') === 'true' ? -1 : +d.parte); if (!S.aberta) $('[data-abrir="1"]')?.click(); if (scrollY > 120 && innerWidth < 900) scrollTo({ top: 0, behavior: 'smooth' }); }
  else if ('fab' in d && doCat) { S.fabPeca = d.fab; maxPeca = POR_VEZ; const x = $('.fichas[aria-label=Fabricante]').scrollLeft; $('#do-catalogo').innerHTML = TELA.doCatalogo(doCat.c, doCat.p, doCat.r, maxPeca); $('.fichas[aria-label=Fabricante]').scrollLeft = x; desenhar(); }
  else if ('maisPeca' in d && doCat) { maxPeca += POR_VEZ; $('#do-catalogo').innerHTML = TELA.doCatalogo(doCat.c, doCat.p, doCat.r, maxPeca); desenhar(); }
  else if ('maisBusca' in d) { maxBusca += 40; const y = scrollY; $('#achou').innerHTML = TELA.resultados(achadosBusca, maxBusca, false, !!$('#sugere')?.innerHTML, S.f.q || ''); desenhar(); scrollTo(0, y); }
  else if (d.copia) copiar(d.copia);
  else if (d.enviar) { if (navigator.share) navigator.share({ text: d.enviar }).catch(x => { if (x.name !== 'AbortError') copiar(d.enviar, 'Texto copiado'); }); else copiar(d.enviar, 'Texto copiado'); }
  else if (d.fp) { const c = carroAtual(); favoritar(b, { t: 'p', p: d.fp, v: c.v.id, ano: c.ano, motor: c.motor }, x => x.t === 'p' && x.p === d.fp && x.v === c.v.id); }
  else if (d.fi) { const [m, id] = d.fi.split('/'); achar(m, id).then(i => { if (i) favoritar(b, { t: 'i', k: chave(i), m, n: i.n, c: codigos(i)[0].c, f: i.fab }, x => x.t === 'i' && mesma(x.k, chave(i))); }); }
  else if (d.tira) { S.fav.splice(+d.tira, 1); guardar(); mostrar(); }
  else if (d.parecidas) { const c = carroAtual(); S.f = { p: d.parecidas, m: c?.v.m }; ir('buscar'); }
  else if ('limpar' in d) { S.f = {}; $('#q').value = ''; filtrou(); }
  else if (d.s) { S.f = { q: d.s }; $('#q').value = d.s; maxBusca = POR_VEZ; procurar(); scrollTo(0, 0); }
  else if (d.so || d.modelo) {      // o carro que estava escrito na pesquisa passa para os filtros
    const x = achadosBusca, vs = d.modelo ? [D.v.get(+d.modelo)] : x.e?.nome && x.ids ? [...x.ids].map(i => D.v.get(i)) : [], um = vs.length && vs.every(v => v.n === vs[0].n && v.m === vs[0].m), carro = um ? { m: vs[0].m, v: vs[0].n, d: vs.length === 1 ? String(vs[0].id) : '' } : {};
    S.f = { ...S.f, q: '', p: d.so || x.pecas?.[0] || S.f.p, ...carro }; if (S.f.g && !GRUPOS.find(g => g.id === S.f.g)?.p.has(S.f.p)) S.f.g = ''; $('#q').value = ''; filtrou(); scrollTo(0, 0);
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'form-busca') { e.preventDefault(); const q = $('#q'); q.blur(); if (S.rota !== 'buscar') { S.f = { q: q.value }; ir('buscar'); } }
  if (e.target.id !== 'form-carro') return; e.preventDefault(); const p = limpaPlaca($('#placa').value), er = $('#placa-erro');
  if (p && !placaOk(p)) { er.textContent = p.length < 7 ? 'A placa tem 7 letras e números, como ABC1D23 ou ABC1234.' : 'Confira a placa. Ela começa com 3 letras, como ABC1D23 ou ABC1234.'; $('#placa').focus(); return; }
  S.placa = p; guardar(); $('#placa').blur(); ir('carro'); recado('Carro salvo');
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'placa') { const v = limpaPlaca(t.value); if (t.value !== v) t.value = v; S.digitada = v; $('#placa-erro').textContent = ''; if (placaOk(v)) { S.placa = v; guardar(); } }
  else if (t.id === 'busca-carro') { const q = t.value.trim(), a = $('#achados'); $('#marcas').hidden = q.length > 1; a.innerHTML = q.length > 1 ? TELA.achados(q) : ''; }
  else if (t.id === 'busca-modelo') $('#modelos').innerHTML = TELA.modelos(t.value.trim());
  else if (t.id === 'q' && S.rota === 'buscar') { S.f.q = t.value; maxBusca = POR_VEZ; clearTimeout(tBusca); tBusca = setTimeout(procurar, 280); }
  else if (t.id === 'pct') { S.pct = +t.value; $('#pct-v').textContent = S.pct + '%'; $('#mistura').innerHTML = mistura(+t.dataset.l || null, S.pct); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset.filtro) { const k = t.dataset.filtro; S.f[k] = t.value; if (k === 'g') S.f.p = ''; if (k === 'm') S.f.v = S.f.d = ''; if (k === 'v') S.f.d = ''; filtrou(); $(`[data-filtro=${k}]`)?.focus({ preventScroll: true }); } if ('ordem' in t.dataset) { S.f.o = t.value; procurar(); } });
addEventListener('hashchange', mostrar); addEventListener('scroll', vigiar, { passive: true }); addEventListener('toggle', desenhar, true);

// ------------------------------------------------------------ aberto como site: guardar tudo no aparelho
const noSite = 'serviceWorker' in navigator && !window.claude && self === top && (location.protocol === 'https:' || new URLSearchParams(location.search).has('site'));
const cofre = async () => { const b = (await caches.keys()).find(n => n.endsWith('-base')); return b && caches.open(b.replace(/base$/, 'pesado')); };
async function ofertaOffline() {
  if (!noSite || !navigator.serviceWorker.controller) return; const c = await cofre(), e = $('#offline'); if (!c || !e) return;
  e.innerHTML = `<h3>Usar sem internet</h3>${await c.match('inteiro-ok') ? '<p class="leve">O app inteiro já está guardado neste aparelho.</p>' : '<p class="leve">O app baixa cada parte conforme você usa. Se preferir, guarde tudo agora, de preferência no Wi-Fi.</p><div class="acoes" style="margin-top:12px"><button type="button" class="botao claro" data-guardartudo>Guardar tudo (54 MB)</button></div>'}`;
}
async function guardarTudo(b) {
  b.disabled = true; const c = await cofre(); let n = 0, falhou = false;
  try {
    const l = await (await fetch('./arquivos.json')).json(), fila = [...l]; await c.put('inteiro', new Response('1')); navigator.storage?.persist?.().catch(() => {});      // com esta marca o sw.js não apaga os mais antigos
    await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length && !falhou) { try { const r = await fetch(fila.pop()); await r.arrayBuffer(); if (!r.ok) throw r.status; b.textContent = `Guardando ${++n} de ${l.length}`; } catch { falhou = true; } } }));
    if (!falhou) await c.put('inteiro-ok', new Response('1'));
  } catch { falhou = true; }
  if (falhou) { b.disabled = false; b.textContent = 'A internet caiu. Toque para continuar'; } else { recado('Tudo guardado'); ofertaOffline(); }
}

// ------------------------------------------------------------ começo
async function comecar(salvo) {
  history.scrollRestoration = 'manual'; Object.assign(S, ler(), salvo && typeof salvo === 'object' ? salvo : {}); S.rota = ''; S.ok = false; if (!Array.isArray(S.fav)) S.fav = []; S.f ||= {};
  window.claude?.hot?.snapshot?.(() => ({ placa: S.placa, m: S.m, vid: S.vid, ano: S.ano, motor: S.motor, fav: S.fav, pct: S.pct, rad: S.rad, f: S.f, visao: S.visao }));
  try { await carregar(); } catch (e) { console.error(e); tela.innerHTML = '<p class="aviso">Não foi possível carregar o app. Confira a internet e abra de novo.</p>'; return; }
  montarGrupos(); S.fav = S.fav.filter(x => (x.t === 'p' ? D.p.has(x.p) && D.v.has(x.v) : x.t === 'i' && x.k)); if (!D.v.has(S.vid)) S.vid = null; if (S.vid != null) S.m ??= D.v.get(S.vid).m;
  S.ok = true; mostrar(); await abrirCena(); const f = S.rota.startsWith('peca/') && D.p.get(S.rota.split('/')[1])?.f; if (f) dentro(f); if (new URLSearchParams(location.search).has('teste')) window.raiox = { S, D, C, cena, ir };
}
if (window.claude?.hot?.ready) window.claude.hot.ready(comecar); else comecar(window.claude?.hot?.data ?? {});
if (noSite) navigator.serviceWorker.register('sw.js').catch(() => {});
