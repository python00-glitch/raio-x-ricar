# MONTA OS PACOTES DO APP: data/cat/<marca>.bin (JSON comprimido) + data/catalogo.json (índice) + img/cat/<n>.webp (folhas de fotos)
# uso: python empacotar.py BASE.json GRAMPOS.json PASTA_MINI PASTA_FOTOS_GRAMPOS [--sem-fotos]
import sys, json, gzip, io, os, re, pickle; from collections import Counter, defaultdict; from concurrent.futures import ProcessPoolExecutor
import numpy as np; from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(AQUI, '..', '..')
import fotos as FT; from ajustes import ajustar
CEL, COL, POR, QUAL = 144, 8, 160, 46      # 160 por folha: a página privada aceita até 512 arquivos
FONTE = {'ai': ('Automotive Imports', 'Automotive Imports'), 'gc': ('Grid', 'Grid Calotas'), 'gf': ('Grid', 'Grid Frisos'), 'gt': ('Grid', 'Grid Tapetes'), 'rt': ('Retrovex', 'Faróis Rtech'), 'ls': ('Retrovex', 'LS Lanternas'),
         'tp': ('Tarponn', 'Tarponn'), 'mc': ('Marçon', 'Marçon'), 'fu': ('Furacão', 'Furacão'), 'ip': ('Ipebral', 'Ipebral'), 'rc': ('Rainha das Sete', 'Rainha das Sete Chicotes'), 'rb': ('Rainha das Sete', 'Rainha das Sete Reparo de bico'),
         'rp': ('Rainha das Sete', 'Rainha das Sete Pré-filtro'), 'rf': ('Rainha das Sete', 'Rainha das Sete Fusíveis'), 'hf': ('Hella', 'Hella Faróis'), 'he': ('Hella', 'Hella Eletrônicos'), 'fr': ('Frisart', 'Frisart'), 'ds': ('DSC', 'DSC'),
         'bl': ('Blawer', 'Blawer 2019'), 'el': ('RCA', 'Calotas Elitte'), 'ga': ('Grid', 'Grid Aerofólios'), 'rv': ('Retrovex', 'Retrovex Retrovisores'), 'pl': ('Plastcar', 'Plastcar Grampos 2018')}
