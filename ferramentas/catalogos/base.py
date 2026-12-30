"""Peças comuns dos leitores de catálogo: linhas de texto, células e fotos de uma página de PDF."""
import re, json
from collections import namedtuple
import pymupdf

SEM_FOTO = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES   # sem abrir as fotos: 10x mais rápido
L = namedtuple('L', 'x y x1 y1 t z c')          # linha: caixa, texto, tamanho da letra, cor


def linhas(pg, junta=True):
    s = []
    for b in pg.get_text('dict', flags=SEM_FOTO)['blocks']:
        for l in b.get('lines', []):
            if abs(l['dir'][0]) < .9:
                continue
            sp = [q for q in l['spans'] if q['text'].strip('\ufeff ')]
            if not junta:
                s += [L(*q['bbox'], re.sub(r'\s+', ' ', q['text']).strip(), q['size'], f"{q['color']:06x}") for q in sp]
            elif sp:
                q = sp[0]
                s.append(L(sp[0]['bbox'][0], min(q['bbox'][1] for q in sp), sp[-1]['bbox'][2], max(q['bbox'][3] for q in sp),
                           re.sub(r'\s+', ' ', ''.join(q['text'] for q in l['spans'])).strip(' \ufeff'), q['size'], f"{q['color']:06x}"))
    vis, r = set(), []
    for l in s:                                   # texto com contorno vem repetido no mesmo lugar
        k = (round(l.x), round(l.y), l.t)
        if k not in vis and l.t:
            vis.add(k); r.append(l)
    return sorted(r, key=lambda l: (l.y, l.x))


def fotos(pg, minimo=14, maximo=.55):
    W, H = pg.rect.width, pg.rect.height; r = []
    for i in pg.get_image_info():
        x0, y0, x1, y1 = i['bbox']; x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
        if x1 - x0 < minimo or y1 - y0 < minimo or (x1 - x0) * (y1 - y0) > maximo * W * H:
            continue
        r.append((x0, y0, x1, y1))
    return r


def dentro(f, r, sobra=.5):
    """A foto f está (pelo menos metade dela) dentro do retângulo r?"""
    a = max(0, min(f[2], r[2]) - max(f[0], r[0])) * max(0, min(f[3], r[3]) - max(f[1], r[1]))
    return a > sobra * (f[2] - f[0]) * (f[3] - f[1])


def uniao(fs):
    return [min(f[0] for f in fs), min(f[1] for f in fs), max(f[2] for f in fs), max(f[3] for f in fs)] if fs else None


def maior(fs):
    return list(max(fs, key=lambda f: (f[2] - f[0]) * (f[3] - f[1]))) if fs else None


def celulas(anc, W, H, tol=6, dx=6, dy=6):
    """Cada âncora é o canto de cima à esquerda da célula dela. Devolve os retângulos."""
    r = []
    for a in anc:
        dir_ = [b.x for b in anc if abs(b.y - a.y) <= tol and b.x > a.x + 20]
        x1 = min(dir_) - dx if dir_ else W
        if not dir_:
            larg = [min([c.x for c in anc if abs(c.y - b.y) <= tol and c.x > b.x + 20], default=0) - b.x for b in anc]
            larg = sorted(l for l in larg if l > 20)
            if larg:
                x1 = min(W, a.x + larg[len(larg) // 2] - dx + 4)
        baixo = [b.y for b in anc if b.y > a.y + tol and b.x < x1 - 4 and b.x > a.x - 60]
        r.append((a.x - dx, a.y - dy, x1, (min(baixo) - dy) if baixo else H))
    return r


def bordas(pg):
    """Traços horizontais das tabelas: (y, x0, x1)."""
    r = []
    for d in pg.get_drawings():
        for i in d['items']:
            if i[0] == 'l' and abs(i[1].y - i[2].y) < 1: r.append((i[1].y, min(i[1].x, i[2].x), max(i[1].x, i[2].x)))
            elif i[0] == 're': r += [(i[1].y0, i[1].x0, i[1].x1), (i[1].y1, i[1].x0, i[1].x1)]
    return [b for b in r if b[2] - b[1] > 12]


def faixa(l, bs, maximo=90):
    """Altura da linha da tabela onde a linha de texto l está."""
    xc, yc = (l.x + l.x1) / 2, (l.y + l.y1) / 2
    ac = [b[0] for b in bs if b[1] - 1 <= xc <= b[2] + 1 and b[0] < yc - 1]; ab = [b[0] for b in bs if b[1] - 1 <= xc <= b[2] + 1 and b[0] > yc + 1]
    if ac and ab and min(ab) - max(ac) < maximo: return max(ac), min(ab)


def abre(p):
    return pymupdf.open(p)


def grava(p, itens):
    with open(p, 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(i, ensure_ascii=False, separators=(',', ':')) for i in itens) + '\n]')
