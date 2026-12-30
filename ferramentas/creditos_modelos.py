# Gera data/modelos.json (qual carro tem modelo 3D real + crédito ao autor). uso: python creditos_modelos.py lista1.txt cand.json
import json, sys, os, html
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
cand = {c[0][:7]: c for c in json.load(open(sys.argv[2], encoding='utf-8'))}
V = {v['id']: v for v in json.load(open(base + '/data/veiculos.json', encoding='utf-8'))['veiculos']}
APROX = {134: 'versão de 3 portas', 216: 'cabine dupla de outro ano', 217: 'versão esportiva da mesma geração', 437: 'versão perua', 459: 'versão sedã', 374: 'versão esportiva da mesma geração', 187: 'outra versão da mesma geração'}
LIC = {'by': 'CC BY 4.0', 'by-sa': 'CC BY-SA 4.0', 'cc0': 'CC0'}
out = {}
for l in open(sys.argv[1], encoding='utf-8'):
    p = l.split()
    if len(p) < 2: continue
    c = cand[p[0]]; assert c[2] in LIC, c[:4]
    ids = [int(i) for i in p[1].split(',')]
    for i in ids:
        out[i] = {'f': ids[0], 't': html.unescape(c[1]).strip(), 'a': c[3], 'l': LIC[c[2]], 'u': c[9]}
        if i in APROX: out[i]['x'] = APROX[i]
json.dump(out, open(base + '/data/modelos.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for i, m in sorted(out.items()): print(i, V[i]['n'], V[i]['g'], V[i]['d'], '|', m['t'][:60], '|', m['a'], '|', m['l'], '' if os.path.exists(f"{base}/modelos/{m['f']}.bin") else 'SEM ARQUIVO')
