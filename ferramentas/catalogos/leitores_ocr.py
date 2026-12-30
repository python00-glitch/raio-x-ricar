"""Leitores dos catálogos que são imagem: usam as páginas em PNG e o texto lido por OCR (NNN.json ao lado de NNN.png).

Uso: python leitores_ocr.py PASTA_DO_OCR SAIDA [dsc|bla|fri|ret|el|ae] [primeira-última página]
Mesma ficha de leitores.py; "im" sai em pixels do PNG, com px=1.
"""
import re, sys, os, json, glob
from collections import namedtuple, defaultdict
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ligar import RX_CARRO, RX_MARCA, RX_ANO, sa
O = namedtuple('O', 'x y x1 y1 t')
LADO = {'LD': 'lado direito', 'LE': 'lado esquerdo', 'LD/LE': 'os dois lados', 'LE/LD': 'os dois lados'}


def pagina(png):
    ls = [O(a, b, c, d, re.sub(r'\s+', ' ', t).strip()) for a, b, c, d, t, *_ in json.load(open(png[:-4] + '.json', encoding='utf8'))]
    ls = [l for l in ls if not re.fullmatch(r'[0OoQ口○CcDdUu@•.\s]{3,}', l.t) and not (re.fullmatch(r'[0OoQD]{1,2}', l.t) and l.y1 - l.y > 34)]    # argolas e furos lidos como letra
    return sorted(ls, key=lambda l: (l.y, l.x)), np.asarray(Image.open(png).convert('RGB'))


def foto(im, ls, r, folga=4, fundo=None, tol=16):
    """Aperta o retângulo r em volta do que não é fundo, sem contar os textos."""
    x0, y0, x1, y1 = [int(max(0, v)) for v in r]; p = im[y0:y1, x0:x1].astype(int)
    if p.shape[0] < 12 or p.shape[1] < 12: return None
    f = np.array(fundo) if fundo else np.median(np.concatenate([p[:3].reshape(-1, 3), p[-3:].reshape(-1, 3)]), axis=0)
    m = np.abs(p - f).max(axis=2) > tol
    for l in ls:
        if l.x < x1 and l.x1 > x0 and l.y < y1 and l.y1 > y0:
            m[max(0, int(l.y) - y0 - 2):max(0, int(l.y1) - y0 + 2), max(0, int(l.x) - x0 - 2):max(0, int(l.x1) - x0 + 2)] = False
    ys = np.where(m.mean(axis=1) > .012)[0]; xs = np.where(m.mean(axis=0) > .012)[0]
    if len(ys) < 10 or len(xs) < 10: return None
    return [x0 + max(0, xs[0] - folga), y0 + max(0, ys[0] - folga), min(x1, x0 + xs[-1] + folga), min(y1, y0 + ys[-1] + folga)]


def partes(im, ls, r, limiar=236, k0=5):
    """Junta os pedaços de imagem dentro de r, ignorando textos, linhas finas e etiquetas amarelas ou azuis."""
    import cv2
    x0, y0, x1, y1 = [int(max(0, v)) for v in r]; p = im[y0:y1, x0:x1].astype(int)
    if p.shape[0] < 12 or p.shape[1] < 12: return None
    m = (p.min(axis=2) < limiar)
    m &= ~((p[..., 0] > 215) & (p[..., 1] > 200) & (p[..., 2] < 120)) & ~((p[..., 2] > 95) & (p[..., 0] < 75) & (p[..., 1] < 75) & (p[..., 2] - p[..., 0] > 50))
    m = m.astype('uint8')
    for l in ls:
        if l.x < x1 and l.x1 > x0 and l.y < y1 and l.y1 > y0:
            m[max(0, int(l.y) - y0 - 3):max(0, int(l.y1) - y0 + 3), max(0, int(l.x) - x0 - 3):max(0, int(l.x1) - x0 + 3)] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((k0, k0), 'uint8'))
    k, _, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((9, 9), 'uint8')))
    c = [(a, b, a + w, b + h) for a, b, w, h, q in st[1:] if w > 24 and h > 24]
    if not c: return None
    g = max((q[2] - q[0]) * (q[3] - q[1]) for q in c); c = [q for q in c if (q[2] - q[0]) * (q[3] - q[1]) > g * .04]
    return [x0 + min(q[0] for q in c), y0 + min(q[1] for q in c), x0 + max(q[2] for q in c), y0 + max(q[3] for q in c)]


