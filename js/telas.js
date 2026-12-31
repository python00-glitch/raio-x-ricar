// O texto de cada tela. Aqui só se monta a página; quem decide qual abrir é o app.js.
import { D, semAcento, nomeCarro, anosCarro, motores, zonasDe, pecasDe, codigosDe, fotosDe, buscar, queixa, medida, serve, fluidosDe } from './dados.js';
import { silhueta } from './forma.js';
import { CONJUNTOS } from './montagem.js';
import { C, GRUPOS, codigos, especs, originais, fornecedor, fonteDe, chave, mesma, quantas, totalDoCarro } from './catalogo.js';
import { S, IC, esc, carroAtual, zapLink, titulo, quando, ZAP_TEXTO } from './base.js';
import { nomeMotor, especifico, medidaCurta } from './fichas.js';

export const plural = (n, um, muitos) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : muitos}`;
const fig = f => `<img class="fig" data-fig="${f}" alt="" width="58" height="58" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`;
export const quemE = c => `${titulo(c.v)}${c.ano ? ` ${c.ano}` : ` (${anosCarro(c.v)})`}${c.motor ? `, motor ${nomeMotor(c.motor)}` : ''}`;
const campoBusca = (q = '') => `<form class="campo" id="form-busca" role="search">${IC.buscar}<label for="q" class="oculto">Pesquisar peças</label><input id="q" type="search" enterkeyhint="search" placeholder="Produto, aplicação ou código" autocomplete="off" value="${esc(q)}"></form>`;
const grade = () => `<div class="grupos">${GRUPOS.map(g => `<a href="#grupo/${g.id}">${fig(g.f)}<span>${esc(g.n)}</span></a>`).join('')}</div>`;

// ------------------------------------------------------------ início
const chapa = p => `<span class="chapa" role="img" aria-label="Placa ${esc(p)}"><i>BRASIL</i><b>${esc(p)}</b></span>`;
const meuCarro = c => `<section class="cartao meu"><div><strong>${esc(nomeCarro(c.v))}</strong><span>${esc(quando(c))}${c.motor ? `, motor ${esc(nomeMotor(c.motor))}` : ''}</span></div>${S.placa ? chapa(S.placa) : ''}<a class="botao" href="#carro">Abrir o carro</a><p class="lados"><a href="#motor">${S.placa ? 'Editar dados' : 'Adicionar a placa'}</a><button type="button" data-trocar>Trocar de carro</button></p></section>`;
const semCarro = () => `<section class="cartao sem"><h1>Qual é o seu carro?</h1><p class="leve">Escolha marca, modelo e ano. Ele fica salvo neste aparelho.</p><a class="botao" href="#marca">Escolher o carro</a></section>`;
export function inicio() {
  const c = carroAtual();
  return `<div class="inicio">${c ? meuCarro(c) : semCarro()}
    <section><h2>Pesquisar peças</h2>${campoBusca()}</section><section><h2>Peças por grupo</h2>${grade()}</section>
    <p class="aviso" id="instalar" hidden>Para instalar no iPhone, abra no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p><footer class="rodape"><p>Este app é um guia: mostra quais são as peças, os códigos e as medidas de cada carro. O desenho em 3D é da RiCar e as fotos são dos fabricantes.</p><p><a href="#sobre">Sobre a RiCar</a></p><p class="fe">CONFIAMOS EM NOSSO DEUS.</p></footer></div>`;
}

// ------------------------------------------------------------ escolher marca, modelo, ano e motor
export function logo(m) { const l = m.logo && D.logos[m.id]; return l ? `<svg viewBox="${esc(l[0])}" aria-hidden="true">${l[1]}</svg>` : esc(m.nome); }
export const telaMarca = () => `<h1>Qual é a marca do seu carro?</h1><div class="campo" style="margin-top:14px">${IC.buscar}<label for="busca-carro" class="oculto">Buscar marca ou modelo</label><input id="busca-carro" type="search" placeholder="Buscar: Gol, Palio, Onix…" autocomplete="off"></div><div id="marcas" class="marcas-grade">${D.marcas.map(m => `<button type="button" data-m="${m.id}"><span class="logo">${logo(m)}</span>${D.logos[m.id] ? esc(m.nome) : ''}</button>`).join('')}</div><div id="achados" class="modelos"></div>`;
const linhaModelo = (v, nome) => `<button type="button" data-v="${v.id}">${silhueta(v)}<span><strong>${esc(nome)}</strong><span>${anosCarro(v)}</span></span></button>`;
export function acharCarro(q, l) { const t = semAcento(q).split(/\s+/).filter(Boolean); return l.filter(v => { const s = semAcento(`${D.m.get(v.m).nome} ${v.n} ${v.g} ${v.ap || ''}`); return t.every(w => s.includes(w) || (/^(19|20)\d\d$/.test(w) && +w >= v.de && +w <= v.ate)); }); }
const nenhumCarro = q => `<p class="aviso">Não achamos “${esc(q)}”. Tente só o nome do modelo, sem o motor.</p>`;
export function achados(q) { const l = acharCarro(q, D.veiculos).slice(0, 40); return l.length ? l.map(v => linhaModelo(v, titulo(v))).join('') : nenhumCarro(q); }
export function modelos(q) { const l = acharCarro(q, D.veiculos.filter(v => v.m === S.m)), g = new Map(); for (const v of l) (g.get(v.n) || g.set(v.n, []).get(v.n)).push(v); return [...g].map(([n, vs]) => `<h2>${esc(n)}</h2>${vs.map(v => linhaModelo(v, /^(Única|Todas|Todos)$/i.test(v.g) ? n : v.g)).join('')}`).join('') || nenhumCarro(q); }
export const telaModelo = m => `<h1>Qual ${esc(m.nome)}?</h1><div class="campo" style="margin-top:14px">${IC.buscar}<label for="busca-modelo" class="oculto">Buscar modelo</label><input id="busca-modelo" type="search" placeholder="Buscar modelo" autocomplete="off"></div><div id="modelos" class="modelos">${modelos('')}</div>`;
export function telaMotor(c) {
  const { v } = c, anos = Array.from({ length: Math.min(v.ate, 2026) - v.de + 1 }, (_, i) => v.de + i), mo = [...new Set(motores(c).map(o => o[0]))];
  return `<form id="form-carro" class="motor" novalidate><h1>${esc(nomeCarro(v))}</h1>${silhueta(v, 360)}<h2>Qual é o ano do modelo?</h2><div class="anos">${anos.map(a => `<button type="button" class="opcao" data-ano="${a}" aria-pressed="${a === S.ano}">${a}</button>`).join('')}</div>${mo.length ? `<h2>Qual é o motor?</h2><p class="leve">Ele define a quantidade de óleo. Está no documento do carro ou na tampa do porta-malas.</p><div class="motores"><button type="button" class="opcao" data-motor="" aria-pressed="${!S.motor}">Não sei o motor</button>${mo.map(o => `<button type="button" class="opcao" data-motor="${esc(o)}" aria-pressed="${o === S.motor}">${esc(nomeMotor(o))}</button>`).join('')}</div>` : ''}<h2 id="t-placa">Quer guardar a placa?</h2><p class="leve" id="d-placa">É opcional. Ela só identifica o seu carro e fica salva neste aparelho.</p><label class="placa" for="placa"><span aria-hidden="true">BRASIL</span><input id="placa" type="text" enterkeyhint="done" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="ABC1D23" aria-labelledby="t-placa" aria-describedby="d-placa placa-erro" value="${esc(S.digitada ?? S.placa)}"></label><p id="placa-erro" class="erro" role="alert"></p><button class="botao" type="submit">Salvar o carro</button></form>`;
}

// ------------------------------------------------------------ carro
const ABAS = [['carro', 'Peças'], ['fluidos', 'Fluidos'], ['medidas', 'Medidas']];
export const partes = a => `<nav class="seletor" aria-label="O que ver neste carro">${ABAS.map(([r, n]) => `<a href="#${r}"${r === a ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
export function telaCarro(c) {
  const n = C.ok ? totalDoCarro(c.v) : -1;
  return `${partes('carro')}<h2>Toque na parte que você procura</h2><p class="leve">Gire o carro com o dedo. No Raio-X aparecem motor, painel, suspensão e o que fica por baixo.</p>
    <div class="zonas">${zonasDe(c).map(z => `<a href="#zona/${z.id}"><strong>${esc(z.n)}</strong><span>${esc(z.d)}</span></a>`).join('')}</div>
    ${n > 0 ? `<p class="fonte">${plural(n, 'ficha de catálogo ligada', 'fichas de catálogo ligadas')} a este carro.</p>` : n === 0 ? '<p class="aviso">Os catálogos que temos ainda não trazem peças com o nome deste carro. O guia, os fluidos e as peças universais funcionam normalmente.</p>' : ''}<p class="fonte" id="origem3d"></p>`;
}
export const conjuntosDe = (c, z) => { const l = pecasDe(c, z); return (CONJUNTOS[z] || []).map(([id, n, ps]) => ({ id, n, l: ps.map(x => l.find(p => p.id === x)).filter(Boolean) })).filter(k => k.l.length); };
const contagem = (c, p) => { const n = C.ok ? quantas(c.v, p.id) : 0; return n ? `<em>${n}<br><small>no catálogo</small></em>` : ''; };
const linhaPeca = (p, c, sub) => `<li><a class="linha" href="#peca/${p.id}">${fig(p.f)}<span><strong>${esc(p.n)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${contagem(c, p)}</a></li>`;
export function telaZona(c, z, k, ks) {
  return `<h2>${esc(z.n)}</h2>${ks.length > 1 ? `<nav class="fichas" aria-label="Conjuntos">${ks.map(x => `<a href="#zona/${z.id}/${x.id}"${x === k ? ' aria-current="page"' : ''}>${esc(x.n)}</a>`).join('')}</nav>` : ''}<ul class="linhas">${k.l.map(p => linhaPeca(p, c, p.q.split(/(?<=\.)\s/)[0])).join('')}</ul>`;
}

// ------------------------------------------------------------ ficha de catálogo
const favCat = i => S.fav.some(x => x.t === 'i' && mesma(x.k, chave(i)));
const estrela = (sim, dados, nome) => `<button type="button" class="estrela" aria-pressed="${sim}" aria-label="Favoritar ${esc(nome)}" ${dados}>${IC.favoritos}</button>`;
const foto = (i, cls = 'foto') => (i.foto >= 0 ? `<i class="${cls}" data-f="${i.foto}" role="img" aria-label="Foto: ${esc(i.n)}"></i>` : `<img class="${cls} sem" data-fig="${D.p.get(i.p)?.f || 'suportes'}" alt="Desenho da peça, sem foto no catálogo" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`);
const resumoCods = i => { const l = codigos(i); return l[0].c + (l.length > 1 ? ` +${l.length - 1}` : ''); };
export const aplicacao = i => i.txt || [...new Set(i.carros.map(a => D.v.get(a[0] ?? a)?.n).filter(Boolean))].slice(0, 8).join(', ') || especs(i).slice(0, 3).map(e => e.filter(Boolean).join(' ')).join(', ') || (i.uni ? 'Uso universal' : '');
const SELO = { 1: 'Serve em vários carros', 2: 'Serve pela medida' };
export const cartao = (i, duvida, selo) => `<li class="item"><a href="#item/${i.m}/${i.id}"><span class="faixa"><b>${esc(resumoCods(i))}</b><span>${esc(i.fab)}</span></span>${foto(i)}<span class="txt"><strong>${esc(i.n)}</strong><small>${esc(aplicacao(i))}</small>${duvida ? '<span class="duvida">Confira ano e versão</span>' : selo ? `<span class="selo">${selo}</span>` : ''}</span></a>${estrela(favCat(i), `data-fi="${i.m}/${i.id}"`, `${i.n} ${resumoCods(i)}`)}</li>`;
export const lista = (l, max = 20) => `<ul class="itens">${l.slice(0, max).map(e => (e.i ? cartao(e.i, e.duvida, SELO[e.nv]) : cartao(e))).join('')}</ul>`;

export function telaPeca(c, p) {
  const cod = codigosDe(c, p.id), fo = fotosDe(c, p.id), fav = S.fav.some(x => x.t === 'p' && x.p === p.id && x.v === c.v.id);
  return `<div class="topo-ficha"><h2>${esc(p.n)}</h2>${estrela(fav, `data-fp="${p.id}"`, p.n)}</div><p>${esc(p.q)}</p><div id="dentro"></div>
    ${fo.length ? `<div class="fotos">${fo.map(f => `<figure><img src="${f.src}" alt="${esc(p.n)}" loading="lazy"><figcaption>${f.exata ? `Foto de peça para ${esc(nomeCarro(c.v))}` : 'Foto ilustrativa'}</figcaption></figure>`).join('')}</div>` : ''}
    <div id="do-catalogo"><p class="espera">Procurando nos catálogos…</p></div>
    ${cod.length ? `<h3>Código original da montadora</h3>${listaCodigos(cod.map(k => ({ c: k.cod, o: [k.obs, k.certo ? '' : 'achado em catálogo, confira'].filter(Boolean).join(', ') })))}` : ''}
    ${especifico(c, p)}
    <h3>Sinais de que precisa trocar</h3><p>${esc(p.s)}</p><h3>Confira antes de comprar</h3><ul class="confira">${p.c.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}
const listaCodigos = l => `<ul class="codigos">${l.map(k => `<li><div><b>${esc(k.c)}</b>${k.o ? `<span>${esc(k.o)}</span>` : ''}</div><button type="button" class="copiar" data-copia="${esc(k.c)}">Copiar</button></li>`).join('')}</ul>`;
export function doCatalogo(c, p, r, max) {
  const { dele, pelaMedida, universais } = r, fabs = [...dele.reduce((m, e) => m.set(e.i.fab, (m.get(e.i.fab) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]), l = S.fabPeca ? dele.filter(e => e.i.fab === S.fabPeca) : dele; let h = '';
  if (dele.length) h += `<h3>No catálogo para ${esc(nomeCarro(c.v))}</h3><p class="leve">${plural(l.length, 'ficha', 'fichas')}${S.fabPeca ? ` de ${esc(S.fabPeca)}` : fabs.length > 1 ? ` de ${fabs.length} fabricantes` : ''}</p>${fabs.length > 1 ? `<div class="fichas" role="group" aria-label="Fabricante"><button type="button" data-fab="" aria-pressed="${!S.fabPeca}">Todos</button>${fabs.map(([f, n]) => `<button type="button" data-fab="${esc(f)}" aria-pressed="${S.fabPeca === f}">${esc(f)} <small>${n}</small></button>`).join('')}</div>` : ''}${lista(l, max)}${l.length > max ? `<button type="button" class="mais" data-mais-peca>Mostrar mais ${Math.min(20, l.length - max)}</button>` : ''}`;
  if (pelaMedida.length) h += `<details class="cartao"${dele.length ? '' : ' open'}><summary>Pela medida deste carro (${pelaMedida.length})</summary>${lista(pelaMedida, 40)}</details>`;
  if (universais.length) h += `<details class="cartao"><summary>Universais, servem em vários carros (${universais.length})</summary>${lista(universais, 40)}</details>`;
  return h || `<p class="aviso">Nenhum catálogo que temos traz esta peça para ${esc(nomeCarro(c.v))}. <a href="#pesquisar/${p.id}/${c.v.m}">Ver em outros carros</a></p>`;
}

export function telaItem(i, c) {
  const p = D.p.get(i.p), g = GRUPOS.find(x => x.id === C.grupoDe.get(i.p)), es = especs(i), or = originais(i), porMarca = new Map();
  for (const a of i.carros) { const v = D.v.get(a[0] ?? a); if (!v) continue; const m = D.m.get(v.m).nome, t = a[1] ? `${nomeCarro(v)} (${a[1] === a[2] ? a[1] : `${a[1]} a ${a[2] >= 2026 ? 'hoje' : a[2]}`})` : nomeCarro(v); (porMarca.get(m) || porMarca.set(m, []).get(m)).push(t); }
  const meu = c && i.carros.find(a => (a[0] ?? a) === c.v.id), fora = meu && c.ano && meu[1] && (c.ano < meu[1] || c.ano > meu[2]);
  return `<div class="topo-ficha"><h2>${esc(i.n)}</h2>${estrela(favCat(i), `data-fi="${i.m}/${i.id}"`, i.n)}</div>${i.txt ? `<p>${esc(i.txt)}</p>` : ''}
    ${meu && !fora ? `<p class="serve${meu[3] ? ' talvez' : ''}">${meu[3] ? `Pode servir no ${esc(nomeCarro(c.v))}. Confira ano e versão.` : `Serve no ${esc(nomeCarro(c.v))}`}</p>` : fora ? `<p class="serve talvez">O catálogo cita o ${esc(nomeCarro(c.v))}, mas não o ano ${c.ano}.</p>` : ''}
    <figure class="fotona">${foto(i)}<figcaption>${i.foto >= 0 ? `Foto do catálogo ${esc(fonteDe(i))}` : 'Desenho ilustrativo: o catálogo não traz foto'}</figcaption></figure>
    <h3>${codigos(i).length > 1 ? 'Códigos' : 'Código'}</h3>${listaCodigos(codigos(i))}
    <h3>Sobre o produto</h3><dl class="dados"><div><dt>Fabricante</dt><dd>${esc(i.fab) || 'Não informado'}</dd></div><div><dt>Fornecedor</dt><dd>${esc(fornecedor(i))}</dd></div><div><dt>Catálogo</dt><dd>${esc(fonteDe(i))}${i.pg ? `, página ${i.pg}` : ''}</dd></div>${g ? `<div><dt>Grupo</dt><dd><a href="#grupo/${g.id}">${esc(g.n)}</a></dd></div>` : ''}${p ? `<div><dt>Peça</dt><dd>${c ? `<a href="#peca/${p.id}">${esc(p.n)}</a>` : esc(p.n)}</dd></div>` : ''}</dl>
    ${es.length ? `<h3>Especificações</h3><dl class="dados">${es.map(([k, v]) => `<div><dt>${esc(k ? k[0].toUpperCase() + k.slice(1) : 'Detalhe')}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${porMarca.size ? `<h3>Aplicações</h3><ul class="aplica">${[...porMarca].map(([m, l]) => `<li><strong>${esc(m)}</strong><span>${esc(l.join(', '))}</span></li>`).join('')}</ul><p class="fonte">Lista montada a partir do texto do catálogo. Confira a versão do seu carro.</p>` : i.uni ? '<h3>Aplicações</h3><p>Uso universal.</p>' : i.txt ? '' : '<h3>Aplicações</h3><p>O catálogo não informa o carro.</p>'}
    ${or.length ? `<h3>Número original (conversão)</h3>${listaCodigos(or.map(x => ({ c: x })))}` : ''}
    <div class="acoes"><button type="button" class="botao" data-enviar="${esc(textoItem(i))}">${IC.enviar.replace('<svg', '<svg width="22" height="22"')} Compartilhar</button><button type="button" class="botao claro" data-parecidas="${i.p}">Ver peças parecidas</button></div>`;
}
export const textoItem = i => `${i.n}\nCódigo ${codigos(i).map(k => k.c + (k.o ? ` (${k.o})` : '')).join(', ')}\nFabricante ${i.fab}${i.txt ? `\nAplicação: ${i.txt}` : ''}${i.orig ? `\nOriginal: ${originais(i).join(', ')}` : ''}`;

// ------------------------------------------------------------ pesquisa
const opcoes = (l, sel, todos) => `<option value="">${todos}</option>${l.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(sel || '') ? ' selected' : ''}>${esc(n)}</option>`).join('')}`;
const escolhe = (nome, k, l, todos) => `<label class="escolhe">${nome}<select data-filtro="${k}">${opcoes(l, S.f[k], todos)}</select></label>`;
const parado = (nome, t) => `<label class="escolhe">${nome}<select disabled><option>${esc(t)}</option></select></label>`;
// "G5, 2008 a 2012": o nome que separa uma geração da outra
export const nomeModelo = v => { const g = nomeCarro(v).slice(v.n.length).trim(); return g ? `${g}, ${anosCarro(v)}` : anosCarro(v); };
export const temFiltro = () => ['g', 'p', 'm', 'v', 'd', 'f'].some(k => S.f[k]);
export function filtros() {
  const f = S.f, g = GRUPOS.find(x => x.id === f.g), ps = (g ? D.pecas.filter(p => g.p.has(p.id)) : D.pecas).map(p => [p.id, p.n]).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')), vs = f.m ? [...new Set(D.veiculos.filter(v => v.m === f.m).map(v => v.n))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(n => [n, n]) : [];
  const ds = f.v ? D.veiculos.filter(v => v.m === f.m && v.n === f.v) : [];
  const fs = [...new Set([...(C.fabricantes || []), ...(C.fontes || []).map(x => x[0])])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR')).map(n => [n, n]);
  return `<div class="filtros">${escolhe('Grupo', 'g', GRUPOS.map(x => [x.id, x.n]), 'Todos')}${escolhe('Peça', 'p', ps, 'Todas')}${escolhe('Montadora', 'm', D.marcas.filter(m => !C.ok || C.pacotes[m.id]).map(m => [m.id, m.nome]), 'Todas')}${f.m ? escolhe('Veículo', 'v', vs, 'Todos') : parado('Veículo', 'Escolha a montadora')}${!f.v ? parado('Modelo', 'Escolha o veículo') : ds.length > 1 ? escolhe('Modelo', 'd', ds.map(v => [v.id, nomeModelo(v)]), 'Todos') : parado('Modelo', ds[0] ? nomeModelo(ds[0]) : 'Único')}${escolhe('Fabricante', 'f', fs, 'Todos')}<button type="button" class="botao claro" data-limpar>Limpar</button></div>`;
}
const SINTOMAS = ['Barulho ao frear', 'Vidro não sobe', 'Motor esquentando', 'Farol fraco', 'Porta não abre por dentro', 'Porta-malas não para aberto', 'Volante tremendo', 'Carro não pega', 'Água entrando na porta', 'Para-choque solto'];
export const telaBuscar = () => `${campoBusca(S.f.q)}${filtros()}<div id="resp"></div>`;
export const semBusca = () => `<h3>Não sabe o nome da peça?</h3><p class="leve">Conte o que está acontecendo.</p><div class="fichas quebra">${SINTOMAS.map(s => `<button type="button" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div><h3>Peças por grupo</h3>${grade()}`;
// peças que a pesquisa entendeu, para tocar. No carro da pessoa abre a peça; em outro, filtra
export function sugeridas(q, x) {
  if (q.trim().length < 3) return ''; const c = carroAtual(), qx = queixa(q, c), outro = x?.ids && !(c && x.ids.has(c.v.id)), l = (qx.length ? qx : (x?.e.pecas || []).map(p => D.p.get(p)).filter(p => !c || outro || serve(p, c))).slice(0, 6);
  const meu = c && !outro; if (!l.length || (l.length < 2 && (!meu || (!qx.length && medida[l[0].id])))) return '';
  return `<h3>${meu ? `No ${esc(nomeCarro(c.v))}, ${qx.length ? 'pode ser' : 'veja também'}` : qx.length ? 'Pode ser' : 'Escolha a peça'}</h3><div class="fichas">${l.map(p => (meu ? `<a href="#peca/${p.id}">${esc(p.n)}</a>` : `<button type="button" data-so="${p.id}">${esc(p.n)}</button>`)).join('')}</div>`;
}
// a resposta direta: a medida da peça em cada modelo do carro e, quando nenhum catálogo traz a peça, o que conferir
export function resposta(x, q) {
  const pid = x.pecas[0], p = D.p.get(pid); if (!p || (queixa(q, null).length && !S.f.p)) return ''; const c = carroAtual(), semFicha = !x.l.some(e => e.i.p === pid || e.i.mais.includes(pid)); let vs = x.ids ? [...x.ids].map(v => D.v.get(v)) : c && medida[pid] ? [c.v] : [];
  if (new Set(vs.map(v => v.n)).size > 2) vs = []; const doMeu = vs.length === 1 && c?.v.id === vs[0].id, ano = x.e.ano || (doMeu ? c.ano : null); vs = vs.filter(v => serve(p, { v, ano, motor: null })).sort((a, b) => a.de - b.de);
  const linhas = vs.map(v => [v, medidaCurta({ v, ano, motor: doMeu ? c.motor : null }, pid, x.e.pos)]), tem = linhas.some(l => l[1].length); if (!tem && !semFicha) return '';
  const mostra = m => (m.length ? m.map(([k, t]) => `<span class="par"><small>${esc(k)}</small><b>${esc(t)}</b></span>`).join('') : '<span class="par"><small>Medida</small><b>a confirmar</b></span>');
  const onde = vs.length ? ` no ${esc(vs.length === 1 ? nomeCarro(vs[0]) : new Set(vs.map(v => v.n)).size === 1 ? vs[0].n : vs.map(v => v.n).filter((n, i, l) => l.indexOf(n) === i).join(' e '))}` : '';
  return `<section class="cartao resposta"><div class="cab">${fig(p.f)}<div><h3>${esc(p.n)}${onde}</h3><p>${esc(p.q)}</p></div></div>
    ${tem ? `<div class="modelos-medida${linhas.length > 2 && linhas.every(l => l[1].length < 3 && l[1].every(m => m[1].length < 17)) ? ' duas' : ''}">${linhas.map(([v, m]) => (linhas.length > 1 ? `<button type="button" data-modelo="${v.id}"><strong>${esc(nomeModelo(v).replace(/, [^,]*$/, '')) || esc(v.n)}<small>${esc(anosCarro(v))}</small></strong>${mostra(m)}</button>` : `<div><strong>${ano || esc(anosCarro(v))}</strong>${mostra(m)}</div>`)).join('')}</div><p class="fonte">${linhas.length > 1 ? 'Toque no modelo do carro para ver só o que serve nele. ' : ''}${/^(oleo-motor|aditivo)$/.test(pid) ? 'Valores de tabela técnica: o manual do carro é quem manda.' : 'Medidas de tabela de aplicação: confira na peça antiga.'}</p>` : ''}
    ${semFicha ? `<p class="aviso">Os catálogos que temos ainda não trazem ${esc(p.n.charAt(0).toLowerCase() + p.n.slice(1))}${onde}.${tem ? '</p>' : ` Para acertar na compra, confira:</p><ul class="confira">${p.c.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`}` : ''}${doMeu ? `<div class="acoes"><a class="botao claro" href="#peca/${p.id}">Ver esta peça no meu carro</a></div>` : ''}</section>`;
}
export function resultados(x, max, andando, palpite, q = '') {
  const l = x.l, nada = !l.length && !andando, cab = andando ? '' : resposta(x, q);
  if (nada && palpite && !cab) return '<p class="leve">Toque em uma das peças acima para ver como ela é e os códigos de cada fabricante.</p>'; if (nada && cab) return cab;
  const aviso = x.trocou ? `<p class="leve">Mostrando resultados para “${esc(x.trocou)}”.</p>` : x.perto ? '<p class="leve">Nenhuma ficha tem todas as palavras. Estas são as mais próximas.</p>' : '';
  return `${cab}<div class="contagem"><strong role="status">${nada ? 'Nenhum item encontrado' : `${plural(l.length, 'item encontrado', 'itens encontrados')}`}</strong>${l.length > 1 ? `<label class="escolhe"><span class="oculto">Ordenar por</span><select data-ordem>${opcoes([['nome', 'Nome'], ['cod', 'Código'], ['fab', 'Fabricante']], S.f.o, 'Mais próximos')}</select></label>` : ''}</div>${aviso}${nada ? '<p class="aviso">Tente menos palavras, só o código ou só o nome do carro. Você também pode limpar os filtros.</p>' : ''}${lista(l, max)}${l.length > max ? '<button type="button" class="mais" data-mais-busca>Mostrar mais</button>' : ''}`;
}

// ------------------------------------------------------------ favoritos, fabricantes, sobre
export function telaFavoritos(itens) {
  const ps = S.fav.filter(x => x.t === 'p'), g = new Map(); for (const x of ps) { const k = `${x.v}|${x.ano || ''}`; (g.get(k) || g.set(k, []).get(k)).push(x); }
  if (!S.fav.length) return `<h1>Favoritos</h1><p style="margin-top:10px">Toque na estrela de uma peça para guardar aqui. Depois você pode enviar a lista inteira.</p><div class="acoes"><a class="botao" href="#buscar">Pesquisar peças</a></div>`;
  let t = 'Minha lista do Raio-X RiCar:';
  const h1 = [...g.values()].map(l => { const c = { v: D.v.get(l[0].v), ano: l[0].ano, motor: l[0].motor }; t += `\n\n${quemE(c)}`; return `<h3>${esc(titulo(c.v))}${c.ano ? ` ${c.ano}` : ''}</h3><ul class="linhas">${l.map(x => { const p = D.p.get(x.p), k = codigosDe(c, x.p).map(q => q.cod).slice(0, 4).join(' / '); t += `\n- ${p.n}${k ? ` (original ${k})` : ''}`; return `<li class="linha">${fig(p.f)}<span><strong>${esc(p.n)}</strong>${k ? `<small>Original ${esc(k)}</small>` : ''}</span><button type="button" class="estrela" style="position:static" aria-pressed="true" aria-label="Tirar ${esc(p.n)} dos favoritos" data-tira="${S.fav.indexOf(x)}">${IC.favoritos}</button></li>`; }).join('')}</ul>`; }).join('');
  const cs = S.fav.filter(x => x.t === 'i'); if (cs.length) t += '\n\nItens de catálogo:' + cs.map(x => `\n- ${x.n}, ${x.f} ${x.c}`).join('');
  return `<h1>Favoritos</h1>${h1}${cs.length ? `<h3>Itens de catálogo</h3>${itens ? lista(itens, 200) : `<ul class="linhas">${cs.map(x => `<li class="linha"><span><strong>${esc(x.n)}</strong><small>${esc(x.f)} ${esc(x.c)}</small></span></li>`).join('')}</ul>`}` : ''}
    <div class="acoes"><button type="button" class="botao" data-enviar="${esc(t)}">Enviar a lista</button><a class="botao zap" href="${zapLink(t)}" target="_blank" rel="noopener">Mandar para o WhatsApp da RiCar</a></div>`;
}
export function telaFabricantes(contagem) {
  const f = new Map(); for (const [a, b] of C.fontes) (f.get(a) || f.set(a, []).get(a)).push(b);
  return `<h1>Fabricantes e fornecedores</h1><p class="leve" style="margin-top:8px">${plural(C.total, 'ficha', 'fichas')} e ${plural(C.codigos, 'código', 'códigos')} tirados de ${C.fontes.length} catálogos.</p><h3>Fornecedores</h3><ul class="linhas">${[...f].map(([a, l]) => `<li><a class="linha" href="#fabricante/${encodeURIComponent(a)}"><span><strong>${esc(a)}</strong><small>${esc(l.join(', '))}</small></span></a></li>`).join('')}</ul><h3>Fabricantes</h3><div class="fichas quebra">${C.fabricantes.filter(Boolean).slice().sort((a, b) => a.localeCompare(b, 'pt-BR')).map(n => `<a href="#fabricante/${encodeURIComponent(n)}">${esc(n)}</a>`).join('')}</div>`;
}
export const telaSobre = () => `<h1>Sobre a RiCar</h1><div class="cartao rodape" style="margin-top:16px"><p>Av. dos Rodoviários, 292, Centro<br>Sarzedo, Minas Gerais</p><p>Segunda a sexta, das 8h30 às 18h<br>Sábado e domingo, das 9h às 12h</p><p>WhatsApp <a href="${zapLink('Olá, RiCar!')}" target="_blank" rel="noopener">${ZAP_TEXTO}</a><br>Instagram <a href="https://www.instagram.com/ricaracessorios" target="_blank" rel="noopener">@ricaracessorios</a></p><p class="fe">CONFIAMOS EM NOSSO DEUS.</p></div>
  <div id="offline"></div><h3>Como usar este guia</h3><ul class="passos"><li>O app mostra quais são as peças, os códigos e as medidas. Ele não vende nem informa preço.</li><li>Fotos, códigos e aplicações vêm dos catálogos dos fabricantes e podem mudar. Confira a peça antiga antes de comprar.</li><li>As peças em 3D são desenhos da RiCar para explicar como cada uma é por dentro. O formato pode variar de carro para carro.</li></ul><div class="acoes"><a class="botao claro" href="#creditos">Créditos dos modelos 3D</a></div>`;
export function telaCreditos(l) {
  const g = new Map(); for (const [id, k] of Object.entries(l)) (g.get(k.u) || g.set(k.u, { ...k, c: [] }).get(k.u)).c.push(D.v.get(+id));
  return `<h1>Créditos dos modelos 3D</h1><p style="margin-top:10px">Estes autores liberaram os modelos 3D para uso com crédito. O app mudou a cor, tirou os emblemas e separou as partes. Nos outros carros, a RiCar desenhou a frente e a traseira de cada um e ajustou o modelo mais parecido às medidas de fábrica.</p><ul class="creditos">${[...g.values()].sort((a, b) => a.t.localeCompare(b.t)).map(k => `<li><a href="${esc(k.u)}" target="_blank" rel="noopener">${esc(k.t)}</a><span>${esc(k.a)}, ${esc(k.l)}</span><small>${esc([...new Set(k.c.filter(Boolean).map(v => nomeCarro(v)))].join(', '))}</small></li>`).join('')}</ul>`;
}
export const telaFluidos = c => `${partes('fluidos')}<h2>Cada fluido no seu lugar</h2><p class="leve">Toque no reservatório para ver o tipo certo e a quantidade.</p><ul class="linhas">${fluidosDe(c).map(f => `<li><a class="linha" href="#fluido/${f.id}">${fig(f.f)}<span><strong>${esc(f.n)}</strong><small>${esc(f.resumo)}</small></span></a></li>`).join('')}</ul><p class="aviso">Nunca troque um pelo outro. Fluido no reservatório errado estraga borrachas, bomba e freio. Colocou errado? Não ligue o carro e chame um mecânico.</p>`;
