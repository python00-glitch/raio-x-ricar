"""Óleo do motor e radiador dos carros que não estavam nas tabelas de manual.
Lançado à mão, carro por carro, a partir de três tabelas de oficina publicadas na internet:
  R = Rinaldi Autopeças (óleo, com troca do filtro)   http://rinaldiautopecas.blogspot.com/p/tabela.html
  I = Casa do Óleo / Ipiranga (óleo)                  https://www.casadooleorp.com.br/media/pdf/tabela-lubrificantes-carros.pdf
  C = Compra Peças / Procooler (radiador)             https://comprapecas.com.br/quantos-litros-de-aditivo-vai-no-radiador/
Quando R e I divergem fica o MENOR valor e o maior vai como aviso. O que não estava claro ficou de fora.
Cada linha: ids | motor=litros[~outro valor]; ..."""
OLEO = """
8 11 12 13 14 34 35 36 38 | 1.6, 1.8 e 2.0=3,5
37 | 1.6 e 1.8=3,5
28 | 1.5 e 1.6 a ar=2,5
32 | 4 cilindros=4,0~4,5; 1.8 Turbo=4,0; 2.8 V6=5,5~6,0
45 | 1.6, 1.8 e 2.0=3,5
46 | 1.6=4,0; 2.0=4,0~4,5; 1.8 Turbo=4,5~5,0; 2.8 VR6=5,5
47 | 1.6=4,0; 2.0=4,0~4,5
49 | 2.0=4,0
74 | 1.5 e 1.6=4,0
82 | 1.5=3,5; 1.6 8V=3,8; 1.0 e 1.3 16V Fire=2,7; 1.6 16V=4,0~4,2
84 | 1.6 8V=3,8; 1.0 Fire=2,7; 1.6 16V=4,2
85 | 1.0, 1.3 e 1.4 Fire=2,7; 1.6 16V=4,2; 1.8 8V=3,5
92 | 2.0 8V=5,3; 2.0 16V=4,8
93 | 1.6=3,7; 2.0=5,2
94 95 | 1.8 16V=4,2; 2.0 20V=5,0~5,5; 2.4 20V=5,5; 2.0 20V Turbo=5,5
96 | 1.6 16V=4,2~4,5; 1.8 16V=4,3
98 | 1.3 16V Fire=2,7; 1.6 16V=4,0~4,5; 1.8 8V=3,5
100 | 1.8=3,5~4,0; 2.4 20V=5,0
118 119 | 2.5 (4 cilindros)=3,5; 4.1 (6 cilindros)=5,0
120 121 | 1.0, 1.4 e 1.6=3,5
126 127 | 1.8 e 2.0=4,3
128 | 3.0=4,5; 4.1=5,5
129 | 3.8 V6=4,8~5,6; 3.6 V6=6,4~6,7
131 132 | 2.0 e 2.2=4,5
133 | 2.0 e 2.4=4,5
137 138 | 1.0 e 1.6=3,5
144 | 1.0 e 1.4=3,5
146 147 148 | 1.8 e 2.0=4,5
149 | 2.0=4,5
150 151 | 1.4 e 1.8=3,5
170 172 | 2.2=4,3; 2.4=4,3~4,5; 4.3 V6=4,3; 2.5 Diesel=6,4~7,0; 2.8 Diesel=8,0~8,5
177 | D20 Diesel=8,0
184 190 | 1.6 e 1.8=3,5
187 188 | 1.6 e 1.8=3,5
191 | 1.8 e 2.0=3,5
195 | 1.0 e 1.6 Rocam=4,1; 1.6 Sigma=4,3
201 | 1.3 e 1.4=3,2~4,0; 1.6=4,0~4,2
202 | 1.0 e 1.6=4,1; 2.0=4,3
204 | 1.8 16V=4,2; 2.0 16V=4,3~4,5
206 | 1.8 e 2.0 até 2000=4,2; 2.0 depois de 2000=4,3~4,7
207 | 2.3=4,3; 2.5=4,7; 3.0 V6=5,7
209 | 3.0=4,7; 3.8=4,2
210 | 4.0 V6=4,7
216 | 2.3 16V=4,3; 4.0 V6=4,3; 2.5 e 2.8 Diesel=6,5; 3.0 Diesel=9,0
221 | 3.9 Diesel=10,5; 4.2 Diesel=9,2
225 | 1.7=3,5
230 | 1.4 8V=3,6; 1.5 16V=3,5
254 | 2.4 e 2.8 Diesel=5,9; 3.0 8V Diesel=6,9; 2.7=5,6
255 | 2.5 Diesel=7,3; 2.7=5,6
258 | 2.7=5,6; 4.0 V6=5,5
283 | 1.0=4,0; 1.6=4,5~4,9
285 | 1.0 16V=4,0~4,5; 1.6 16V=4,5~4,9
286 | 1.6 8V=3,3; 1.6 16V=4,8
287 | 1.0=4,0
289 | 2.0 8V=5,3~5,5; 3.0 V6=7,0
290 | 1.6=4,5~4,9; 2.0=5,4~6,0
291 | 1.6 16V=4,9; 2.0 16V=5,4
292 | 1.6 16V=4,9; 2.0 16V=6,0
306 | 2.5 Diesel=7,5
308 | 1.0=3,2; 1.4=3,5
310 | 1.0 16V=3,5~4,0; 1.4 e 1.6=3,5
316 | 1.8=4,7
317 | 1.6=4,2; 2.0=5,0
331 | 1.4 e 1.6=3,3
337 | 1.6=3,3; 2.0=4,3
275 | 2.0=4,0
274 | 3.8 V6=5,2
280 | 1.5=3,3
350 | 2.0=4,4
378 | 1.6=3,3; 2.0=4,0
382 | 2.0=4,0; 2.7 V6=4,5
512 | 3.8 V6=5,2
511 | 2.0=3,9
514 | 2.4=4,3
"""
RADIADOR = """
0 | AP 1.6 sem ar quente=5,4; AP 1.6 com ar quente=6,1; AP 1.8=6,1
1 8 15 | AP 1.6 sem ar quente=5,4; AP 1.6 com ar quente=6,1; AP 1.8=6,1; AE 1.6=6,2
2 | 1.0=6,0; 1.6, 1.8 e 2.0 MI sem ar quente=5,4; 1.8 CFI=6,0; GTI 16V=6,6
11 | AP 1.6 e 1.8 sem ar quente=5,4; AP 1.6 e 1.8 com ar quente=6,1; com ar-condicionado=6,5; AE 1.6=6,2
12 16 | 1.6 e 1.8 MI sem ar quente=5,4; 1.6 e 1.8 MI com ar quente=6,1; com ar-condicionado=6,5
31 | 1.6 sem ar quente=5,4; 1.6 com ar quente=6,1; 1.8=6,6
34 35 36 | 1.8 e 2.0 com ar quente=6,6; 1.8 e 2.0 com ar-condicionado=6,9
37 | 1.8 sem ar quente=5,4; 1.8 com ar quente ou ar-condicionado=6,0
38 39 | 1.8 sem ar quente=5,4; 1.8 com ar quente ou ar-condicionado=6,0; 2.0 com ar-condicionado=6,1; AE 1.6=4,4
45 | 1.8 e 2.0=6,3; 2.8 VR6=8,2
49 | 2.0=6,1
73 74 | Sem ar quente=5,5
77 84 | 1.0 sem ar quente=5,7; 1.0 com ar-condicionado=6,4; 1.5 sem ar quente=6,0; 1.5 com ar quente ou ar-condicionado=6,9; 1.6=5,9
92 | 2.0=7,1
93 | 1.6=6,5; 2.0=6,9
94 95 | 1.8 16V com ar quente=6,0; 1.8 16V com ar-condicionado=5,6; 2.0 e 2.4 20V sem ar quente=7,6; 2.0 e 2.4 20V com ar-condicionado=7,4
96 | 1.6 16V com ar-condicionado=6,7; 1.8 16V com ar quente=6,0; 1.8 16V com ar-condicionado=5,6
97 | 2.0 16V=7,0; 2.0 16V Turbo=7,5
118 119 | 2.5=8,5; 4.1=10,0; Diplomata 2.5=9,5
120 121 | Sem ar quente=6,6; Com ar quente=7,2
124 125 126 127 | 2.0 sem ar quente=7,0; 2.0 com ar quente ou ar-condicionado=7,5
128 130 | 2.0 e 2.2=6,4; 4.1=11,3
129 | 3.6 e 3.8 V6=12,0
131 | 2.0=7,0; GLS, CD e GSi até 1997=7,2
132 133 | 2.0 e 2.2=7,0
137 | Sem ar-condicionado=5,6; Com ar-condicionado=5,8
138 | 1.6 sem ar-condicionado=5,5; 1.6 com ar-condicionado=5,8
146 | Até 1996=6,5; 1.8 e 2.0 de 1999 em diante=7,0
147 148 | 1.8 e 2.0=7,0
149 | 2.0=7,0
174 | 4.1 gasolina=12,6; 4.1 Diesel=15,9; 4.2 Diesel Turbo=14,0
177 | A20 e C20 sem ar quente=12,0; A20 e C20 com ar quente=12,6; D20 sem ar quente=15,4; D20 com ar quente=15,9
181 182 183 184 | 1.6 sem ar quente=5,0; 1.6 com ar quente=6,9
187 | 1.6 sem ar quente=5,5; 1.6 com ar quente=5,9; 1.8=6,0
188 | Hobby 1.0=5,0; Hobby 1.6=5,5; 1.8=6,0; 2.0=6,1
189 | 1.6 e 1.8 16V=7,0
190 | 1.8 e 2.0 a álcool=6,0; 1.8 e 2.0 a gasolina=6,1
191 | 1.8 e 2.0 com ar-condicionado=6,9
192 | 1.3 sem ar-condicionado=5,2; 1.3 com ar-condicionado=5,4
193 | 1.0 e 1.3 sem ar-condicionado=5,2; 1.0 e 1.3 com ar-condicionado=5,4; 1.4=6,0; 1.0 Rocam sem ar-condicionado=5,7; 1.0 Rocam com ar-condicionado=5,9
194 | 1.6 Rocam com ar quente=5,6; 1.6 Rocam com ar-condicionado=5,7; 1.6 Rocam sem ar quente=6,2
195 | 1.0 Rocam sem ar-condicionado=5,7; 1.0 Rocam com ar-condicionado=5,9; 1.6 Rocam=6,2
206 | 1.8=6,5; 2.0 16V=6,6
220 | F-1000 Diesel=12,0; F-1000 3.6 gasolina ou álcool=11,5; F-1000 2.5 Turbo ou 4.3 Diesel=13,0; F-1000 4.9 gasolina=14,0
280 | Todos=5,5
285 | 1.6 16V=5,7
289 | 2.0 8V=9,0; 3.0 V6=7,0
308 | Todos=5,5
355 | Pathfinder 3.3 V6=9,1
365 | 2.5 Diesel=8,0
375 | 2.2 sem ar quente=8,5; 2.2 com ar quente=9,0; 2.7 sem ar quente=8,5; 2.7 e 3.0 com ar quente=9,5
385 | 2.5 V6 (primeira geração)=9,4
516 | 3.0 V6=7,0
518 | 2.5 V6=6,0
519 | 2.4=7,0
526 | 2.2=7,0; 1.9 Diesel=6,8; 2.5 Diesel=8,9
544 | 2.0 16V=6,4
545 | 3.0 V6=7,0
549 | Sephia sem ar quente=5,5; Sephia com ar quente=6,0; Shuma=8,0
558 | Todos=4,5
560 | 2.5 Diesel=8,0; 2.9 Diesel=9,9
"""


def ler(txt):
    """-> {id: [(nome, litros, outro valor ou None)]}"""
    sai = {}
    for lin in txt.strip().splitlines():
        ids, resto = lin.split(' | ')
        itens = []
        for p in resto.split('; '):
            nome, l = p.rsplit('=', 1)
            l, _, o = l.partition('~')
            itens.append((nome, l, o or None))
        for i in ids.split():
            assert int(i) not in sai, i
            sai[int(i)] = itens
    return sai
