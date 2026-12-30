"""Lê o texto de aplicação de um catálogo ("GOL / PARATI G3 00/05 - PALIO 04 > 07") e devolve os carros do app.

liga(texto, marca='', nome='') -> dict(c=[[id, de, até, dúvida]…], m=[montadoras citadas sem modelo], u=universal, p=linha pesada)
"""
import re, json, os, unicodedata
from collections import defaultdict
AQUI = os.path.dirname(os.path.abspath(__file__))
HOJE = 2026


def sa(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').upper()


def ler_carros():
    V = json.load(open(os.path.join(AQUI, '../../data/veiculos.json'), encoding='utf8'))['veiculos']
    por = defaultdict(list)
    for v in V: por[v['m'], v['n']].append(v)
    M = {}
    for l in open(os.path.join(AQUI, 'marcas.txt'), encoding='utf8'):
        if l.strip() and l[0] != '#':
            m, ns = l.strip().split(': ')
            for n in ns.split(','): M[n] = m
    A = {}                                      # nome -> [(marca, [geração…], ctx, ano mínimo do texto)]
    def poe(nome, m, vs, ctx=False, tipo=False, desde=0):
        A.setdefault(nome, []).append(dict(m=m, v=vs, ctx=ctx, tipo=tipo, desde=desde, esp=False))
    def acha(m, alvo):
        n, _, g = alvo.partition(':'); vs = por.get((m, n))
        if not vs: raise SystemExit(f'apelidos.txt: não existe {m} {n!r}')
        r = [v for v in vs if (v['g'] + '|').startswith(g)]
        if not r: raise SystemExit(f'apelidos.txt: não existe geração {m} {alvo!r}')
        return r
    for l in open(os.path.join(AQUI, 'apelidos.txt'), encoding='utf8'):
        if not l.strip() or l[0] == '#': continue
        m, resto = l.strip().split(': ', 1); ns, alvo = resto.rsplit(' = ', 1) if not resto.endswith(' = =') else (resto[:-4], '=')
        ns = [n for n in ns.split(',')]
        for i, n in enumerate(ns):
            ctx = n.endswith('*'); tipo = n.endswith('#'); n = n.rstrip('*#'); n, _, desde = n.partition('+') if re.search(r'\+\d', n) else (n, '', 0)
            if alvo == '=': vs = acha(m, n) if (m, n) in por else acha(m, next(k[1] for k in por if k[0] == m and sa(k[1]) == n))
            elif '|' in alvo and alvo[-1] != '|': vs = acha(m, alvo.split('|')[i])
            else:
                vs = []
                for a in alvo.split(';'): vs += acha(m, a)
            poe(n, m, vs, ctx, tipo, int(desde or 0))
            if ':' in alvo: A[n][-1]['esp'] = True
    for (m, n), vs in por.items():              # o próprio nome cadastrado
        k = re.sub(r'[-]', ' ', sa(n))
        if k not in A and not re.search(r',| E ', k) and not (re.fullmatch(r'[\d ]+', k)): poe(k, m, vs)
    return V, M, A


V, M, A = ler_carros()
def flex(n):
    n = re.sub(r'(?<![A-Z0-9])([A-Z]{1,3})(\d)', lambda m: m[1] + ('\x01' if len(m[1]) == 1 else '\x02') + m[2], n)       # S10 = S-10, HB20 = HB 20, C3 = C-3
    return re.escape(n).replace(r'\ ', r'[ \-./]{0,2}').replace('\x01', '-?').replace('\x02', '[ \\-]?')
RX_CARRO = re.compile(r'(?<![A-Z0-9])(?:' + '|'.join(f'(?P<c{i}>{flex(n)})' for i, n in enumerate(sorted(A, key=len, reverse=True))) + r')(?![A-Z0-9+])')
NOMES = sorted(A, key=len, reverse=True)
RX_MARCA = re.compile(r'(?<![A-Z0-9])(' + '|'.join(flex(n) for n in sorted(M, key=len, reverse=True)) + r')(?![A-Z0-9])')
A_ = r'(?:19[7-9]\d|20[0-2]\d|[7-9]\d|[0-2]\d)'
FIM = r'(?![\dVWA%]|[.,]\d| ?(?:MM|CM|V\b|W\b|AMP|A\b|P\b|PINOS|FIOS|VIAS|DENTES|LED|L\b|LITROS|ML|KM|POL|"|”|X ))'
INI = r'(?<![\d.,A-Z])'
RX_ANO = [
    ('ab', re.compile(INI + rf'(?:DE )?({A_}) ?(?:/|-|>|A|ATE|À) ?(?:\d\d/)?({A_}){FIM}(?!/\d)')),
    ('ab', re.compile(INI + rf'> ?({A_}) ?ATE ?({A_}){FIM}')),
    ('a.', re.compile(INI + rf'(?:(?:APOS|A PARTIR DE|A PARTIR|DESDE|DEPOIS DE|EM DIANTE) ?/?({A_}){FIM}|(?<!/)({A_})(?:/ ?\.+|/(?=[ ,;)\]]|$)| ?-?>(?! ?\d)|/ATUAL| EM DIANTE| ?ACIMA| ?DIANTE))')),
    ('.b', re.compile(INI + rf'(?:(?:\.+ ?/ ?|/ ?|ATE ?/?|-?> ?|ANTES DE )({A_}){FIM})')),
    ('a', re.compile(INI + rf'(?<!/)(19[7-9]\d|20[0-2]\d){FIM}(?!/)')),
    ('a', re.compile(INI + rf'(?<!/)([7-9]\d|[0-2]\d)(?= ?(?:[/,;)]|- |$| [A-Z]{{3}})){FIM}(?!/\d)')),
    ('t', re.compile(r'\b(TODOS?|TODAS?|TDS|TDOS)\b(?: OS MODELOS| OS ANOS| MODELOS)?')),
]
RX_GER = re.compile(r'(?<![A-Z0-9])(?:G ?([1-8])(?![\d.])|G ?(VIII|VII|VI|IV|V|III|II|I)(?![A-Z])|(BOLINHA|BOLA)|(QUADRAD[OA])|(?:GERACAO ?|(\d)[AªO°]? ?GERACAO))')
ROM = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8}
PESADO = r'CAMINHAO|CAMINHOES|ONIBUS|TRATOR|CARRETA|SCANIA|CONSTELLATION|CONSTELATION|MARCOPOLO|AGRALE|CARGO\b|VOLARE|MASSEY|VALMET|VALTRA|NEW HOLLAND|JOHN DEERE|KOMATSU|CATERPIL|ATEGO|AXOR|ACTROS|ACCELO|\b(?:FH|FM|NH|VM) ?\d|\b(?:1113|1313|1518|1620|1938|710|608|708)\b|MICRO.?ONIBUS|COMIL|BUSSCAR|NEOBUS|EMPILHADEIRA|LINHA PESADA|MWM|COLHEITADEIRA'
FORMA = r'FAROL|LANTERN|PARA.?CHOQUE|GRADE|CAPO\b|PARALAMA|PARA.?LAMA|RETROVISOR|LENTE|PISCA|MOLDURA|FRISO|TAPETE|SOLEIRA|CALOTA|CAPA DE ESTEPE|ESTRIBO|PAINEL|PARA.?BARRO|DEFLETOR|SPOILER|AEROFOLIO|CALHA|REFLETOR|EMBLEMA|ALMA|TELA|DIFUSOR|MACANETA|MAQUINA|VIDRO|PONTEIRA|CIRCUITO|SOBRE|APLIQUE|BANDEJA|CAPA'


