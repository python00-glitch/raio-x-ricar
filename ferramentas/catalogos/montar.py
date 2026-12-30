# JUNTA AS FICHAS DE TODOS OS CATÁLOGOS: limpa nomes, classifica por peça, liga aos carros, tira repetidos
# uso: python montar.py PASTA_ITENS SAIDA.json
import sys, re, json, glob, os; from collections import Counter, defaultdict; from multiprocessing import Pool
import ligar as G; from ligar import sa
AQUI = os.path.dirname(os.path.abspath(__file__))
REGRAS = [(l.split(': ', 1)[0], re.compile(l.rstrip('\n').split(': ', 1)[1])) for l in open(f'{AQUI}/regras.txt', encoding='utf8') if l.strip() and l[0] != '#']
OCR = {'fr', 'ds', 'bl', 'el', 'ga', 'rv'}
TROCA = [(r'\bFial\b', 'Fiat'), (r'\bFIAL\b', 'FIAT'), (r'\bPallo\b', 'Palio'), (r'(?i)\b(pal)ioi(siena)', r'\1io/\2'), (r'\bVemelho', 'Vermelho'), (r'\bIntem([oa])', r'Intern\1'), (r'\bExtem([oa])', r'Extern\1'), (r'\bINTEM([OA])', r'INTERN\1'), (r'\bEXTEM([OA])', r'EXTERN\1'), (r'\bGula\b', 'Guia'), (r'F[lI1]AT', 'FIAT'), (r'F0RD', 'FORD'), (r'\bLantema', 'Lanterna'), (r'\bTr[a-z]s\.\)', 'Tras.)'),
         (r'\bCantro\b', 'Centro'), (r'\bLatoral\b', 'Lateral'), (r'\bVermol?ho\b', 'Vermelho'), (r'\bVemelho\b', 'Vermelho'), (r'\bClnza\b', 'Cinza'), (r'\bDlant', 'Diant'), (r'\bMaia (?=Corsa|Gol|Celta|Palio)', 'Mala '), (r'\bOriginai\b', 'Original'), (r'DEPLACA', 'DE PLACA'), (r'D0', 'DO '), (r'\bGI[lIi1]{2}\b', 'GIII'), (r'\bSERN\b|\bSEMN\b', 'SEM')]
FAB = {'LS INDUSTRIA': 'LS', 'LS LANTERNAS': 'LS', 'AUTOMOTIVE IMPORTS': 'Automotive Imports'}
def corta(tok, voc):                          # "COIFASDECAMBIO" -> COIFAS DE CAMBIO
    n = len(tok); m = [None] * (n + 1); m[0] = []
    for i in range(1, n + 1):
        for j in range(max(0, i - 18), i):
            if m[j] is None: continue
            p = tok[j:i]
            if p in voc and (len(p) > 3 or p in LIGA_):
                c = m[j] + [p]
                if m[i] is None or len(c) < len(m[i]): m[i] = c
    return m[n]
LIGA_ = {'DE', 'DO', 'DA', 'DOS', 'DAS', 'E', 'COM', 'EM', 'SOL', 'PÉ', 'PARA', 'LED', 'PE'}
def limpa(s, k, voc):
    s = re.sub(r'\s+', ' ', s or '').strip(' -–•·*/|')
    if k in OCR:
        for a, b in TROCA: s = re.sub(a, b, s)
        s = re.sub(r'^(?:[/ ]*[\dOG][\dO][.,][\dOSD]{2,3})\s*', '', s)
        o = []
        for w in s.split(' '):
            q = sa(w)
            if len(q) > 7 and q.isalpha() and q not in voc:
                c = corta(q, voc)
                if c and len(c) > 1:
                    i = 0; p = []
                    for x in c: p.append(w[i:i + len(x)]); i += len(x)
                    w = ' '.join(p)
            o.append(w)
        s = ' '.join(o)
    m = re.match(r'^(.{6,}?)\s+\1$', s, re.I)             # nome repetido
    return m[1] if m else s
