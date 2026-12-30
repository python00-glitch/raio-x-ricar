<a href="https://raiox-ricar.vercel.app">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/assets/capa-parada.webp">
    <img src=".github/assets/capa.webp" width="100%" alt="Raio-X RiCar: um celular passa por cima de um carro em 3D e mostra motor, painel, bancos e suspensão por dentro.">
  </picture>
</a>

<p align="center">
  <a href="https://raiox-ricar.vercel.app"><img src=".github/assets/botao-baixar.svg" height="56" alt="Baixar o app"></a>
  &nbsp;
  <a href="https://raiox-ricar.vercel.app/app/"><img src=".github/assets/botao-usar.svg" height="56" alt="Usar no navegador"></a>
</p>

<p align="center">Android, iPhone e Windows. Funciona sem internet e não pede cadastro.</p>

O **Raio-X RiCar** mostra o seu carro em 3D. Você toca na parte, ela se desmonta na tela, e cada peça aparece com nome, código, fabricante e sinais de que precisa de troca. É um guia para quem não sabe o nome da peça chegar na loja sabendo o que pedir.

## O app em 43 segundos

<p align="center">
  <a href=".github/assets/anuncio.mp4"><img src=".github/assets/anuncio.webp" width="300" alt="Trechos do vídeo de anúncio: o carro aparece em 3D, abre em raio-x, o farol se desmonta e os carros desfilam do Fusca ao zero quilômetro."></a>
  <br>
  <a href=".github/assets/anuncio.mp4"><b>Assistir com som</b></a>
</p>

O vídeo é feito com o motor 3D do próprio app, gravado quadro a quadro. As cenas estão em [`ferramentas/midia/video.html`](ferramentas/midia/video.html) e a trilha, em [`video-som.py`](ferramentas/midia/video-som.py).

## Cada peça se abre

<img src=".github/assets/pecas.webp" width="100%" alt="Farol, pinça de freio, alternador e amortecedor se desmontando em 3D, com os componentes separados.">

São 237 desenhos em 3D, feitos por código, para 300 tipos de peça. Nenhum deles é uma imagem pronta: o app calcula a forma, o material e a ordem de desmontagem na hora.

## Telas

<img src=".github/assets/telas.webp" width="100%" alt="Cinco telas: raio-x do HB20, conjunto do motor desmontado, início, farol aberto e óleo do motor por versão.">

## O que tem dentro

| | |
|---|---|
| **577 carros** | De 47 marcas, nacionais e importados, de 1971 até hoje |
| **300 tipos de peça** | Em 15 partes do carro, por fora e por dentro |
| **45.818 fichas de catálogo** | De 163 fabricantes, com código e aplicação |
| **Fluidos** | Tipo de cada reservatório, litros por motor e mistura do radiador |
| **Lâmpadas, palhetas e medidas** | Pelo ano do carro |
| **Pesquisa e favoritos** | Por nome, código, carro, fabricante ou pelo problema, como “barulho ao frear” |

## Como funciona por dentro

<img src=".github/assets/como-funciona.webp" width="100%" alt="No computador, modelos 3D livres e medidas de fábrica viram 577 carros, e os catálogos em PDF viram 45.818 fichas. No celular, o Raio-X RiCar junta os dois para Android, iPhone e Windows.">

- **Sem framework e sem etapa de build.** HTML, CSS e JavaScript em módulos. A única biblioteca é o [three.js](https://threejs.org), numa versão enxuta com o que o app usa.
- **Carro que ninguém modelou também aparece.** 69 carros têm modelo próprio. Os outros 508 são adaptados do modelo mais parecido até bater com comprimento, largura, altura e entre-eixos de fábrica, e ganham a frente e a traseira deles.
- **Raio-x em shader.** A mesma malha passa de lataria a holograma mudando um número, sem carregar outro modelo.
- **Leve.** Cada carro ocupa cerca de 400 KB e só é baixado quando a pessoa abre. As fotos das fichas vêm em folhas de 160 miniaturas.
- **Um código, três instaladores.** O APK do Android e o programa do Windows levam o app inteiro dentro. No iPhone ele é instalado pelo Safari.

## Rodar no computador

```sh
npx serve .
```

Abra o endereço que aparecer. Para refazer os dados, os instaladores, o site ou a logo em vidro, siga o [LEIA-ME](LEIA-ME.md).

| Pasta | O que tem |
|---|---|
| `js/` | Telas, cena 3D, forma dos carros e das peças |
| `data/` | Carros, peças, fluidos, lâmpadas e medidas |
| `modelos/` | Os 69 carros com modelo próprio |
| `ferramentas/` | Leitura dos catálogos, instaladores, site e gravação das animações |

## O que não está neste repositório

As fotos e as fichas dos catálogos pertencem aos fabricantes e ficaram de fora. Sem elas o app abre normalmente, com carros, peças em 3D, fluidos e medidas, e a parte de catálogo avisa que não encontrou os dados. A chave que assina o APK também não está aqui.

## Créditos e licença

Os carros usam modelos 3D liberados sob Creative Commons. A lista com cada autor está em [CREDITOS.md](CREDITOS.md). O restante do código e das artes está aberto para consulta e estudo, com os termos em [LICENSE](LICENSE).

As marcas dos veículos pertencem às montadoras e aparecem só para identificar os modelos. O app é um guia: confira a peça antiga antes de comprar.

<br>

<p align="center">
  Feito pela <a href="https://ricstudios.vercel.app"><b>RicStudios</b></a> para a <a href="https://www.instagram.com/ricaracessorios"><b>RiCar Acessórios Automotivos</b></a>, em Sarzedo, Minas Gerais.
</p>
