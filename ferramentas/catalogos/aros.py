# AROS QUE OS CATÁLOGOS DE CALOTA TRAZEM PARA CADA CARRO -> ../tabelas/aros.json : {id do carro: [13, 14]}
# uso: python aros.py BASE.json
import sys, json, re; from collections import Counter, defaultdict
R = defaultdict(Counter)
for i in json.load(open(sys.argv[1], encoding='utf8')):
    if i['p'] not in ('calota', 'roda', 'sobre-aro', 'subcalota'): continue
    t = ' '.join([i['n'], i['t'], i['x']] + [f'{a} {b}' for a, b in i['e']]).upper()
    a = {int(x) for x in re.findall(r'\bARO ?:?(1[2-9]|2\d)\b', t)}
    if len(a) == 1:
        for c in i['c']: R[c[0]][next(iter(a))] += 1 if c[3] else 2
S = {k: sorted(a for a, n in q.items() if n >= 2 and n >= max(q.values()) * .12) for k, q in R.items()}; S = {k: v for k, v in sorted(S.items()) if v}
json.dump(S, open('../tabelas/aros.json', 'w', encoding='utf8'), separators=(',', ':')); print(len(S), 'carros', list(S.items())[:12])