def peca(n, x, t, k=''):
    for s in (n, t[:90], x) if k == 'ip' else (n, x, t[:90]):                              # nome, depois seção, depois descrição
        s = re.sub(r'\s+', ' ', sa(s or '')).strip()
        a = next((a for a, r in REGRAS if a != 'outros' and r.search(s)), '') if s else ''
        if a: return a
    return 'outros' if n or x or t else ''
def lados(d): return re.sub(r'\ble\b', 'lado esquerdo', re.sub(r'\bld\b', 'lado direito', re.sub(r'\b(ld ?/ ?le|le ?/ ?ld)\b', 'os dois lados', d)))
SIGLA = {'LED', 'ABS', 'GNV', 'USB', 'DRL', 'LD', 'LE', 'VW', 'GM', 'BMW', 'BYD', 'GWM', 'JAC', 'TBI', 'MAP', 'PVC', 'EGR', 'RCA', 'UAE', 'MPFI', 'EFI', 'TSI', 'SUV', 'KIT', 'HB20', 'UP', 'KA', 'HR', 'RAM', 'MB', 'SW', 'CD', 'CS', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'GTI', 'XR3', 'GLX', 'GLS', 'GTX'}
def bonito(s, titulo=False):
    """TEXTO GRITADO -> texto calmo (só quando está todo em maiúsculas)"""
    if sum(c.islower() for c in s) > sum(c.isupper() for c in s) * .35: return unidades(s)
    o = []
    for i, w in enumerate(re.split(r'([\s/()\[\],;:+•-]+)', s)):
        if re.fullmatch(r"[A-ZÀ-Ú][A-ZÀ-Ú'’.]+", w) and w.strip('.') not in SIGLA and len(w) > 1:
            w = w.lower()
            if (titulo and i == 0) or (not titulo and w not in ('de', 'do', 'da', 'dos', 'das', 'com', 'sem', 'para', 'e', 'em', 'a', 'até', 'por', 'ou', 'todos', 'lado')): w = w[0].upper() + w[1:]
        o.append(w)
    s = unidades(''.join(o)); return s[:1].upper() + s[1:]
def unidades(s): return re.sub(r'(?<=[\d ])(Mm|MM|Cm|CM|Kg|KG|Mts|MTS)\b(?=[\s.,)/xX;]|$)', lambda m: m[1].lower(), s)
# títulos que o PDF traz sem espaço (e um que vale para a página inteira, não para cada calota)
SOLTA = [(r'^Lentesdianteiras', 'Lentes dianteiras'), (r'^Retrovisoresexternos', 'Retrovisores externos'), (r'^Soleirasdeporta', 'Soleiras de porta'), (r'^Apliquesderetrovisor', 'Apliques de retrovisor'),
         (r'^Calotasa[cç]ofusca/kombi', 'Calota'), (r'traseiraparachoque', 'traseira para-choque'), (r'lampadaesmagada', 'lâmpada esmagada '), (r'retrovisorovisor', 'retrovisor'), (r'retrovisorVersailes', 'retrovisor Versailles'),
         (r'Persorializados', 'Personalizados'), (r'semaberturafriso', 'sem abertura friso'), (r'eletrômagnética', 'eletromagnética'), (r'\bparachoque', 'para-choque'), (r'\bparalama', 'para-lama'), (r'\bparabrisa', 'para-brisa'), (r'\bparabarro', 'para-barro')]
def solta(n):
    for a, b in SOLTA: n = re.sub(a, lambda m: b[:1].upper() + b[1:] if m[0][:1].isupper() else b, n, flags=re.I)
    return re.sub(r' {2,}', ' ', n).strip()
