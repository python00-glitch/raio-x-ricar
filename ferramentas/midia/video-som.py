# TRILHA E EFEITOS DO VÍDEO, sintetizados (sem direito autoral de terceiros) e presos aos cortes. Uso: python video-som.py PASTA   (lê voz48.wav, grava musica.wav e efeitos.wav)
import sys, wave
import numpy as np
SR = 48000; DUR = 43.0; N = int(DUR * SR); O = .25; P = sys.argv[1]; rng = np.random.default_rng(11); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def filtro(x, lo=None, hi=None, q=6):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    if hi: X = X / np.sqrt(1 + (f / hi) ** q)
    if lo: X = X * (f / lo) ** 3 / np.sqrt(1 + (f / lo) ** 6)
    return np.fft.irfft(X, len(x))
def sala(x, d=1.4, mix=.3, hi=6000):
    n = int(d * SR); r = filtro(rng.normal(size=n), 200, hi) * np.exp(-np.arange(n) / SR / (d / 5)); L = len(x) + n; y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(r / np.sqrt((r ** 2).sum()), L), L); z = np.zeros(L); z[:len(x)] = x; return z + y * mix
class Mesa:
    def __init__(s): s.b = np.zeros((N, 2))
    def por(s, x, t, g=1., p=0.):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, N - i)]; s.b[i:i + len(x), 0] += x * g * np.sqrt((1 - p) / 2) * 1.414; s.b[i:i + len(x), 1] += x * g * np.sqrt((1 + p) / 2) * 1.414
    def grava(s, nome, pico=.9):
        x = np.tanh(s.b * 1.05); x = x / np.abs(x).max() * pico
        with wave.open(f'{P}/{nome}', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
# ---- timbres
def bumbo(): t = T(.36); return np.sin(2 * np.pi * (46 * t + 120 * .032 * (1 - np.exp(-t / .032)))) * np.exp(-t / .13) + filtro(rng.normal(size=len(t)), 2000) * np.exp(-t / .004) * .25
def palma():
    t = T(.26); x = filtro(rng.normal(size=len(t)), 900, 8000); e = sum(np.where(t >= a, np.exp(-(t - a) / .012), 0) for a in (0, .011, .022)) * .5 + np.where(t >= .03, np.exp(-(t - .03) / .07), 0); x = x * e; return sala(x / np.abs(x).max(), .5, .25)
def chimbal(d=.03): t = T(.14); x = filtro(rng.normal(size=len(t)), 7500) * np.exp(-t / d); return x / np.abs(x).max()
def serra(m, d, corte=2400, vozes=(-.09, -.03, .04, .1)):
    t = T(d); x = sum(sum(np.sin(2 * np.pi * hz(m + v) * k * t + v * 40 + k) / k for k in range(1, int(min(26, corte * 2.2 / hz(m))) + 1)) for v in vozes) / len(vozes); return filtro(x, 60, corte, 4)
def baixo(m, d): t = T(d); f = hz(m); x = np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) + .25 * np.sin(6 * np.pi * f * t); return np.tanh(x * 1.3) * np.minimum(1, np.minimum(t / .005, (d - t) / .03))
def dedilhado(m, d=.5, k=.13): x = serra(m, d, 4200, (-.05, .05)); t = T(d); return x * np.exp(-t / k) * np.minimum(1, t / .003)
def colchao(m, d): x = serra(m, d, 1300); t = T(d); return x * np.minimum(1, np.minimum(t / .25, (d - t) / .2))
# ---- música: o tempo é escolhido para as duas viradas caírem nos cortes (4,17 s e 30,81 s, 14 compassos)
A, B = 3.92 + O, 30.56 + O; b = (B - A) / 56; K, C, H1, H2 = bumbo(), palma(), chimbal(.022), chimbal(.06); ritmo, harm = Mesa(), Mesa(); kt = []
AC = [(45, (57, 60, 64)), (41, (57, 60, 65)), (48, (55, 60, 64)), (43, (55, 59, 62))]; MEL = (0, 2, 1, 2, 0, 2, 1, 2)
def compasso(i, cheio=1., bum=True, extra=False):
    t0 = A + i * 4 * b; r, ac = AC[i % 4]
    for m in ac: harm.por(colchao(m, 4 * b), t0, .10 * cheio, (m % 3 - 1) * .5)
    for s in range(16):
        t = t0 + s * b / 4; m = ac[MEL[s % 8]] + 12 + (12 if s % 8 in (3, 7) else 0)
        if s % 2 == 0 or extra: harm.por(dedilhado(m), t, (.17 if s % 4 == 0 else .12) * cheio, .5 * (-1) ** s)
        if s % 4 == 2: ritmo.por(H2, t, .13 * cheio, .2)
        elif s % 2 == 0: ritmo.por(H1, t, .06, -.2)
        elif extra: ritmo.por(H1, t, .045, .3)
        if s % 4 and bum: harm.por(baixo(r - 12, b / 4 * .92), t, .30)
    if bum:
        for q in range(4): kt.append(t0 + q * b); ritmo.por(K, t0 + q * b, .85)
        for q in (1, 3): ritmo.por(C, t0 + q * b, .27)
