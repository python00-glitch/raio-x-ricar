"""Liga as peças de um catálogo de fornecedor aos carros do Raio-X RiCar.

Uso:  python importar_catalogo.py PASTA_DAS_FOTOS SAIDA.json

Lê   catalogos/grampos_2018.json    (fichas tiradas do PDF: código, função, carros, código original, medidas)
     catalogos/grampos_apelidos.txt (nome do carro no catálogo -> modelo cadastrado)
Grava as fichas no mesmo formato de catalogos/montar.py, com o código do catálogo e o fabricante Plastcar.
"""
import json, re, sys, unicodedata
from collections import defaultdict, Counter
from pathlib import Path

AQUI = Path(__file__).parent
APP = AQUI.parent
FIM_CATALOGO = 2018


def sa(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()


def ano(t):
    n = int(re.sub(r'\D', '', t) or 0)
    if n > 1900:
        return n
    return n + (1900 if n > 26 else 2000)


def faixa(t):
    """'96/13' -> (1996, 2013); '17/' -> (2017, 9999); '/13' -> (0, 2013); '98' -> (1998, 1998)"""
    if t is None:
        return 0, 9999
    t = t.strip()
    if not re.search(r'\d', t):
        return 0, 9999
    p = re.split(r'[/-]', t, maxsplit=1)
    if len(p) == 1:
        d = re.findall(r'\d\d', p[0])
        return (ano(p[0]), ano(p[0])) if len(d) < 2 else (ano(d[0]), ano(d[1]))
    a = ano(p[0]) if re.search(r'\d', p[0]) else 0
    b = ano(p[1]) if re.search(r'\d', p[1]) else 9999
    if b != 9999 and b >= FIM_CATALOGO - 1:
        b = 9999            # era o ano corrente do catálogo: a peça seguia em uso
    return a, b


def aplicacoes(txt):
    s = re.sub(r'\s+', '', txt).replace('–', '-')
    sai = []
    for m in re.finditer(r'([^()]+)(?:\(([^)]*)\))?', s):
        nome = m.group(1).strip('-/,.')
        if not nome:
            continue
        ps = [p for p in re.split(r'-(?=[A-ZÀ-Ý0-9])', nome) if p]
        for i, p in enumerate(ps):
            an = m.group(2) if i == len(ps) - 1 else None
            q = re.match(r'^(\D+?)(\d\d/\d\d)$', p)
            if q:
                p, an = q.groups()
            sai.append((sa(p), an))
    return sai


ONDE = [  # peça do app, o que procurar na função do catálogo
    ('grampo-banco', r'banco|manopla|encosto|alavanca de incl|trilho|cinto|descansa|curvao'),
    ('grampo-painel', r'painel(?! (da|de|traseiro|interno guar)[^-]*porta)|console(?! do teto)|porta.?luvas|botao|molduras? do som|caixa de fusivel|quebra-sol'),
    ('grampo-roda', r'parabarro|paralama|caixa de roda|alargador|estribo|molduras? ext'),
    ('grampo-frente', r'parachoque(?! tras)|grade|farol|farois|radiador|grelha frontal|emblema|placa|defletor'),
    ('grampo-motor', r'capo\b|vareta|motor|carter|bateria|filtro|cabo de vela|sist[^ ]* ?(eletrico|de escape)|sistema (eletrico|de)|tubulacao|a/c|refriger|ar cond|manta termica|assoalho|anti.?ruido'),
    ('grampo-teto-ext', r'churrasqueira|grelha do (capo|motor)|calha|friso do teto|teto solar|parabrisa|antena'),
    ('grampo-porta', r'porta(?!.?(malas|luvas|obj))|portas|auto ?falante|maquina de vidro|vidro|fechadura(?! do porta malas)|macaneta|retrovisor|puxador'),
    ('grampo-lateral', r'fris[oa]|spoiler lat|soleira|guarnicoes (lat|ext)|laterais|churrasq^|adventure'),
    ('grampo-tras', r'porta.?malas|lanterna|parachoque tras|bagag|vigia|cacamba|capota|tampa|placa|painel traseiro|vidro traseiro'),
    ('grampo-teto', r'forrac|colunas?|teto|carpete|acabamento int|molduras? int|revestimento|forro int|guarnicoes|soleira|corda|sol\b'),
]


def onde(desc):
    d = sa(desc)
    r = [p for p, rx in ONDE if re.search(rx, d)]
    return r or ['grampo-teto']


CORES = {'C': 'cinza', 'P': 'preto', 'B': 'branco', 'G': 'gelo', 'GR': 'grafite', 'A': 'amarelado', 'V': 'verde', 'VM': 'vermelho', 'CA': 'cinza azulado',
         'CC': 'cinza claro', 'BE': 'bege', 'M': 'marrom', 'AZ': 'azul', 'R': 'rosa', 'L': 'laranja'}
TIRA = r'\b(Plastcar|Edi[cç][aã]o)\b'


def frase(s):
    s = re.sub(TIRA, '', s)
    s = s.replace('Parachoque', 'Para-choque').replace('Parabarro', 'Para-barro').replace('Paralama', 'Para-lama').replace('Auto Falante', 'Alto-falante')
    s = s.replace('Auto-falante', 'Alto-falante').replace('Forraçâo', 'Forração').replace('Ár ', 'ar ').replace('C/ ', 'com ').replace('c/ ', 'com ').replace('S/ ', 'sem ')
    s = re.sub(r'Instrum\.', 'Instrumentos', s); s = re.sub(r'\bInt\.', 'Internas', s); s = re.sub(r'\bExt\.', 'Externas', s)
    s = re.sub(r'Churrasqueira', 'churrasqueira (grade sob o para-brisa)', s, count=1)
    p = [x.strip() for x in re.split(r'\s+-\s+|\s-(?=[A-Z])', s) if x.strip()]
    v, u = set(), []
    for x in p:
        x = x[0] + x[1:].lower() if not u else x.lower()
        if x.lower() not in v:
            v.add(x.lower()); u.append(x)
    t = ', '.join(u)
    for a, b in (('m6', 'M6'), ('m8', 'M8'), ('a/c', 'ar-condicionado'), ('vw', 'VW')):
        t = re.sub(rf'\b{a}\b', b, t)
    return t


def ref(c):
    c = c.replace(' ', '')
    m = re.match(r'^([A-Z]+)(\d+)([A-Z]*)$', c)
    return f'{m[2]}{m[1]}{m[3]}' if m else c


def medidas(t):
    t = re.sub(r'\s+', ' ', t)
    m = re.search(r'Tamanho', t)
    if m:
        v = re.sub(r'\s*Tamanho\s*', ' ', t).strip()
        return {'t': re.sub(r'\s*mm\b', ' mm', v)} if v else {}
    rot = [r for r in re.findall(r'(Pino|Corpo|Cabeça):', t)]
    val = re.findall(r'(?<![\w])\d+(?:[.,]\d+)?(?:\s*[xX]\s*\d+(?:[.,]\d+)?)?', re.sub(r'(Pino|Corpo|Cabeça):', ' ', t))
    k = {'Pino': 'p', 'Corpo': 'c', 'Cabeça': 'h'}
    if rot and len(rot) == len(val):
        return {k[r]: re.sub(r'([.,]\d)0$', r'\1', v.replace('.', ',')).replace(',0', '').upper().replace('X', ' x ') for r, v in zip(rot, val)}
    return {}


def main():
    fotos = Path(sys.argv[1])
    from PIL import Image
    itens = json.loads((AQUI / 'catalogos/grampos_2018.json').read_text(encoding='utf8'))
    vs = json.loads((APP / 'data/veiculos.json').read_text(encoding='utf8'))['veiculos']
    ap, marca = defaultdict(dict), {}
    for l in (AQUI / 'catalogos/grampos_apelidos.txt').read_text(encoding='utf8').splitlines():
        if l.startswith('## '):
            nm, mid = l[3:].rsplit(' ', 1); marca[nm] = mid
        elif l and l[0] != '#':
            a, b = l.split(' = ')
            for x in a.split(','):
                ap[mid][sa(x).rstrip('.')] = b.split(';')
    for l in ('NISSAN nissan', 'JEEP jeep', 'TOYOTA toyota'):
        a, b = l.split(); marca[a] = b
    porn = defaultdict(list)
    for v in vs:
        porn[(v['m'], sa(v['n']).replace(' ', '').replace('-', ''))].append(v)

    def carros(mid, nome, an):
        a, b = faixa(an)
        alvo = ap[mid].get(nome)
        L = []
        if alvo:
            for x in alvo:
                duv = x.endswith('?'); x = x.rstrip('?')
                n, _, g = x.partition(':')
                L += [(v, duv) for v in vs if v['m'] == mid and v['n'] == n and v['g'].startswith(g)]
        else:
            L = [(v, False) for v in porn.get((mid, nome.replace('-', '')), [])]
        if not L:
            return None
        r = []
        for v, d in L:
            de, ate = max(v['de'], a), min(v['ate'], b)
            if de <= ate and v['de'] <= FIM_CATALOGO:
                r.append((v['id'], de, ate, d))
        return r

    fora = Counter(); J = {}
    for it in itens:
        m = it['marca']
        if m == '?':
            m = 'TOYOTA' if it['pg'] == 30 else 'MINI' if it['pg'] == 24 else 'UNIVERSAL'
        uni = m in ('UNIVERSAL',)
        mid = marca.get(m, '*' if uni else None)
        if mid is None:
            fora[m] += 1; continue
        if not it['desc']:
            it['desc'] = {'P284': 'Grampo do Parachoque - Parabarro - Manta do Capô', 'PF04': 'Parafuso de Diversas Aplicações', 'PF05': 'Parafuso de Diversas Aplicações',
                          'PF06': 'Parafuso de Diversas Aplicações'}.get(it['cod'], 'Grampo')
        k = (mid, it['cod'])
        e = J.setdefault(k, dict(cod=it['cod'], m=mid, desc=it['desc'], orig=[], kit='', med={}, var=set(), img=it['img'], ap={}))
        if len(it['desc']) > len(e['desc']):
            e['desc'] = it['desc']
        adapt = 'Adapt' in it['orig']
        for o in re.split(r'\s*/\s*|\s{2,}|(?<=\d) (?=\d{5,})', re.sub(r'\(Adapt\)', '', it['orig'])):
            o = o.strip(' -')
            if len(o) >= 5 and re.search(r'\d{3}', o) and o not in e['orig']:
                e['orig'].append(o)
        e['adapt'] = e.get('adapt') or adapt
        if re.search(r'\+', it['kit']):
            e['kit'] = it['kit']
        elif not e['med']:
            e['med'] = medidas(it['med'])
        e['var'] |= {v.split()[0] for v in it['var']}
        if uni:
            continue
        for nome, an in aplicacoes(it['apl']):
            r = carros(mid, nome, an)
            if r is None:
                fora[f'{mid}:{nome}'] += 1; continue
            for vid, de, ate, d in r:
                x = e['ap'].get(vid)
                e['ap'][vid] = (min(de, x[0]), max(ate, x[1]), d and x[2]) if x else (de, ate, d)

    L = [e for e in J.values() if e['ap'] or e['m'] == '*']
    sai = []
    for e in L:
        cor = []
        for v in sorted(e['var']):
            m = re.match(r'^[A-Z]+\d+([A-Za-z]+)', v)
            c = m and CORES.get(m[1].upper())
            if c and c not in cor: cor.append(c)
        q = onde(e['desc']); ex = []
        for k, r in (('p', 'Pino'), ('c', 'Corpo'), ('h', 'Cabeça'), ('t', 'Tamanho')):
            if e['med'].get(k): ex.append([r, e['med'][k] + ('' if 'mm' in e['med'][k] else ' mm')])
        if cor: ex.append(['Cores', ', '.join(cor)])
        if e['kit']: ex.append(['Kit com', ', '.join(re.findall(r'[A-Z]+\s?\d+[A-Z]*', e['kit']))])
        if e.get('adapt') and e['orig']: ex.append(['Observação', 'adaptação do original'])
        sai.append(dict(k='pl', f='Plastcar', n=frase(e['desc']), t='', x='', v=[[e['cod'].replace(' ', ''), '']], o=e['orig'], e=ex, p=q[0], pp=q[1:], c=[[v, *x[:2], int(bool(x[2]))] for v, x in e['ap'].items()],
                        m=[] if e['m'] == '*' else [e['m']], u=e['m'] == '*', h=False, im=[0, f"{e['img']}.png", 'arq']))
    Path(sys.argv[2]).write_text(json.dumps(sai, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(len(sai), 'grampos;', sum(len(i['c']) for i in sai), 'ligações;', len({c[0] for i in sai for c in i['c']}), 'carros')
    print('por local', Counter(i['p'] for i in sai))
    print('sem ligação:', '; '.join(f'{k}={v}' for k, v in fora.most_common(140)))


if __name__ == '__main__':
    main()
