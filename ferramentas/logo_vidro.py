# LOGO DA RICAR EM VIDRO: lê o vetor original e calcula relevo, refração e brilho em cima do traço.
# Uso: python logo_vidro.py "LOGO NOVA LOJA 2026.svg" [pasta de prova]
# Precisa de numpy, opencv-python e pillow. Grava img/logo-ricar.webp e img/icone-*.png
import os, re, sys
import cv2, numpy as np
from PIL import Image

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = 3            # pixels por unidade do desenho
X0, Y0, LARG, ALT = 236, 556, 1028, 300                                             # janela do carro + RICAR no vetor

def caminho(d):                                                                     # só há M, L, C e Z, sempre absolutos
    t = re.findall(r'[MLCZ]|-?\d+(?:\.\d+)?(?:e-?\d+)?', d); i, c, p, subs, at = 0, None, None, [], []
    while i < len(t):
        if t[i] in 'MLCZ': c = t[i]; i += 1
        if c == 'Z': c = None; continue
        n = {'M': 2, 'L': 2, 'C': 6}[c]; q = [float(z) for z in t[i:i + n]]; i += n
        if c == 'M': at = [tuple(q)]; subs.append(at); c = 'L'
        elif c == 'L': at.append(tuple(q))
        else:
            a, b, e, f = np.array(at[-1]), *np.array(q).reshape(3, 2)
            for k in np.linspace(0, 1, 25)[1:]: at.append(tuple((1 - k) ** 3 * a + 3 * (1 - k) ** 2 * k * b + 3 * (1 - k) * k * k * e + k ** 3 * f))
    return [s for s in subs if len(s) > 2]

def mascara(subs, dx=0, dy=0, corte=None):                                          # janela interna por alternância; 4x4 amostras por pixel
    k = S * 4; m = np.zeros((ALT * k, LARG * k), np.uint8)
    for s in subs:
        p = ((np.array(s) + [dx - X0, dy - Y0]) * k * 16).round().astype(np.int32); a = np.zeros_like(m); cv2.fillPoly(a, [p], 255, cv2.LINE_8, 4); m ^= a
    if corte: m[int((corte - Y0) * k):] = 0
    return cv2.resize(m, (LARG * S, ALT * S), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

def ler(svg):
    s = open(svg, encoding='utf8').read(); L = re.findall(r'<path fill="#004aad" d="([^"]+)"', s); assert len(L) == 4
    carro = np.maximum(mascara(caminho(L[2]), corte=731.6), mascara(caminho(L[3]), corte=731.6))
    letras = [(float(x), d) for x, y, d in re.findall(r'<g transform="translate\(([\d.]+), (440\.77\d*)\)">\s*<g>\s*<path d="([^"]+)"', s)]; assert len(letras) == 5
    nome = np.max([mascara(caminho(d), 172 + x, 401 + 440.77) for x, d in letras], axis=0)
    y = 802.5; ret = lambda a, b: [[(a, y), (b, y), (b, y + 6), (a, y + 6)]]         # no original um traço está 5 unidades mais baixo que o outro; aqui ficam alinhados
    return carro, nome, np.maximum(mascara(ret(251.2, 405.7)), mascara(ret(1094.3, 1248.8)))

bl = lambda a, r: cv2.GaussianBlur(a, (0, 0), r)
sobe = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

def vidro(m, raio, claro, tinta, corpo, brilho=1.):
    """m = recorte (0 a 1); raio = largura da borda arredondada; corpo = quanto o miolo tampa o fundo. Devolve cor e transparência"""
    H, W = m.shape; d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5); t = np.clip(d / raio, 0, 1)
    h = bl(raio * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)), raio * .2)
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=1 / 8), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=1 / 8); z = 1 / np.sqrt(1 + gx * gx + gy * gy); nx, ny = -gx * z, -gy * z
    c1, c2 = (np.array(c, np.float32) / 255 for c in (claro, tinta)); borda = np.exp(-(d / (raio * .42)) ** 2)      # vidro é denso na borda e limpo no miolo
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]; xx = np.linspace(0, 1, W, dtype=np.float32)[None]
    cima, baixo = np.clip(-ny * .85 - nx * .5, 0, 1), np.clip(ny * .85 + nx * .35, 0, 1)
    alto = np.exp(-((d - raio * .2) / (raio * .13)) ** 2) * cima ** 1.3                # fio de luz por dentro da borda de cima
    sai = np.exp(-((d - raio * .34) / (raio * .26)) ** 2) * baixo ** 1.1               # luz que entra em cima, atravessa e acende a borda de baixo
    ponto = np.clip(nx * -.36 + ny * -.62 + z * .70, 0, 1) ** 60
    faixa = np.exp(-((yy * H / W * 3.2 + xx * .9 - .60) / .10) ** 2) * .55 + np.exp(-((yy * H / W * 3.2 + xx * .9 - .86) / .035) ** 2) * .38      # reflexo de janela, em diagonal
    faixa = faixa * sobe(d, raio * .25, raio * .8)
    mistura = np.clip(borda * .55 + sai * .8 + faixa * .8 + (1 - yy) * .42, 0, 1)[..., None]; cor = c2 * (1 - mistura) + c1 * mistura
    escuro = np.exp(-((d - raio * .62) / (raio * .26)) ** 2) * cima * .34; cor = cor * (1 - escuro[..., None])
    luz = np.clip(alto * 1.1 + ponto * .9, 0, 1) * brilho; cor = cor * (1 - luz[..., None]) + luz[..., None]
    a = np.clip(corpo + borda * .42 + sai * .5 + faixa * .55 + luz, 0, 1) * m
    return np.clip(cor, 0, 1), a

