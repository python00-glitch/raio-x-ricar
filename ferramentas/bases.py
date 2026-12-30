# Junta os marcos medidos (data/_marcos.json) com as correções à mão e grava data/bases.json (malhas que servem de base para os outros carros)
import json, os
b = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); M = json.load(open(b + '/data/_marcos.json', encoding='utf-8'))
FIX = {109: dict(cx=.225, cy=.665), 49: dict(cx=.25, cy=.665, wx=.43, rx=.73, ry=.95), 320: dict(rx=.735, ry=.955), 351: dict(cx=.235, cy=.665, rx=.745, ry=.95, gx=.895, gy=.745), 36: dict(rx=.9, ry=.955, gx=.975), 62: dict(rx=.88, ry=.945, gx=.965, gy=.69), 161: dict(gx=.895, gy=.75),
  426: dict(gx=.89, gy=.745), 436: dict(gx=.905, gy=.755), 48: dict(gx=.965, gy=.7), 446: dict(cx=.245, cy=.69), 217: dict(cx=.245, cy=.68, rx=.655, gx=.672), 17: dict(cx=.25, rx=.55, ry=.955, gx=.575, gy=.69), 164: dict(cx=.33, cy=.665, wx=.47, wy=.95, rx=.70, ry=.94, gx=.9, gy=.77, b1=.70), 469: dict(cx=.31, cy=.69, wx=.40, wy=.955, rx=.60, ry=.955, gx=.71, gy=.70, b0=.665, b1=.665),
  29: dict(cx=.035, cy=.56, wx=.10, wy=.90, rx=.965, ry=.93, gx=.985, gy=.58, b1=.56), 116: dict(cx=.13, cy=.5, gx=.985, gy=.6, b0=.5, b1=.5), 216: dict(gx=.63), 160: dict(cy=.64, b0=.62, b1=.66), 334: dict(rx=.9, ry=.965, gx=.965), 505: dict(gx=.9, gy=.72, b1=.69), 380: dict(b0=.66, b1=.72), 46: dict(b0=.64, b1=.66), 331: dict(b0=.62), 294: dict(cy=.60, b0=.56), 363: dict(cy=.71), 452: dict(b0=.655, gx=.965, gy=.70, b1=.68), 271: dict(gx=.97, gy=.70, b0=.64, b1=.69), 441: dict(gx=.965, gy=.68, b1=.68), 370: dict(b0=.65, b1=.66), 299: dict(b1=.66), 134: dict(gy=.68, b1=.67), 120: {}, 187: {}, 28: {}}
out = {}
for k, m in M.items():
    m.update(FIX.get(int(k), {})); t = m['topo']; n = len(t)
    if any(m.get(c) is None for c in ('cx', 'cy', 'wx', 'wy', 'rx', 'ry', 'gx', 'gy', 'b0', 'b1')): print('sem marcos', k); continue
    for i in range(1, n - 1):                                   # antena e aerofólio não contam
        v = sorted(t[max(0, i - 1):i + 2])[1]
        if t[i] - v > .035: t[i] = v
    t[0] = min(t[0], t[1]) or t[1]; t[-1] = min(t[-1], t[-2]) or t[-2]
    if int(k) in (17, 216, 217): t = [max(x, .705 if int(k) != 17 else .715) if i / (n - 1) > m['gx'] + .012 else x for i, x in enumerate(t)]    # caçamba: vale a borda
    out[k] = {c: round(m[c], 3) for c in ('cx', 'cy', 'wx', 'wy', 'rx', 'ry', 'gx', 'gy', 'b0', 'b1')} | {'t': [round(x, 3) for x in t]}
json.dump(out, open(b + '/data/bases.json', 'w', encoding='utf-8'), separators=(',', ':')); print(len(out), 'bases')