def moldura(im, cx, y, topo, lim=.72):
    """Sobe a partir do texto e acha a moldura cinza-clara em volta da foto (Frisart)."""
    H, W = im.shape[:2]; a, b = int(cx + 14), int(min(W, cx + 170)); f = im[int(topo):int(y), a:b].min(axis=2)
    lin = ((f > 226) & (f < 249)).mean(axis=1) > lim; ys = np.where(lin)[0]
    if not len(ys) or len(f) - ys[-1] > 60: return None
    fim = ys[-1]; k = fim
    while k > 0 and lin[k]: k -= 1
    ac = [q for q in ys if q < k - 40]
    if not ac: return None
    y0, y1 = int(topo) + ac[-1] + 2, int(topo) + k - 1
    g = im[y0 + 8:y1 - 8].min(axis=2); col = ((g > 226) & (g < 249)).mean(axis=0) > .72; m = int(cx + 80)
    if y1 - y0 < 45: return None
    e = m
    while e > 0 and not col[e]: e -= 1
    d = m
    while d < W - 1 and not col[d]: d += 1
    return (e + 2, y0, d - 2, y1) if m - e < 140 and 90 < d - e < 520 else None


def eh_carro(t):
    s = sa(t); return bool(RX_CARRO.search(s) or RX_MARCA.search(s) or any(rx.search(s) for k, rx in RX_ANO if k != 'a'))


def separa(txt):
    """'Grade do Parachoque Siena 08/11' -> ('Grade do Parachoque', 'Siena 08/11')"""
    s = sa(txt)
    if len(s) != len(txt): return '', txt
    m = min((q.start() for q in [RX_CARRO.search(s), RX_MARCA.search(s)] if q), default=None)
    if m is None: return txt.strip(' -/'), ''
    return re.sub(r'\s+(p/|P/|do|da|para|c/)\s*$', '', txt[:m].strip(' -/')).strip(' -/('), txt[m:].strip()


def dsc(png, n):
    ls, im = pagina(png)
    ls = [l for l in ls if not re.fullmatch(r'[0OoQ口○CcDdUu@•.\s]{3,}', l.t)]
    tit = re.sub(r'\s*\(brucutu\)', '', ' '.join(l.t for l in ls if l.y < 230 and l.t != 'DSC' and not re.search(r'foto do bico|visualiza|^R$|^®$', l.t)), flags=re.I).strip()
    def pilula(l):
        p = im[int(l.y):int(l.y1), max(0, int(l.x) - 14):int(l.x)].reshape(-1, 3); c = np.median(p, axis=0) if len(p) else (255, 255, 255)
        return 'azul' if c[2] > 90 and c[0] < 110 and c[1] < 110 else 'amarelo' if c[0] > 220 and c[1] > 190 and c[2] < 110 else ''
    I = [(l, pilula(l)) for l in ls if l.y > 235 and l.y < 2470 and l.x > 88]
    az = [l for l, c in I if c == 'azul']; am = [l for l, c in I if c == 'amarelo']
    if not az: return
    duas = any(l.x > 860 for l in az) and any(l.x < 860 for l in az); mont = ''
    for C in ([(0, 895), (895, 1786)] if duas else [(0, 1786)]):
        A = [l for l in az if C[0] <= l.x < C[1]]
        T = [l for l, c in I if not c and C[0] <= l.x < (C[0] + 560 if duas else 1060)]
        blocos = []
        for a in A:
            if blocos and not any(blocos[-1][-1].y < t.y < a.y for t in T): blocos[-1].append(a)
            else: blocos.append([a])
        for i, b in enumerate(blocos):
            y0, y1 = b[0].y - 34, (blocos[i + 1][0].y - 34 if i + 1 < len(blocos) else 2470)
            m = [l.t for l in am if C[0] <= l.x < C[1] and y0 - 20 < l.y < y0 + 90]
            if m: mont = m[0]
            v = []
            for l in b:
                q = re.match(r'^((?:DSC ?)?\d{2,5}[A-Z]{0,2}(?:/\d+)?(?: [A-Z]{1,2}(?= |$))?)(?:\s*[-–]\s*(.*))?$', l.t)
                if q and re.search(r'\d', q[1]): v.append([q[1], q[2] or ''])
                elif v: v[-1][1] = (v[-1][1] + ' ' + l.t.strip('()')).strip()
            t = [l for l in T if b[-1].y < l.y < y1]
            og = [x for l in t if re.match(r'^n[°ºo]? ?orig', l.t, re.I) for x in re.split(r'/(?=\S{6})', re.sub(r'^n[°ºo]? ?orig\.? ?', '', l.t, flags=re.I)) if len(x) > 4]
            t = [l for l in t if not re.match(r'^n[°ºo]? ?orig', l.t, re.I)]
            t.sort(key=lambda l: (round(l.y / 14), l.x)); lin = defaultdict(list)
            k = -99
            for l in t:
                if l.y - k > 13: k = l.y
                lin[k].append(l)
            txt = [' '.join(q.t for q in sorted(L, key=lambda q: q.x)) for _, L in sorted(lin.items())]
            j = next((j for j, x in enumerate(txt) if eh_carro(x)), len(txt))
            nome = ' '.join(txt[:j]) or tit; apl = [x for x in txt[j:]]
            if not v or tit.startswith('Refletor') and all(len(c) < 4 for c, _ in v): continue
            fr = (C[0] + (440 if C[0] < 500 else 400), y0 + (14 if m else 0), min(C[1] - 22, 1698), y1 - 6) if duas else (470, y0, 1290, y1 - 6)
            rf = None
            if tit.startswith('Refletor'):           # a figura maior é o carro: vale a lente, logo abaixo do primeiro código
                b0 = max([l.y1 for l, c in I if C[0] <= l.x < C[0] + 420 and b[-1].y - 4 <= l.y < b[-1].y + 84 and (l is b[-1] or not c)]); y9 = min([l.y - (34 if c else 8) for l, c in I if C[0] <= l.x < C[0] + 420 and l.y > b0 + (62 if c else 40)], default=b0 + 200)
                x0 = int(C[0]) + (86 if C[0] == 0 else 2); rf = [x0, int(max(b0 + 5, b[-1].y1 + 24)), x0 + 356, int(y9)]
            an = partes(im, [l for l, _ in I], (C[0] + 90 if C[0] == 0 else C[0] + 4, b[-1].y1 + 14, C[0] + 500, t[0].y - 3), k0=5) if tit.startswith('Kits') and t and t[0].y - b[-1].y1 > 40 else None
            yield dict(n=nome, s=tit, v=v, m=mont if mont not in ('Universal',) and RX_MARCA.search(sa(mont)) else '', t=' • '.join(apl), o=og, u=int(mont == 'Universal'), pg=n, im=rf or an or partes(im, [l for l, _ in I], fr, k0=9))


