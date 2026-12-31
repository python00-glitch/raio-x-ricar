# REFAZ data/cat/ E data/catalogo.json COM AS REGRAS DE ajustes.py, sem precisar dos PDFs e sem mexer nas fotos
# uso: python reaplicar.py [--ver]   (com --ver só mostra o que mudaria)
import sys, json, gzip, glob, os; from collections import Counter, defaultdict
from ajustes import ajustar
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); P = [p['id'] for p in json.load(open(f'{APP}/data/pecas.json', encoding='utf8'))['pecas']]; V = json.load(open(f'{APP}/data/veiculos.json', encoding='utf8'))
ordp = {p: n for n, p in enumerate(P)}; marcas = [m['id'] for m in V['marcas']]; dono = {v['id']: v['m'] for v in V['veiculos']}; cat = json.load(open(f'{APP}/data/catalogo.json', encoding='utf8')); S = {}
for f in glob.glob(f'{APP}/data/cat/*.bin'):
    x = json.loads(gzip.decompress(open(f, 'rb').read())); T = lambda n: x['t'][n] if n >= 0 else ''
    for a in x['i']:
        if a[0] in S: continue
        id_, k, pg, fab, p, n, cods, txt, esp, orig, foto, carros, *r = a; ms, uni, mais, sec = [*r, *[[], 0, [], -1][len(r):]]
        S[id_] = dict(id=id_, k=k, pg=pg, fab=fab, p=P[p] if p >= 0 else '', n=T(n), v=[(c.split('~') + [''])[:2] for c in cods.split('|')], t=txt, e=[q.split('=', 1) if '=' in q else ['', q] for q in esp.split('|')] if esp else [], esp=esp, o=orig, foto=foto, c=carros, m=ms, u=uni, pp=[P[q] for q in mais], x=T(sec))
antes = {i: (a['p'], tuple(a['pp']), len(a['c'])) for i, a in S.items()}; mudou = Counter(); exemplos = defaultdict(list)
for i, a in S.items():
    e0 = [list(q) for q in a['e']]; ajustar(a)
    if a['e'] != e0: a['esp'] = '|'.join([a['esp']] * bool(a['esp']) + [f'{q}={w}' for q, w in a['e'][len(e0):]])
    if a['p'] != antes[i][0]: mudou[f"{antes[i][0]} -> {a['p']}"] += 1
    if a['pp'] != list(antes[i][1]): mudou['entrou também em ' + ' '.join(a['pp'])] += 1
    if len(a['c']) != antes[i][2]: mudou['perdeu carro errado'] += 1
print(len(S), 'fichas;', sum(mudou.values()), 'acertos'); [print(f'  {n:5} {q}') for q, n in mudou.most_common()]
tem = {q for a in S.values() for q in [a['p'], *a['pp']]}; print('peças ainda sem ficha:', ' '.join(p for p in P if p not in tem))
if '--ver' in sys.argv: sys.exit()
W = defaultdict(list); cont = defaultdict(Counter)
for n in sorted(S):
    a = S[n]; cs = [c[0] if isinstance(c, list) else c for c in a['c']]
    for m in {dono[c] for c in cs} | {marcas[q] for q in a['m']} or {'geral'}: W[m].append(a)
    for c in set(cs):
        for p in {a['p'], *a['pp']}: cont[c][ordp[p]] += 1
for f in glob.glob(f'{APP}/data/cat/*.bin'): os.remove(f)
for m, L in W.items():
    ti, li = {}, []; tx = lambda s: ti.setdefault(s, len(ti)) if s else -1
    for a in L:
        r = [a['id'], a['k'], a['pg'], a['fab'], ordp.get(a['p'], -1), tx(a['n']), '|'.join(c + (f'~{o}' if o else '') for c, o in a['v']), a['t'], a['esp'], a['o'], a['foto'], a['c']]
        if a['m'] or a['pp'] or a['u'] or a['x']: r.append(a['m'])
        if a['pp'] or a['u'] or a['x']: r += [1 if a['u'] else 0, [ordp[q] for q in a['pp']], tx(a['x'])]
        li.append(r)
    open(f'{APP}/data/cat/{m}.bin', 'wb').write(gzip.compress(json.dumps(dict(t=list(ti), i=li), ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
cat['pacotes'] = {m: len(L) for m, L in W.items()}; cat['carros'] = {str(c): dict(sorted(q.items())) for c, q in sorted(cont.items())}
json.dump(cat, open(f'{APP}/data/catalogo.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(W), 'pacotes gravados')
