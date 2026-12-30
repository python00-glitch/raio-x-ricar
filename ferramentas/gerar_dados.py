"""Gera os arquivos de dados do Raio-X RiCar.

Uso:  python gerar_dados.py "caminho da planilha Estoque por Produto.xls"

Lê   veiculos.txt, pecas.txt, tabelas/*.json e a planilha de estoque
Grava ../data/veiculos.json, pecas.json e fichas.json

O que NÃO vai para o app: preço, quantidade exata, fornecedor, marca do produto
e códigos de fornecedor. Só sai o nome limpo e o semáforo de disponibilidade.
"""
import json, re, sys, unicodedata
from collections import defaultdict, Counter
from pathlib import Path

AQUI = Path(__file__).parent
SAIDA = AQUI.parent / 'data'
ANO_FIM = 2026


def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')


def norm(s):
    s = sem_acento(str(s)).upper()
    s = re.sub(r'[!]', '', s)
    s = re.sub(r'[-–_.]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


# ---------------------------------------------------------------- veículos
def ler_veiculos():
    marcas, veiculos, marca = [], [], None
    for linha in (AQUI / 'veiculos.txt').read_text(encoding='utf8').splitlines():
        if linha.startswith('## '):
            i, nome, logo = linha[3:].split('|')
            marca = next((m for m in marcas if m['id'] == i), None)
            if not marca:
                marca = dict(id=i, nome=nome, logo=logo)
                marcas.append(marca)
        elif linha and not linha.startswith('#'):
            c = linha.split('|')
            if len(c) != 9:
                raise SystemExit(f'Linha com {len(c)} campos: {linha}')
            de, ate = map(int, c[2].split('-'))
            comp, larg, alt, ee = map(int, c[4].split())
            farol, lant = c[6].split('/')
            veiculos.append(dict(id=len(veiculos), m=marca['id'], n=c[0], g=c[1], de=de, ate=ate, c=c[3],
                                 d=[comp, larg, alt, ee], p=int(c[5]), f=farol, l=lant, x=c[7], ap=c[8]))
    return marcas, veiculos


MARCAS_TXT = {
    'vw': 'VW|VOLKS|VOLKSWAGEN|VOLKSVAGEN', 'fiat': 'FIAT', 'gm': 'GM|CHEVROLET|CHEV', 'ford': 'FORD', 'honda': 'HONDA',
    'toyota': 'TOYOTA', 'hyundai': 'HYUNDAI|HYUNDAY|HIUNDAI', 'renault': 'RENAULT|RENALT', 'peugeot': 'PEUGEOT|PEUGEUT|PSA',
    'citroen': 'CITROEN|CITROEM|PSA', 'nissan': 'NISSAN', 'jeep': 'JEEP|WILLYS', 'mitsubishi': 'MITSUBISHI|MITSUBICHI|MMC',
    'kia': 'KIA|KIA MOTORS', 'chery': 'CHERY|CAOA CHERY|CAOA', 'byd': 'BYD', 'gwm': 'GWM|HAVAL', 'jac': 'JAC|JAC MOTORS', 'bmw': 'BMW',
    'mercedes': 'MERCEDES|MERCEDES BENZ|MB|M BENZ', 'audi': 'AUDI', 'landrover': 'LAND ROVER', 'suzuki': 'SUZUKI', 'subaru': 'SUBARU',
    'volvo': 'VOLVO', 'ram': 'RAM', 'dodge': 'DODGE|CHRYSLER', 'mini': 'MINI', 'alfaromeo': 'ALFA ROMEO|ALFA ROMEU|ALFA', 'lexus': 'LEXUS',
    'porsche': 'PORSCHE', 'jaguar': 'JAGUAR', 'troller': 'TROLLER', 'gurgel': 'GURGEL', 'lifan': 'LIFAN', 'ssangyong': 'SSANGYONG|SSANG YONG',
    'mazda': 'MAZDA', 'seat': 'SEAT', 'daihatsu': 'DAIHATSU', 'iveco': 'IVECO'}
MARCA_DE = {t: k for k, v in MARCAS_TXT.items() for t in v.split('|') if t != 'PSA'}
RE_MARCA = {k: re.compile(r'(?<![A-Z0-9])(?:' + v + r')(?![A-Z0-9])') for k, v in MARCAS_TXT.items()}
# nomes curtos ou que são palavras comuns: só valem se a montadora aparecer no texto
AMBIGUO = {'147', 'UP', 'TL', 'HR', 'TERA', 'KING', 'SEAL', 'SONG', 'YUAN', 'CITY', 'FIT', 'MARCH', 'TIPO', 'COUPE', 'LINEA', 'IDEA', 'PUNTO', '500',
           'DEL', 'CHEVY', 'WAGON', 'WEEKEND', 'RAM', 'TANK', 'ORA', 'SMART', 'COOPER', 'NX', 'RX', 'UX', 'XV', 'QQ', 'KA', 'SPIN', 'OMEGA', 'TIGRA',
           'BRAVO', 'BRAVA', 'MASTER', 'DAILY', 'EXPERT', 'PARTNER', 'LEAF', 'DUSTER', 'SOUL', 'STILO', 'GOLF', 'PREMIO', 'ELBA', 'POINTER', 'CLASSIC',
           'FACE', 'SONIC', 'EDGE', 'FOCUS', 'FUSION', 'BOXER', 'VITO', 'TRANSIT', 'PULSE', 'BESTA', 'X1', 'X3', 'X4', 'X5', 'X6', 'POLO', 'FOX',
           'C3', 'C4', 'C5', 'A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'Q3', 'Q5', 'Q7', 'J2', 'J3', 'J5', 'J6', 'T40', 'T50', 'T60', 'XE', 'XF', 'AX', 'ZX',
           '106', '205', '206', '207', '208', '306', '307', '308', '405', '406', '408', '2008', '3008', '118', '120', '320', 'CHARGER', 'DART', 'LAGUNA',
           'SCENIC', 'LEGACY', 'ACCENT', 'SPORTAGE', 'S18', 'C10', 'C14', 'C30', 'C20', 'A20', 'S40', 'V40', 'S60', 'V60', 'TT', 'CAPTIVA', 'MOBI', 'POLARA',
           'CARAVAN', 'SENTRA', 'SPRINTER', 'CORONA', 'DISCOVERY', 'DEFENDER', 'MAVERICK', 'KICKS', 'FREEMONT', 'JOURNEY', 'COMPASS', 'COMMANDER', 'EV',
           'BR 800', 'WAY', 'GLA', 'CLA', 'GLC', 'TR4', 'HAVAL', 'MAREA', 'PRISMA', 'BLAZER', 'SW4', 'NEON', 'SWIFT', 'NIRO', 'STONIC', 'EX30'}


def apelidos(v):
    nomes = [norm(a) for a in v['ap'].split(',') if a.strip()]
    base = norm(v['n'])
    partes = [p.strip() for p in re.split(r',| E ', base) if p.strip()]
    genericas = {'SEDA', 'CLASSICA', 'TODOS', 'VAN', 'CLASSE A', 'SERIE 1', 'SUV'}
    return list(dict.fromkeys(nomes + [base] + [p for p in partes if p not in genericas and len(p) > 1]))


def montar_indice(veiculos):
    idx = defaultdict(lambda: defaultdict(list))
    for v in veiculos:
        for a in apelidos(v):
            idx[v['m']][a].append(v)
    regs = {}
    for m, als in idx.items():
        ordem = sorted(als, key=len, reverse=True)
        regs[m] = re.compile(r'(?<![A-Z0-9])(' + '|'.join(re.escape(a).replace(r'\ ', r'[ /]?') for a in ordem) + r')(?![A-Z0-9])')
    return idx, regs


ANO = r'(?:19[5-9]\d|20[0-3]\d|\d\d)'
RE_ANOS = re.compile(rf'(?<![\dA-Z,]){ANO}\s*[/>]\s*(?:\.*\s*)?{ANO}?(?![\d])|(?<![\d])/\s*{ANO}(?!\d)|(?<![\d/])(?:19[5-9]\d|20[0-3]\d)(?!\d)')


def ano4(s):
    n = int(s)
    return n if n > 1900 else (2000 + n if n <= 30 else 1900 + n)


def ler_anos(t):
    faixas = []
    for m in RE_ANOS.finditer(t):
        s = m[0].strip()
        ns = re.findall(r'\d+', s)
        if s.startswith('/'):
            faixas.append((m.start(), 1971, ano4(ns[0])))
        elif len(ns) == 2:
            a, b = ano4(ns[0]), ano4(ns[1])
            if a <= b:
                faixas.append((m.start(), a, b))
        elif re.search(r'[/>]', s):
            faixas.append((m.start(), ano4(ns[0]), ANO_FIM))
        else:
            faixas.append((m.start(), ano4(ns[0]), ano4(ns[0])))
    return faixas


ROM = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7}


