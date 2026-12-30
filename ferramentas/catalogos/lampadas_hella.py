# TABELA DE LÂMPADAS DA HELLA (modelo x posição) -> ../tabelas/lampadas_hella.json : [{m, t, c:[[id,de,ate,duvida]], l:{posição: tipo}}]
import sys, re, json; from collections import Counter
import leitores as L, ligar as G
COL = ['fb', 'fa', 'fn', 'ld', 'pd', 'pl', 'lt', 'pt', 'fr', 're', 'te', 'pc']
TIPO = re.compile(r'^(H\d{1,2}[A-Z]?|HB\d[A]?|HIR\d|D\d[SR]|P[YR]?\d+[/\d]*W?|P\d+/\d+W|W[YP]?\d+[/\dW]*W?|WY\d+W|R\d+W|T\d+W?|C\d+W|HY\d+W|LED|XENON|BA\w+|K|PSX?\w+|PWY?\w+|PC\w+|S\d+|R2|\d+W)/?$', re.I)
d = L.abre(sys.argv[1]); R = []; marca = ''; fora = Counter()
for n in range(11, len(d)):
    ls = L.linhas(d[n], junta=False) if 'junta' in L.linhas.__code__.co_varnames else L.linhas(d[n])
    H = sorted(l.x for l in ls if 70 < l.y < 74 and l.z > 6.8); mod = next((l.x for l in ls if l.t == 'Modelo' and l.y < 80), None)
    if mod is None or len(H) < 13: continue
    xs = H[1:]; ano = xs[0]; xs = xs[1:13]
    corpo = [l for l in ls if l.y > 100 and l.z < 7]
    ys = sorted({round(l.y) for l in corpo}); linhas = {}
    for l in corpo: linhas.setdefault(min(ys, key=lambda y: abs(y - l.y)), []).append(l)
    rec = None
    for y in sorted(linhas):
        q = linhas[y]; nome = ' '.join(l.t for l in sorted(q, key=lambda l: l.x) if l.x < ano - 8); br = [l for l in q if l.c == 'ffffff']
        if br: marca = ' '.join(l.t for l in br); rec = None; continue
        an = ' '.join(l.t for l in q if ano - 8 <= l.x < xs[0] - 6); cel = {}
        for l in q:
            if l.x >= xs[0] - 6: k = min(range(12), key=lambda i: abs(xs[i] - l.x)); cel[COL[k]] = (cel.get(COL[k], '') + ' ' + l.t).strip()
        tip = {k: v for k, v in cel.items() if not re.fullmatch(r'[\d /.-]{4,}', v)}
        cod = {k: v for k, v in cel.items() if k not in tip}
        if tip and (len(tip) >= 2 or an) and not (rec and rec['y'] and y - rec['y'] < 9 and not an):
            rec = dict(m=marca, t=nome, a=an, l=tip, o=cod, y=y, pg=n + 1); R.append(rec)
        elif rec and y - rec['y'] < 24:
            if nome: rec['t'] += ' ' + nome
            if an: rec['a'] += ' ' + an
            for k, v in tip.items():
                if rec['l'].get(k, '').endswith('/'): rec['l'][k] += v
                elif k not in rec['l']: rec['l'][k] = v
for r in R:
    r.pop('y'); r['l'] = {k: re.sub(r'\s*/\s*', '/', v).strip('/ ') if not re.search(r'P\d+/\d', v) else v.strip() for k, v in r['l'].items()}
    a = re.sub(r'(\d{4}) ?>$', r'\1/...', r['a'].strip()); a = re.sub(r'^> ?(\d{4})$', r'/\1', a); a = re.sub(r'(\d{4}) ?[>-] ?(\d{4})', r'\1/\2', a)
    r['c'] = G.liga(f"{r['m']} {r['t']} {a}", r['m'])['c']
json.dump(R, open('../tabelas/lampadas_hella.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(R), 'linhas;', sum(bool(r['c']) for r in R), 'com carro;', len({c[0] for r in R for c in r['c']}), 'carros')
print(Counter(v for r in R for v in r['l'].values()).most_common(70))
for r in R[::97]: print(r['pg'], r['m'], '|', r['t'], '|', r['a'], '|', r['l'], [c[:3] for c in r['c']][:4])
print(Counter((r['m']) for r in R if not r['c']).most_common(30))
