# ACERTOS DEPOIS DA CLASSIFICAÇÃO: põe na peça certa o que o nome sozinho não resolve.
# - lâmpada: o catálogo diz só "Lâmpada"; o tipo (H4, 1141, T10…) está na descrição ou no código
# - peça traseira igual à dianteira, lâmpada de milha igual à do farol: entram nas duas
# Usado por empacotar.py (catálogos novos) e por reaplicar.py (pacotes já prontos). Rodar duas vezes dá no mesmo.
import json, os, re, unicodedata
_AQUI = os.path.dirname(os.path.abspath(__file__)); C10 = next((v['id'] for v in json.load(open(f'{_AQUI}/../../data/veiculos.json', encoding='utf8'))['veiculos'] if v['n'].startswith('C10')), None)
def sa(s): return re.sub(r'\s+', ' ', unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode()).upper().strip()

# nome da ficha -> peça certa[, peças em que também entra]
NOME = [(re.compile(a), b, c) for a, b, c in [
    (r'^REGULADOR DE FREIOS', 'kit-freio', []), (r'^CODIGOS CILINDROS', 'cilindro-roda', []), (r'^BIELETA', 'bieleta', ['kit-estab']), (r'^ALTERNADOR$', 'alternador', []),
    (r'^MOTOR (DE |DO )?VIDRO ELETRICO', 'motor-vidro', ['maq-vidro']), (r'^CILINDRO DA PORTA', 'cilindro', []), (r'^BATENTE (DO |DA )?PORTA.?MALA', 'batente-mala', []), (r'^BATENTE DO CAPO E MALA', 'batente-capo', ['batente-mala']),
    (r'^EMBLEMA (DE |DA )?GRADE', 'emblema-d', ['grade']), (r'^MOLDURAS?(/SUPORTE)? DE PLACA|^PARAFUSO DA PLACA', 'placa-moldura', []), (r'^OLEO PARA TRANSMISSAO', 'oleo-cambio', []), (r'^ROLAMENTO MOTOR LIMPADOR', 'motor-limp', []),
    (r'^GRADE (DO )?RADIADOR', 'grade', []), (r'^VEDANTE RADIADOR', 'aditivo', []), (r'^FAROL PENDENTE', 'farol-led-aux', []), (r'^SUPORTE PARA-?CHOQUE TRASEIRO', 'alma-pch', ['guia-pch-t']),
]]
TRAS = {'maq-vidro': 'maq-vidro-t', 'mac-int': 'mac-int-t', 'mac-ext': 'mac-ext-t', 'fechadura': 'fechadura-t', 'manivela': 'manivela-t', 'falante-d': 'falante-t', 'grampo-porta': 'grampo-porta-t', 'calha': 'calha-t'}

# código internacional da lâmpada -> como se pede no balcão
BALCAO = {'W5W': 'T10, pingo', 'WY5W': 'T10 âmbar, pingo', 'P21W': '1141, 1 polo', 'PY21W': '1 polo âmbar, pinos desencontrados', 'P21/5W': '1034, 2 polos', 'P21/4W': '2 polos, pinos desencontrados', 'R5W': '67, 1 polo pequena', 'R10W': '67, 1 polo, 10 W',
          'T4W': '69, baioneta pequena', 'C5W': 'torpedo 36 mm', 'C10W': 'torpedo 41 mm', 'W21W': 'T20, 1 polo', 'WY21W': 'T20 âmbar, 1 polo', 'W21/5W': 'T20, 2 polos', 'W16W': 'T15', 'P27W': '3156, 1 polo', 'P27/7W': '3157, 2 polos', 'W3W': 'T10, 3 W', 'W1,2W': 'T5, pinguinho de painel'}