def bla(png, n):
    import cv2
    ls, im = pagina(png); H, W = im.shape[:2]
    m = (im.min(axis=2) >= 249).astype('uint8'); m[:440] = 0
    for l in ls: m[int(l.y):int(l.y1), int(l.x):int(l.x1)] = 1
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), 'uint8'))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cx = [cv2.boundingRect(c) for c in cs]; cx = sorted((c for c in cx if c[2] > 420 and c[3] > 130), key=lambda c: (round(c[1] / 60), c[0]))
    def fim(c):
        q = im[min(H - 1, c[1] + c[3] + 9), c[0] + 20:c[0] + c[2] - 20].min(axis=1).astype(int); return q.mean() < 243 and q.std() < 9
    cx = [c for c in cx if fim(c)]
    if cx and n < 30 or n > 37:                       # a foto larga corta o cartão ao meio: vale a altura inteira do cartão
        alt = max(c[3] for c in cx); cx = [(x, y + h - alt, w, alt) if h < alt - 12 and y + h - alt > 430 else (x, y, w, h) for x, y, w, h in cx]
        cx = [c for i, c in enumerate(cx) if not any(abs(c[0] - d[0]) < 60 and abs(c[1] + c[3] - d[1] - d[3]) < 150 and (d[3], -j) > (c[3], -i) for j, d in enumerate(cx) if j != i)]
    tit = ' '.join(l.t for l in ls if l.y < 420 and 'BLAWER' not in l.t.upper() and not l.t.startswith(('Se é', 'é bom')))
    tit = re.sub(r'\s*-\s*$', '', tit)
    for x, y, w, h in cx:
        I = sorted((l for l in ls if x - 6 < (l.x + l.x1) / 2 < x + w + 6 and y - 6 < (l.y + l.y1) / 2 < y + h + 6), key=lambda l: (round(l.y / 16), l.x))
        if not I: continue
        cods = []; txt = []; blocos = []
        for l in I:
            ped = re.split(r'(?=(?<![\d./])\d{3,5}(?:[- ][A-Z])? ?- ?(?:\(|LD|LE|Grade|[A-Z][a-z]|Refil))', l.t)
            for p in ped:
                q = re.match(r'^(\d{3,5}(?:[- ][A-Z])?) ?- ?(.*)$', p.strip())
                if q: cods.append((q[1], q[2].strip(' -'), len(txt)))
                elif p.strip(): txt.append(p.strip())
        if not cods: continue
        esp = n >= 30 and re.search('Espelhad|Subconj', tit)
        ft = foto(im, ls, (x + 8, y + 8, x + w * .42, y + h - 8), fundo=(255, 255, 255)) if esp else partes(im, ls, (x + 2, y + 10, x + w - 2, y + h - 10), 232)
        if esp:                                   # base / base com vidro espelhado / metalizado: três peças na mesma caixa
            gr = defaultdict(list)
            for c, d, k in cods: gr[k].append((c, d))
            ks = sorted(gr); ant = 0
            for k in ks:
                t = ' '.join(txt[ant:k]) or ' '.join(txt[:k]); ant = k; nome, apl = separa(re.sub(r':', '', t))
                yield dict(n=re.sub(r'p/ ?Retr\.?', 'do retrovisor', nome) + (' ESPELHADO' if 'Espelhado' in t else ' METALIZADO' if 'Metalizado' in t else ''), s=tit, v=[[c, LADO.get(re.sub(r'.*?(LD/LE|LD|LE).*', r'\1', d), d.lower()) if 'Refil' not in d else 'refil do vidro'] for c, d in gr[k]], t=re.sub(r'Espelhado|Metalizado', '', apl), pg=n, im=ft)
            continue
        v = []; resto = []
        for c, d, _ in cods:
            if len(d) > 22 or eh_carro(d): resto.append(d); v.append([c, ''])
            else:
                s = re.search(r'\b(LD/LE|LD|LE)\b', d); q = re.sub(r'\b(LD/LE|LD|LE)\b|[()]', '', d).strip(' -')
                v.append([c, ', '.join(z for z in (q.lower(), LADO.get(s[1], '') if s else '') if z)])
        nome, apl = separa(' '.join(resto + txt))
        yield dict(n=nome or tit, s=tit, v=v, t=apl, pg=n, im=ft)


