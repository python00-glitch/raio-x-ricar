# GERA O INSTALADOR ANDROID com o app inteiro dentro.
# Uso: python montar_apk.py PASTA_DAS_FERRAMENTAS PASTA_DE_TRABALHO SAIDA.apk
# Ferramentas (uma pasta para cada): jdk4py (java), aapt2, r8, apksig, ecj e android-all; veja LEIA-ME.md
import glob, io, os, re, shutil, subprocess, sys, time, zipfile, zlib
AQUI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(AQUI)); F, T, SAIDA = sys.argv[1:4]
JAVA = glob.glob(f'{F}/jdk/**/bin/java.exe', recursive=True)[0]; AAPT = glob.glob(f'{F}/aapt2/**/aapt2.exe', recursive=True)[0]; SDK = f'{F}/android/android.jar'; JDK = os.path.dirname(os.path.dirname(JAVA))
FORA = {'sw.js', 'arquivos.json', 'manifest.webmanifest', 'LEIA-ME.md', 'README.md', 'CREDITOS.md', 'LICENSE', '.gitignore', '.gitattributes', 'data/_marcos.json', 'js/package.json'}

def roda(*c):
    r = subprocess.run([str(x) for x in c], capture_output=True, text=True, encoding='utf8', errors='replace')
    if r.returncode: print(r.stdout[-3000:], r.stderr[-3000:]); sys.exit('parou em ' + ' '.join(map(str, c))[:160])
    return r.stdout + r.stderr

def arquivos():
    """tudo o que o app usa, sem as ferramentas de quem monta"""
    for d, ps, fs in os.walk(APP):
        ps[:] = [p for p in ps if p != 'ferramentas' and not p.startswith('.')]
        for f in fs:
            c = os.path.relpath(os.path.join(d, f), APP).replace('\\', '/')
            if c not in FORA: yield c, os.path.join(d, f)

def pagina(h):
    """o index.html sem o que só serve no site, e com o botão de compartilhar do aparelho"""
    h = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', h); h = re.sub(r'<link rel="manifest"[^>]*>\n?', '', h); a = '<script type="module" src="js/app.js"></script>'; assert h.count(a) == 1
    return h.replace(a, '<script>if (window.Aparelho && !navigator.share) navigator.share = d => { Aparelho.enviar(String(d.text || "")); return Promise.resolve(); };</script>\n' + a)

if __name__ == '__main__':
    shutil.rmtree(T, ignore_errors=True); os.makedirs(f'{T}/classes'); os.makedirs(f'{T}/ass'); t0 = time.time()
    API = f'{F}/android/api.jar'                       # só as classes android.*: o arquivo inteiro traz um pedaço de java.lang que esconde o do Java
    if not os.path.exists(API):
        with zipfile.ZipFile(SDK) as a, zipfile.ZipFile(API, 'w') as b:
            for x in a.namelist():
                if x.startswith('android/') and x.endswith('.class'): b.writestr(x, a.read(x))
    chave = f'{AQUI}/assinatura/chave.pem'; cert = f'{AQUI}/assinatura/certificado.pem'; assert os.path.exists(chave), 'falta a assinatura'
    codigo = time.strftime('%y%m%d%H'); nome = time.strftime('%Y.%m.%d')
    roda(AAPT, 'compile', '--dir', f'{AQUI}/res', '-o', f'{T}/res.zip')
    roda(AAPT, 'link', '-I', SDK, '--manifest', f'{AQUI}/AndroidManifest.xml', '-o', f'{T}/base.apk', '--min-sdk-version', 24, '--target-sdk-version', 34, '--version-code', codigo, '--version-name', nome, f'{T}/res.zip')
    roda(JAVA, '-jar', f'{F}/ecj/ecj.jar', '-source', '11', '-target', '11', '--system', JDK, '-encoding', 'utf8', '-nowarn', '-cp', API, '-d', f'{T}/classes', f'{AQUI}/src')
    roda(JAVA, '-cp', f'{F}/r8/r8.jar', 'com.android.tools.r8.D8', '--release', '--lib', API, '--lib', JDK, '--min-api', 24, '--output', T, *glob.glob(f'{T}/classes/**/*.class', recursive=True))
    n = 0
    with zipfile.ZipFile(f'{T}/base.apk') as b, zipfile.ZipFile(f'{T}/solto.apk', 'w') as z:
        for i in b.infolist(): z.writestr(i, b.read(i), i.compress_type)
        z.write(f'{T}/classes.dex', 'classes.dex', zipfile.ZIP_DEFLATED)
        for c, p in sorted(arquivos()):
            d = open(p, 'rb').read(); d = pagina(d.decode('utf8')).encode('utf8') if c == 'index.html' else d
            z.writestr(zipfile.ZipInfo('assets/app/' + c, (2026, 1, 1, 0, 0, 0)), d, zipfile.ZIP_DEFLATED if len(zlib.compress(d, 6)) < len(d) * .92 else zipfile.ZIP_STORED); n += 1
    roda(JAVA, '-jar', f'{F}/ecj/ecj.jar', '-17', '-nowarn', '-cp', f'{F}/apksig/apksig.jar', '-d', f'{T}/ass', f'{AQUI}/assinador/Assinar.java')
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True); print(roda(JAVA, '-cp', f'{F}/apksig/apksig.jar;{T}/ass', 'Assinar', chave, cert, f'{T}/solto.apk', SAIDA).strip())
    print(n, 'arquivos do app;', round(os.path.getsize(SAIDA) / 1048576, 1), 'MB; versão', nome, codigo, ';', round(time.time() - t0), 's')