def ler_geracoes(t):
    g = {int(x) for x in re.findall(r'(?<![A-Z0-9])G\s?([1-8])(?![0-9A-Z])', t)}
    g |= {ROM[x] for x in re.findall(r'(?<![A-Z0-9])G(VII|VI|IV|V|III|II)(?![A-Z0-9])', t)}
    if 'BOLINHA' in t or ' BOLA' in t:
        g.add(2)
    if re.search(r'QUADRAD|\bQUAD\b', t):
        g.add(1)
    return g


def gens_do_veiculo(v):
    s = v['g']
    g = {int(x) for x in re.findall(r'G(\d)', s)}
    if 'Quadrad' in s:
        g.add(1)
    return g


def mesma_carroceria(a, b):
    return a['c'] == b['c'] and abs(a['d'][3] - b['d'][3]) <= 12 and abs(a['d'][1] - b['d'][1]) <= 35 and abs(a['d'][2] - b['d'][2]) <= 30


def achar(texto, idx, regs, marca=None, de=0, ate=0):
    """devolve {id do veículo: certeza} para um texto de aplicação; certeza 2 = ano/geração bate, 1 = conferir ano"""
    t = norm(texto).replace('PICK UP', 'PICKUP')
    if marca:
        marcas = [marca]
    else:
        marcas = [m for m, r in RE_MARCA.items() if r.search(t)]
        if 'psa' in t.lower():
            marcas += ['peugeot', 'citroen']
    achados = {}
    pos = []
    usadas = []
    for m in (marcas or idx.keys()):
        if m not in regs:
            continue
        for k in regs[m].finditer(t):
            a = re.sub(r'/', ' ', k[1])
            a = a if a in idx[m] else next((b for b in idx[m] if b.replace(' ', '') == a.replace(' ', '')), None)
            if not a or (not marcas and (a in AMBIGUO or len(a) < 4)):
                continue
            if any(k.start() < f and k.end() > i for i, f in usadas):
                continue
            usadas.append((k.start(), k.end()))
            pos.append((k.start(), k.end(), m, a))
    pos.sort()
    anos = [(p, a, b) for p, a, b in ler_anos(t)] if not de else []
    for i, (ini, fim, m, a) in enumerate(pos):
        prox = pos[i + 1][0] if i + 1 < len(pos) else len(t)
        seg = t[fim:prox]
        fx = [(x, y) for p, x, y in anos if fim <= p < prox]
        if not fx and anos:
            seguintes = [(x, y) for p, x, y in anos if p >= fim]
            fx = seguintes[:1] or [anos[-1][1:]]
        if de:
            fx = [(de, ate)]
        gs = ler_geracoes(seg) or ler_geracoes(t)
        cands = idx[m][a]
        ok = []
        aberto = not de and fx and all(y == ANO_FIM for x, y in fx)
        base = [v for v in cands if any(v['de'] <= x <= v['ate'] for x, y in fx)] if aberto else []
        for v in cands:
            gv = gens_do_veiculo(v)
            if gs and gv and m in ('vw', 'fiat', 'gm', 'ford'):
                if gs & gv:
                    ok.append((v, 2))
                continue
            if base:
                if v in base:
                    ok.append((v, 2))
                elif any(v['de'] > b['de'] and mesma_carroceria(v, b) for b in base):
                    ok.append((v, 1))
                continue
            if fx:
                if any(min(v['ate'], y) - max(v['de'], x) >= (0 if v['ate'] - v['de'] < 3 or x == y or y == ANO_FIM else 1) for x, y in fx):
                    ok.append((v, 2))
                continue
            ok.append((v, 2 if len(cands) == 1 else 1))
        for v, c in ok:
            achados[v['id']] = max(c, achados.get(v['id'], 0))
    return achados, bool(pos), bool(marcas)