def fri_grade(ls, im, n):
    """páginas de emblemas e de produtos originais: grade de fotos com 'código - descrição' embaixo"""
    H, W = im.shape[:2]; J = []; junto = set()
    cab = [l for l in ls if l.y > 225 and l.y1 - l.y > 24 and re.search(r'^\d\d[.,]\d\d ?\D{0,3}[A-Z]{4}|LINHA|EMBLEMA|PRODUTOS|OLHO|SUBCALOTAS|CAPAS DE PARAF', sa(l.t)) and 'mblema' not in l.t]
    for l in ls:
        q = re.match(r'^(\d{7})(?!\d) ?[-–•·]? ?(.*)$', l.t)
        if not q or l.y < 250: continue
        d = q[2]
        if len(d) < 2:
            lado = [r for r in ls if abs(r.y - l.y) < 9 and -4 < r.x - l.x1 < 30 and not re.match(r'^\d{7}', r.t)]
            if lado: d = lado[0].t.strip(' -–•'); junto.add(lado[0])
        J.append([l, q[1], d])
    J.sort(key=lambda j: (round(j[0].x / 60), j[0].y)); G = []
    for j in J:
        if G and abs(G[-1][-1][0].x - j[0].x) < 26 and 0 < j[0].y - G[-1][-1][0].y < 30: G[-1].append(j)
        else: G.append([j])
    for g in G:
        x, y, yf = g[0][0].x, g[0][0].y, g[-1][0].y1
        seg = min([h[0][0].y for h in G if abs(h[0][0].x - x) < 60 and h[0][0].y > yf], default=H)
        cont = sorted((l for l in ls if l not in junto and abs(l.x - x) < 26 and yf - 6 < l.y < min(yf + 78, seg - 100) and not re.match(r'^\d{7}', l.t) and l not in cab), key=lambda l: l.y); fim = []; u = yf
        for l in cont:
            if l.y - u > 22: break
            fim.append(l.t); u = l.y1
        tit = max((c for c in cab if c.y < y), key=lambda c: c.y, default=None); tit = re.sub(r'^[\d.·• /-]+', '', tit.t) if tit else ''
        topo = [l.t for l in ls if abs(l.x - x) < 26 and 9 < y - l.y < 36 and l not in cab and not re.match(r'^\d{7}', l.t) and not any(abs(j[0].x - x) < 26 and 0 < y - j[0].y < 96 for j in J)]      # título azul com o carro, em cima do código
        geral = ' '.join(l.t for l in cab); emb = bool(re.search('EMBLEMA|LINHA|EVANG', sa(tit)))
        mm = RX_MARCA.match(sa(tit)) or re.search(r'(CHEVROLET|FIAT|FORD|VW|VOLKSWAGEN|GM)', sa(geral).replace('FLAT', 'FIAT'))
        txt = ' '.join([g[0][2] if len(g) == 1 else ''] + fim).strip(); nome, apl = separa(txt) if not emb else ('EMBLEMA', txt)
        if not emb and not apl: nome, apl = txt, ''
        if topo: apl = ' '.join(topo + [apl]).strip()
        yield dict(n=nome or re.sub(r'(?i)EMBLEMASDIV', 'EMBLEMAS DIV', tit) or txt, s=tit, v=[[c, '' if len(g) == 1 else d] for _, c, d in g], m=mm[0] if mm else '', t=apl, e=[], pg=n, im=[int(x) + 4, int(y) - 124 - 24 * len(topo), int(x) + 178, int(y) - 18 - 24 * len(topo)])