def arruma(t):
    """Texto de aplicação: tira letras soltas de desenhos e selos, nome repetido e as setas de data."""
    t = re.sub(r'(?:(?<=\s)|^)(?:[A-WYZÇ]\s+){2,}[A-WYZÇ](?=\s|$)', ' ', t); t = re.sub(r'^(?:[A-WYZ] ){1,3}•\s*', '', t.strip())
    t = re.sub(r'^([^\W\d].{1,40}?) \1(?= |$)', r'\1', t)
    t = re.sub(r'(?<![\d.])(\d\d/\d\d|\d{4}|\d\d) ?-> ?(?=(?:\d\d/\d\d|\d{4}|\d\d)(?![\d/.]| ?->))', r'\1 a ', t); t = re.sub(r'(?<![\d.])(\d\d/\d\d|\d{4}|\d\d) ?->', r'\1 em diante', t)
    return re.sub(r' {2,}', ' ', t).strip()


# Furacão: tabelas sem foto ao lado, em que a foto mais próxima era de outro produto -> (página, começo do nome, caixa certa[, página da caixa])
_BELT = (408, 101, 595, 203); _SLIM = (45, 92, 296, 168)
FOTO_FU = [(418, r'Palheta', _SLIM, 419), (419, r'Palheta', _SLIM), (289, r'Rolamento|Polia', (472, 510, 544, 580)), (77, r'Correias? V', _BELT, 76), (77, r'Kit correia', (449, 94, 573, 195)), (73, r'Palheta', (377, 369, 550, 454)),
           (182, r'Amortecedor', (196, 336, 292, 362)), (38, r'Cordoalha', (187, 187, 257, 386)), (38, r'Fus[ií]vel l[aâ]mina|Fus[ií]vel perfil', (210, 811, 272, 863)), (427, r'Filtro de [oó]leo', (486, 98, 574, 250)), (427, r'Filtro de inje', (203, 104, 293, 250)),
           (265, r'Palheta', (372, 566, 543, 600)), (104, r'Guarni[cç][aã]o flange', (463, 318, 594, 343)), (345, r'Circuito impresso', (237, 90, 300, 136))]
def ajusta_fu(i):
    c = i['v'][0][0]; n = i['n']; t = i.get('t', ''); num = int(re.sub(r'\D', '', c) or 0)
    if i.get('im'):
        for p, r, b, *q in FOTO_FU:
            # vale para as linhas de tabela (a foto fica longe do código) e não para as fichas com foto própria
            if i['pg'] == p and re.match(r, n, re.I) and [round(z) for z in i['im']] in TROCAR_FU.get(p, []): i = dict(i, im=list(b), pg=q[0] if q else p); break
    if i['pg'] == 54 and c.startswith('CAR') and re.match('Pendente', n, re.I): i = dict(i, n='Capa protetora para banco')
    if i['pg'] == 345 and re.search('retr[aá]til', t, re.I): i = dict(i, n='Tubo termorretrátil', t=re.sub(r'(?i)\s*termoretr[aá]til.*', '', t))
    elif i['pg'] == 345 and c == 'ETE7281': i = dict(i, n='Garra de bateria')
    if i['pg'] == 104 and 1504 <= num <= 1511: i = dict(i, n='Mangueira corrugada da bomba')
    if re.match('Circuito flex', n, re.I): i = dict(i, n='Fita LED flexível')
    return i
TROCAR_FU = {418: [[282, 558, 359, 630], [514, 569, 594, 619]], 419: [[40, 16, 296, 255], [38, 644, 102, 697]], 289: [[195, 425, 241, 497]], 77: [[299, 439, 353, 496], [449, 94, 573, 195]], 73: [[249, 310, 359, 367]], 182: [[60, 688, 156, 726]],
             38: [[212, 401, 282, 441], [217, 461, 286, 530]], 427: [[325, 136, 467, 217], [48, 136, 190, 217]], 265: [[187, 677, 322, 817]], 104: [[516, 445, 577, 517]], 345: [[382, 106, 447, 178]]}


