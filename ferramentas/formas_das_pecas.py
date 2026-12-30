"""Troca, em pecas.txt, a coluna "forma 3D" de cada peça pelo desenho certo de js/formas.js.  python ferramentas/formas_das_pecas.py"""
import re, sys
from pathlib import Path
R = Path(__file__).parent
MAPA = """
lamp-farol bulbo|lamp-milha bulbo|farol-milha faroldemilha|farol-led-aux farolled|lente-farol lente|lamp-farolete pingo|pisca-diant pisca|lant-lateral setalat|lamp-seta bulbo2|guia-pch-d suporte|placa-moldura placa|rebocador tampareb|defletor defletor
trava-capo fechocapo|batente-capo batente|painel-d painelfrontal|alma-pch alma|daylight daylight|kit-led kitled|moldura-milha molduramilha|alargador alargador|grampo-frente grampopino|farol farol|parachoque-d parachoque|grade grade|emblema-d emblema|capo capo|cabo-capo cabo|alavanca-capo alavanca|vareta-capo vareta|paralama paralama|parabarro parabarro
filtro-oleo filtrooleo|filtro-ar filtroar|filtro-comb filtrocomb|vela vela|cabo-vela cabovela|bobina bobina|correia-dentada correia|correia-acess correiav|bomba-agua bomba|termostatica valvula|radiador radiador|ventoinha ventoinha|reservatorio-agua reservatorio|tampa-reserv tampa|tampa-oleo tampa|mangueira-rad mangueira|abracadeira abracadeira|bateria bateria|terminal-bat terminalbat
alternador alternador|motor-partida partida|coxim-motor coxim|junta junta|sensor-motor sensor|interruptor-oleo sensor|bico-injetor bico|fluido-freio frasco|oleo-motor galao|aditivo galao|distribuidor distribuidor|modulo-ign modulo|regulador regulador|pecas-altern alternador|pecas-partida partida|tbi tbi|reparo-inj reparobico|carburador carburador|eletrovalvula eletrovalvula|retentor retentor|anel-ved anelved|mang-ar mangar
vareta-oleo varetaoleo|tubo-agua tuboagua|antichama antichama|tensor tensor|capa-correia capacorreia|parafuso-motor parafusos|coletor coletor|carter carter|sup-bateria supbateria|grampo-motor grampopino
palheta-d palheta|braco-limp braco|motor-limp motorlimp|galhada galhada|esguicho bicoesguicho|bomba-limp bombinha|reserv-limp reservatorio|vidro-parabrisa vidropb|borracha-pb borracha|churrasqueira churrasqueira|antena antena|antena-deco tubarao|rack rack|luz-teto luzteto|grampo-teto-ext grampo
maq-vidro maqvidro|motor-vidro motorvidro|mac-int macint|mac-ext macext|fechadura fechadura|cilindro cilindro|trava-eletrica atuador|retrovisor retrov|refil-retrov espelho|capa-retrov capa|forro-porta forro|grampo-porta grampo|manivela manivela|botao-vidro botao|puxador puxador|desc-braco puxador|falante-d falante|pestana pestana|borracha-porta borracha|canaleta canaleta|vidro-porta vidro|limitador limitador|dobradica dobradica|cabo-porta cabo|batente-porta batente|interruptor-porta interruptor|calha calha|friso-porta friso|estribo estribo|porta-lata portalata|grampo-lateral grampometal
maq-vidro-t maqvidro|mac-int-t macint|mac-ext-t macext|fechadura-t fechadura|grampo-porta-t grampo|manivela-t manivela|falante-t falante|vidro-porta-t vidro|cortina cortina|calha-t calha
lanterna-t lanterna|circuito-lant circuito|lamp-freio bulbo2|soquete soquete|brake-light brake|luz-placa luzplaca|amort-tampa strut|fechadura-mala fechadura|cilindro-mala cilindro|batente-mala batente|emblema-t emblema|parachoque-t parachoque|guia-pch-t suporte|refletor refletor|palheta-t palheta|vidro-vigia vidropb|sensor-re sensorre|camera-re camera|aerofolio aerofolio|engate engate|gancho-cacamba gancho|cabo-tampa cabo|grampo-tras grampo|tampao tampao|friso-teto friso|tampa-tras capo|capa-estepe capaestepe|capota capota|tomada-reboque tomadareb
calota calota|centro-roda centroroda|parafuso-roda parafuso|chave-roda chaveroda|pastilha pastilha|disco disco|lona sapata|tambor tambor|cilindro-roda cilindrofreio|kit-freio molasfreio|pinca pinca|flexivel flexivel|rolamento rolamento|cabo-freio cabo|sensor-abs sensor|bico-pneu bicopneu|arruela-calota arruela|valv-freio valvfreio|int-freio interruptor|capa-parafuso tampinha|grampo-roda grampopino
amortecedor amortecedor|kit-amort kitamort|mola mola|bandeja bandeja|bucha-band bucha|pivo pivo|terminal-dir terminaldir|bieleta bieleta|caixa-dir caixadir|bomba-dir bomba|semi-eixo semieixo|kit-estab estab|calco-mola calcomola
kit-embr embreagem|cabo-embr cabo|atuador-embr cilindromec|cabo-acel cabo|coifa-cambio coifacambio|manopla manopla|alavanca-cambio varao|cabo-cambio cabo|oleo-cambio galao|velocimetro cabo|pedal-capa pedal|planetaria planetaria|int-re interruptor
silencioso silencioso|catalisador catalisador|sonda sonda|borracha-esc borrachaesc|ponteira ponteira|bomba-comb bombacomb|boia boia|tampa-tanque tampatanque|tanque-partida reservatorio|protetor-carter chapa|bujao parafusos|pre-filtro prefiltro|ved-bomba vedbomba|quick quick
capa-volante capavolante|volante volante|chave-seta chaveseta|comutador comutador|botao-farol botao|difusor difusor|multimidia multimidia|moldura-radio moldura|suporte-cel suportecel|usb usb|lamp-painel pingo|fusivel fusivel|rele rele|buzina buzina|botao-buzina centroroda|caixa-ar ventiladorar|filtro-cabine filtrocabine|porta-luvas portaluvas|instrumento relogio|grampo-painel grampometal
retrov-int retrovint|quebra-sol quebrasol|tapa-sol tapasol|alca-teto puxador|tapete tapete|capa-banco capabanco|banco-pecas manoplabanco|cinto cinto|grampo-teto grampo|espelho-aux espelho|soleira soleira|freio-mao freiomao|perfume perfume|friso-univ friso|console console|grampo-banco grampobanco
modulo-som modulosom|subwoofer subwoofer|tweeter tweeter|cabo-som cabosom|alarme alarme|controle controle|dashcam dashcam|antena-int antenaint|adaptadores usb
chicote chicote|conector conector|terminal terminal|fio fio|porta-fusivel portafusivel|chave-geral chavegeral|lamp-univ bulbo2|lamp-placa torpedo|fita-led fitaled|giroflex giroflex
macaco macaco|triangulo triangulo|extintor extintor|cabo-chupeta cabochupeta|desengripante frasco|lavagem galao|cera cera|cola bisnaga|capa-carro capacarro|parafusos parafusos|tinta frasco|bandeira adesivo|chave-vela chavevela|ferramenta ferramenta|suporte-div suportes|outros suportes
"""
m = dict(x.split() for x in MAPA.replace("\n", "|").split("|") if x.strip())
desenhos = set(re.findall(r"^  (\w+): \['[xyz]'", (R.parent / "js/formas.js").read_text(encoding="utf-8"), re.M))
falta = {k: v for k, v in m.items() if v not in desenhos}
if falta: sys.exit(f"sem desenho: {falta}")
arq = R / "pecas.txt"; ls = arq.read_text(encoding="utf-8").splitlines(); vistos = set()
for i, l in enumerate(ls):
    if not l or l[0] in "#@": continue
    c = [x.strip() for x in l.split(" | ")]; vistos.add(c[0])
    if c[0] in m: c[2] = m[c[0]]; ls[i] = " | ".join(c)
    else: print("sem forma no mapa:", c[0], c[2])
arq.write_text("\n".join(ls) + "\n", encoding="utf-8", newline="\n"); print("a mais no mapa:", set(m) - vistos)