# Frisart: tabelas em que a figura maior do quadro é um carro ou um logotipo; aqui está o recorte da peça (começo do código -> caixa)
GERAL = {'40090': (261, 411, 443, 544), '40092': (919, 400, 1101, 538), '40094': (137, 407, 310, 544), '40096': (981, 673, 1152, 810), '40098': (372, 340, 569, 473),
         '45018': (166, 394, 698, 527), '4506800': (1015, 770, 1130, 850), '45068': (802, 710, 1008, 810), '45038': (210, 1386, 432, 1501), '45098': (802, 1492, 1334, 1590), '45128': (100, 389, 631, 527), '45158': (749, 389, 1252, 527), '45188': (764, 961, 1252, 1098),
         '15720': (66, 385, 461, 544), '15722': (62, 1153, 514, 1297), '5069': (160, 1486, 476, 1557), '5070': (66, 706, 443, 792), '5072': (128, 994, 432, 1087),
         '55012': (775, 660, 1318, 925), '55016': (204, 899, 731, 1187), '55014': (831, 1253, 1307, 1497), '55010': (177, 1463, 660, 1751),
         '55171': (266, 660, 625, 799), '55170': (266, 660, 625, 799), '55172': (713, 1419, 1068, 1552), '55174': (786, 378, 1347, 600), '55176': (160, 987, 705, 1204), '5518': (605, 1419, 992, 1647), '55104': (605, 1419, 992, 1647), '1587': (89, 334, 277, 511), '5558': (147, 415, 783, 598)}