def folha(a):
    n, cel = a; w = -(-len(cel) // COL); fl = Image.new('RGB', (COL * CEL, w * CEL), 'white')
    for i, b in enumerate(cel):
        im = Image.open(io.BytesIO(b)).convert('RGB'); r = min((CEL - 6) / im.width, (CEL - 6) / im.height, 1.6)
        im = im.resize((max(1, round(im.width * r)), max(1, round(im.height * r))), Image.LANCZOS); fl.paste(im, (i % COL * CEL + (CEL - im.width) // 2, i // COL * CEL + (CEL - im.height) // 2))
    fl.save(os.path.join(APP, 'img/cat', f'{n}.webp'), quality=QUAL, method=4); return w
def impressao(b):
    im = Image.open(io.BytesIO(b)).convert('L'); r = im.width / im.height; v = np.asarray(im.resize((20, 20), Image.BILINEAR), dtype=np.float32); return r, v.ravel()
def lote(bs): return [impressao(b) for b in bs]
if __name__ == '__main__':
    base, gram, mini, gfotos = sys.argv[1:5]; semfoto = '--sem-fotos' in sys.argv
    S = json.load(open(base, encoding='utf8')) + json.load(open(gram, encoding='utf8')); V = json.load(open(f'{APP}/data/veiculos.json', encoding='utf8')); P = json.load(open(f'{APP}/data/pecas.json', encoding='utf8'))
    v = {x['id']: x for x in V['veiculos']}; ordp = {p['id']: i for i, p in enumerate(P['pecas'])}; marcas = [m['id'] for m in V['marcas']]
    S = [ajustar(i) for i in S if not (i['h'] and not i['c'])]
    # ---- fotos
    M = {}
    for f in os.listdir(mini): M.update({a: b for a, b in pickle.load(open(f'{mini}/{f}', 'rb')).items() if b})
    for i in S:
        i['ft'] = None
        if not i['im']: continue
        if i['im'][2] == 'arq':
            q = f"pl|{i['im'][1]}"
            if q not in M: M[q] = FT.mini(Image.open(f"{gfotos}/{i['im'][1]}"))
        else: q = FT.chave(i['im'][3] if len(i['im']) > 3 else i['k'], i['im'])
        if M.get(q): i['ft'] = q
    usa = list(dict.fromkeys(i['ft'] for i in S if i['ft']))
    with ProcessPoolExecutor(7) as E:
        H = dict(zip(usa, (x for r in E.map(lote, [[M[q] for q in usa[a:a + 400]] for a in range(0, len(usa), 400)]) for x in r)))
    # a mesma foto repetida (catálogo usa o mesmo desenho para vários códigos) vira uma só
    dono, grupos = {}, defaultdict(list)
    for i in S:
        if i['ft'] and i['ft'] not in dono:
            q = i['ft']; r, a = H[q]; g = grupos[(i['k'], i['p'])]; j = None
            if g:
                Z = g[0][:len(g[1])]; d = np.abs(Z - a).mean(axis=1) + 60 * np.abs(np.array(g[2]) - r); b = int(d.argmin()); j = g[1][b] if d[b] < 2.2 else None
            if j is None:
                if not g: g.extend([np.empty((64, 400), np.float32), [], []])
                if len(g[1]) == len(g[0]): g[0] = np.concatenate([g[0], np.empty_like(g[0])])
                g[0][len(g[1])] = a; g[1].append(q); g[2].append(r); j = q
            dono[q] = j
    def lugar(i):
        c = i['c'][0] if i['c'] else None; m = v[c[0]] if c else None
        return (ordp.get(i['p'], 999), marcas.index(m['m']) if m else 50, m['n'] if m else '', m['de'] if m else 0, i['f'], i['v'][0][0])
    S.sort(key=lugar); pos = {}
    for i in S:
        if i['ft']: pos.setdefault(dono[i['ft']], len(pos))
    ql = list(pos); print(len(usa), 'fotos;', len(ql), 'diferentes;', -(-len(ql) // POR), 'folhas', flush=True)
    linhas = []
    if semfoto: linhas = [-(-min(POR, len(ql) - n * POR) // COL) for n in range(-(-len(ql) // POR))]
    else:
        d = os.path.join(APP, 'img/cat'); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            if re.fullmatch(r'\d+\.webp', f): os.remove(f'{d}/{f}')
        with ProcessPoolExecutor(7) as E: linhas = list(E.map(folha, [(n, [M[q] for q in ql[n * POR:(n + 1) * POR]]) for n in range(-(-len(ql) // POR))], chunksize=4))
    # ---- pacotes
    for i in S:
        if i['p'] not in ordp: i['p'] = {'pivo-limp': 'galhada'}.get(i['p'], 'outros')      # peça que não existe em pecas.txt
        if not i['f'].strip(): i['f'] = FONTE[i['k']][0]                                      # sem fabricante no catálogo: mostra quem distribui
    fab = [f for f, _ in Counter(i['f'] for i in S).most_common()]; fi = {f: n for n, f in enumerate(fab)}; ks = list(FONTE); W = defaultdict(list)
    for n, i in enumerate(S):
        ms = {v[c[0]]['m'] for c in i['c']} | set(m for m in i['m'] if m in marcas)
        for m in ms or {'geral'}: W[m].append(n)
    os.makedirs(f'{APP}/data/cat', exist_ok=True); tot = 0; tam = {}
    for m, L in W.items():
        ti, li = {}, []
        def tx(s): return ti.setdefault(s, len(ti)) if s else -1
        for n in L:
            i = S[n]; c = []
            for a, de, ate, d in i['c']:                     # só o que muda em relação aos anos do carro
                x = v[a]; q = [a] if (de or 0) <= x['de'] and (ate or 9999) >= x['ate'] and not d else [a, max(de or 0, x['de']), min(ate or 9999, x['ate'])] + ([1] if d else [])
                c.append(q[0] if len(q) == 1 else q)
            r = [n, ks.index(i['k']), i['im'][0] if i['im'] else 0, fi[i['f']], ordp.get(i['p'], -1), tx(i['n']), '|'.join(a + (f'~{b}' if b else '') for a, b in i['v']), i['t'], '|'.join(f'{a}={b}' for a, b in i['e']), '|'.join(i['o']), pos[dono[i['ft']]] if i['ft'] else -1, c]
            mm = [a for a in i['m'] if a in marcas]; ex = i.get('pp')
            if mm or ex or i['u'] or i['x']: r.append([marcas.index(a) for a in mm])
            if ex or i['u'] or i['x']: r += [1 if i['u'] else 0, [ordp[a] for a in ex or [] if a in ordp], tx(i['x'])]
            li.append(r)
        b = gzip.compress(json.dumps(dict(t=list(ti), i=li), ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0); open(f'{APP}/data/cat/{m}.bin', 'wb').write(b); tot += len(b); tam[m] = len(b) // 1024
    cont = defaultdict(Counter)
    for i in S:
        for c in {c[0] for c in i['c']}:
            for p in {i['p'], *(i.get('pp') or [])}: cont[c][p] += 1
    json.dump(dict(total=len(S), codigos=sum(len(i['v']) for i in S), fabricantes=fab, fontes=[FONTE[k] for k in ks], por=POR, col=COL, linhas=linhas[-1:], folhas=len(linhas), pacotes={m: len(L) for m, L in W.items()},
                   carros={c: {ordp[p]: n for p, n in q.items() if p in ordp} for c, q in sorted(cont.items())}), open(f'{APP}/data/catalogo.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(len(S), 'fichas;', tot // 1024, 'KB em', len(W), 'pacotes', sorted(tam.items(), key=lambda x: -x[1])[:12], '; índice', os.path.getsize(f'{APP}/data/catalogo.json') // 1024, 'KB')
    if not semfoto: z = [os.path.getsize(f'{APP}/img/cat/{n}.webp') for n in range(len(linhas))]; print('folhas', sum(z) // 1024, 'KB; média', sum(z) // len(z) // 1024, 'KB; maior', max(z) // 1024)