def ficha(a):
    i, voc = a; k = i['k']
    if k == 'fu': i = ajusta_fu(i)
    n = limpa(i['n'], k, voc); x = limpa(i.get('x') or i.get('s') or '', k, voc); t = limpa(i.get('t', ''), k, voc)
    t = re.sub(r'\s*\bETE\s?[A-Z]?\s?[\d.]{3,}(\s*/\s*ETE\s?[A-Z]?\s?[\d.]{3,})*', '', t) if k in ('rb', 'rc') and len(t) > 30 else t
    n = re.sub(r'^(?:[\dOoiJ!:·.。【○〇日ã8]+\s*){1,3}(?=(?:KIT|Kit) )', '', n); n = re.sub(r'^(INJE[CÇ][AÃ]O DIRETA) [O0I]{3,}\s*', r'\1 ', n, flags=re.I); n = re.sub(r'^\d\d[.,]\d+ (?:LB \d+ \S+ \S+ )?(?=[A-ZÀ-Ú])', '', n)
    if k == 'bl' and (len(n) < 5 or n[0] in '(【0123456789' or re.match(r'(Lista|Subconj|Observ|Conjuntos &|Universal$|Luvas$)', n)): n = 'Retrovisor: ' + n.strip('【】 ') if n and not re.match(r'(Observ|Universal|Luvas)', n) else 'Retrovisor'
    if not n and k == 'tp': en = next((b for a_, b in i.get('e') or [] if 'ncaixe' in a_), ''); n = f'Kit de LED para farol {en}'.strip()
    if k == 'bl' and len(i['v']) == 1:                    # a descrição grudou no código: "8128 - Grade Uno91/95"
        q = re.match(r'(?i)^(aro grade|grade|capa retro\.?) ?(\S.*\d\d/.*)$', i['v'][0][1])
        if q: t = re.sub(r'([a-z])(\d\d/)', r'\1 \2', q[2][:1].upper() + q[2][1:]) + (' ' + n if n and not re.match('(?i)grade|capa', n) else ''); n = q[1].capitalize(); i = dict(i, v=[[i['v'][0][0], '']])
    if k == 'fr' and n and x and peca(n, '', '') == 'outros' and peca(x, '', '') != 'outros' and sa(n) != sa(x): n, t = (x, n) if not t and G.liga(n, '', '')['c'] else (f"{bonito(x, True)}: {n}", t)      # "Esportiva" -> "Pedaleiras: Esportiva"; se for nome de carro, vira aplicação
    if not n: n, x = x, ''
    p = peca(n, x, t, k)
    if k == 'tp' and re.match('Kit de LED para farol', n): p = 'kit-led'
    m = i.get('m', '') or ''
    if not m and k == 'ip' and G.RX_MARCA.match(sa(x)) and len(x) < 26: m = x
    r = G.liga((x + ' ' if k == 'fr' and re.search('LINHA', sa(x)) else '') + t, m, n) if t or m or x else dict(c=[], m=[], u=False, p=False)
    if not r['c'] and not r['m'] and i.get('aa'): r = G.liga(t + ' ' + ' '.join(i['aa']), m, n)
    f = i['f'].strip(); f = FAB.get(sa(f), f)
    return dict(k=k, f=f, n=solta(bonito(n, True)[:90]), t=arruma(bonito(t))[:420], x=bonito(x, True)[:60] if x and sa(x) != sa(n) and k != 'fr' else '', v=[[c.strip(), lados(bonito(d.strip()).lower()) if len(d) < 34 else d.strip()] for c, d in i['v'] if c.strip()][:60],
                o=[q.strip() for q in dict.fromkeys(i.get('o') or []) if 3 < len(q.strip()) < 34][:14], e=[[a.strip(), str(b).strip()] for a, b in (i.get('e') or []) if str(b).strip()][:9],
                p=p, c=r['c'], m=r['m'], u=bool(r['u'] or i.get('u')), h=bool(r['p']), im=[i['pg'], [round(z, 1) for z in i['im']], bool(i.get('px'))] if i.get('im') else None)