def fri(png, n):
    ls, im = pagina(png); H, W = im.shape[:2]
    c7 = [l for l in ls if re.match(r'^\d{7}(?!\d)', l.t)]
    if n > 262 and len(c7) > 8 and sum(bool(re.match(r'^\d{7} ?[-–•·]? ?[^\s\d]', l.t)) or any(abs(r.y - l.y) < 9 and -4 < r.x - l.x1 < 30 for r in ls if r is not l) for l in c7) > .6 * len(c7):
        yield from fri_grade(ls, im, n); return
    ls = [l for l in ls if l.y > 225 and l.y < H - 95]
    sec = []
    for l in ls:
        q = re.match(r'^(\d{2})[.,](\d{2}) ?[-–•]? ?(.*)$', l.t)
        if q and l.y1 - l.y > 30 and l.x < W * .75:
            d = q[3] or ' '.join(r.t for r in sorted(ls, key=lambda r: r.x) if r is not l and abs(r.y - l.y) < 16)
            sec.append((l.y, d.strip(' -'), f'{q[1]}.{q[2]}'))
    if not sec:
        g = [l for l in ls if l.y < 330 and l.y1 - l.y > 30]; sec = [(g[0].y, g[0].t, '')] if g else []
    titulo = lambda y: next((s[1] for s in reversed(sec) if s[0] < y + 8), sec[0][1] if sec else '')
    gf = {}
    def geral(y):                                  # tabela: a foto que ilustra a seção inteira
        a = max([s[0] + 40 for s in sec if s[0] < y + 8], default=235); b = min([s[0] - 6 for s in sec if s[0] > y + 8], default=H - 100)
        if a not in gf:
            import cv2; pri = min([l.y for l in cod if a < l.y < b], default=b)
            p = im[int(a):int(b), 24:W - 24].astype(int); m = ((p.min(axis=2) < 150) | (p.max(axis=2) - p.min(axis=2) > 90)).astype('uint8')
            for l in ls:
                if a < l.y1 and l.y < b: m[max(0, int(l.y - a) - 6):int(l.y1 - a) + 6, max(0, int(l.x) - 30):int(l.x1) - 18] = 0
            m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), 'uint8')); k, _, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((15, 15), 'uint8')))
            c = [(w * h * (1 if y0 + a < pri + 45 else 0), x + 24, y0 + a, x + w + 24, y0 + h + a) for x, y0, w, h, q in st[1:] if w > 90 and h > 60 and q > .3 * w * h and w < W * .75 and y0 + h + a < H - 300 or w > 90 and h > 90 and q > .45 * w * h and w < W * .6]
            gf[a] = list(max(c)[1:]) if c and max(c)[0] else None
        return gf[a]
    mts = [(l, q[0]) for l in ls for q in [RX_MARCA.match(sa(l.t))] if q and len(l.t) < 22 and l.y1 - l.y > 26]
    cod = [l for l in ls if re.match(r'^\d{7}\b', l.t)]; usados = set()
    # tabelas: código | descrição | unidade
    for l in cod:
        d = [r for r in ls if abs(r.y - l.y) < 11 and 0 < r.x - l.x1 < 62 and not re.match(r'^\d{7}', r.t)]
        if len(l.t) < 9 and d and not any(0 < l.y - q.y < 30 and abs(q.x - l.x) < 14 and not re.match(r'^\d{7}|^C.DIGO', q.t) for q in ls):
            d = d[0]; tab = True; fimx = min([r.x for r in cod if r.x > d.x + 60 and abs(r.y - l.y) < 20], default=W)
            ex = [r.t for r in ls if abs(r.y - l.y) < 11 and d.x1 < r.x < fimx and r is not d]
            mt = [m for m, _ in mts if m.y < l.y and abs(m.x - d.x) < 60]; usados.add(l)
            nome, apl = separa(d.t); mt = max(mt, key=lambda m: m.y).t if mt else ''
            yield dict(n=(titulo(l.y) + ' ' + nome).strip() if nome and apl else nome or titulo(l.y), s=titulo(l.y), v=[[l.t[:7], '']], m=mt if RX_MARCA.match(sa(mt)) else '', t=apl, e=[['Embalagem', ' '.join(ex)]] if ex and len(' '.join(ex)) < 24 else [], pg=n, im=next((list(b) for p, b in GERAL.items() if l.t.startswith(p)), None) or geral(l.y), gen=1)
    resto = [l for l in cod if l not in usados]
    # células: colunas de texto com a foto em cima
    cols = []
    for l in sorted(resto, key=lambda l: l.x):
        if cols and l.x - cols[-1][0] < 40: cols[-1].append(l.x)
        else: cols.append([l.x])
    cols = [float(np.median(c)) for c in cols]
    saida = []
    for i, cx in enumerate(cols):
        lim = min([c for c in cols if c > cx + 90], default=cx + 262) - 6; lim = min(lim, W - 20)
        C = sorted((l for l in ls if abs(l.x - cx) < 34 and l not in usados or cx - 34 < l.x < lim and l.x1 < lim + 30 and l not in usados and not any(abs(l.x - q) < 34 for q in cols)), key=lambda l: l.y)
        C = [l for l in C if l.y1 - l.y < 44 and not any(abs(l.y - s[0]) < 14 for s in sec)]
        blocos, b = [], []
        for l in C:
            if b and (l.y - b[-1].y > 40 or (re.match(r'^\d{7}', b[-1].t) and not re.match(r'^\d{7}|^[-–(]|^(LD|LE|Preto|Prata|Cinza)', l.t))): blocos.append(b); b = []
            b.append(l)
        if b: blocos.append(b)
        ant = 235
        for b in blocos:
            cs = [l for l in b if re.match(r'^\d{7}', l.t)]
            topo = max([ant] + [s[0] + 34 for s in sec if s[0] < b[0].y] + [m.y1 for m, _ in mts if m.y1 < b[0].y - 20]); ant = b[-1].y1 + 3
            if not cs: continue
            pre = [l for l in b if l.y < cs[0].y - 4]
            fx = cx
            if not pre:                            # estribos: o nome fica à esquerda dos códigos
                pre = sorted((l for l in ls if cx - 320 < l.x < cx - 34 and abs(l.y - cs[0].y) < 34 and l not in cod and l.y1 - l.y < 44), key=lambda l: l.y)
                if pre: fx = min(l.x for l in pre); topo = max([235] + [q.y1 for q in ls if q.y1 < cs[0].y - 60 and q.x < fx + 150 and q.x1 > fx])
            car = [l.t for l in pre if eh_carro(l.t)]; des = [l.t for l in pre if not eh_carro(l.t)]
            v = []
            for l in b[len(pre):]:
                q = re.match(r'^(\d{7}) ?[-–•]? ?(.*)$', l.t)
                if q: v.append([q[1], re.sub(r'·', ' ', q[2]).replace('LDILE', 'LD/LE').strip(' -')])
                elif v: v[-1][1] = (v[-1][1] + ' ' + l.t).strip()
            mt = [m for m, _ in mts if m.y < b[0].y and m.x < W * .3 or m.y < b[0].y and abs(m.x - cx) < 60]; mt = max(mt, key=lambda m: m.y).t if mt else ''
            y = b[0].y - 2; alto = max(topo, y - 520)
            mo = next((q for z in (.72, .45) for q in [moldura(im, fx, y, alto, z)] if q), None) if y - topo > 58 else None
            saida.append((dict(n=' '.join(des) or titulo(b[0].y), s=titulo(b[0].y), v=v, m=mt if mt and not car else '', t=' • '.join(car), pg=n), mo, fx, y, topo, min(lim, fx + 238)))
    for d, mo, cx, y, topo, lim in saida:
        if mo:                                     # as fotos da mesma fileira têm a mesma altura
            tp = [q[1][1] for q in saida if q[1] and abs(q[3] - y) < 14]; k = max(set(tp), key=lambda v: (sum(abs(v - w) < 7 for w in tp), -v))
            if abs(mo[1] - k) > 6 and y - k < 520: mo = (mo[0], k, mo[2], mo[3])
            d['im'] = partes(im, [], mo, 215) or list(mo)
        else: d['im'] = foto(im, ls, (cx - 12, max(topo, y - 330), lim, y - 3), fundo=(255, 255, 255), tol=26) if y - topo > 58 else None
        yield d