ONDE = {'W5W': ('lamp-farolete', ['lamp-placa', 'lamp-seta', 'lamp-freio']), 'WY5W': ('lamp-seta', ['lamp-farolete']), 'P21W': ('lamp-seta', ['lamp-freio']), 'PY21W': ('lamp-seta', []), 'P21/5W': ('lamp-freio', ['lamp-seta']), 'P21/4W': ('lamp-freio', []),
        'R5W': ('lamp-freio', ['lamp-placa', 'lamp-farolete']), 'R10W': ('lamp-freio', ['lamp-placa']), 'T4W': ('lamp-farolete', ['lamp-placa', 'lamp-seta']), 'C5W': ('lamp-placa', []), 'C10W': ('lamp-placa', []), 'W21W': ('lamp-seta', ['lamp-freio']), 'WY21W': ('lamp-seta', []),
        'W21/5W': ('lamp-freio', ['lamp-farolete']), 'W16W': ('lamp-seta', ['lamp-freio']), 'P27W': ('lamp-seta', []), 'P27/7W': ('lamp-freio', []), 'H21W': ('lamp-univ', ['lamp-seta', 'lamp-freio']), 'torpedo': ('lamp-placa', []), 'W3W': ('lamp-farolete', ['lamp-painel']), 'W1,2W': ('lamp-painel', [])}
SO_FAROL, SO_MILHA = {'H4', 'H5', 'H13', 'H15', 'HB1', 'HB5', 'D1S', 'D1R', 'D2S', 'D2R', 'D3S', 'D4S'}, {'H3', 'H8', 'H10', 'H16', 'H27'}
RX_FAROL = re.compile(r'(?<![A-Z0-9])(H27|H1[0-6]|H[134789]|H5|HB[1-5]|D[1-4][SR])(?![0-9A-Z])')
def tipos(n, t, e, cods):
    """códigos internacionais que a ficha declara; lista vazia quando ela não diz"""
    s = f'{n} {t} {e}'; f = [x for x in dict.fromkeys(RX_FAROL.findall(s))]
    if re.search(r'\bMOTO', s): return []
    if re.search(r'H21(?!\d)', f'{s} {cods}'): return ['H21W']
    if f: return f
    if re.search(r'(?<!\d)88[01](?!\d)', s): return ['H27']
    c = s + ' ' + cods; amb = re.search(r'AMBAR|AMAREL', s); w = lambda *p: re.search('|'.join(p), c)
    if w(r'TORPEDO') or re.search(r'BASE PLASTICA.*\d\d ?MM', s) or re.search(r'BASE PLASTICA', s) and re.search(r'64(11|18|23)\b', cods):
        m = re.search(r'(\d\d)([.,]\d)? ?MM', s); q = int(m[1]) if m else 41 if re.search(r'6411\b', cods) else 36 if re.search(r'64(18|23)\b', cods) else 0
        if q < 40 and re.search(r'\b10 ?W', s): return ['torpedo']
        return ['C5W'] if 35 <= q <= 39 else ['C10W'] if 40 <= q <= 44 else ['torpedo']
    if w(r'\(5?3\)', r'\(75\)', r'^\S+ PAINEL', r'\bPINGUINHO|\bT5\b|1[.,]2 ?W\b'): return ['W1,2W'] if w(r'BASE DE VIDRO|PINGUINHO|\bT5\b|1[.,]2 ?W\b') else ['painel']
    if w(r'\(67\)', r'(?<![\d.])67(?![\d.,])', r'BA15-67'): return ['R10W'] if re.search(r'\b10 ?W', s) else ['R5W']
    if w(r'\(69\)', r'(?<![\d.])69(?![\d.,])', r'BA9S'): return ['T4W']
    if w(r'\b3157'): return ['P27/7W']
    if w(r'\b3156', r'LM3156'): return ['P27W']
    if w(r'7443', r'7515', r'7043', r'T20.*2 POLO', r'\b6942\b'): return ['W21/5W']
    if w(r'7504'): return ['WY21W']
    if w(r'7440', r'7505', r'7040', r'T20'): return ['WY21W' if amb else 'W21W']
    if w(r'7225', r'21/4 ?W'): return ['P21/4W']
    if w(r'1176'): return ['1176']
    if w(r'1034', r'1157', r'7528', r'7537', r'P21/5W', r'BAY15D'): return ['P21/5W']
    if w(r'7507', r'\bGE1056', r'PY21W', r'BAU15S'): return ['PY21W']
    if w(r'1141', r'1156', r'7506', r'7511', r'\bP21W', r'BA15S'): return ['P21W']
    if w(r'\bT15\b', r'W16W', r'(?<![1-9])921(?!\d)'): return ['W16W']
    if w(r'BASE DE VIDRO', r'PINGO', r'\bT10\b', r'W5W'):
        if re.search(r'\b3 ?W', s): return ['W3W']
        if re.search(r'PEQUEN', s): return ['W1,2W']
        return ['WY5W' if amb else 'W5W'] if re.search(r'\b5 ?W|\bT10\b|W5W|LED', s) else []
    return []