# ---------------------------------------------------------------- peças
def ler_pecas():
    zonas, pecas, z = [], [], None
    for linha in (AQUI / 'pecas.txt').read_text(encoding='utf8').splitlines():
        if linha.startswith('@ '):
            i, nome, desc = [s.strip() for s in linha[2:].split(' | ')]
            z = i
            zonas.append(dict(id=i, n=nome, d=desc))
        elif linha.strip() and not linha.startswith('#'):
            c = [s.strip() for s in linha.split(' | ')]
            if len(c) != 9:
                raise SystemExit(f'Peça com {len(c)} campos: {linha}')
            pecas.append(dict(id=c[0], n=c[1], f=c[2], p=[float(x) for x in c[3].split(',')], t=c[4], z=z, re=c[5], q=c[6], s=c[7],
                              c=[x.strip() for x in c[8].split(';')]))
    ids = Counter(p['id'] for p in pecas)
    rep = [i for i, n in ids.items() if n > 1]
    if rep:
        raise SystemExit(f'Peças repetidas: {rep}')
    return zonas, pecas


# ---------------------------------------------------------------- estoque
MARCAS_PRODUTO = '''VONIXX RADNAQ DNI MARCON PLASTCAR GRAMPOLA ATEMIS MABUCHI PIONEER ARTEB CIBIE VALEO BOSCH PHILIPS OSRAM NARVA COFAP MONROE NAKATA MAHLE
METAL LEVE TECFIL FRAM WEGA NGK DELPHI MAGNETI MARELLI GAUSS TIGER AUTOPOLI TECH ONE TECHONE ECOFLEX ELITTE TG POLI SHOCKLIGHT SHOCK LIGHT ASX MULTILASER
RETROVEX METAGAL COFRAN FANIA UNIVERSAL AUTOMOTIVE UNIFORT FLORIO KOSTAL OSPINA UNIVERSAL PARTS MOTRIO TARANTO SABO DYNA DYNAMIC BRAX ORBI PROAUTO TIRRENO
LUBRAX CASTROL SHELL HELIX MOBIL HAVOLINE TEXACO PETRONAS SELENIA IPIRANGA MOTUL VALVOLINE ELF TOTAL KIXX PARAFLU BARDAHL STP WURTH TEKBOND LOCTITE 3M
VULKAN SOFT99 CADILLAC AUTOSHINE PROTELIM NOBRE GRID CALIL TARAMPS STETSOM JFA HINOR SELENIUM JBL BRAVOX BOMBER ETM FOXER FALCON H TECH HTECH POSITRON
POSITRON OLIMPUS KX3 LOUD TARGUS TURY FKS QUANTUM TRAMONTINA GEDORE BELZER SPARTA MTX FORTG FORTIG WAFT RAYX RAY X XENON PLUS SUPERLED AUTOTRAVI RENOVAR
PLASCAR TYC DEPO INOV9 IGASA UNIVERSAL SILICONES DURAWELD CARTO KREMLIN NYTRON SCHADEK URBA INDISA BROSOL LP LUPORINI PERFECT LUK SACHS FTE TRW VARGA
FRASLE COBREQ JURID SYL WILLTEC ECOPADS HIPPER FREIOS FREMAX TECPADS HL UNIVERSAL CONTROIL AUTHOMIX GATES CONTITECH DAYCO CONTINENTAL SKF NSK IMA IRB
ORION CINOY LIEGE MTE THOMSON MTE THOMSON 3RHO MARILIA EURO MARFLEX ZM ZEN MOURA HELIAR CRAL ZETTA FREE DEZ PUBLITEC UNIBRASIL ECOPLAY ROADSTAR FIRST
OPTION HBUSTER H BUSTER BUSTER KNUP EXBOM MAXMIDIA INOVA TOMATE LELONG LUATEK AWEI KAIDI LEHMOX
GSS PLASTNOVO TEKLUB MAKKER REMOVEX HIGICOURO VEXUS GLAZY VINTEX SPEEDWAY TEK BOND PUPLK DELET QUALI VWLINHA FORDLINHA'''.split()
NAO_APAGAR = {'TOTAL', 'UNIVERSAL', 'FREE', 'EURO', 'PLUS', 'FREIOS', 'LIGHT', 'H', 'LEVE', 'METAL', 'SHOCK', 'PERFECT', 'OPTION', 'FIRST', 'PARTS', 'TIGER',
              'AUTOMOTIVE', 'QUANTUM', 'ONE', 'DEZ', 'TECH', 'RAY', 'X', 'CADILLAC', 'SHELL', 'DYNAMIC', 'LP', 'POLI', 'SILICONES', 'XENON', 'RENOVAR', 'NOBRE',
              'GRID', 'SPARTA', 'ELF', 'INOVA', 'BUSTER', 'TOMATE', 'LIEGE', 'MARILIA', 'ORION', 'FALCON', 'LOUD', 'BRAX', 'WAFT', 'ZEN', 'IMA'}