def ret(png, n):
    ls, im = pagina(png); H, W = im.shape[:2]
    cab = ' '.join(l.t for l in ls if l.y < 215 and 520 < l.x < 1150 and l.t.upper() != 'RETROVEX')
    I = [l for l in ls if 240 < l.y < H - 115]; rx = r'R[XK]\s?[\dO]{4,6}[a-z]?'
    if not any(re.search(rx, l.t) for l in I): return
    cen = lambda l: (l.x + l.x1) / 2 / W
    op = {3: (.188, .5, .812), 4: (.158, .386, .614, .842)}; nomes = [l for l in I if not re.search(rx, l.t) and len(l.t) > 5]
    k = min(op, key=lambda k: sum(min(abs(cen(l) - c) for c in op[k]) for l in nomes) if nomes else 0)
    for c in op[k]:
        meia = .5 * (op[k][1] - op[k][0]); C = [l for l in I if abs(cen(l) - c) < meia]
        blocos = []
        for l in C:
            if blocos and l.y - blocos[-1][-1].y < 120: blocos[-1].append(l)
            else: blocos.append([l])
        ant = 240
        for b in blocos:
            t = ' '.join(l.t for l in b); v = []; carro = []; obs = []; viu = False
            for l in sorted(b, key=lambda l: (round(l.y / 12), l.x)):
                cs = re.findall(rf'({rx})\s*\(?(LD/LE|LD|LE)?', l.t)
                if cs: viu = True; v += [[re.sub(r'\s', '', c).replace('RK', 'RX').replace('O', '0'), LADO.get(s, '')] for c, s in cs]
                elif viu: obs.append(l.t)
                else: carro.append(l.t)
            y0 = ant; ant = b[-1].y1 + 14
            if not v: continue
            ft = foto(im, ls, (W * (c - meia) + 22, y0 + 12, W * (c + meia) - 22, b[0].y - 10), fundo=(255, 255, 255), tol=24)
            tipo = 'CAPA DO RETROVISOR' if re.search('CAPA', cab.upper() + ' ' + t.upper()) else 'BANDEJA DO RETROVISOR' if re.search('BANDEJA', cab.upper()) else 'RETROVISOR' if RX_MARCA.search(sa(cab)) or not cab else cab.upper()
            mt = RX_MARCA.search(sa(cab)); o = [x for x in dict.fromkeys(re.sub(r'\s+', ' ', x).lower() for x in obs)]
            yield dict(n=tipo, s=cab, v=v, m=mt[0] if mt else '', t=' '.join(carro), e=[['Comando', ' / '.join(x for x in o if 'capa' not in x)]] if [x for x in o if 'capa' not in x] else [], pg=n, im=ft)


