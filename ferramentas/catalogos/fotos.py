# RECORTA AS FOTOS DAS FICHAS (uma por ficha, no tamanho da célula) -> PASTA_SAIDA/<catálogo>.pkl {chave: webp}
# uso: python fotos.py BASE.json PASTA_DOS_CATALOGOS PASTA_OCR PASTA_FOTOS_GRAMPOS PASTA_SAIDA
import sys, os, json, io, pickle; from collections import defaultdict; from multiprocessing import Pool
import pymupdf, numpy as np; from PIL import Image
import leitores as L
LADO = 176; Q = 90
OCR = {'fr': 'fri', 'ds': 'dsc', 'bl': 'bla', 'el': 'elit', 'ga': 'aero', 'rv': 'retro'}
def chave(k, im): return f"{k}|{im[0]}|{im[1] if isinstance(im[1], str) else ','.join(str(round(x)) for x in im[1])}"
def apara(im):
    a = np.asarray(im.convert('RGB')).astype(int); m = a.min(axis=2) < 238
    if not m.any(): return None
    l = np.where(m.mean(axis=1) > .012)[0]; c = np.where(m.mean(axis=0) > .012)[0]
    if len(l) < 8 or len(c) < 8: return im
    x0, x1, y0, y1 = max(0, c[0] - 3), min(im.width, c[-1] + 4), max(0, l[0] - 3), min(im.height, l[-1] + 4)
    return im.crop((x0, y0, x1, y1))
def mini(im):
    im = apara(im.convert('RGB'))
    if im is None: return None
    r = min(LADO / im.width, LADO / im.height)
    if r < 1: im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=Q, method=3); return b.getvalue()
def pagina(a):
    k, pg, caixas, pdf, ocr = a; o = {}
    if k in OCR:
        im = Image.open(f'{ocr}/{OCR[k]}/{pg:03d}.png').convert('RGB')
        for c in caixas:
            x = [max(0, int(v)) for v in c]
            if x[2] - x[0] > 6 and x[3] - x[1] > 6: o[chave(k, [pg, c])] = mini(im.crop((x[0], x[1], min(im.width, x[2]), min(im.height, x[3]))))
        return k, o
    global D; D = globals().get('D', {}); d = D.get(k) or D.setdefault(k, L.abre(pdf)); p = d[pg - 1]
    ls = sorted(max(c[2] - c[0], c[3] - c[1]) for c in caixas); z = min(4, max(1.2, LADO * 1.12 / ls[len(ls) // 3]))
    px = p.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False); im = Image.frombytes('RGB', (px.width, px.height), px.samples)
    for c in caixas:
        g = 1.5 if k in ('tp', 'fu') else 0; x = [int((c[0] + g - p.rect.x0) * z), int((c[1] + g - p.rect.y0) * z), int((c[2] - g - p.rect.x0) * z), int((c[3] - g - p.rect.y0) * z)]
        x = [max(0, x[0]), max(0, x[1]), min(im.width, x[2]), min(im.height, x[3])]
        if x[2] - x[0] > 6 and x[3] - x[1] > 6: o[chave(k, [pg, c])] = mini(im.crop(x))
    return k, o
if __name__ == '__main__':
    base, pasta, ocr, gr, sai = sys.argv[1:6]; os.makedirs(sai, exist_ok=True); T = defaultdict(dict)
    for i in json.load(open(base, encoding='utf8')):
        if i['im'] and i['im'][2] != 'arq' and not (i['h'] and not i['c']): k = i['im'][3] if len(i['im']) > 3 else i['k']; T[(k, i['im'][0])][tuple(i['im'][1])] = 1
    so = set(sys.argv[6:]); J = [(k, pg, [list(c) for c in cs], f"{pasta}/{L.LISTA[k][0]}.pdf" if k in L.LISTA else '', ocr) for (k, pg), cs in sorted(T.items()) if not so or k in so]
    R = defaultdict(dict); n = 0
    with Pool(7) as P:
        for k, o in P.imap_unordered(pagina, J, chunksize=6):
            R[k].update(o); n += 1
            if n % 200 == 0: print(n, 'de', len(J), 'páginas', flush=True)
    for k, o in R.items(): pickle.dump(o, open(f'{sai}/{k}.pkl', 'wb')); print(k, len(o), 'fotos', sum(v is None for v in o.values()), 'vazias', sum(len(v or b'') for v in o.values()) // 1024, 'KB')