def an(t):
    n = int(t)
    if n >= 1900: return n
    return n + (1900 if n > 30 else 2000)


def faixa(tp, g):
    g = [x for x in g if x]
    if tp == 'ab':
        a, b = an(g[0]), an(g[1])
        return (a, b) if a <= b else None
    if tp == 'a.': return an(g[0]), 9999
    if tp == '.b': return 0, an(g[0])
    if tp == 'a': return an(g[0]), an(g[0])
    return 0, 9999


def liga(texto, marca='', nome='', fim_catalogo=2019):
    s = sa(texto).replace('–', '-').replace('º', '').replace('&', '/').replace('\u00ad', '')
    s = re.sub(r'\bPICK ?-? ?UPS?\b', 'PICK_UP', s); s = re.sub(r'\bCORSA[ /-]*PICK_UP|PICK_UP CORSA', 'CORSA PICK UP', s); s = re.sub(r'\b147 PICK_UP', '147 PICK UP', s)
    s = re.sub(r'\b(MAREA|PALIO|KANGOO|DOBLO|CARGO) CITY\b', r'\1', s); s = re.sub(r'\bKING CAB\b', '', s); s = re.sub(r'\bMERCOSUL\b', '', s)
    uni = bool(re.search(r'\bUNIVERSA(L|IS)\b', s)); pes = bool(re.search(PESADO, s + ' ' + sa(nome)))
    toks = []; usado = [False] * (len(s) + 1)
    def livre(a, b): return not any(usado[a:b])
    def marca_(a, b):
        for i in range(a, b): usado[i] = True
    marcas = [(m.start(), m.end(), M[re.sub(r'[ \-./]+', ' ', m[0]).strip()] if re.sub(r'[ \-./]+', ' ', m[0]).strip() in M else next(M[k] for k in M if re.fullmatch(flex(k), m[0]))) for m in RX_MARCA.finditer(s)]
    mf = sa(marca).strip(); mf = next((M[k] for k in M if mf.startswith(k)), '') if mf else ''
    citadas = {m for *_, m in marcas} | ({mf} if mf else set())
    for m in RX_CARRO.finditer(s):
        n = NOMES[int(m.lastgroup[1:])]
        if n == '2008' and (re.search(r'(?:ATE|\bA|>|\d ?/|\d ?-|APOS|DESDE|\bDE) ?$', s[:m.start()]) or not re.search(r'PEUG|\b(?:20[678]|30[678]|40[678]|3008|408)\b', s) or re.match(r' ?(?:ATE|A \d|/ ?\d|> ?\d)', s[m.end():])): continue      # aqui 2008 é ano
        toks.append([m.start(), m.end(), 'c', n]); marca_(m.start(), m.end())
    for a, b, m in marcas:
        if livre(a, b): toks.append([a, b, 'm', m]); marca_(a, b)
    for tp, rx in RX_ANO:
        for m in rx.finditer(s):
            if livre(m.start(), m.end()) and (f := faixa(tp, m.groups())): toks.append([m.start(), m.end(), 'a', f, tp]); marca_(m.start(), m.end())
    for m in RX_GER.finditer(s):
        if livre(m.start(), m.end()):
            g = m[1] and int(m[1]) or m[2] and ROM[m[2]] or m[3] and 'B' or m[4] and 'Q' or m[5] and int(m[5])
            if g: toks.append([m.start(), m.end(), 'g', g]); marca_(m.start(), m.end())
    toks.sort()
    # resolve nomes que dependem da marca
    grupos, atual, ultima = [], None, ''
    certas = [{o['m'] for o in A[t[3]] if not o['ctx'] and not o['tipo']} for t in toks if t[2] == 'c']; certas = {next(iter(c)) for c in certas if len(c) == 1}
    if len(certas) == 1: citadas |= certas
    for i, t in enumerate(toks):
        if t[2] == 'm': ultima = t[3]; atual = None if not atual or atual['a'] else atual; continue
        if t[2] == 'c':
            ops = A[t[3]]; ant = next((x for x in reversed(toks[:i]) if x[2] == 'c' and x[-1] != 'nao'), None); pro = next((x for x in toks[i + 1:] if x[2] == 'c'), None)
            viz = {o['m'] for x in (ant, pro) if x and min(abs(t[0] - x[1]), abs(x[0] - t[1])) < 5 for o in A[x[3]] if not o['ctx']}
            op = next((o for o in ops if o['m'] == (ultima or mf)), None) or next((o for o in ops if o['m'] in citadas or o['m'] in viz), None) or next((o for o in ops if not o['ctx']), None) or ops[0]
            if op and op['ctx'] and not (op['m'] in citadas or op['m'] in viz):
                # nome curto sozinho ("A3 01/06", "KING 4P 2024/"): só vale no começo do texto e seguido de portas ou ano
                dep = s[t[1]:t[1] + 16]; antes = s[:t[0]].rstrip()
                if not (re.match(r' *(?:/ ?\w+ *)?(?:\d ?P\b|\(?\d ?P|20\d\d|\d\d ?/ ?(?:\d\d|\.|$))', dep) and (not antes or antes[-1] in '/,-•|')): op = None
            if op and op['tipo']:
                dep = s[t[1]:t[1] + 14]; antes = s[max(0, t[0] - 3):t[0]]
                if not (re.match(r' *(/|,|$|\d|TODOS|-)', dep) and (not antes.strip() or re.search(r'[/,\-(] ?$', antes) or ultima == 'fiat')): op = None
            if not op: t.append('nao'); continue
            novo = dict(op=op, n=t[3], g=[], a=[])
            entre = s[atual['fim']:t[0]] if atual else ''
            junto = atual and not atual['a'] and re.fullmatch(r'[\s/,\-+E()]*(?:[\w.]*[\d.]+V?[\w. ]*)?[\s/,\-+E()]*', entre)
            novo['junto'] = bool(junto); novo['fim'] = t[1]; grupos.append(novo); atual = novo; continue
        if not atual: continue
        perto = t[0] - atual['fim'] < 46
        if t[2] == 'g' and perto: atual['g'].append(t[3]); atual['fim'] = t[1]
        elif t[2] == 'a' and perto: atual['a'].append(t[3]); atual['fim'] = t[1]
    # o ano vale também para os nomes ligados por barra antes dele
    for i in range(len(grupos) - 1, 0, -1):
        if grupos[i]['junto'] and grupos[i]['a'] and not grupos[i - 1]['a']: grupos[i - 1]['a'] = grupos[i]['a']; grupos[i - 1]['her'] = True
        if grupos[i]['junto'] and grupos[i]['g'] and not grupos[i - 1]['g'] and not grupos[i - 1]['op']['esp'] and grupos[i]['op']['m'] == 'vw' == grupos[i - 1]['op']['m']: grupos[i - 1]['g'] = grupos[i]['g']
    forma = bool(re.search(FORMA, sa(nome))); r = {}
    for g in grupos:
        vs = g['op']['v']
        if g['op']['desde'] and not any(a >= g['op']['desde'] for a, _ in g['a']):
            vs = [v for v in V if v['m'] == g['op']['m'] and v['n'] == vs[0]['n']]
        if g['g']:
            q = [v for v in vs if any((x == 'B' and 'Bolinha' in v['g']) or (x == 'B' and v['g'] == 'G2' and v['m'] == 'vw') or (x == 'Q' and 'uadrad' in v['g']) or (isinstance(x, int) and re.search(rf'\bG{x}\b', v['g'])) for x in g['g'])]
            if not q and any(isinstance(x, int) and x > 6 for x in g['g']): q = [v for v in vs if v['ate'] >= 2016]
            vs = q or vs
        com = [q for q in g['a'] if q != (0, 9999)]             # "87/94 todos": o "todos" é das versões, não dos anos
        fx = com or [(0, 9999)]; ok = []
        for a, b in fx:
            b2 = 9999 if b >= fim_catalogo else b
            L = [(min(v['ate'], b2) - max(v['de'], a) + 1, v) for v in vs if v['de'] <= b2 and v['ate'] >= a]
            if not L:                                  # ano um pouco fora do cadastro: fica na geração mais próxima
                d, v = min(((max(v['de'] - b2, a - v['ate']), v) for v in vs), key=lambda x: x[0])
                if d <= 3: ok.append((v, v['de'], v['ate'], 1))
                continue
            top = max(x for x, _ in L)
            if a and b2 != 9999 or (a and forma): L = [(x, v) for x, v in L if x > 1 or top <= 1 or v['de'] == v['ate']]
            if a and b == 9999 and forma and len(L) > 1:      # peça de forma, "2009/": é a geração que estava à venda nesse ano
                por = defaultdict(list)
                for x, v in L: por[v['n']].append(v)
                L = [(1, v) for vv in por.values() for v in vv if v['de'] <= a + 1 or v['de'] == min(q['de'] for q in vv)]
                keep = []
                for vv in por.values():
                    c = [v for _, v in L if v in vv]; c.sort(key=lambda v: -v['de']); keep.append(c[0])
                L = [(1, v) for v in keep]
            # "01/..." fica em aberto: a geração que já existia nesse ano é certa, as que vieram depois pedem conferência
            ok += [(v, max(v['de'], a), min(v['ate'], b2), int(bool(a) and b == 9999 and v['de'] > a + 1 and any(w['n'] == v['n'] and w['de'] <= a + 1 for _, w in L))) for _, v in L]
        duv = not g['a'] and not g['g'] and not g['op']['esp'] and len({v['id'] for v, *_ in ok}) > 1
        for v, a, b, inc in ok:
            o = r.get(v['id'])
            r[v['id']] = [v['id'], min(a, o[1]), max(b, o[2]), int((duv or inc) and o[3])] if o else [v['id'], a, b, int(duv or inc)]
    cm = {v['m'] for v in V if v['id'] in r}
    return dict(c=sorted(r.values()), m=sorted(m for m in citadas if m not in cm), u=uni, p=pes)


if __name__ == '__main__':
    import sys
    N = {v['id']: v for v in V}
    for l in sys.stdin:
        l = l.rstrip('\n')
        if not l: continue
        nome, _, t = l.rpartition('::'); q = liga(t, '', nome)
        print(l, '\n    =>', '; '.join(f"{N[i]['n']} {N[i]['g']} {str(a)[2:]}-{str(b)[2:]}{'?' if d else ''}" for i, a, b, d in q['c']) or '-', q['m'] or '', 'UNIV' if q['u'] else '', 'PESADO' if q['p'] else '')