def el(png, n):
    ls, im = pagina(png); H, W = im.shape[:2]
    nomes = [l for l in ls if not re.search(r'Aro|LC-?\d', l.t) and re.search(r'[A-Za-z]{4}', l.t) and l.y1 - l.y > 40]
    for a in nomes:
        fim = min([q.y for q in nomes if q.y > a.y + 200 and abs((q.x + q.x1) / 2 - (a.x + a.x1) / 2) < 240], default=H)
        cc = (a.x + a.x1) / 2; col = min((W / 6, W / 2, W * 5 / 6), key=lambda c: abs(c - cc))
        C = sorted((l for l in ls if a.y1 < l.y < fim and abs((l.x + l.x1) / 2 - col) < W / 6), key=lambda l: (round(l.y / 20), l.x)); t = ' '.join(l.t for l in C)
        v = [[f'LC-{c}', f'aro {r}"'] for r, c in re.findall(r'Aro ?(\d\d)\D{0,4}\s*LC-? ?(\d{3})', t)]
        if v: yield dict(n='CALOTA ELITTE ' + a.t.upper(), v=v, t='', u=1, pg=n, im=foto(im, ls, (col - W / 6 + 8, a.y1 + 4, col + W / 6 - 8, C[0].y - 4), fundo=(255, 255, 255)))


def ae(png, n):
    if n != 2: return
    ls, im = pagina(png); W = im.shape[1]
    for lado, med in ((0, '99 cm'), (1, '94 cm')):
        C = [l for l in ls if (l.x > W / 2) == bool(lado) and l.y > 2080]
        cod = [l for l in C if re.match(r'^AE\d{4}$', l.t)]
        v = [[l.t, next((re.sub(r'Aerof[óo]lio Universal ', '', q.t).lower() for q in C if abs(q.y - l.y) < 12 and q is not l), '')] for l in cod]
        t = ' '.join(l.t for l in C if l.y > 2410 and l.y1 - l.y < 33); t = re.sub(r'^.*?CM ?: ?', '', t)
        yield dict(n='AEROFÓLIO UNIVERSAL PARA HATCH ' + med, v=v, t=t.replace('|', '•'), e=[['Medidas', '98 x 13 cm' if not lado else '93 x 13 cm'], ['Fixação', 'fita dupla face, sem furar']], pg=n, im=[30, 1390, 1950, 1930])


LISTA = {'dsc': ('ds', 'DSC', dsc), 'bla': ('bl', 'Blawer', bla), 'fri': ('fr', 'Frisart', fri), 'retro': ('rv', 'Retrovex', ret), 'elit': ('el', 'Elitte', el), 'aero': ('ga', 'Grid', ae)}

if __name__ == '__main__':
    raiz, saida = sys.argv[1:3]; quais = [a for a in sys.argv[3:] if a in LISTA] or LISTA; fx = next((a for a in sys.argv[3:] if re.match(r'^\d+-\d+$', a)), '1-999'); a, b = map(int, fx.split('-'))
    for q in quais:
        k, fab, fn = LISTA[q]; r = []
        for png in sorted(glob.glob(f'{raiz}/{q}/*.png')):
            n = int(os.path.basename(png)[:-4])
            if not a <= n <= b or not os.path.exists(png[:-4] + '.json'): continue
            for i in fn(png, n):
                if i.get('im'): i['im'] = [int(x) for x in i['im']]
                r.append(dict(k=k, f=fab, px=1, **i))
        nome = k if fx == '1-999' else f'{k}_{a:03d}'
        with open(f'{saida}/{nome}.json', 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(json.dumps(i, ensure_ascii=False, separators=(',', ':')) for i in r) + '\n]')
        print(f"{nome} {len(r)} fichas, {sum(len(i['v']) for i in r)} códigos, sem foto {sum(not i.get('im') for i in r)}, sem texto {sum(not i['t'] for i in r)}, páginas {len({i['pg'] for i in r})}", flush=True)
