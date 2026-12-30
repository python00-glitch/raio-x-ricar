# MONTA O SITE DE DOWNLOAD. Uso: python montar_site.py "Raio-X-RiCar.apk" PASTA_DE_SAIDA https://ENDERECO https://ENDERECO-DOS-ARQUIVOS
# Sai em duas pastas, porque o plano gratuito da Vercel aceita até 100 MB por envio: site/ (página e app) e arquivos/ (o APK).
import json, os, re, shutil, sys
import segno
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(AQUI)); APK, D, SITE, ARQ = sys.argv[1:5]; S = f'{D}/site'; R = f'{D}/arquivos'
def limpa(p):                                               # esvazia sem perder a ligação com a Vercel (.vercel)
    os.makedirs(p, exist_ok=True)
    for f in os.listdir(p):
        if f == '.vercel': continue
        q = f'{p}/{f}'; shutil.rmtree(q) if os.path.isdir(q) else os.remove(q)
def grava(p, t): open(p, 'w', encoding='utf8', newline='\n').write(t)
limpa(S); limpa(R); os.makedirs(f'{S}/app')
for f in ('css', 'data', 'fonts', 'img', 'js', 'modelos', 'vendor'): shutil.copytree(f'{APP}/{f}', f'{S}/app/{f}', ignore=shutil.ignore_patterns('_marcos.json', 'package.json'))
for f in ('sw.js', 'arquivos.json', 'manifest.webmanifest'): shutil.copy(f'{APP}/{f}', f'{S}/app/{f}')
grava(f'{S}/app/index.html', re.sub(r'<meta name="claude:search"[^>]*>\n?', '<meta name="robots" content="noindex">\n', open(f'{APP}/index.html', encoding='utf8').read()))
shutil.copytree(f'{AQUI}/img', f'{S}/img'); shutil.copy(f'{AQUI}/site.css', S)
h = open(f'{AQUI}/index.html', encoding='utf8').read(); q = segno.make(SITE + '/', error='m').svg_inline(scale=4, border=0, dark='#04135c')
grava(f'{S}/index.html', h.replace('{{SITE}}', SITE).replace('{{APK}}', ARQ + '/Raio-X-RiCar.apk').replace('{{QR}}', q))
m = json.load(open(f'{APP}/manifest.webmanifest', encoding='utf8')); m.update(id='/app/index.html', start_url='/app/index.html', scope='/'); [i.update(src='/app/' + i['src']) for i in m['icons']]; grava(f'{S}/manifest.webmanifest', json.dumps(m, ensure_ascii=False, indent=2))
grava(f'{S}/robots.txt', 'User-agent: *\nDisallow: /\n')
seg = [{'key': 'X-Content-Type-Options', 'value': 'nosniff'}, {'key': 'X-Robots-Tag', 'value': 'noindex, nofollow'}, {'key': 'Referrer-Policy', 'value': 'strict-origin-when-cross-origin'}, {'key': 'X-Frame-Options', 'value': 'DENY'}, {'key': 'Permissions-Policy', 'value': 'camera=(), microphone=(), geolocation=(), payment=()'}]
grava(f'{S}/vercel.json', json.dumps({'trailingSlash': True, 'headers': [{'source': '/(.*)', 'headers': seg}]}, indent=2))
shutil.copy(APK, f'{R}/Raio-X-RiCar.apk'); grava(f'{R}/index.html', f'<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Raio-X RiCar</title><meta http-equiv="refresh" content="0;url={SITE}/"><p><a href="{SITE}/">Abrir a página do Raio-X RiCar</a></p></html>\n')
grava(f'{R}/vercel.json', json.dumps({'headers': [{'source': '/(.*)', 'headers': seg}, {'source': '/(.*).apk', 'headers': [{'key': 'Content-Type', 'value': 'application/vnd.android.package-archive'}, {'key': 'Content-Disposition', 'value': 'attachment; filename="Raio-X-RiCar.apk"'}]}]}, indent=2))
for p in (S, R): t = [os.path.join(d, f) for d, _, fs in os.walk(p) if '.vercel' not in d for f in fs]; print(os.path.basename(p), len(t), 'arquivos', round(sum(map(os.path.getsize, t)) / 1048576, 1), 'MB')