PALAVRAS = {
    'LANT': 'lanterna', 'LAMP': 'lâmpada', 'RETROV': 'retrovisor', 'PCH': 'para-choque', 'PARACHOQUE': 'para-choque', 'MACANETA': 'maçaneta', 'MOLD': 'moldura',
    'DIANT': 'dianteiro', 'DIANTEIRO': 'dianteiro', 'DIANTEIRA': 'dianteira', 'TRAS': 'traseiro', 'INT': 'interno', 'EXT': 'externo', 'LE': 'lado esquerdo', 'LD': 'lado direito',
    'BOTAO': 'botão', 'FUSIVEL': 'fusível', 'OLEO': 'óleo', 'RELE': 'relé', 'CAMBIO': 'câmbio', 'CAPO': 'capô', 'TANQ': 'tanque', 'COMB': 'combustível',
    'PRESS': 'pressão', 'ELET': 'elétrico', 'ELETR': 'elétrico', 'ELETRICA': 'elétrica', 'ELETRICO': 'elétrico', 'MAQ': 'máquina', 'MAQUINA': 'máquina', 'C/': 'com', 'S/': 'sem', 'P/': 'para',
    'PINTADO': 'pintado', 'CRIS': 'cristal', 'AMB': 'âmbar', 'AMBAR': 'âmbar', 'FUME': 'fumê', 'VERM': 'vermelho', 'BCA': 'branca', 'PTO': 'preto', 'PTA': 'preta',
    'CROM': 'cromado', 'CZ': 'cinza', 'UNIV': 'universal', 'PARAF': 'parafuso', 'ABRACADEIRA': 'abraçadeira', 'AGUA': 'água', 'RADIAD': 'radiador', 'RADIO': 'rádio',
    'IGNICAO': 'ignição', 'DIRECAO': 'direção', 'INJECAO': 'injeção', 'REFRIG': 'refrigeração', 'BRACO': 'braço', 'ALCA': 'alça', 'PNEU': 'pneu', '2P': '2 portas',
    '4P': '4 portas', 'PARABRISA': 'para-brisa', 'SOL': 'sol', 'VEIC': 'veículo', 'FORRACAO': 'forração', 'MED': 'medida', 'TUBARAO': 'tubarão', 'AEROFOLIO': 'aerofólio',
    'SENSOR': 'sensor', 'CAMERA': 'câmera', 'FAROIS': 'faróis', 'SILIC': 'silicone', 'REFL': 'refletor', 'POLARIDADE': 'polaridade', 'PROTECAO': 'proteção',
    'ESTACION': 'estacionamento', 'VOL': 'volante', 'MULTIMIDIA': 'multimídia', 'ESPACADOR': 'espaçador', 'ORIG': '', 'TB': 'também', 'GRAMPO': 'grampo', 'DESC': 'descansa', 'FIXACAO': 'fixação', 'PECAS': 'peças', 'ESTAGIO': 'estágio', 'ESTAGIOS': 'estágios', 'ACO': 'aço', 'TAMPAO': 'tampão', 'CARCACA': 'carcaça', 'DOBRADICA': 'dobradiça', 'IV': 'G4', 'INSTALACAO': 'instalação', 'LOGO': 'logo'}
SIGLAS = re.compile(r'^(?:[GH]\d+|HB\d|D\d[SR]|T\d+|LED|USB|GPS|DIN|RCA|RMS|ABS|G[IV]+|G\d|\d+[A-Z]{0,3}|M\d+|AP|GNV|KM|TV|CB|ATF|SAE|API|DOT\d?|MI|EX|EL|ELX|LX|LT|LTZ|GL|GLS|GTI|CL|CLI|XR3|GSI|SS|GT|RS|NV|II|III|IV)$')


