// Confere as buscas mais comuns de balcão. Uso, na pasta do app: node ferramentas/teste/buscas.mjs [-v]
// linha: o que a pessoa escreve | peça que tem que vir primeiro (ou "carta" quando nenhum catálogo traz) | carro que a pesquisa tem que entender
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), v = process.argv.includes('-v');
globalThis.fetch = async u => { const f = path.join(app, String(u)); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
const imp = m => import(pathToFileURL(path.join(app, 'js', m)).href), { D, carregar } = await imp('dados.js'), cat = await imp('catalogo.js'); await carregar('./data/'); cat.montarGrupos();
const CASOS = `lâmpada de farol do gol|lamp-farol|Gol
lampada farol gol g5|lamp-farol|Gol
lampada do farol|lamp-farol
lampada h4|lamp-farol
lampada h7|lamp-farol
lampada de milha gol|lamp-milha|Gol
lampada de seta uno|lamp-seta|Uno
lampada pisca palio|lamp-seta|Palio
luz de freio corsa|lamp-freio|Corsa
lampada de freio onix|lamp-freio|Onix
luz de placa celta|lamp-placa|Celta
luz de ré fox|lamp-seta|Fox
lampada painel|lamp-painel
lampada pingo|lamp-farolete
lampada torpedo|lamp-placa
lampada 1141|lamp-seta
lampada 67|lamp-freio
kit led farol gol|kit-led|Gol
farol do gol|farol|Gol
farol gol g5|farol|Gol
farol de milha gol|farol-milha|Gol
lanterna traseira palio|lanterna-t|Palio
lanterna do palio|lanterna-t|Palio
pisca gol|pisca-diant|Gol
retrovisor do uno|retrovisor|Uno
espelho retrovisor celta|retrovisor|Celta
vidro do retrovisor gol|refil-retrov|Gol
para-choque gol|parachoque-d|Gol
parachoque gol|parachoque-d|Gol
para choque traseiro gol|parachoque-t|Gol
grade gol|grade|Gol
emblema gol|emblema-t|Gol
antena de teto gol|antena|Gol
pastilha gol 2010|pastilha|Gol
vw gol farol|farol|Gol
lâmpada baixa civic 2008|lamp-farol|Civic
mola gol|carta:mola|Gol
farol arteb gol|farol|Gol
RH20004|lamp-farol
bateria gol|carta:bateria|Gol
disco de freio gol|carta:disco|Gol
pastilha de freio gol|pastilha|Gol
lona de freio uno|lona|Uno
cilindro de roda gol|cilindro-roda|Gol
kit de freio amarok|kit-freio|Amarok
oleo do motor gol|carta:oleo-motor|Gol
oleo 5w30|carta:oleo-motor
filtro de oleo gol|filtro-oleo|Gol
filtro de ar gol|filtro-ar|Gol
filtro de combustivel gol|filtro-comb|Gol
vela gol|vela|Gol
velas de ignição|vela
cabo de vela gol|cabo-vela|Gol
bobina gol|bobina|Gol
correia dentada gol|correia-dentada|Gol
bomba de gasolina gol|bomba-comb|Gol
bomba d'água gol|bomba-agua|Gol
radiador gol|radiador|Gol
aditivo radiador|aditivo
fluido de freio|fluido-freio
alternador gol|alternador|Gol
motor de arranque gol|motor-partida|Gol
amortecedor gol|carta:amortecedor|Gol
amortecedor do porta malas gol|amort-tampa|Gol
bieleta fox|bieleta|Fox
pivo gol|pivo|Gol
terminal de direção gol|terminal-dir|Gol
coxim do motor gol|coxim-motor|Gol
rolamento de roda gol|rolamento|Gol
homocinetica gol|semi-eixo|Gol
embreagem gol|kit-embr|Gol
cabo de embreagem gol|cabo-embr|Gol
escapamento gol|carta:silencioso|Gol
palheta gol|palheta-d|Gol
palhetas|palheta-d
limpador de parabrisa gol|palheta-d|Gol
palheta traseira gol|palheta-t|Gol
maquina de vidro gol|maq-vidro|Gol
maçaneta gol|mac-int|Gol
macaneta externa uno|mac-ext|Uno
fechadura da porta gol|fechadura|Gol
borracha da porta gol|carta:borracha-porta|Gol
calha de chuva gol|calha|Gol
friso gol|friso-porta|Gol
calota gol|calota|Gol
calota aro 14|calota
parafuso de roda gol|parafuso-roda|Gol
chave de roda|chave-roda
fusivel|fusivel
fusivel gol|fusivel|Gol
rele gol|rele|Gol
buzina|buzina
buzina gol|buzina|Gol
som automotivo|carta?
alto falante|falante-d
antena gol|antena|Gol
alarme|alarme
sensor de ré|sensor-re
camera de ré|carta:camera-re
tapete gol|tapete|Gol
capa de volante|capa-volante
capa de banco|capa-banco
chave de seta gol|chave-seta|Gol
grampo para-choque gol|grampo-frente|Gol
grampo do forro da porta gol|grampo-porta|Gol
bucha da bandeja gol|bucha-band|Gol
chicote do farol|chicote
boia do tanque gol|boia|Gol
sonda lambda gol|sonda|Gol
engate|engate
macaco|macaco
lanpada farol gol|lamp-farol|Gol
amortecedro gol|carta:amortecedor|Gol
farol hb20 2014|farol|HB20
farol hb 20|farol|HB20
retrovisor s10 2012|retrovisor|S10
parachoque corsa classic|parachoque-d|Corsa
farol uno mille|farol|Uno
lanterna novo palio|lanterna-t|Palio`.split('\n').map(l => l.split('|'));
for (const q of ['farol fraco', 'barulho ao frear', 'carro não pega']) { const r = await cat.pesquisar({ q }); if (r.trocou) { console.log('FALHOU  queixa virou correção:', q, r.trocou); process.exitCode = 1; } }
let ruim = 0; const t0 = Date.now(), diz = (q, m) => { ruim++; console.log(`FALHOU  ${q}: ${m}`); };
for (const [q, quer, carro] of CASOS) {
  const r = await cat.pesquisar({ q }), um = r.l[0]?.i, nomes = r.ids && [...new Set([...r.ids].map(i => D.v.get(i).n))];
  if (carro && !(nomes?.length === 1 && nomes[0] === carro)) diz(q, `entendeu o carro ${nomes?.slice(0, 4)}`);
  if (quer.startsWith('carta')) { const p = quer.split(':')[1]; if (p ? r.pecas[0] !== p : !r.pecas.length) diz(q, `entendeu a peça ${r.pecas[0]}`); }
  else if (!um) diz(q, `nada (entendeu ${r.pecas.slice(0, 3)})`); else if (um.p !== quer && !um.mais.includes(quer)) diz(q, `veio ${um.p} (${um.n}); queria ${quer}`);
  if (carro) { const errado = r.l.slice(0, 60).find(x => x.nv === 3 && !x.i.carros.some(c => r.ids.has(c[0] ?? c)) && x.o >= 0); if (errado) diz(q, `item sem o carro: ${errado.i.n}`); }
  if (v) console.log(String(r.l.length).padStart(5), q.padEnd(34), r.pecas.slice(0, 2).join(' ').padEnd(26), r.l.slice(0, 2).map(x => `[${x.nv}] ${x.i.n.slice(0, 30)} ${x.i.cods.slice(0, 12)}`).join(' / '), r.perto ? 'PERTO' : '', r.trocou ? `=> ${r.trocou}` : '');
}
// filtros: montadora, veículo e modelo; a lâmpada do modelo tem que ser só do tipo dele
const F = async (f, nome, ok) => { const r = await cat.pesquisar(f); if (!ok(r)) diz(nome, `${r.l.length} itens`); else if (v) console.log(String(r.l.length).padStart(5), nome); return r; };
await F({ p: 'lamp-farol', m: 'vw', v: 'Gol' }, 'filtro lâmpada do farol + Gol', r => r.l.length > 20);
await F({ p: 'lamp-farol', m: 'vw', v: 'Gol', d: '6' }, 'filtro lâmpada do farol + Gol G6: só H1, H4 e H7', r => r.l.length > 10 && r.l.every(x => /H[147](?!\d)/.test(`${x.i.n} ${x.i.txt} ${x.i.esp} ${x.i.cods}`)));
await F({ p: 'fusivel', m: 'vw', v: 'Gol' }, 'filtro fusível + Gol', r => r.l.length > 10); const g = await F({ p: 'farol', m: 'vw', v: 'Gol' }, 'filtro farol + Gol', r => r.l.length > 20);
await F({ p: 'farol', m: 'vw', v: 'Gol', d: '5' }, 'filtro farol + Gol G5', r => r.l.length && r.l.length < g.l.length && r.l.filter(x => x.nv === 3).every(x => x.i.carros.some(c => (c[0] ?? c) === 5))); await F({ m: 'vw', v: 'Gol', d: '5' }, 'filtro só Gol G5', r => r.l.length > 100);
await F({ q: 'uno', m: 'vw', v: 'Gol', p: 'farol' }, 'carro diferente do filtro não mistura', r => r.l.every(x => x.i.carros.some(c => D.v.get(c[0] ?? c).n === 'Uno')));
console.log(`${CASOS.length + 7} buscas conferidas, ${ruim} com problema, ${Date.now() - t0} ms`); process.exit(ruim ? 1 : 0);
