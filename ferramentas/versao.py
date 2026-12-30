# Troca a versão guardada no celular (sw.js) e refaz a lista arquivos.json quando algum arquivo do app muda. Rode depois de mexer em js, css, data ou img.
import hashlib, json, os, re
b = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); h = hashlib.sha1(); lista = []
for p in ('index.html', 'css', 'js', 'data', 'vendor', 'fonts', 'img', 'modelos'):
    q = os.path.join(b, p)
    l = [q] if os.path.isfile(q) else sorted(os.path.join(d, a) for d, _, f in os.walk(q) for a in f)
    for a in l: h.update(os.path.relpath(a, b).replace(os.sep, '/').encode()); h.update(open(a, 'rb').read()); lista.append(os.path.relpath(a, b).replace(os.sep, '/'))
json.dump(['./' + x for x in lista if x not in ('data/_marcos.json', 'js/package.json')], open(b + '/arquivos.json', 'w', encoding='utf-8'), separators=(',', ':'))
s = open(b + '/sw.js', encoding='utf-8').read(); v = 'raiox-' + h.hexdigest()[:8]
n = re.sub(r"const V = '[^']*'", f"const V = '{v}'", s)
if n != s: open(b + '/sw.js', 'w', encoding='utf-8', newline='\n').write(n)
print('versão', v, 'nova' if n != s else 'igual')