t = T(A); grave = (np.sin(2 * np.pi * 55 * t) + .4 * np.sin(2 * np.pi * 82.4 * t)) * np.minimum(1, t / .3) * (.6 + .4 * t / A); harm.por(grave, 0, .22)      # suspense antes da primeira virada
for s in range(int(A / (b / 2)) + 1): ritmo.por(H1, A - (s + 1) * b / 2, .13 if s % 2 else .07, .3 * (-1) ** s)
for s in range(8): ritmo.por(C, A - (8 - s) * b / 4 * .5, .05 + .022 * s)
for i in range(14):
    if i == 5: compasso(i, .55, False)                                    # respira quando a peça começa a abrir
    elif i in (12, 13): compasso(i, .7, False)
    else: compasso(i, 1., True, i >= 8)
for s in range(16): ritmo.por(C, B - (16 - s) * b / 4, .03 + .016 * s)
for i in range(14, 19): compasso(i, 1.1, True, True)
fim = A + 19 * 4 * b
for m in (33, 45, 57, 60, 64, 69): harm.por(sala(colchao(m, 2.2) * np.linspace(1, .2, int(2.2 * SR)), 2.2, .5), fim, .13)
kt.append(fim); ritmo.por(K, fim, 1.)
duck = np.ones(N)
for t0 in kt: i = int(t0 * SR); n = min(int(.24 * SR), N - i); duck[i:i + n] = np.minimum(duck[i:i + n], .35 + .65 * np.linspace(0, 1, n) ** .6)
musica = Mesa(); musica.b = ritmo.b + harm.b * duck[:, None]; print('compassos até', round(fim, 2), 'bpm', round(60 / b, 1)); musica.grava('musica.wav')
# ---- efeitos
E = Mesa(); at = lambda t: t + O
def vento(d, f0, f1, g=1.):
    t = T(d); x = np.zeros(len(t)); r = rng.normal(size=len(t)); n = 24
    for k in range(n):
        c = (k + .5) / n; f = f0 * (f1 / f0) ** c; w = np.exp(-((t / d - c) * n / 1.6) ** 2); x += filtro(r, f * .6, f * 1.6) * w
    x = x / np.abs(x).max(); return x * np.sin(np.pi * np.minimum(1, t / d)) ** 1.2 * g
