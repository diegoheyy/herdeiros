# Estilo do Herdeiros

Decisão do Diego em 2026-12-26: **versão 4 da prova de arte, a mistura, com a mão D, a luva.** Exemplo pronto: `arte/prova/saida/versao-4-celular.png`.

## O que vem de onde

| Desenho por código (vetor) | Modelo 3D fotografado |
|---|---|
| chão, canteiro, planta, árvore, mato | gente |
| casa, cerca, porteira, placa | galinha, cachorro e os outros bichos |
| tralha, caixote, vaso, barril | caminhonete, trator, carreta |
| a mão e o que ela segura | |

Regra: **se anda ou vira, é modelo 3D. Se fica no lugar, é vetor.** Balanço de planta e fumaça continuam em vetor, porque só mexem a figura pronta.

O jogo não sabe a diferença: tudo chega como figura com transparência e um índice.

## Câmera e quadrado

- Isométrica fixa, sem perspectiva, câmera a 30 graus do chão.
- Quadrado do lote: **128 x 64 px** no zoom 1. Subir 1 unidade de altura = **78,4 px**.
- No papel: `x` desce para a direita, `y` desce para a esquerda, `z` sobe. A conta está em `P(x, y, z)`, em `arte/prova/comum/cena.js`.
- Figuras exportadas em **2x** (quadrado de 256 x 128), em WebP. O ponto de apoio é onde a figura toca o chão.
- Tamanhos medidos em 2x: alface 5 KB, milho 10 KB, casa 80 KB (940 x 840 px), caminhonete 38 KB. A casa sozinha ocupa cerca de um quinto de uma folha de 2048 x 2048: conferir isso antes de fechar as duas folhas do MVP.

## Traço

- Cor: marrom `#4a342a`. **Nunca preto.**
- Espessura no zoom 1: contorno de fora **2,4 px**, linha de dentro **1,6 px**, coisa miúda (folha, telha, farelo) **1 a 1,3 px**.
- Levemente trêmulo (menos de 1 px) e com largura que varia, como caneta. Linha de detalhe pode falhar.
- O 3D recebe o contorno pela imagem, com o mesmo tremor e a mesma cor.

## Luz e sombra

- Luz amarela de tarde, vinda de **cima e da esquerda**. A sombra cai para a **direita**: 0,72 em `x` e -0,34 em `y` para cada unidade de altura.
- Cor chapada em três tons: topo claro, lado esquerdo médio, lado direito em sombra. Sem degradê e sem brilho de plástico.
- Sombra na figura: a própria cor vezes `0,80 / 0,775 / 0,845` (puxa para o lilás). Luz: a cor misturada com `#fff3cf`.
- Sombra no chão: `#6d5a78` a 27%, numa camada só, para duas sombras não somarem.

## Paleta

| Uso | Cores |
|---|---|
| Traço | `#4a342a` |
| Parede, creme, branco | `#f3e5c9` `#f4e8d2` `#fbf5e8` |
| Azul acinzentado | `#9bb9c2` `#7c9fab` `#c3d6da` |
| Verde de folha | `#b8c981` `#92a968` `#6f8a57` |
| Grama e campo (arrumado) | `#d3dab2` `#e6e8cc` |
| Chão seco (abandonado) | `#eee5cf` `#ebe4d0` |
| Estrada | `#f2e4c8` |
| Terra, terra seca | `#9c7556` `#86624a` `#cdb38a` |
| Madeira nova, velha | `#dfc29a` `#c8a076` `#987252` `#c0b09c` |
| Telha | `#dba283` `#cd8a6a` `#b57456` |
| Destaque, em pouca quantidade | cenoura `#e38d4f`, milho `#efc65f`, vermelho `#cf6f5c`, ipê `#f3cf62` |
| Pele (gente) | `#fbc6b1`, sombra `#eda792` |
| Luva da mão | `#fbf1da`, sombra vezes `#dccdb8`, punho `#9bb9c2` com risco `#6f95a3` |

Abandonado é mais seco e bege; arrumado é mais verde e claro. A diferença tem de ser vista de longe.

## Forma

- Gorducho e simples: silhueta que se entende em tamanho pequeno vem antes do detalhe.
- Cantos levemente redondos. Nada perfeitamente reto, nada pontudo sem motivo.
- Coisa abandonada fica torta, com falta de peça e mancha. A mesma coisa arrumada fica em pé e inteira.

## A mão

A mão é o jogador e fica na tela o tempo todo. Escolha do Diego: **luva creme, 3 dedos gordos mais o polegar, punho azul curto**. Sem braço. Comparação em `arte/prova/saida/MAO.png` (letra D), desenho em `arte/prova/mao/mao.js`.

- Dedos inteiros e separados, um vão antes do polegar, calcanhar redondo. **Calombo na borda não vira dedo**: duas tentativas foram recusadas por isso.
- Segurando: o cabo passa por baixo dos dedos, cada dedo fechado aparece inteiro por cima dele e o polegar cruza por cima dos dedos. O cabo tem de aparecer dos dois lados da mão.
- Uma sombra só, na borda de baixo e da direita, qualquer que seja o giro. Linha interna só entre dedos.
- Tamanho na cena: cerca de 90 px de largura com o lote no zoom 1.
- A luva é clara e o chão seco também: o contorno e o punho azul é que separam a mão do fundo. Não afinar o contorno dela e não tirar o punho.

Já existem 3 formas de mão (aberta, apontando e punho) e 4 poses prontas: limpando com pano, apontando, regando e arrancando mato. Para o MVP faltam enxada, semente e cesto; a enxada e o cesto usam o punho, trocando só o objeto. A semente pede uma forma nova, com os dedos juntos em pinça.

## O que melhorar na produção

Comparada com a referência, a prova ainda perde em dois pontos. Vale para toda figura do MVP:

1. **Mais detalhe dentro de cada objeto:** um rótulo, uma mancha e um reflexo chapado. Meta: pelo menos dois desses três em cada tralha.
2. **Mais área lisa de descanso:** não encher tudo. Grupos de tralha com chão limpo entre eles, e parede e chão com superfície calma.

## Figura nova, passo a passo

**Em vetor** (fica no lugar)

1. Escrever uma função em `F.nome` com os blocos prontos: `caixa`, `cil`, `folha`, `forma`, `uniao`. Exemplo curto: `F.balde`, em `arte/prova/v1-vetor/figuras.js`.
2. Usar só cores da paleta. Variação entre cópias com `varia`, nunca cor nova.
3. Escrever a sombra em `S.nome` (`sCaixa` ou `sCil` resolvem quase tudo).
4. Se tem versão abandonada, tratar `o.velha` na mesma função.

**Em modelo 3D** (anda ou vira)

1. Montar com peças em `M.nome`: `bola`, `vara`, `caixa`, `cil`, `perfil`. Exemplo: `M.galinha`, em `arte/prova/v2-modelo3d/modelos.js`.
2. Peças com o mesmo `id` não ganham linha entre si. Coisa fina leva `fino`; mancha leva `liso`.
3. Pose por parâmetro: `giro` para a direção, `passo` para andar. Fotografar cada direção e cada passo.
4. A sombra no chão é a mesma `S.nome` do vetor.

**Nas duas, antes de aceitar**

1. Fotografar com `node fotografar.mjs` (em `arte/prova/`) e **olhar a imagem**, solta e dentro da cena.
2. Conferir no tamanho do celular: dá para saber o que é sem ler nada?
3. Conferir luz da esquerda, sombra para a direita, traço marrom e a lista "o que melhorar".
4. Pôr ao lado de uma figura já aprovada. Se parecer de outro jogo, refazer.