def limpar_nome(nome, marca_col, forn_col, regex_marcas):
    nome = re.sub(r'\bCAR (?:80|2000|LUB)\b', '', nome)
    if re.match(r'(LAMP|SOQUETE)', nome):
        nome = re.sub(r'\b1P\b', '1 POLO', re.sub(r'\b2P\b', '2 POLOS', nome))
    s = str(nome).upper().replace('_', ' ')
    s = re.sub(r'\(?\bORIG(?:INAL)?\b\.?\s*[:\-]?\s*[A-Z]{0,4}\d[\w./\-]{4,}\)?', ' ', s)
    s = regex_marcas.sub(' ', sem_acento(s))
    for extra in (marca_col, forn_col):
        e = sem_acento(str(extra or '')).upper().strip()
        if len(e) > 2 and e not in ('UNIVERSAL', 'DIVERSOS', 'OUTROS', 'GENERICO', 'ORIGINAL'):
            s = re.sub(r'(?<![A-Z0-9])' + re.escape(e) + r'(?![A-Z0-9])', ' ', s)
    s = re.sub(r'(?<![A-Z0-9])(?:COD|REF|CX|EMB)\.?\s*[\w\-./]*\d[\w\-./]*', ' ', s)
    s = re.sub(r'^\s*(?:P|G|GR)\d{2,}[A-Z]?\s*-\s*', '', s)                      # código de catálogo de grampos
    s = re.sub(r'\b(?:LS|TL|CMX)\s?\d+(?:-\w+)?\b|\b\d{3}[A-Z]{2}\b', ' ', s)      # códigos de fabricante
    if s.lstrip().startswith(('EMBLEMA', 'LANT')):
        s = re.sub(r'(?:\s*-)?\s+\d{3,5}[A-Z]?\.?\s*$', '', s)
    s = s.replace('|', ' ').replace('[', ' ').replace(']', ' ')
    s = re.sub(r'\(\s*\)', ' ', s)
    return re.sub(r'\s+', ' ', s).strip(' -.,')


ROMANOS = {'GII': 'G2', 'GIII': 'G3', 'GIV': 'G4', 'GV': 'G5', 'GVI': 'G6', 'GVII': 'G7', 'GVIII': 'G8', 'BMW': 'BMW'}
FRASES = [(r'\bC/C\b', 'com controle'), (r'\bS/C\b', 'sem controle'), (r'\bC/(?=\s|[A-Z])', 'com '), (r'\bS/(?=\s|[A-Z])', 'sem '), (r'\bP/(?=\s|[A-Z])', 'para '),
          (r'\bAR COND\w*', 'ar-condicionado'), (r'\bFAROL AUX\b', 'farol auxiliar'), (r'\bPAINEL CORR\w*', 'painel')]


def bonito(s, nomes_carro):
    for a, b in FRASES:
        s = re.sub(a, b, s)

    def troca(m):
        w = m[0]
        if w != w.upper():
            return w
        if w in ROMANOS:
            return ROMANOS[w]
        if w in PALAVRAS:
            return PALAVRAS[w]
        if SIGLAS.match(w) or re.search(r'\d', w):
            return w
        if w in nomes_carro:
            return w if len(w) < 3 or w in ('BMW', 'JAC', 'BYD', 'GWM', 'RAM') else w.capitalize()
        return w.lower()
    t = re.sub(r'[A-Za-zÀ-ÿ0-9]+(?:[.,]\d+)?', troca, s)
    t = re.sub(r'\(\s*\)', '', t)
    t = re.sub(r'(?<![\d/])(\d\d)/(?=\s|\)|$)', r'\1 em diante', t)
    t = re.sub(r'(?<![\w])/(\d\d)(?!\d)', r'até \1', t)
    t = re.sub(r'(G\d)/ ?vi\b', r'\1/G6', t)
    t = re.sub(r'\s+', ' ', t).replace(' )', ')').replace('( ', '(').strip(' -.,')
    fem = {'lanterna': 'a', 'grade': 'a', 'fechadura': 'a', 'maçaneta': 'a', 'palheta': 'a', 'porta': 'a'}
    pri = t.split(' ')[0].lower() if t else ''
    if pri in fem:
        t = re.sub(r'\b(dianteir|traseir|intern|extern)o\b', r'\1a', t)
    return t[:1].upper() + t[1:]


def ler_estoque(caminho):
    import xlrd
    sh = xlrd.open_workbook(caminho).sheet_by_index(0)
    cab, linhas = None, []
    for r in range(sh.nrows):
        lin = [sh.cell_value(r, c) for c in range(sh.ncols)]
        if cab is None:
            if 'Nome' in lin and any(str(c).startswith('Estoque') for c in lin):
                cab = {}
                for i, n in enumerate(lin):
                    cab.setdefault(str(n).split()[0] if str(n).strip() else '', i)
            continue
        nome = str(lin[cab['Nome']]).strip()
        if nome:
            g = lambda k: lin[cab[k]] if k in cab else ''
            if str(g('Status')).strip().lower() == 'inativo':
                continue
            linhas.append((nome, g('Estoque'), g('Marca'), g('Categoria'), g('Fornecedor')))
    if not linhas:
        raise SystemExit('Não achei as colunas Nome e Estoque na planilha.')
    return linhas