def lampada(i):
    n, t, e, cods = sa(i['n']), sa(i['t']), sa(' '.join(f'{a}={b}' for a, b in i['e'] if a != 'Padrão')), sa(' '.join(c for c, _ in i['v']))
    if re.search(r'^POLO\b|^C/ ?10$', t):              # "1 / Polo - C/10" é polo e caixa com 10, não o carro Polo nem a C10
        i['c'], i['m'] = [], []; i['n'] = re.sub(r'\s*-?\s*([12])$', lambda m: f", {m[1]} polo{'s' if m[1] == '2' else ''}", i['n']); q = re.sub(r'(?i)^polo\s*[-–]?\s*|-?\s*c/ ?10\b', '', i['t']).strip(' -()'); i['t'] = '. '.join(x for x in (q, 'Caixa com 10' if 'C/10' in t else '') if x)
    ts = tipos(n, t, e, cods); far = [x for x in ts if re.fullmatch(r'(H\d+|HB\d|D\d[SR])', x)]     # H21W é de seta e ré, não de farol
    if re.search(r'\bMOTO', f'{n} {t} {e}'): i['p'], i['pp'] = 'lamp-univ', []; return
    if far:
        if set(far) <= SO_MILHA: i['p'], i['pp'] = 'lamp-milha', [] if set(far) <= {'H27', 'H16', 'H10'} else ['lamp-farol']
        else: i['p'], i['pp'] = 'lamp-farol', [] if set(far) <= SO_FAROL else ['lamp-milha']
    elif ts and ts[0] in ONDE: i['p'], i['pp'] = ONDE[ts[0]][0], list(ONDE[ts[0]][1])
    elif ts == ['painel']: i['p'], i['pp'] = 'lamp-painel', []
    elif ts == ['1176'] or re.search(r'FREIO', t): i['p'], i['pp'] = 'lamp-freio', []
    elif re.search(r'PISCA', t): i['p'], i['pp'] = 'lamp-seta', []
    if ts and ts[0] in BALCAO and not any(a == 'Padrão' for a, _ in i['e']): i['e'] = i['e'] + [['Padrão', f'{ts[0]} ({BALCAO[ts[0]]})']]
def ajustar(i):
    i.setdefault('pp', []); i['pp'] = i['pp'] or []; n, t = sa(i['n']), sa(i['t'])
    if re.search(r'C/ ?10\b', t) and not re.search(r'\bC-? ?10\b', re.sub(r'C/ ?10\b', '', t)): i['c'] = [c for c in i['c'] if (c[0] if isinstance(c, list) else c) != C10]      # caixa com 10, não a picape
    if i['p'].startswith('lamp-'): lampada(i)
    else:
        for r, p, mais in NOME:
            if r.search(n): i['p'] = p; i['pp'] = list(dict.fromkeys([*i['pp'], *mais])); break
        a = i['p']; b = next((x for x, y in TRAS.items() if y == a), a)
        if b in TRAS:
            s = f'{n} {t}'; d, tr = bool(re.search(r'\bDIANT|\bD\.?D\b', s)), bool(re.search(r'\bTRAS', s))
            if tr and not d: i['p'] = TRAS[b]
            else: i['p'] = b; i['pp'] = [x for x in i['pp'] if x != TRAS[b]] + ([TRAS[b]] if tr or not d else [])
    i['pp'] = [x for x in dict.fromkeys(i['pp']) if x != i['p']]
    return i
