# GERA O PROGRAMA DO WINDOWS com o app inteiro dentro. Usa o compilador que já vem no Windows.
# Uso: python montar_exe.py PASTA_DE_TRABALHO "SAIDA.exe"
import os, re, subprocess, sys, zipfile, zlib
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(AQUI)); T, SAIDA = sys.argv[1:3]; CSC = r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
FORA = {'sw.js', 'arquivos.json', 'manifest.webmanifest', 'LEIA-ME.md', 'README.md', 'CREDITOS.md', 'LICENSE', '.gitignore', '.gitattributes', 'data/_marcos.json', 'js/package.json'}
os.makedirs(T, exist_ok=True); n = 0
with zipfile.ZipFile(f'{T}/app.zip', 'w') as z:
    for d, ps, fs in os.walk(APP):
        ps[:] = [p for p in ps if p != 'ferramentas' and not p.startswith('.')]
        for f in sorted(fs):
            c = os.path.relpath(os.path.join(d, f), APP).replace('\\', '/')
            if c in FORA: continue
            b = open(os.path.join(d, f), 'rb').read()
            if c == 'index.html': b = re.sub(r'<meta name="claude:search"[^>]*>\n?|<link rel="manifest"[^>]*>\n?', '', b.decode('utf8')).encode('utf8')
            z.writestr(zipfile.ZipInfo(c, (2026, 1, 1, 0, 0, 0)), b, zipfile.ZIP_DEFLATED if len(zlib.compress(b, 6)) < len(b) * .92 else zipfile.ZIP_STORED); n += 1
m = Image.open(f'{APP}/img/icone-512.png').convert('RGBA'); q = Image.new('L', (2048, 2048)); from PIL import ImageDraw; ImageDraw.Draw(q).rounded_rectangle((0, 0, 2047, 2047), 440, fill=255); m.putalpha(q.resize((512, 512), Image.LANCZOS)); m.save(f'{T}/icone.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
os.makedirs(os.path.dirname(SAIDA), exist_ok=True); w = lambda p: os.path.abspath(p)
r = subprocess.run([CSC, '/nologo', '/target:winexe', '/optimize+', '/codepage:65001', '/platform:anycpu', f'/win32icon:{w(T + "/icone.ico")}', f'/resource:{w(T + "/app.zip")},app.zip', '/r:System.IO.Compression.dll', '/r:System.Windows.Forms.dll', f'/out:{w(SAIDA)}', w(f'{AQUI}/RaioX.cs')], capture_output=True, text=True, encoding='cp850', errors='replace')
print(r.stdout.strip() or 'compilado', n, 'arquivos;', round(os.path.getsize(SAIDA) / 1048576, 1) if r.returncode == 0 else 'ERRO', 'MB'); sys.exit(r.returncode)