# ---------------------------------------------------------------- medidas de roda (tabelas técnicas)
RODA = {
    'vw': dict(r='M12 x 1,5', k=17, t='95 a 115', ate=2002), 'ford': dict(r='M12 x 1,5', k=19, t='60', ate=2002),
    'honda': dict(r='M12 x 1,5', k=19, t='110', ate=2005), 'toyota': dict(r='M12 x 1,5', k=21, t='100', ate=2005),
    'fiat': dict(r='M12 x 1,25', k=19, t='86', ate=2005), 'gm': dict(r='M12 x 1,5', k=17, t='70 a 110', ate=2005),
    'citroen': dict(r='M12 x 1,25', k=19, t='80 a 120', ate=2002), 'bmw': dict(r='M12 x 1,5', k=17, t='100', ate=2005),
    'audi': dict(r='M14 x 1,5', k=17, t='120', ate=2005)}
RODA_MODELO = {
    ('vw', 'Fusca'): dict(r='M12 x 1,5', k=19, t='100 a 140', ate=1996), ('vw', 'Kombi'): dict(r='M12 x 1,5', k=19, t='100 a 140', ate=2005),
    ('vw', 'Logus'): dict(r='M14 x 1,5', k=19, t='100', ate=1997), ('vw', 'Golf'): dict(r='M14 x 1,5', k=17, t='110', ate=2005),
    ('vw', 'Bora'): dict(r='M14 x 1,5', k=17, t='110', ate=2006), ('vw', 'Fox'): dict(r='M14 x 1,5', k=17, t='', ate=2010),
    ('vw', 'Polo'): dict(r='M14 x 1,5', k=17, t='', ate=2008), ('ford', 'Escort'): dict(r='M12 x 1,5', k=19, t='80', ate=2003),
    ('ford', 'Corcel'): dict(r='M14 x 1,5', k=19, t='60', ate=1986), ('ford', 'Versailles e Royale'): dict(r='M14 x 1,5', k=19, t='60', ate=1996),
    ('ford', 'F-100, F-1000 e F-4000'): dict(r='M12 x 1,5', k=21, t='120', ate=1998), ('ford', 'Ranger'): dict(r='M12 x 1,5', k=19, t='135', ate=2004),
    ('ford', 'Mondeo'): dict(r='M12 x 1,5', k=19, t='85', ate=2003), ('ford', 'Explorer'): dict(r='M12 x 1,5', k=19, t='135', ate=2003),
    ('gm', 'S10'): dict(r='M12 x 1,5', k=19, t='', ate=2005), ('gm', 'Blazer'): dict(r='M12 x 1,5', k=19, t='', ate=2005),
    ('gm', 'Silverado'): dict(r='M12 x 1,5', k=19, t='', ate=2001)}


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    SAIDA.mkdir(exist_ok=True)
    marcas, veiculos = ler_veiculos()
    idx, regs = montar_indice(veiculos)
    zonas, pecas = ler_pecas()
    por_id = {p['id']: p for p in pecas}
    tab = lambda n: json.loads((AQUI / 'tabelas' / f'{n}.json').read_text(encoding='utf8'))

    # ---- fichas técnicas por veículo
    fic = defaultdict(lambda: dict(o=[], a=[], l=[], w=[], c=defaultdict(list)))
    perd = Counter()

    def marca_id(t):
        t = norm(t)
        return MARCA_DE.get(t) or next((k for k, r in RE_MARCA.items() if r.search(t)), None)

    for r in tab('oleo'):
        ach, _, _ = achar(r['modelo'].replace('-', ' ') if r['f'] == 1 else r['modelo'], idx, regs, marca_id(r['marca']), r['de'], r['ate'])
        if not ach:
            perd['oleo'] += 1
        for i in ach:
            fic[i]['o'].append([r['motor'], r['de'], r['ate'], r['l'], r['v'], r['n'], r['f']])
    for i, f in fic.items():
        # a tabela de manual é a principal; as outras só completam o que ela não tem
        def chave(o):
            cil = re.search(r'\d[.,]\d', o[0])
            v = re.search(r'(\d+)\s*V', o[0].upper())
            return (cil[0] if cil else o[0], v[1] if v else '', 'T' if re.search(r'TB|TURBO|TSI|TFSI|THP|TD|T200|T270', o[0].upper()) else '')
        bons, vistos = [], set()
        for o in sorted(f['o'], key=lambda o: (o[6], -o[1])):
            k = (chave(o), o[3], tuple(o[4]))
            anos = range(o[1], o[2] + 1)
            if o[6] > 1 and any(b[6] < o[6] and chave(b)[0] == chave(o)[0] and chave(b)[2] == chave(o)[2] and b[4] and b[1] <= o[1] and b[2] >= min(o[2], b[2]) and set(anos) & set(range(b[1], b[2] + 1)) for b in bons):
                continue
            if k in vistos:
                b = next(b for b in bons if (chave(b), b[3], tuple(b[4])) == k)
                b[1], b[2] = min(b[1], o[1]), max(b[2], o[2])
                continue
            vistos.add(k)
            bons.append(list(o))
        f['o'] = sorted(bons, key=lambda o: (chave(o)[0], o[1]))[:14]
    for r in tab('radiador'):
        ach, _, _ = achar(r['modelo'], idx, regs, marca_id(r['marca']))
        if not ach:
            perd['radiador ' + r['marca'] + ' ' + r['modelo']] += 1
        for i in ach:
            if veiculos[i]['ate'] >= 2001:
                fic[i]['a'].append([r['modelo'], float(r['l'].replace(',', '.'))])
    for r in tab('lampadas'):
        ach, _, _ = achar(r['modelo'], idx, regs, marca_id(r['marca']), r['de'], r['ate'])
        if not ach:
            perd['lampadas'] += 1
        for i in ach:
            fic[i]['l'].append([r['modelo'], r['de'], r['ate'], r['baixo'], r['alto'], r['milha']])
    for r in tab('palhetas'):
        ach, _, _ = achar(r['modelo'], idx, regs, marca_id(r['marca']), r['de'] or 1971, r['ate'] or ANO_FIM)
        if not ach:
            perd['palhetas'] += 1
        for i in ach:
            w = [r['de'], r['ate'], r['p'], r['t']]
            if r['t'] != 1 and any(x[3] == 2 for x in fic[i]['w']) and r['t'] == 0:
                continue
            if w not in fic[i]['w']:
                fic[i]['w'].append(w)
    vistos = set()
    ncod = 0
    for r in tab('codigos'):
        if r['peca'] not in por_id:
            perd['codigo sem peça ' + r['peca']] += 1
            continue
        if 'texto' in r:
            ach, tem, _ = achar(re.sub(r'^(LANTERNA|BRAKE LIGHT|REFLETOR|INTERRUPTOR|BICO EJETOR|RETROVISOR|SOQUETE)[A-ZÇÃÉÚ ]*? (?=VW|GM|FORD|FIAT|RENAULT|PEUGEOT|TOYOTA|HONDA|NISSAN|HYUNDAI|CITRO|MITSU|MB|KIA|JEEP)', '', r['texto']), idx, regs)
        else:
            m = marca_id(r['marca'])
            ach, tem, _ = achar(r['modelo'], idx, regs, m, r['de'] or 1971, r['ate'] or ANO_FIM) if m else ({}, 0, 0)
        for i, cert in ach.items():
            k = (i, r['peca'], r['cod'])
            if k in vistos:
                continue
            vistos.add(k)
            ncod += 1
            obs = r['obs']
            if 'texto' in r:
                t = r['texto']
                det = [d for d, s in (('sem soquete', 'S/ SOQUETE'), ('com soquete', 'C/ SOQUETE'), ('cristal', 'CRISTAL'), ('âmbar', 'ÂMBAR'), ('fumê', 'FUMÊ'), ('LED', 'LED'), ('luz de ré', 'LUZ DE RÉ'), ('neblina', 'NEBLINA')) if s in t]
                obs = ', '.join(([obs] if obs else []) + det[:2])
            fic[i]['c'][r['peca']].append([r['cod'], obs, cert])

    # ---- estoque
    linhas = ler_estoque(sys.argv[1])
    marcas_col = {sem_acento(str(l[2])).upper().strip() for l in linhas if l[2]} | {sem_acento(str(l[4])).upper().strip() for l in linhas if l[4]}
    nomes_carro = {w for v in veiculos for a in apelidos(v) for w in a.split() if not w.isdigit()} | {w.upper() for m in marcas for w in m['nome'].split()} | {'GM', 'VW'}
    apagar = {w for w in MARCAS_PRODUTO if w not in NAO_APAGAR}
    for m in marcas_col:
        if len(m) > 2 and m not in nomes_carro and m not in NAO_APAGAR and not re.fullmatch(r'[\d.]+', m) and m not in PALAVRAS and m not in (
                'ORIGINAL', 'DIVERSOS', 'IMPORTADO', 'NACIONAL', 'UNIVERSAL', 'GENERICO', 'GENERICA', 'OUTROS', 'SEM MARCA'):
            apagar.add(m)
    re_marcas = re.compile(r'(?<![A-Z0-9])(?:' + '|'.join(re.escape(w) for w in sorted(apagar, key=len, reverse=True)) + r')(?![A-Z0-9])')
    comp = [(p, re.compile(sem_acento(p['re']))) for p in pecas]
    itens, mapa, univ, semp, oem_est = [], defaultdict(lambda: defaultdict(list)), defaultdict(list), Counter(), 0
    sobra = []
    pmarca = defaultdict(lambda: defaultdict(list))
    for nome, qtd, mcol, cat, forn in linhas:
        up = re.sub(r'\s+', ' ', sem_acento(nome).upper()).strip()
        up = re.sub(r'^(?:P|G|GR)\d{2,}[A-Z]?\s*-\s*', '', up)
        ps = [p for p, r in comp if r.search(up)]
        # peças específicas ganham das genéricas da mesma forma
        if len(ps) > 1 and 'TRAS' not in up:
            ps = [p for p in ps if not p['id'].endswith('-t') or p['id'] in ('mac-int-t', 'grampo-porta-t', 'manivela-t', 'falante-t', 'emblema-t', 'lanterna-t')] or ps
        ach, tem_carro, tem_marca = achar(nome, idx, regs)
        try:
            n = float(qtd or 0)
        except ValueError:
            n = 0
        nivel = 2 if n >= 3 else 1 if n > 0 else 0
        if not ps:
            semp[up.split()[0]] += 1
            sobra.append(up)
        limpo = bonito(limpar_nome(nome, mcol, forn, re_marcas), nomes_carro)
        k = len(itens)
        itens.append([limpo, nivel])
        ids = [p['id'] for p in ps][:4]
        m = re.search(r'\bORIG(?:INAL)?\b\.?\s*[:\-]?\s*([A-Z]{0,4}\d[\w./\-]{5,})', nome.upper())
        if ach:
            for i, cert in ach.items():
                for pid in ids or ['outros']:
                    mapa[i][pid].append(k if cert == 2 else -k - 1)
                if m and ids:
                    fic[i]['c'][ids[0]].insert(0, [m[1].strip('.-/').replace('.', ''), '', cert])
                    oem_est += 1
        elif not tem_carro and not tem_marca:
            for pid in ids or ['outros']:
                univ[pid].append(k)
        elif not tem_carro:
            t = norm(nome)
            fx = ler_anos(t)
            for mk in [m for m, r in RE_MARCA.items() if r.search(t)]:
                for pid in ids or ['outros']:
                    pmarca[mk][pid].append([k, fx[0][1] if fx else 0, fx[0][2] if fx else 0])
        else:
            perd['estoque: carro existe, geração não bate'] += 1
            if perd['estoque: carro existe, geração não bate'] <= 40:
                print('   ?', nome)

    # ---- grava
    def grava(nome, obj):
        p = SAIDA / nome
        p.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
        print(f'{nome}: {p.stat().st_size / 1024:.0f} KB')

    for v in veiculos:
        f = fic[v['id']]
        r = RODA_MODELO.get((v['m'], v['n'])) or RODA.get(v['m'])
        if r:
            f['r'] = [r['r'], r['k'], r['t'], 1 if v['de'] <= r['ate'] else 0]
    # ---- todas as lâmpadas do carro (tabela da Hella) e aros citados nos catálogos de calota
    COL = ['fb', 'fa', 'fn', 'ld', 'pd', 'pl', 'lt', 'pt', 'fr', 're', 'te', 'pc']
    def lampada(x):
        x = re.sub(r'\s+', '', x or '').strip('/-').upper()
        x = {'P21': 'P21W', 'PY21': 'PY21W', 'P21W/5': 'P21/5W', 'P21W/5W': 'P21/5W', '27/7W': 'P27/7W'}.get(x, x)
        return x if re.fullmatch(r'[A-Z0-9/]{2,14}', x) and x not in ('LED/', 'W5') and not re.fullmatch(r'\d{1,3}', x) or x == '921' else ''
    linhas = defaultdict(list)
    for r in tab('lampadas_hella'):
        l = [lampada(r['l'].get(k)) for k in COL]
        if sum(map(bool, l)) < 3: continue
        for i, de, ate, d in r['c']: linhas[i].append((d, de, ate, l))
    for i, L in linhas.items():
        L.sort(key=lambda x: (x[0], x[1])); melhor = [x for x in L if not x[0]] or L; j = {}
        for d, de, ate, l in melhor:
            k = tuple(l); o = j.get(k); j[k] = [min(de, o[0]), max(ate, o[1]), d] if o else [de, ate, d]
        fic[i]['h'] = [[*q, list(k)] for k, q in sorted(j.items(), key=lambda x: x[1][0])][:5]
    for i, a in tab('aros').items(): fic[int(i)]['j'] = a

    # ---- carros sem nenhuma medida de manual: tabelas de oficina, lançadas à mão (fonte 4)
    sys.path.insert(0, str(AQUI / 'tabelas'))
    import antigos
    anos = {v['id']: (v['de'], v['ate']) for v in veiculos}
    for i, l in antigos.ler(antigos.OLEO).items():
        if not fic[i]['o']:
            fic[i]['o'] = [[n, *anos[i], x, [], '', 4] + ([o] if o else []) for n, x, o in l]
    for i, l in antigos.ler(antigos.RADIADOR).items():
        if not fic[i]['a']:
            fic[i]['a'] = [[n, float(x.replace(',', '.')), 1] for n, x, _ in l]

    grava('veiculos.json', dict(marcas=marcas, veiculos=[{k: x for k, x in v.items() if k != 'ap'} for v in veiculos]))
    grava('pecas.json', dict(zonas=zonas, pecas=[{k: x for k, x in p.items() if k != 're'} for p in pecas]))
    grava('fichas.json', {i: {k: x for k, x in dict(f, c=dict(f['c'])).items() if x} for i, f in fic.items()})

    nv = len(veiculos)
    com = lambda k: sum(1 for v in veiculos if fic[v['id']].get(k))
    print(f'\n{len(marcas)} marcas, {nv} gerações, {len({(v["m"], v["n"]) for v in veiculos})} modelos, {len(pecas)} peças em {len(zonas)} zonas')
    print(f'Gerações com óleo {com("o")}, radiador {com("a")}, lâmpadas {com("l")}, palhetas {com("w")}, códigos originais {com("c")} ({ncod}+{oem_est} vínculos)')
    print(f'Estoque: {len(itens)} itens; {sum(1 for l in itens if l[1])} disponíveis; com peça reconhecida {len(itens) - sum(semp.values())}')
    print('Sem peça:', len(sobra), sobra[:70])
    print('Não encaixou:', perd.most_common(30))


if __name__ == '__main__':
    main()