def lateral(m, prof, cor, a):                                                        # espessura do vidro, vista por baixo
    v = m.copy()
    for k in range(1, prof + 1): v = np.maximum(v, np.roll(m, k, axis=0))
    v = np.clip(v - m, 0, 1); g = np.clip(np.roll(m, prof, axis=0) - np.roll(m, prof - 2, axis=0), 0, 1)[..., None]; c = np.array(cor, np.float32) / 255
    return np.zeros(m.shape + (3,), np.float32) + c * (1 - g) + g * np.array([.72, .92, 1], np.float32), v * a

def por(base, cor, a): c, b = base; a = a[..., None]; return cor * a + c * (1 - a), a + b * (1 - a)

AZUL, LIMPO = ((222, 245, 255), (74, 166, 255)), ((255, 255, 255), (232, 245, 255))
def montar(partes, sombra=.55):
    carro, nome, tracos = partes; H, W = carro.shape; tudo = np.maximum(np.maximum(carro, nome), tracos); q = (np.zeros((H, W, 3), np.float32), np.zeros((H, W, 1), np.float32))
    q = por(q, np.zeros((H, W, 3), np.float32) + np.array([0, 3, 40], np.float32) / 255, np.roll(bl(tudo, 2.6 * S), int(4 * S), axis=0) * sombra * (1 - tudo))      # a sombra não aparece através do vidro
    q = por(q, *lateral(carro, round(2.4 * S), (16, 84, 214), .85)); q = por(q, *vidro(carro, 13 * S, *AZUL, .5))
    if tracos.any(): q = por(q, *vidro(tracos, 3 * S, *AZUL, .7))
    q = por(q, *lateral(nome, round(2 * S), (70, 140, 232), .9)); q = por(q, *vidro(nome, 6.4 * S, *LIMPO, .9))
    c, a = q; return np.dstack([np.where(a > 1e-4, c / np.maximum(a, 1e-4), 0), a])

def imagem(v): return Image.fromarray((np.clip(v, 0, 1) * 255).round().astype(np.uint8), 'RGBA')

def reduz(v, w):                                                                     # reduz com a cor multiplicada, para a borda não escurecer
    h = round(v.shape[0] * w / v.shape[1]); p = np.dstack([v[..., :3] * v[..., 3:], v[..., 3]]); p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA)
    a = p[..., 3:]; return imagem(np.dstack([np.where(a > 1e-4, p[..., :3] / np.maximum(a, 1e-4), 0), a]))

def fundo(n):                                                                         # azul do app com a luz vindo de cima
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n; c = lambda *q: np.array(q, np.float32) / 255; e = lambda cx, cy, r: np.clip(1 - np.hypot(x - cx, (y - cy) * 1.15) / r, 0, 1)[..., None] ** 2
    k = y[..., None]; f = c(34, 104, 214) * (1 - k) + c(3, 14, 84) * k; f = f + e(.5, .0, .9) * c(52, 96, 40) + e(.5, .52, .5) * c(8, 48, 96); return imagem(np.dstack([np.clip(f, 0, 1), np.ones((n, n))]))

def frente(partes, n, esc=1., feito=montar):                                          # carro em cima e nome maior embaixo, para ler no tamanho de ícone
    carro, nome, tracos = partes; nada = np.zeros_like(carro); im = Image.new('RGBA', (n, n))
    for p, w, cy in (((carro, nada, nada), .86, .43), ((nada, nome, nada), .62, .625)): l = reduz(apara(feito(p)), round(n * w * esc)); im.alpha_composite(l, ((n - l.width) // 2, round(n * (.5 + (cy - .52) * esc + (.02 if esc == 1 else 0)) - l.height / 2)))
    return im

def icone(partes, n): im = fundo(n); im.alpha_composite(frente(partes, n)); return im.convert('RGB')

def apara(v): L = np.where(v[..., 3] > .02); return v[L[0].min():L[0].max() + 1, L[1].min():L[1].max() + 1]

if __name__ == '__main__':
    partes = ler(sys.argv[1]); pasta = sys.argv[2] if len(sys.argv) > 2 else f'{APP}/img'; os.makedirs(pasta, exist_ok=True)
    l = reduz(apara(montar(partes)), 840); l.save(f'{pasta}/logo-ricar.webp', quality=88, alpha_quality=95, method=6); m = icone(partes, 1024)
    for n in (512, 192, 180): m.resize((n, n), Image.LANCZOS).save(f'{pasta}/icone-{n}.png', optimize=True)
    print(l.size, {f: os.path.getsize(f'{pasta}/{f}') // 1024 for f in ['logo-ricar.webp', 'icone-512.png', 'icone-192.png', 'icone-180.png']}, 'KB')
