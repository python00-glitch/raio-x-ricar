# Raio-X RiCar

Guia de peças para celular: a pessoa escolhe o carro (ou só pesquisa), vê o veículo em 3D, toca numa parte e encontra cada peça com foto, código, fabricante, fluidos e medidas. Não mostra preço nem estoque. São páginas comuns: não precisa instalar nem montar nada.

## Abrir no computador
Na pasta do app, rode `python -m http.server 8137` e abra http://localhost:8137

## O que tem dentro
- `index.html`, `css/`, `js/`, `fonts/`, `img/`: as telas
- `vendor/three.js`: motor 3D, só com as partes usadas
- `modelos/`: carros em 3D com modelo próprio (os créditos aparecem no menu do app)
- `data/fichas.json`: óleo, radiador, lâmpadas, palhetas e códigos por carro
- `data/catalogo.json` e `data/cat/`: fichas dos catálogos dos fabricantes, um pacote por montadora
- `img/cat/`: fotos das peças, reunidas em folhas
- `sw.js`: guarda o app no aparelho e faz abrir sem internet

## Atualizar os carros, peças e fluidos
1. Mexa no arquivo certo em `ferramentas/`:
   - `veiculos.txt`: carros, anos, medidas e carroceria
   - `pecas.txt`: peças, explicações e sinais de troca
   - `tabelas/`: óleo, radiador, lâmpadas, palhetas e códigos originais (`antigos.py` tem os carros antigos, vindos de tabelas de oficina)
2. Rode `python -X utf8 ferramentas/gerar_dados.py "caminho da planilha de estoque.xls"` (precisa do pacote `xlrd`). A planilha só ajuda nos nomes das peças: preço e quantidade não entram no app.
3. Rode `python ferramentas/versao.py`, para os celulares receberem a versão nova.

## Acrescentar catálogos de fabricantes
Os programas ficam em `ferramentas/catalogos/`:
1. `leitores.py` (PDF com texto) ou `leitores_ocr.py` (PDF escaneado) tira de cada página o código, o nome, a aplicação e a foto.
2. `montar.py` junta tudo. `regras.txt` diz em que peça do app cada ficha entra; `apelidos.txt` traz os jeitos de escrever o nome de cada carro; `marcas.txt`, os fabricantes.
3. `empacotar.py` grava `data/catalogo.json`, `data/cat/` e `img/cat/`.
4. Rode `python ferramentas/versao.py`.

Se uma ficha estiver na peça errada, ponha a regra em `ajustes.py` e rode `python -X utf8 ferramentas/catalogos/reaplicar.py`: ele refaz os pacotes sem precisar dos PDFs. Com `--ver`, só mostra o que mudaria.

## Pesquisa
- `js/busca.js` separa carro, modelo, ano e peça do que a pessoa escreveu. Os nomes de balcão (“brucutu”, “lâmpada de ré”) ficam na lista `BALCAO`, no mesmo arquivo.
- `js/catalogo.js` procura as fichas: primeiro as que citam o carro, depois as que servem pela medida (H4, 16", aro 14) e por último as universais.
- Depois de mexer, rode `node ferramentas/teste/buscas.mjs`: ele confere mais de cem buscas de balcão e os filtros.

## Outros ajustes
- `js/base.js`, no começo: WhatsApp da loja
- `python ferramentas/logo_vidro.py "LOGO NOVA LOJA 2026.svg"`: refaz a logo em vidro e os ícones a partir do vetor da loja
- A placa é só um dado do carro salvo no aparelho; ela não procura o veículo
- `ferramentas/three/leve.mjs`: refaz o `vendor/three.js`

## Instaladores
Saem prontos na pasta `Raio-X RiCar - instalar`. Rode de novo quando o app mudar:
- Android: `python -X utf8 ferramentas/android/montar_apk.py FERRAMENTAS TRABALHO "Raio-X-RiCar.apk"`. FERRAMENTAS tem uma pasta para cada: `jdk` (jdk4py, do PyPI), `aapt2`, `r8`, `apksig` (Google Maven), `ecj` e `android` (android-all 16), do Maven Central, com o .jar de mesmo nome dentro.
- **Guarde `ferramentas/android/assinatura/` e não envie a ninguém.** Sem essa chave o celular não aceita a versão nova por cima da antiga.
- Windows: `python -X utf8 ferramentas/windows/montar_exe.py TRABALHO "Raio-X RiCar.exe"` (precisa do pacote `pillow`)
- iPhone: instala pelo site, no Safari, em Compartilhar e “Adicionar à Tela de Início”. O botão que guarda tudo fica em Sobre a RiCar.

## Site de download
Fica em https://raiox-ricar.vercel.app (página, em `ferramentas/site/`, e o app, em `/app/`). O APK fica num segundo projeto, https://raiox-ricar-arquivos.vercel.app, porque o plano gratuito aceita até 100 MB por envio.
1. `python -X utf8 ferramentas/site/montar_site.py "Raio-X-RiCar.apk" "../Raio-X RiCar - site" https://raiox-ricar.vercel.app https://raiox-ricar-arquivos.vercel.app` (precisa do pacote `segno`)
2. Dentro de `site` e de `arquivos`: `npx vercel deploy --prod`
- O site está marcado para não aparecer no Google. Para liberar, tire o `noindex` de `montar_site.py` e de `ferramentas/site/index.html`.

## Animações e vídeo
Em `ferramentas/midia/`, com o app servido em `http://localhost:8139`:
- `node gravar.mjs URL LARGURA ALTURA QUADROS_POR_SEGUNDO INICIO FIM SAIDA.mp4 3` grava qualquer página que tenha `window.quadro(t)`: `capa.html`, `pecas.html`, `como-funciona.html` e `video.html` (1080 1920 30 0 43).
- O vídeo segue os tempos de `video-palavras.json`, tirados da narração. `python video-som.py PASTA` cria a trilha e os efeitos, e `bash mixar.sh PASTA SAIDA.mp4` junta tudo.

## Antes de abrir ao público
As fotos e as descrições são dos fabricantes. Peça a autorização deles antes de divulgar o app.
