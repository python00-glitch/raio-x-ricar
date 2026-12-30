"""Um leitor para cada catálogo com texto. Todos devolvem a mesma ficha:

  k  catálogo           f  fabricante             v  [[código, variação], …]  (lado, cor, vias, amperes…)
  n  nome da peça       t  texto da aplicação     m  montadora citada
  o  códigos originais  e  [[rótulo, valor], …]   pg página          im  caixa da foto na página

Uso: python leitores.py PASTA_DOS_CATALOGOS SAIDA [nome do leitor …]
"""
import re, sys, os
from collections import Counter, defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *

LADO = {'LD': 'lado direito', 'LE': 'lado esquerdo', 'LD/LE': 'os dois lados', 'LE/LD': 'os dois lados'}


# ------------------------------------------------------------------ Automotive Imports
def auto(d):
    CW, X0 = 113.4, 14
    for n in range(8, len(d)):
        pg = d[n]; ls = linhas(pg); W = pg.rect.width
        sec = [l for l in ls if l.z > 11 and l.c == '25408f' and l.x < 40]
        rot = [l for l in ls if 8.5 < l.z < 9.6 and l.c == 'ffffff' and 45 < l.y < 800]
        cod = [l for l in ls if 7 < l.z < 8.6 and l.c == '25408f']
        if not sec: continue
        tab = [l for l in cod if re.match(r'^[A-Z]{2}\d{5,}$', l.t) and any(abs(m.y - l.y) < 2 and l.x1 < m.x < l.x + 75 for m in cod)]
        titulo = lambda y: next((s.t for s in reversed(sec) if s.y < y), sec[0].t)
        blocos = defaultdict(list)
        for r in rot:
            c = int(((r.x + r.x1) / 2 - X0) // CW); B = blocos[c]
            if B and r.y - B[-1][-1].y < 13: B[-1].append(r)
            else: B.append([r])
        if tab:
            cards = [(' '.join(x.t for x in b), b[-1].y1, c) for c, B in blocos.items() for b in B]
            fs = fotos(pg)
            for a in tab:
                resto = [m for m in cod if abs(m.y - a.y) < 2 and a.x1 < m.x < a.x + 260 and m is not a]
                t = ' '.join(m.t for m in sorted(resto, key=lambda m: m.x)); lado = re.search(r'\b(LD|LE)\b', t)
                limpo = re.sub(r'\b(LD|LE)\b', '', t).strip()
                im = None
                for tx, y, c in cards:
                    if re.sub(r'\W', '', limpo).startswith(re.sub(r'\W', '', tx)[:14]):
                        q = [f for f in fs if f[1] > y - 6 and f[1] < y + 60 and f[0] > W * .42]
                        im = maior(q); break
                yield dict(n=titulo(a.y), v=[[a.t, LADO[lado[1]] if lado else '']], t=limpo, pg=n + 1, im=im)
            continue
        for c, B in blocos.items():
            for i, b in enumerate(B):
                fim = B[i + 1][0].y if i + 1 < len(B) else 806
                cs = sorted((l for l in cod if int(((l.x + l.x1) / 2 - X0) // CW) == c and b[-1].y < l.y < fim), key=lambda l: l.y)
                v = []
                for l in cs:
                    q = re.match(r'^(?:(LD|LE|PAR|LD/LE)\s+)?([A-Z0-9][A-Z0-9./-]{3,}(?: [A-Z]{1,2})?)$', l.t)
                    if q and re.search(r'\d{3}', q[2]): v.append([q[2], LADO.get(q[1], '')])
                if not v: continue
                x = X0 + c * CW
                yield dict(n=titulo(b[0].y), v=v, t=' '.join(l.t for l in b), pg=n + 1, im=[x + 1, b[-1].y1 + 2, x + CW - 3, cs[0].y - 1])


# ------------------------------------------------------------------ Grid: calotas, frisos, tapetes
CORG = {'PTA': 'prata', 'PBP': 'preto brilho com prata', 'POB': 'preto brilho', 'GFT': 'grafite', 'POF': 'preto fosco', 'GFP': 'grafite com preto brilho', 'PTO': 'preto', 'CZA': 'cinza', 'BCO': 'branco', 'AZL': 'azul', 'VEM': 'vermelho', 'MAR': 'marrom'}


def calotas(d):
    for n in range(3, len(d)):
        pg = d[n]; ls = linhas(pg); fs = fotos(pg, 60)
        cod = [l for l in ls if re.match(r'^\d{3} ?[A-Z]{2}-[A-Z]{3}-E', l.t)]
        tit = next((l.t for l in ls if l.c == 'ffffff' and l.z > 13 and 25 < l.y < 50), '')
        for a in cod:
            cx = (a.x + a.x1) / 2 + (0 if '"' in a.t else 9)
            rot = [l for l in ls if l.c == '000000' and l.z < 10 and 0 < a.y - l.y < 36 and abs((l.x + l.x1) / 2 - cx) < 42 and len(l.t) > 2]
            rot = [l for l in rot if not any(abs(b.x - a.x) < 40 and l.y < b.y < a.y for b in cod)]
            aro = re.search(r'(\d\d)"\s*([PA])?', a.t) or next((m for l in ls if abs(l.y - a.y) < 5 and 0 < l.x - a.x < 85 for m in [re.search(r'(\d\d)"\s*([PA])?', l.t)] if m), None)
            top = min([l.y for l in rot] + [a.y]); f = maior([f for f in fs if abs((f[0] + f[2]) / 2 - cx) < 40 and -30 < top - f[3] < 40])
            c = re.match(r'^(\d{3}) ?([A-Z]{2})-([A-Z]{3})-E', a.t)
            if not rot: continue
            e = [['Cor', CORG.get(c[3], c[3].lower())]]
            if aro:
                e.append(['Aro', aro[1] + '"'])
                if aro[2]: e.append(['Fixação', 'por parafuso' if aro[2] == 'P' else 'por pressão no aro'])
            yield dict(n='CALOTA', v=[[f'{c[1]} {c[2]}-{c[3]}-E', '']], t=' '.join(l.t for l in rot), e=e, x=tit, pg=n + 1, im=f)


def frisos(d):
    rx = re.compile(r'^●?\s*((?:P[A-Z])?\d{4}[A-Z]{0,2}-[A-Z]{3}(?:-I)?)\b\s*(.*)$'); carro = re.compile(r'\d{4}\s*/|\b(19|20)\d\d\b')
    for n in range(3, len(d)):
        pg = d[n]; ls = [l for l in linhas(pg) if 60 < l.y < 806 and l.t != '●']; fs = fotos(pg, 30)
        ls = [l._replace(t=l.t.replace('\ufeff', '')) for l in ls]
        # páginas em lista: "código  carro" na mesma linha, com o desenho no alto do grupo
        par = [(l, re.match(r'^●?\s*((?:\d{4}[A-Z]{2}-[A-Z]{3}-I)|SP\d{4})\s*(.*)$', l.t)) for l in ls]; par = [(l, m) for l, m in par if m]; lista = []
        for l, m in par:
            t = m[2] or ' '.join(q.t for q in sorted(ls, key=lambda q: q.x) if q is not l and abs(q.y - l.y) < 4 and 0 < q.x - l.x < 95)
            if carro.search(t): lista.append((l, m[1], t))
        if len(lista) > 4 and len(lista) > .7 * len(par):
            tit = next((l.t for l in linhas(pg) if l.c == 'ffffff' and l.z > 13 and 25 < l.y < 50), ''); W = pg.rect.width
            for l, c, t in lista:
                sob = [f for f in fs if f[0] - 12 < l.x < f[2] and (f[1] + f[3]) / 2 < l.y + 6 and f[3] - f[1] < 120]; m = max(((f[1] + f[3]) / 2 for f in sob), default=0)
                k = next((q.t for q in ls if q.t.startswith('KIT') and 0 < q.y - l.y < 130 and abs(q.x - l.x) < 60), '')
                yield dict(n='SOLEIRA' if c.startswith('SP') else 'FRISO LATERAL', v=[[c, CORG.get(c.split('-')[1], '') if '-' in c else '']], t=t, e=[['Conjunto', k.capitalize()]] if k else [], x=tit, pg=n + 1,
                           im=[110, 62, 450, 255] if c.startswith('SP') else uniao([f for f in sob if m - (f[1] + f[3]) / 2 < 24]))
            continue
        tit = next((l.t for l in linhas(pg) if l.c == 'ffffff' and l.z > 13 and 25 < l.y < 50), '')
        cod = [(l, rx.match(l.t)) for l in ls if rx.match(l.t)]
        if not cod: continue
        cols = sorted({round(l.x / 40) for l, _ in cod}); W = pg.rect.width
        col = lambda l: min(2, int((l.x + min(l.x1 - l.x, 60) / 2) // (W / 3)))
        for c in range(3):
            C = [l for l in ls if col(l) == c]; rot, v, pend, y0 = [], [], '', 60
            def solta():
                if rot and v:
                    t = re.sub(r'COMPAT[ÍI]VEL[-: ]*', '', ' '.join(r.t for r in rot)).strip()
                    yc = lambda f: (f[1] + f[3]) / 2; y1 = v[-1][2].y; meus = [f for f in fs if (f[0] + f[2]) / 2 // (W / 3) == c]
                    seg = next((q.y - y1 for q, _ in cod if col(q) == c and q.y > y1 + 4), 99)          # próximo código da coluna
                    ac = [f for f in meus if y1 - 2 < yc(f) < y1 + 46] if seg > 30 and not v[0][0].startswith('PB') else []            # cartão: a peça está logo abaixo do código
                    if not ac:                                                                         # lista: a peça está em cima, no começo do grupo
                        sob = [f for f in meus if yc(f) < rot[0].y]; m = max((yc(f) for f in sob), default=0); ac = [f for f in sob if m - yc(f) < 24 and rot[0].y - m < 190]
                    k = next((l.t for l in C if l.t.startswith('KIT') and 0 < l.y - v[-1][2].y < 70), '')
                    e = [['Conjunto', k.capitalize()]] if k else []
                    return dict(n='FRISO LATERAL' if 'SOLEIRA' not in tit else 'SOLEIRA', v=[[a, b] for a, b, _ in v], t=t, e=e, x=tit, pg=n + 1, im=uniao(ac))
            for l in C:
                m = rx.match(l.t)
                if m:
                    cor = m[2] or next((q.t for q in ls if abs(q.y - l.y) < 3 and l.x1 - 4 < q.x < l.x1 + 40 and not rx.match(q.t)), '')
                    cor = re.sub(r'\b[24]P\b', '', cor).strip()
                    v.append((m[1], cor.lower() or CORG.get(m[1].split('-')[1], ''), l))
                elif l.c == '000000' and re.search(r'\d{4}\s*/|\b(19|20)\d\d\b', l.t) and not l.t.startswith('KIT') and len(l.t) > 6:
                    if v:
                        i = solta()
                        if i: yield i
                        rot, v = [], []
                    rot = [l] if not rot or l.y - rot[-1].y > 14 else rot + [l]
            i = solta()
            if i: yield i


def tapetes(d):
    for n in range(3, len(d)):
        pg = d[n]; ls = linhas(pg); fs = fotos(pg, 40)
        for a in ls:
            m = re.search(r'C[óo]digo:\s*(TB\d+)', a.t)
            if not m: continue
            up = [l for l in ls if abs(l.x - a.x) < 14 and 0 < a.y - l.y < 75 and l.z > 8]
            i = next((i for i, l in enumerate(up) if l.t.startswith('Compat')), None)
            if i is None: continue
            mar = up[i - 1].t if i else ''
            pc = next((l.t for l in ls if re.match(r'^\d PEÇAS', l.t) and 0 < l.y - a.y < 110 and l.x < a.x), next((l.t for l in ls if re.search(r'\d PEÇAS', l.t)), ''))
            g = a.z > 13
            f = maior([f for f in fs if (f[2] <= a.x + 30 and a.x - f[0] < 190 and f[1] - 130 < a.y < f[3] + 60) or (g and f[0] > a.x and f[1] > 420)])
            yield dict(n='TAPETE BANDEJA', v=[[m[1], '']], m=mar, t=' '.join(l.t for l in up[i + 1:]), e=[['Conjunto', pc.lower()]] if pc else [], pg=n + 1, im=f)


# ------------------------------------------------------------------ Retrovex: faróis Rtech e lanternas LS
def rtech(d):
    for n in range(2, len(d)):
        pg = d[n]; W = pg.rect.width; ls = linhas(pg); fs = [f for f in fotos(pg, 40) if f[2] - f[0] < 260]
        for lado in (0, 1):
            C = [l for l in ls if (l.x > W / 2) == bool(lado) and 95 < l.y < 800 and l.x < 560]
            nome, apl, v, y0 = [], [], [], 100
            def sai(yf):
                f = maior([f for f in fs if (f[0] + f[2] > W) == bool(lado) and f[3] - f[1] < 260 and -120 < (f[1] + f[3]) / 2 - nome[0].y < 0 and f[1] > 86]) or [round((W / 2) * lado) + 24, nome[0].y - 104, round((W / 2) * (lado + 1)) - 12, nome[0].y - 4]
                return dict(n=' '.join(x.t for x in nome), v=v, t=' '.join(x.t.strip('• ') for x in apl), pg=n + 1, im=f)
            fim = 100
            for l in C:
                m = re.match(r'^(RT[A-Z]\d+)\s*(LD|LE)?', l.t)
                if re.fullmatch(r'(VOLKSWAGEN|VW|FIAT|FORD|CHEVROLET|GM|RENAULT|HYUNDAI|HONDA|TOYOTA|NISSAN|PEUGEOT|CITRO[EË]N|JEEP|KIA|MITSUBISHI|RETROVISORES|MERCEDES.*|IVECO)', l.t.strip()): continue
                if l.c == '231f20' and l.z > 11 and not m:
                    if v:
                        yield sai(l.y); nome, apl, v, y0 = [], [], [], fim + 22
                    nome.append(l)
                elif l.c == 'd2232a' and nome: apl.append(l)
                elif m and nome:
                    s = m[2] or next((q.t for q in C if abs(q.y - l.y) < 4 and q.t in LADO), '')
                    v.append([m[1], LADO.get(s, '')]); fim = l.y1
            if v and nome: yield sai(800)


def ls(d):
    for n in range(3, len(d)):
        pg = d[n]; W = pg.rect.width; T = linhas(pg); fs = fotos(pg, 20)
        cod = [l for l in T if l.c == 'ffffff' and re.match(r'^LS\d+', l.t) and l.z > 10]
        prin = [a for a in cod if min(abs(a.x - 34), abs(a.x - 331)) < 14] or [a for a in cod]
        cel = celulas(prin, W, pg.rect.height - 45, dy=3)
        for a, r in zip(prin, cel):
            r = (r[0], r[1], r[0] + 252, min(r[3], a.y + 112))
            I = [l for l in T if r[0] <= l.x < r[2] and a.y + 4 < l.y < r[3]]
            tip = [l.t for l in I if l.c == 'ed1c24' and l.z < 10]; corpo = [l for l in I if l.c == '231f20']
            org = [l.t for l in corpo if 'ORIG' in l.t.upper()]; txt = [l.t for l in corpo if 'ORIG' not in l.t.upper()]
            outros = [b.t for b in cod if b not in prin and r[0] < b.x < r[2] and abs(b.y - a.y) < 6]
            v = [[c, LADO.get((re.search(r'-(LD|LE)', c) or [0, ''])[1], '')] for c in [a.t] + outros]
            o = [x.strip() for t in org for x in re.split(r'\s-\s(?=\S{6})|/(?=\S{6})', re.sub(r'N[º°o]?\s*ORIG\.?:?', '', t, flags=re.I)) if len(x.strip()) > 4]
            f = [f for f in fs if dentro(f, r)]
            yield dict(n=' '.join(tip) or 'LANTERNA', v=v, t=' '.join(txt), o=o, pg=n + 1, im=[a.x + 88, a.y + 3, a.x + 211, a.y + 100])


# ------------------------------------------------------------------ Tarponn
def tarponn(d):
    for n in range(8, len(d)):
        pg = d[n]; T = linhas(pg); fs = [f for f in fotos(pg, 14)]
        sec = ' '.join(l.t for l in T if l.z > 17 and l.y < 140)
        cab = None; tit = ''
        for l in sorted(T, key=lambda l: (round(l.y / 3), l.x)):
            if 12.5 < l.z < 16 and l.x < 220 and l.y > 140: tit = l.t if not tit or l.y - ty > 16 else tit + ' ' + l.t; ty = l.y
            if re.match(r'^COD\.?$', l.t): cab = [q for q in T if abs(q.y - l.y) < 4 and q.x >= l.x - 2]
            m = re.match(r'^(TP-[\dA-Z-]+)$', l.t)
            if m and cab:
                cel = [q for q in T if abs(q.y - l.y) < 5 and q.x > l.x1 - 2 and q.z < 10]
                e = []
                for q in cel:
                    c = min(cab, key=lambda c: abs((c.x + c.x1) / 2 - (q.x + q.x1) / 2))
                    if c.t.strip('. ') in ('COD', 'Embalagem') or q.t in ('-', '–'): continue
                    r = re.sub(r'\s*\(.*?\)', '', c.t).strip()
                    r = 'Temperatura de cor' if re.match(r'^\d{4,5} ?K', q.t) else 'Potência' if re.match(r'^[\d.,/]+ ?W', q.t) else 'Voltagem' if re.match(r'^[\d~/ -]+ ?V', q.t, re.I) else 'Encaixe' if re.match(r'^(H\d|HB\d|9\d{3}|D\d[SR]|T\d+\b|BA\d)', q.t) else r
                    e.append([r, q.t])
                f = [f for f in fs if f[2] < l.x + 12 and f[1] - 22 < l.y < f[3] + 22] or [f for f in fs if f[0] > l.x and f[1] - 14 < l.y < f[3] + 14 and f[2] - f[0] < 150]
                f = min(f, key=lambda f: abs((f[1] + f[3]) / 2 - l.y)) if f else None
                yield dict(n=tit or sec, v=[[m[1], '']], t='', e=e, x=sec, u=1, pg=n + 1, im=list(f) if f else None)


# ------------------------------------------------------------------ Marçon
def marcon(d):
    for n in range(2, len(d)):
        pg = d[n]; W = pg.rect.width; T = linhas(pg); fs = fotos(pg, 24)
        tit = ' '.join(l.t for l in T if l.y < 100 and l.z > 13)
        if re.search('laterais', tit, re.I):
            for a in T:
                m = re.match(r'^COD\s*(FR\s*-\s*\d+)', a.t)
                if m:
                    t = [l.t for l in T if l.x < 190 and l.z > 11 and -3 < l.y - a.y < 60]
                    yield dict(n='FRISO CROMADO', v=[[m[1].replace(' ', ''), 'cromado']], t=' '.join(t), pg=n + 1, im=[155, a.y - 3, 560, a.y + 84])
        elif re.search('estepe', tit, re.I):
            for a in T:
                m = re.search(r'Cod:?\s*([A-Z]+-\d+[A-Z]?)', a.t)
                if not m: continue
                cx = a.x - 75
                corl = sorted((l for l in T if abs(l.x - a.x) < 6 and 4 < l.y - a.y < 26), key=lambda l: l.y)
                cor = re.sub(r'^Cor\s*:?\s*', '', ' '.join(l.t for l in corl)).strip()
                t = [l for l in T if a.x - 6 < l.x < a.x + 60 and 40 < a.y - l.y < 110]
                yield dict(n='CAPA DE ESTEPE', v=[[m[1], cor.lower()]], t=' '.join(l.t for l in t), x=tit, pg=n + 1, im=maior([f for f in fs if f[0] < a.x and f[2] > cx and 0 < a.y - f[1] < 120]))
        else:
            H = [l for l in T if l.z > 17 and l.y > 100]
            for a in T:
                m = re.search(r'(SL-\d+[A-Z]*)', a.t)
                if not m: continue
                h = [l for l in H if l.y < a.y and (l.x > W / 2 - 20) == (a.x > W / 2 - 20)]
                if not h: continue
                h = max(h, key=lambda l: l.y); c = m[1]; par = [l for l in H if 0 < h.y - l.y < 27 and abs(l.x - h.x) < 60]
                k = re.sub(r'B$', '', c)
                yield dict(n='SOLEIRA DE AÇO INOX ' + ('RETA' if k.endswith('R') else 'CURVADA'), v=[[c, 'blister' if c.endswith('B') else 'caixa']], t=' '.join(l.t for l in par + [h]), pg=n + 1,
                           im=maior([f for f in fs if f[0] - 12 < a.x < f[2] and h.y - 10 < f[1] < a.y]))


# ------------------------------------------------------------------ Furacão (distribuidor: cada código tem o fabricante no começo)
def marcas_furacao():
    r = []
    for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'furacao_marcas.txt'), encoding='utf8'):
        if l[0] in '#\n': continue
        pgs, pre, nome = l.rstrip('\n').split('|'); a, _, b = pgs.partition('-')
        r.append((int(a), int(b or a), [x for x in pre.split(',') if x], nome))
    def acha(pg, cod):
        ini = re.match(r'^[A-Z]*', cod)[0] or '#'
        c = [m for m in r if m[0] <= pg <= m[1]]
        return next((m[3] for m in c if any(ini.startswith(x) for x in m[2])), next((m[3] for m in c if not m[2]), ''))
    return acha


def furacao(d):
    ult = ''; marca = marcas_furacao()
    for n in range(24, len(d)):
        pg = d[n]; W = pg.rect.width; T = [l for l in linhas(pg) if 70 < l.y < 876]; fs = fotos(pg, 14)
        anc = [l for l in T if l.z > 12 and re.match(r'^[A-Z0-9][A-Z0-9 ./-]{2,}$', l.t) and re.search(r'\d', l.t)]
        cab = [l for l in T if 7.4 < l.z < 12.5 and l.c == '414042']
        # tabelas (palhetas, velas, filtros, cabos, correias)
        tab = [l for l in T if 6.6 < l.z < 8.6 and l.c == '000000' and re.match(r'^[A-Z]{0,7}\d[\dA-Z/.-]{2,}$|^[A-Z]{2,}[\d]+[A-Z\d-]*$', l.t) and any(abs(q.y - l.y) < 9 and l.x1 < q.x < l.x + 100 and 5 < q.z < 7.6 for q in T)]
        tab = [l for l in tab if sum(abs(q.x - l.x) < 3 for q in tab) > 2]
        if tab:
            bs = bordas(pg); fs_ = [f for f in fs if f[2] - f[0] > 40 and f[3] - f[1] > 24]
            for l in tab:
                fx = faixa(l, bs, 60) or (l.y - 1, l.y + 8); dirx = min([q.x for q in tab if q.x > l.x + 60 and abs(q.y - l.y) < 40], default=l.x + 285)
                I = sorted((q for q in T if l.x1 - 2 < q.x < dirx - 3 and fx[0] - 1.5 < (q.y + q.y1) / 2 < fx[1] + 1.5 and q is not l and q not in cab), key=lambda q: (round(q.y / 3), q.x))
                h = [c for c in cab if c.y < l.y and abs((c.x + c.x1) / 2 - (l.x + min(dirx, l.x + 285)) / 2) < 70]; h = max(h, key=lambda c: c.y).t if h else ult
                med = [q.t for q in I if re.match(r'^[\d,./]+ ?[”"]$', q.t)]
                f = [f for f in fs_ if f[0] < l.x + 290 and f[2] > l.x and abs((f[1] + f[3]) / 2 - l.y) < 300]
                yield dict(n=h, fb=marca(n - 1, l.t), v=[[l.t, '']], t=' '.join(q.t for q in I if q.t not in med), e=[['Tamanho', med[0]]] if med else [], pg=n + 1, im=list(min(f, key=lambda f: abs((f[1] + f[3]) / 2 - l.y))) if f else None, gen=1)
        if not anc: continue
        # códigos empilhados na mesma célula (direito em cima, esquerdo embaixo)
        dono = {}
        for a in anc:
            c = next((b for b in anc if abs(b.x - a.x) < 3 and 6 < a.y - b.y < 17), None)
            if c: dono[a] = dono.get(c, c)
        par = defaultdict(list)
        for a in anc: par[dono.get(a, a)].append(a)
        anc = list(par)
        cel = celulas(anc, W, 880, dy=2, dx=2)
        xs = sorted({round(a.x) for a in anc}); lin = defaultdict(list)
        for a, r in zip(anc, cel): lin[round(a.y / 4)].append((a, r))
        for y, C in lin.items():
            C.sort(key=lambda c: c[0].x); ya = C[0][0].y
            hs = sorted((h for h in cab if 2 < ya - h.y < 24), key=lambda h: (h.x + h.x1) / 2)
            passo = min([b[0].x - a[0].x for a, b in zip(C, C[1:])], default=W / 4)
            cent = [a.x - 4 + passo / 2 for a, _ in C]; nm = {}
            for h in hs:                              # título de uma célula só
                i = min(range(len(C)), key=lambda i: abs(cent[i] - (h.x + h.x1) / 2))
                if abs(cent[i] - (h.x + h.x1) / 2) < passo * .16: nm[i] = h.t
            for h in hs:                              # título que cobre várias células: o centro dele é o centro do grupo
                hc = (h.x + h.x1) / 2
                for t in range(len(C), 1, -1):
                    ok = False
                    for i in range(len(C) - t + 1):
                        if abs((cent[i] + cent[i + t - 1]) / 2 - hc) < passo * .1 and all(j not in nm or nm[j] == h.t for j in range(i, i + t)):
                            for j in range(i, i + t): nm[j] = h.t
                            ok = True; break
                    if ok: break
            for i, (a, r) in enumerate(C):
                ult = nm.get(i) or ult
                I = [l for l in T if r[0] <= l.x and (l.x + l.x1) / 2 < r[2] + 2 and a.y - 2 < l.y < min(r[3], a.y + 108) and l is not a and l.z < 9 and l.c != '414042']
                f = [f for f in fs if dentro(f, (r[0], a.y, r[2], a.y + 100))]
                lat = [l for l in I if l.t in LADO]; I = [l for l in I if l not in tab]; apl = [l for l in I if l.y > a.y + 78 and l not in lat]; esp = [l for l in I if l.y <= a.y + 78 and l not in lat]
                med = next((q.t for q in T if abs(q.y - a.y) < 5 and a.x1 < q.x < a.x1 + 60 and re.match(r'^\d\d[”"]$', q.t)), '')
                v = [[b.t, next((LADO[l.t] for l in lat if abs(l.y - b.y) < 7), '')] for b in par[a]]
                if med: esp = []
                yield dict(n=ult, fb=marca(n - 1, a.t), v=v, t=' '.join(l.t for l in apl), e=[['Tamanho', med]] if med else [['Tipo', ' '.join(l.t for l in esp)]] if esp else [], pg=n + 1, im=maior(f))


# ------------------------------------------------------------------ Ipebral
def ipebral(d):
    rx = re.compile(r'^(\d{7}(?:[A-Z]{1,3})?)\b')
    for n in range(10, len(d)):
        pg = d[n]; W = pg.rect.width; T = [l for l in linhas(pg, False) if 15 < l.y < 814]; fs = fotos(pg, 12)
        tit = ' '.join(l.t for l in T if l.z > 11.5 and l.y < 45 and l.c in ('fdfdfe', 'ffffff', 'fcfcfd'))
        subs = [l for l in T if l.z > 11.5 and l.y >= 45]
        cod = [l for l in T if rx.match(l.t) and l.z < 9 and len(l.t) < 14]
        claros = [l for l in cod if l.c in ('ffffff', 'fdfdfe', 'fcfcfd')]; escuros = [l for l in cod if l not in claros]
        sub = lambda l: next((s.t for s in sorted(subs, key=lambda s: -s.y) if s.y < l.y and s.x - 120 < l.x < s.x1 + 260), '')
        foto = {}; bs = bordas(pg) if escuros else []
        colt = [l for l in escuros if l.x < 34 or sum(abs(q.x - l.x) < 4 for q in escuros) > 5 and any(abs(q.y - l.y) < 2 and l.x1 < q.x < l.x1 + 60 and q not in escuros for q in T)]
        for l in escuros:
            if l not in colt:
                f = [f for f in fs if abs((f[0] + f[2]) / 2 - (l.x + l.x1) / 2) < 22 and -4 < l.y - f[3] < 14]
                if f: foto[rx.match(l.t)[1]] = maior(f)
        if claros:
            for a, r in zip(claros, celulas(claros, W, 814, dy=4, dx=3)):
                I = [l for l in T if r[0] <= l.x < r[2] and a.y - 3 < l.y < min(r[3], a.y + 150) and l is not a and l.z < 9 and l not in subs]
                og = [l.t for l in I if l.y < a.y + 12 and l.c in ('ffffff', 'fdfdfe')]; tx = [l for l in I if l.t not in og and l.c not in ('ffffff', 'fdfdfe')]
                fim = min([r[3], a.y + 150] + [s.y for s in subs if s.y > a.y + 10])
                f = [f for f in fs if dentro(f, (r[0], a.y, r[2], fim), .8)]
                yield dict(n=tit, s=sub(a), v=[[rx.match(a.t)[1], '']], t=' '.join(l.t for l in sorted(tx, key=lambda l: (round(l.y / 3), l.x)) if '/' in l.t or not re.match(r'^[\d./ -]{4,}$', l.t)), o=[x for t in og for x in re.split(r'\s*/\s*|\s\|\s', t) if len(x) > 4],
                           e=[['Referência', l.t] for l in tx if '/' not in l.t and re.match(r'^[\d./ -]{4,}$', l.t)][:2], pg=n + 1, im=uniao(f) if len(f) < 4 else maior(f))
        for a in colt:
            prox = [b.y for b in colt if abs(b.x - a.x) < 6 and b.y > a.y + 3]; yb = min(prox) - 2 if prox else a.y + 24; ya = a.y - 4
            fx = faixa(a, bs)
            if fx: ya, yb = fx[0] - 1, fx[1] + 1
            dirx = min([b.x for b in colt if b.x > a.x + 40 and abs(b.y - a.y) < 4], default=W)
            sx = min([s.y for s in subs if s.y > a.y], default=999)
            I = [l for l in T if a.x1 - 1 < l.x < dirx - 3 and ya < (l.y + l.y1) / 2 < min(yb, sx - 4, a.y + 80) and l.z < 9 and l.c not in ('ffffff', 'fdfdfe', 'fcfcfd') and l not in escuros]
            c = rx.match(a.t)[1]
            f = foto.get(c) or maior([f for f in fs if f[0] > a.x and f[2] < dirx and f[1] - 4 < a.y + 4 < f[3] + 4 and f[2] - f[0] < 160])
            I = sorted(I, key=lambda l: (round(l.y / 4), l.x))
            tx = ' '.join(l.t for l in I if l.t != '-'); s_ = sub(a); e = []
            if re.search('ÍNDICE|CÓDIGO', s_ + tit): continue
            if not re.search(r'[A-Za-zÀ-ú]{3}', tx):
                if not tx: continue
                num = tx.split()
                e = [['Diâmetro interno', num[0] + ' mm'], ['Espessura', num[2] + ' mm']] if 'ORING' in tit and len(num) > 2 else [['Medida', tx]]; tx = ''
            yield dict(n=tit, s=s_, v=[[c, '']], t=tx, e=e, tb=1, pg=n + 1, im=f)


# ------------------------------------------------------------------ Rainha das Sete
MONT = r'^(AUDI|CITRO[ËE]N|CHERY|FIAT|FORD|GM|HONDA|HYUNDAI|JAC|JEEP|KIA|LIFAN|MB|MERCEDES|MITSUBISHI|NISSAN|PEUGEOT|RENAULT|TOYOTA|VOLKS\w*|VW|SUZUKI|SEAT|DAEWOO|BMW|CHRYSLER|DODGE|IVECO|VOLVO|SCANIA|AGRALE|MAN|LAND ROVER|CASE|NEW HOLLAND|ASIA|SUBARU|TROLLER|MINI|IMPORTADOS|MASSEY|JOHN DEERE|VALTRA)\b'


def chicotes(d):
    for n in range(9, len(d)):
        pg = d[n]; W = pg.rect.width; T = [l for l in linhas(pg) if 40 < l.y < 780]; fs = fotos(pg, 18)
        tit = ' '.join(l.t for l in T if l.z > 12 and l.y < 60)
        anc = [l for l in T if re.match(r'^ETE ?(G )?\d', l.t) and l.z > 8.5 and l.y > 62]
        if not anc: continue
        if anc[0].c == 'ffffff':                      # cartões
            for a, r in zip(anc, celulas(anc, W, 780, dy=3)):
                esq = max([b.x1 for b in anc if abs(b.y - a.y) < 5 and b.x < a.x - 40], default=0)
                dirx = [b.x for b in anc if abs(b.y - a.y) < 5 and b.x > a.x + 40]
                larg = min([b.x - c.x for b in anc for c in anc if abs(b.y - c.y) < 5 and b.x - c.x > 40], default=W - 90)
                x1 = min(W, a.x + larg * .62); x0 = a.x - larg * .42
                I = [l for l in T if x0 + larg * .3 < l.x and x0 < l.x < x1 - 4 and a.y + 4 < l.y < r[3] and l is not a and l.t[:4] != 'EMB.']
                vias = [l.t for l in I if re.match(r'^\d+ VIAS$', l.t) and l.y < a.y + 22]
                og = [re.sub(r'^ORIG\.?:?\s*', '', l.t) for l in I if l.t.startswith('ORIG')]
                cat = [l.t for l in I if l.c == 'cc1f26']; mont = [l.t for l in I if l.c == '233b80']
                vv = [(l, re.match(r'^(ETE [\d./]+)', l.t)) for l in I if re.match(r'^ETE [\d.]+/\d+$', l.t) and l.z < 7]
                tx = [l for l in I if l.c in ('231f20', '233b80') and not l.t.startswith(('APLICA', 'KIT ETE')) and l.t not in vias and not any(l is q for q, _ in vv) and not (vv and re.match(r'^\d+ VIAS$', l.t))]
                v = [[m[1], next((q.t.lower() for q in I if abs(q.y - l.y) < 3 and q.x > l.x1 - 2), '')] for l, m in vv] or [[a.t, '']]
                f = [f for f in fs if dentro(f, (x0 - 4, a.y, a.x + larg * .2, r[3])) and f[3] - f[1] > 22]
                yield dict(n=' '.join(cat) or tit, s=tit, v=v, t=' '.join(l.t for l in tx), o=[x for t in og for x in re.split(r'\s*/\s*|\s-\s', t) if len(x) > 4], e=[['Vias', vias[0].lower()]] if vias else [], pg=n + 1, im=maior(f))
        else:                                         # tabelas: bico injetor (código à esquerda) e porta-escovas (código no meio)
            for a, r in zip(anc, celulas(anc, W, 780, dy=6)):
                meio = a.x > 200 and not any(abs(b.y - a.y) < 6 and b.x < a.x - 40 for b in anc)
                x1 = r[2] if r[2] < W else W
                yb = min([b.y for b in anc if b.y > a.y + 10 and abs(b.x - a.x) < 40], default=784) - (24 if meio else 6)
                I = [l for l in T if (a.x1 if not meio else 0) - 2 < l.x < x1 and a.y - 3 < l.y < yb and l is not a and l.c != 'ffffff' and not l.t.startswith(('EMB', '1 UN'))]
                if meio:
                    dirt = [l for l in I if l.x > a.x1]; fora = [l for l in I if l.x <= a.x1 and l.y > a.y + 60 and len(l.t) > 25]
                    modo, org, mot, apl = '', [], [], []
                    for l in dirt + fora:
                        if l.t in ('ORIGINAL', 'MOTOR'): modo = l.t; continue
                        if l.t.startswith(('TIPO', 'APLICA')): continue
                        if l.c == '233b80' or re.search(r'[A-Z]{3,}', l.t) and modo != 'ORIGINAL': modo = 'APL'
                        (org if modo == 'ORIGINAL' else mot if modo == 'MOTOR' else apl).append(l.t)
                    f = [f for f in fs if f[2] < a.x + 30 and a.y - 25 < (f[1] + f[3]) / 2 < yb]
                    yield dict(n=tit, v=[[a.t, '']], t=' '.join(apl), o=[x.strip() for x in re.split(r'[,/]\s', ' '.join(org)) if len(x.strip()) > 4][:12], e=[], pg=n + 1, im=maior(f))
                else:
                    xs = [l.x for l in T if l.c == 'ffffff' and abs(l.y - a.y) < 6 and l.t.startswith('ESPEC') and l.x > a.x]
                    xe = min(xs, default=x1)
                    ap = [l for l in I if l.x < xe - 5]; es = [l.t for l in I if l.x >= xe - 5]
                    linha = defaultdict(list)
                    for l in ap: linha[round(l.y / 3)].append(l)
                    t = ' '.join(' '.join(q.t for q in sorted(L_, key=lambda q: q.x)) for _, L_ in sorted(linha.items()))
                    f = [f for f in fs if f[2] < a.x1 + 40 and f[0] > a.x - 40 and a.y - 6 < (f[1] + f[3]) / 2 < yb]
                    og = [x for x in es if re.search(r'\d{5}', x)]
                    yield dict(n=tit, v=[[a.t, '']], t=t, o=og[:6], e=[], pg=n + 1, im=maior(f))


def rainha_caixas(d, nome, ini=2):
    """Bico injetor, pré-filtro e fusíveis: caixas com o código em vermelho na borda."""
    for n in range(ini, len(d) - 1):
        pg = d[n]; W = pg.rect.width; T = [l for l in linhas(pg) if 50 < l.y < 742]; fs = fotos(pg, 16)
        tit = ' '.join(l.t for l in linhas(pg) if l.z > 12 and l.y < 50)
        if nome == 'FUSÍVEL':
            anc = [l for l in T if l.c == 'ed1c24' and l.z > 6.8 and l.t.startswith(('FUS', 'PORTA', 'SUPORTE', 'KIT', 'ALICATE'))]
            for a in anc:
                x1 = a.x + 262; yb = min([b.y for b in anc if b.y > a.y + 10 and abs(b.x - a.x) < 60], default=745) - 4
                I = [l for l in T if a.x - 4 <= l.x < x1 and a.y + 4 < l.y < yb]
                v = []
                for l in I:
                    m = re.match(r'^(ETE [\d.]+)', l.t)
                    if m: v.append([m[1], ' '.join(q.t.lower() if not re.search(r'\d ?A', q.t) else q.t for q in sorted(I, key=lambda q: q.x) if abs(q.y - l.y) < 3 and q.x > l.x1 - 2 and q is not l)])
                dim = [q.t for l in I if l.t.startswith('DIMENS') for q in I if 2 < q.y - l.y < 12 and abs(q.x - l.x) < 4]
                yo = min([l.y for l in I if l.t.startswith('DIMENS')], default=0)
                t = ' '.join(l.t for l in I if l.y >= yo - 1 and l.x > a.x + 80 and not re.match(r'^ETE|^UNIVERSAL', l.t) and not any(abs(l.y - q.y) < 3 and q.t.startswith('ETE') for q in I))
                if v: yield dict(n=a.t, v=v, t=t, e=[['Medidas', x] for x in dim[:1]], u=0 if t else 1, pg=n + 1, im=maior([f for f in fs if dentro(f, (a.x - 6, a.y, x1, yb))]))
            continue
        anc = [l for l in T if l.c == 'ed1c24' and l.z > 9 and re.match(r'^ETE', l.t)]
        for a in anc:
            x1 = min([b.x for b in anc if abs(b.y - a.y) < 5 and b.x > a.x + 40], default=W) - 5
            yb = min([b.y for b in anc if b.y > a.y + 10 and b.x < x1], default=745) - 3
            I = [l for l in linhas(pg, False) if a.x - 6 <= l.x < x1 and a.y + 5 < l.y < yb]
            I.sort(key=lambda l: (round(l.y / 3), l.x))
            campo = defaultdict(list); k = ''
            if nome == 'PRÉ-FILTRO':
                for l in I:
                    if l.c == 'ed1c24': k = 'n'
                    elif l.t.startswith('OUTROS'): k = 'o'; continue
                    elif l.c == '004071': k = 'a'
                    if k and not l.t.startswith('EMB'): campo[k].append(l.t)
                o = [x.strip() for x in re.split(r'[,•]|[A-ZÉË]+:', ' '.join(campo['o'])) if len(x.strip()) > 4]
                yield dict(n='PRÉ-FILTRO DA BOMBA DE COMBUSTÍVEL', v=[[a.t, '']], t=' '.join(campo['a']), o=o[:14], e=[], pg=n + 1, im=maior([f for f in fs if dentro(f, (a.x - 6, a.y, a.x + 105, yb)) and f[2] - f[0] > 30]))
            else:
                xa = a.x + (337 if x1 > a.x + 300 else 999)
                for l in sorted(I, key=lambda l: (l.x > xa - 6, round(l.y / 3), l.x)):
                    if l.x > xa - 6: campo['a'].append(l.t); continue
                    if l.t in ('SISTEMA', 'SHORT CODE DO BICO', 'CONTÉM', 'MODELO'): k = l.t; continue
                    if k and not l.t.startswith(('EMB', '*')) and l.x > a.x + 60: campo[k].append(l.t)
                e = [[r, ' '.join(campo[c])] for r, c in (('Sistema', 'SISTEMA'), ('Contém', 'CONTÉM')) if campo[c]]
                o = [x.strip() for x in re.split(r'[,•]|[A-ZÉË]+:', ' '.join(campo['SHORT CODE DO BICO'])) if len(x.strip()) > 4]
                yield dict(n='FILTRO DO BICO INJETOR' if 'FILTRO' in tit else 'KIT DE REPARO DO BICO INJETOR', v=[[a.t, '']], t=' '.join(campo['a'] or campo['MODELO']), o=o[:10], e=e, pg=n + 1,
                           im=uniao([f for f in fs if dentro(f, (a.x - 6, a.y, a.x + 225, yb)) and f[2] - f[0] > 26 and f[3] - f[1] > 14]))


# ------------------------------------------------------------------ Hella
def hella_farois(d):
    for n in range(12, len(d)):
        pg = d[n]; T = [l for l in linhas(pg) if 98 < l.y < 806]; fs = fotos(pg, 24)
        if not any(l.t.startswith('Código Hella') for l in linhas(pg)): continue
        x0 = min((l.x for l in T if l.z < 11), default=42)
        mts = [l for l in T if l.z > 11 and l.t.isupper()]
        blo = [l for l in T if 9.3 < l.z < 10.8 and abs(l.x - x0) < 4]
        for i, b in enumerate(blo):
            yb = min([q.y for q in blo + mts if q.y > b.y + 8], default=806)
            I = [l for l in T if b.y - 4 < l.y < yb - 2 and l is not b]
            mt = next((m.t for m in reversed(mts) if m.y < b.y), '')
            mod = [l.t for l in I if l.x < x0 + 100]; ano = [l.t for l in I if x0 + 100 < l.x < x0 + 200 and re.search(r'\d', l.t)]
            it = sorted((l for l in I if l.x > x0 + 330), key=lambda l: (l.y, l.x)); ped = [l.y for l in it if l.t.startswith('Peças de rep')]; yp = min(ped, default=999)
            fim = ' '.join(l.t for l in it if l.y > yp + 4); lamp = re.findall(r'\d+ ?x ?\d+V ?\d+W ?\([^)]+\)\d?', fim)
            v, desc = [], []
            for c in (l for l in I if re.match(r'^[0-9][A-Z0-9]{2}\d{9}$|^[A-Z0-9]{11,13}$', l.t) and x0 + 200 < l.x < x0 + 300):
                s = next((q.t for q in I if abs(q.y - c.y) < 5 and c.x1 < q.x < c.x1 + 30), '')
                if c.y > yp: continue
                v.append([c.t, LADO.get(s, '')])
                if not desc:
                    prox = min([l.y for l in I if re.match(r'^[A-Z0-9]{12}$', l.t) and l.y > c.y + 4], default=yp); desc = [l.t for l in it if c.y - 3 < l.y < min(prox, yp) - 3]
            f = [f for f in fs if dentro(f, (x0 - 10, b.y, x0 + 240, yb))]
            if v: yield dict(n=' '.join(desc) or 'Farol', v=v, m=mt, t=b.t + ' ' + ' '.join(mod) + ' ' + ' '.join(ano), aa=ano, e=[['Lâmpadas', ', '.join(lamp)]] if lamp else [], pg=n + 1, im=maior(f))


def hella_eletronicos(d):
    for n in (1, 2):
        pg = d[n]; T = linhas(pg); fs = fotos(pg, 18)
        gr = sorted((l for l in T if l.z > 9 and l.x < (60 if n == 1 else 75) + 10 and l.y > 60), key=lambda l: l.y)
        for a in T:
            m = re.search(r'PN HELLA:\s*(\w+)', a.t)
            if not m: continue
            g = [x for x in gr if x.y < a.y + 4]; nome = g[-1].t if g else ''
            if len(g) > 1 and g[-1].y - g[-2].y < 14: nome = g[-2].t + ' ' + nome
            yb = min([l.y for l in T if 'PN HELLA' in l.t and l.y > a.y + 5 and abs(l.x1 - a.x1) < 14], default=800)
            I = [l for l in T if abs(l.x1 - a.x1) < 14 and a.y < l.y < min(yb - 3, a.y + 60) and l.z < 8]
            t = ' '.join(l.t for l in sorted(I, key=lambda l: l.y)); oe = re.search(r'PN OE:\s*(.*?)\s*Aplicação:', t)
            f = [f for f in fs if a.x1 - 190 < f[0] < a.x1 - 60 and f[1] - 12 < a.y + 20 < f[3] + 12]
            yield dict(n=nome, v=[[m[1], '']], t=re.sub(r'^.*?Aplicação:\s*', '', t), o=[x.strip() for x in re.split(r'\s/\s', oe[1])] if oe else [], e=[], pg=n + 1, im=maior(f))


LISTA = {
    'ai': ('CATALOGO AUTO IMPORTS', 'Automotive Imports', auto), 'gc': ('CATALOGO GRID CALOTAS', 'Grid', calotas), 'gf': ('CATALOGO GRID FRISOS', 'Grid', frisos),
    'gt': ('CATALOGO GRID TAPETES', 'Grid', tapetes), 'rt': ('RETROVEX - FARÓIS RTECH', 'Rtech', rtech), 'ls': ('RETROVEX - LS LANTERNAS', 'LS', ls), 'tp': ('TARPONN', 'Tarponn', tarponn),
    'mc': ('CATALOGO MARÇON - SOELIRAS FRIOS CAPAS', 'Marçon', marcon), 'fu': ('FURACÃO', '', furacao), 'ip': ('CATALOGO IPEBRAL', 'Ipebral', ipebral),
    'rc': ('CATALOGO RAINHA DAS SETE - CHICOTES', 'Rainha das Sete', chicotes), 'rb': ('CATALOGO RAINHA DAS SETE - REPARO BICO INJETOR', 'Rainha das Sete', lambda d: rainha_caixas(d, 'BICO')),
    'rp': ('CATALOGO RAINHA DAS SETE - PRE FILTRO COMBUSTIVEL', 'Rainha das Sete', lambda d: rainha_caixas(d, 'PRÉ-FILTRO')), 'rf': ('CATALOGO RAINHA DAS SETE - FUSIVEIS', 'Rainha das Sete', lambda d: rainha_caixas(d, 'FUSÍVEL')),
    'hf': ('CATALOGO HELLA - FAROIS', 'Hella', hella_farois), 'he': ('CATALOGO HELLA - PRODUTOS ELETRONICOS', 'Hella', hella_eletronicos),
}

if __name__ == '__main__':
    pasta, saida, quais = sys.argv[1], sys.argv[2], sys.argv[3:] or LISTA
    os.makedirs(saida, exist_ok=True)
    for k in quais:
        arq, fab, fn = LISTA[k]; r = []
        for i in fn(abre(f'{pasta}/{arq}.pdf')):
            i = dict(k=k, f=i.pop('fb', '') or fab, **i)
            if i.get('im'): i['im'] = [round(x, 1) for x in i['im']]
            r.append(i)
        grava(f'{saida}/{k}.json', r)
        print(f"{k} {len(r)} fichas, {sum(len(i['v']) for i in r)} códigos, sem foto {sum(not i.get('im') for i in r)}, sem texto {sum(not i['t'] for i in r)}, páginas {len({i['pg'] for i in r})}", flush=True)
