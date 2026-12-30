// Como o carro se desmonta: zona -> conjuntos -> peças, e para que lado cada peça fica virada no carro.
const P = Math.PI, l = s => s.split(' ');
export const CONJUNTOS = {
  frente: [
    ['farol', 'Faróis e lâmpadas', l('farol lente-farol lamp-farol lamp-farolete kit-led pisca-diant lamp-seta lant-lateral')],
    ['milha', 'Milha e LED', l('farol-milha lamp-milha moldura-milha daylight farol-led-aux')],
    ['parachoque', 'Para-choque e grade', l('parachoque-d alma-pch guia-pch-d grade emblema-d placa-moldura rebocador defletor grampo-frente')],
    ['capo', 'Capô e para-lama', l('capo trava-capo cabo-capo alavanca-capo vareta-capo batente-capo paralama parabarro alargador painel-d')],
  ],
  motor: [
    ['oleo', 'Óleo, filtros e fluidos', l('oleo-motor filtro-oleo tampa-oleo vareta-oleo carter interruptor-oleo filtro-ar mang-ar antichama fluido-freio')],
    ['arrefecimento', 'Arrefecimento', l('radiador ventoinha reservatorio-agua tampa-reserv mangueira-rad tubo-agua abracadeira termostatica bomba-agua aditivo')],
    ['ignicao', 'Ignição', l('vela cabo-vela bobina distribuidor modulo-ign sensor-motor')],
    ['combustivel', 'Alimentação', l('bico-injetor reparo-inj tbi carburador filtro-comb eletrovalvula')],
    ['correias', 'Correias, juntas e coxins', l('correia-dentada correia-acess tensor capa-correia coletor junta retentor anel-ved coxim-motor parafuso-motor grampo-motor')],
    ['bateria', 'Bateria e partida', l('bateria terminal-bat sup-bateria alternador pecas-altern regulador motor-partida pecas-partida')],
  ],
  parabrisa: [
    ['limpador', 'Limpador', l('palheta-d braco-limp motor-limp galhada esguicho bomba-limp reserv-limp')],
    ['vidro', 'Vidro, teto e antena', l('vidro-parabrisa borracha-pb churrasqueira antena antena-deco rack luz-teto grampo-teto-ext')],
  ],
  'porta-d': [
    ['vidro', 'Vidro', l('vidro-porta maq-vidro motor-vidro botao-vidro manivela canaleta pestana')],
    ['fechadura', 'Fechadura e maçanetas', l('mac-ext mac-int fechadura cilindro trava-eletrica cabo-porta limitador dobradica batente-porta interruptor-porta')],
    ['retrovisor', 'Retrovisor', l('retrovisor refil-retrov capa-retrov')],
    ['forro', 'Forro e acabamento', l('forro-porta grampo-porta puxador desc-braco falante-d borracha-porta porta-lata friso-porta calha estribo grampo-lateral')],
  ],
  'porta-t': [
    ['vidro', 'Vidro', l('vidro-porta-t maq-vidro-t manivela-t calha-t cortina')],
    ['macaneta', 'Maçanetas e forro', l('mac-ext-t mac-int-t fechadura-t falante-t grampo-porta-t')],
  ],
  traseira: [
    ['lanterna', 'Lanternas e luzes', l('lanterna-t circuito-lant lamp-freio soquete brake-light luz-placa refletor')],
    ['tampa', 'Tampa do porta-malas', l('tampa-tras vidro-vigia amort-tampa fechadura-mala cilindro-mala cabo-tampa batente-mala emblema-t palheta-t aerofolio tampao friso-teto')],
    ['parachoque', 'Para-choque e engate', l('parachoque-t guia-pch-t sensor-re camera-re engate tomada-reboque grampo-tras')],
    ['cacamba', 'Caçamba e estepe', l('capota gancho-cacamba capa-estepe')],
  ],
  roda: [
    ['disco', 'Freio a disco', l('disco pastilha pinca flexivel sensor-abs rolamento')],
    ['tambor', 'Freio a tambor', l('tambor lona cilindro-roda kit-freio cabo-freio valv-freio int-freio')],
    ['roda', 'Roda e calota', l('calota centro-roda parafuso-roda capa-parafuso chave-roda bico-pneu arruela-calota grampo-roda')],
  ],
  suspensao: [
    ['amortecedor', 'Amortecedor e mola', l('amortecedor kit-amort mola calco-mola')],
    ['direcao', 'Bandeja e direção', l('bandeja bucha-band pivo terminal-dir bieleta kit-estab caixa-dir bomba-dir semi-eixo')],
  ],
  cambio: [
    ['embreagem', 'Embreagem e câmbio', l('kit-embr cabo-embr atuador-embr planetaria cabo-cambio int-re oleo-cambio')],
    ['alavanca', 'Alavanca e pedais', l('alavanca-cambio manopla coifa-cambio pedal-capa cabo-acel velocimetro')],
  ],
  embaixo: [
    ['escape', 'Escapamento', l('catalisador sonda silencioso ponteira borracha-esc protetor-carter bujao')],
    ['tanque', 'Tanque e bomba', l('bomba-comb pre-filtro ved-bomba boia tampa-tanque tanque-partida quick')],
  ],
  painel: [
    ['volante', 'Volante e comandos', l('volante capa-volante botao-buzina buzina chave-seta comutador botao-farol')],
    ['painel', 'Painel, som e ar', l('multimidia moldura-radio suporte-cel usb difusor caixa-ar filtro-cabine instrumento lamp-painel porta-luvas grampo-painel')],
    ['fusivel', 'Fusíveis e relés', l('fusivel rele')],
  ],
  interior: [
    ['banco', 'Bancos e piso', l('capa-banco banco-pecas grampo-banco cinto tapete soleira console freio-mao')],
    ['teto', 'Teto e espelhos', l('retrov-int espelho-aux quebra-sol tapa-sol alca-teto grampo-teto friso-univ perfume')],
  ],
  som: [
    ['som', 'Som', l('modulo-som subwoofer tweeter cabo-som antena-int adaptadores')],
    ['alarme', 'Alarme e câmera', l('alarme controle dashcam')],
  ],
  eletrica: [
    ['chicote', 'Chicotes e conectores', l('chicote conector terminal fio porta-fusivel chave-geral')],
    ['luzes', 'Lâmpadas e luzes', l('lamp-univ lamp-placa fita-led giroflex')],
  ],
  kit: [
    ['emergencia', 'Emergência e ferramentas', l('macaco triangulo extintor cabo-chupeta chave-vela ferramenta suporte-div parafusos bandeira')],
    ['cuidados', 'Limpeza e cuidado', l('lavagem cera desengripante tinta cola capa-carro outros')],
  ],
};
export const conjuntoDe = (z, id) => (CONJUNTOS[z] || []).find(c => c[2].includes(id)) || CONJUNTOS[z]?.[0];

// lado para onde a face da peça olha (giro em Y): frente do carro -90°, traseira +90°, lateral 0
const ZONA = { frente: -P / 2, motor: 0, parabrisa: -P / 2, 'porta-d': 0, 'porta-t': 0, traseira: P / 2, roda: 0, suspensao: 0, cambio: 0, embaixo: 0, painel: P / 2, interior: P / 2, som: .6, eletrica: .3, kit: .9 };
const PECA = {
  'lant-lateral': 0, paralama: 0, parabarro: 0, alargador: 0, 'vareta-capo': 0, radiador: -P / 2, ventoinha: -P / 2, rack: 0, antena: 0, 'antena-deco': 0, 'luz-teto': 0, engate: 0,
  'caixa-dir': P / 2, 'semi-eixo': P / 2, bandeja: -P / 2, 'terminal-dir': P / 2, 'capa-banco': P, tapete: -P / 2, cinto: 0, soleira: 0, console: 0, 'freio-mao': P, 'capa-carro': 0,
};
export const giroDe = (z, id) => PECA[id] ?? ZONA[z] ?? 0;