def pancada(g=1.): t = T(1.1); x = np.sin(2 * np.pi * (34 * t + 90 * .09 * (1 - np.exp(-t / .09)))) * np.exp(-t / .32) + filtro(rng.normal(size=len(t)), 80, 3200) * np.exp(-t / .07) * .7; return sala(x, 1.8, .35) * g
def estalo(f=520, g=1.): t = T(.13); return np.sin(2 * np.pi * (f * t + f * 1.4 * .02 * (1 - np.exp(-t / .02)))) * np.exp(-t / .03) * g
def sino(m=88, g=1.): t = T(1.1); f = hz(m); x = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / q) for k, a, q in ((1, 1, .35), (2.01, .5, .2), (3.02, .3, .12), (5.4, .15, .05))); return sala(x, 1.2, .25) * g
def clique(g=1.): t = T(.05); return filtro(rng.normal(size=len(t)), 1800, 9000) * np.exp(-t / .006) * g
def subida(d, g=1.): t = T(d); k = t / d; x = np.sin(2 * np.pi * np.cumsum(180 * 7 ** k) / SR) * .4 + filtro(rng.normal(size=len(t)), 900) * .5; return x * k ** 2.2 * g
def liga(d=.75, g=1.): t = T(d); k = t / d; f = 110 * 6 ** k; x = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h for h in (1, 1.5, 2, 3)); return sala(x * np.sin(np.pi * k) ** .7, .9, .4) * g
E.por(pancada(), 0, .8); E.por(vento(.5, 5000, 300), 0, .35); E.por(subida(A - 1.0), 1.0, .30)
for c in (1.93, 2.38, 2.8, 3.2): E.por(vento(.22, 900, 6000), at(c) - .12, .4, .4); E.por(pancada(.5), at(c), .35); [E.por(clique(), at(c) + .06 * i, .16, .3 * (-1) ** i) for i in range(5)]
E.por(pancada(1.2), at(3.92), .95); E.por(vento(1.7, 300, 5200), at(4.15), .32); E.por(sino(81), at(4.62), .22); E.por(estalo(300), at(6.94), .5); E.por(vento(.8, 250, 1800), at(7.2), .42); E.por(pancada(.5), at(7.62), .35)
E.por(estalo(900), at(9.2), .5); E.por(sino(93), at(9.2), .12); E.por(liga(.95), at(9.75), .28)
for i, c in enumerate((10.8, 11.46, 12.08, 12.52)): E.por(vento(.26, 700, 5000), at(c) - .16, .4, .5 * (-1) ** i); E.por(pancada(.5), at(c), .34); E.por(estalo(420 + 60 * i), at(c), .3)
E.por(vento(.5, 4000, 400), at(13.05), .45); [E.por(clique(1.2), at(14.52 + .085 * i), .30 - .015 * i, .5 * np.sin(i * 2)) for i in range(11)]; E.por(vento(1.0, 300, 2400), at(14.5), .3)
[E.por(estalo(560 + 55 * j), at(15.35 + .22 * j), .26, -.6 + .2 * j) for j in range(7)]; E.por(vento(.4, 500, 3000), at(17.0), .35); [E.por(sino(m), at(c), .24) for m, c in ((84, 17.3), (88, 17.94), (91, 18.5))]
E.por(vento(.4, 3500, 500), at(19.12), .45); E.por(pancada(.6), at(19.32), .4); [E.por(clique(), at(19.45 + 1.5 * (i / 30) ** 1.9), .15, .4 * (-1) ** i) for i in range(31)]; E.por(estalo(300), at(20.95), .4); E.por(vento(.75, 350, 6500), at(21.68), .55); E.por(pancada(.5), at(22.4), .3)
E.por(pancada(.9), at(22.86), .6); E.por(vento(1.5, 5200, 260), at(22.86), .38); [E.por(clique(), at(22.9 + 1.25 * (i / 30) ** 1.9), .14, .4 * (-1) ** i) for i in range(31)]; E.por(estalo(340), at(24.05), .45)
for c, m in ((25.4, 79), (26.76, 86), (27.5, 83)): E.por(vento(.24, 800, 5200), at(c) - .14, .4); E.por(pancada(.45), at(c), .32)
[E.por(sino(m), at(c), .2) for c, m in ((25.88, 81), (26.92, 88), (27.6, 85))]; E.por(vento(.45, 3200, 300), at(28.45), .4); E.por(estalo(260), at(28.8), .4); E.por(estalo(200), at(29.4), .45); E.por(subida(1.9), at(28.66), .34)
E.por(pancada(1.2), at(30.56), .95); E.por(vento(.8, 6000, 300), at(30.56), .35); [E.por(estalo(480 + 90 * i), at(c), .42, -.5 + .5 * i) for i, c in enumerate((31.64, 32.28, 32.94))]; E.por(vento(.35, 600, 3500), at(33.3), .3)
for c, n in ((33.66, 5), (34.2, 1), (34.88, 5), (35.56, 7), (36.32, 4)): [E.por(clique(1.3), at(c + .055 * i), .24, .2 * (-1) ** i) for i in range(n)]
E.por(estalo(700), at(34.9), .4); E.por(pancada(.9), at(36.95), .55); E.por(sino(81), at(36.95), .24); E.por(sino(88), at(37.1), .2); E.por(sino(93), at(41.0), .16)
E.grava('efeitos.wav', .85)