if __name__ == '__main__':
    R = []
    for f in sorted(glob.glob(sys.argv[1] + '/*.json')): R += json.load(open(f, encoding='utf8'))
    R = [i for i in R if i['v'] and any(c.strip() for c, _ in i['v'])]
    voc = Counter(w for i in R if i['k'] not in OCR for w in re.findall(r'[A-Z]{2,}', sa(i['n']))); voc = {w for w, c in voc.items() if c > 1 and (len(w) > 3 or w in LIGA_)} | LIGA_
    voc |= set('CAMBIO COIFAS BOLAS BOLSAS LATERAIS PEDAIS QUEBRA ORIGINAL PLACA TETO CENTRO CALOTA CALOTAS SUBCALOTAS RODA MOLDURAS PARALAMA RADIADOR GRADES GRADE FRISOS FRISO PERSONALIZADOS CAPAS RETROVISOR RETROVISORES EXTERNO EXTERNOS LENTES LANTERNAS DIANTEIRAS TRASEIRAS PARACHOQUE PARACHOQUES PONTEIRAS PONTEIRA AUTO FALANTE TELAS TELA INTERNAS GATILHOS PARABRISA DIVERSOS ACABAMENTOS ACABAMENTO BATENTES CINTOS SEGURANCA ESCADA RACK PORTA BRACO LIMPADOR PRODUTOS ORIGINAIS FUSCA KOMBI ACO REVESTIMENTOS INJETADOS OLHO GATO BOTAO PAINEL VOLANTE FAROL PRINCIPAL AUXILIAR SUPORTE GUIAS GUIA DEFLETOR EMBLEMAS OUTRAS MARCAS LINHA IMPORTADA ACESSORIOS DESCANSA'.split())
    with Pool(7) as P: F = P.map(ficha, [(i, voc) for i in R], chunksize=200)
    # repetidos: o mesmo fabricante e código em dois catálogos (o do próprio fabricante manda)
    ordem = {'fu': 9, 'fr': 8}; F.sort(key=lambda i: ordem.get(i['k'], 1)); vis, S, rep = {}, [], 0
    for i in F:
        ch = [(sa(i['f']), re.sub(r'[\s.-]', '', c.upper())) for c, _ in i['v']]; j = next((vis[c] for c in ch if c in vis), None)
        if j is not None and j['p'] == i['p'] and (j['k'] != i['k'] or j['t'] == i['t']):
            rep += 1; tem = {c[0] for c in j['c']}; j['c'] += [c for c in i['c'] if c[0] not in tem]; cods = {c for c, _ in j['v']}; j['v'] += [v for v in i['v'] if v[0] not in cods and (sa(i['f']), re.sub(r'[\s.-]', '', v[0].upper())) not in ch[:0]]
            j['im'] = j['im'] or i['im'] and [*i['im'], i['k']]; j['o'] = list(dict.fromkeys(j['o'] + i['o']))[:14]; continue
        for c in ch: vis.setdefault(c, i)
        S.append(i)
    json.dump(S, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(len(R), 'fichas lidas;', rep, 'repetidas;', len(S), 'na base; códigos', sum(len(i['v']) for i in S))
    print('com carro', sum(bool(i['c']) for i in S), '; só montadora', sum(not i['c'] and bool(i['m']) and not i['h'] for i in S), '; universal', sum(not i['c'] and not i['m'] and i['u'] for i in S), '; pesados', sum(not i['c'] and i['h'] for i in S), '; sem nada', sum(not i['c'] and not i['m'] and not i['u'] and not i['h'] for i in S))
    print('sem peça', sum(not i['p'] for i in S), Counter(i['k'] for i in S if not i['p']).most_common()); print(Counter(i['f'] for i in S).most_common(200))
    print('fotos', len({json.dumps([i['k'], i['im']]) for i in S if i['im']}), 'carros com peça', len({c[0] for i in S for c in i['c']}))
