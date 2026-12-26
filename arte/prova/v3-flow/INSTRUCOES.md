# Versão 3: imagens no Google Flow

O que fazer: gerar 2 cenas e 3 folhas de figuras, salvar aqui com os nomes indicados e me avisar. O espaço já está marcado na montagem.

## Antes de começar

1. Abra o Flow (labs.google/flow), crie o projeto **Herdeiros - prova de arte** e escolha o modo de **imagem**.
2. Proporção: **4:3 (paisagem)** nas cenas, **1:1** nas figuras. Peça 2 a 4 saídas.
3. Confira o custo que o Flow mostra ao lado do modelo antes de clicar em gerar.
4. Anexe como referência só as **nossas** imagens: `../saida/v4-antes.png` e `../saida/v4-depois.png`. Elas travam o ângulo, a luz e o lugar das coisas. **Não envie os prints do anúncio.**
5. Os textos estão em inglês porque o gerador obedece melhor. Copie inteiros.

## Passo 1: o lote arrumado

Anexe `v4-depois.png`. Salve o melhor como `v3-flow/depois.png`.

```
Redraw this exact scene as a hand-drawn cozy mobile game illustration. Keep the same camera, the same layout and the same position of every object as the attached image.

CAMERA: fixed isometric view, orthographic, 2:1 dimetric tiles, camera 30 degrees above the ground, no perspective, no vanishing point, no horizon.
LIGHT: warm late-afternoon light from the upper left. All shadows fall to the right. Flat shadows in one or two tones, slightly lilac, no gradients.
LINE: thin dark brown ink outline (#4a342a), slightly uneven like a real pen, thinner lines for inner details. No pure black.
COLOR: washed, muted palette: cream, grey-blue, sage green, light wood, soft terracotta, pale straw yellow. Matte, no plastic shine, no glossy highlights.
SCENE: a small tidy Brazilian farm plot with a cream picket-and-rail fence. A little cream house with a grey-blue painted base, blue door, blue shutters and a clay tile roof, smoke from the chimney. Three raised wooden beds: corn with a scarecrow, carrots, lettuce. An old grey-blue pickup truck with a cream roof parked at the open wooden gate, loaded with vegetables. A yellow ipe tree, a water barrel, stacked firewood, crates of carrots and lettuce. A farmer with a straw hat, a caramel mixed-breed dog, two hens. A big chubby cartoon hand with a short blue plaid sleeve holds a watering can over the lettuce.
Many small charming details. No text, no logo, no watermark, no user interface.
```

## Passo 2: o mesmo lote abandonado

Anexe `v4-antes.png` **e** o `depois.png` que você acabou de escolher (para o estilo ficar igual). Salve como `v3-flow/antes.png`.

```
Using exactly the same drawing style, camera, light and line as the second attached image, draw the abandoned version of the same plot, with the layout of the first attached image.

CAMERA: fixed isometric view, orthographic, 2:1 dimetric tiles, camera 30 degrees above the ground, no perspective, no horizon.
LIGHT: warm light from the upper left, flat lilac shadows falling to the right.
LINE: thin dark brown ink outline (#4a342a), slightly uneven like a real pen.
COLOR: washed and dustier than the tidy version: dry straw, beige, faded sage, grey-blue.
SCENE: the same little house, run-down: missing roof tiles showing the battens, boarded-up windows, crooked door, stained walls with exposed bricks, a vine on the corner. Crooked broken fence with missing rails, sagging gate. Dry cracked beds full of weeds. Lots of clutter: old tires, rusty tin cans, broken roof tiles, planks with nails, an old rusty fridge, a rusty barrel, a broken crate, a bucket, glass bottles, crumpled paper, colorful crumpled snack bags, an old boot, a cart wheel, a trash sack, a small puddle. A bare tree. The same big chubby cartoon hand with a short blue plaid sleeve is pulling out a clump of weeds with soil on the roots.
No people, no animals, no text, no brand names, no logo, no watermark, no user interface.
```

## Passo 3: figuras soltas (é isto que diz se o jeito serve para o jogo)

Anexe o `depois.png` escolhido. O fundo rosa forte é para eu recortar depois. São três pedidos.

**3a. Plantas** (salve como `v3-flow/figuras-plantas.png`)

```
Sprite sheet for a game, in exactly the same drawing style, camera angle, light and line as the attached image.
Background: one perfectly flat solid magenta color #FF00FF, no texture, no gradient, no ground, no shadow on the background.
A grid of 3 rows and 4 columns, all sprites the same scale, evenly spaced, not touching each other, nothing cropped.
Row 1: lettuce in 4 growth stages, from tiny sprout to full head.
Row 2: carrot in 4 growth stages, from tiny sprout to full leaves with the orange top showing in the soil.
Row 3: corn in 4 growth stages, from tiny sprout to tall plant with yellow ears.
Isometric view, orthographic, camera 30 degrees above the ground. Light from the upper left. Thin uneven dark brown outline (#4a342a). Flat matte colors. No text, no numbers, no grid lines.
```

**3b. Tralha** (salve como `v3-flow/figuras-tralha.png`)

```
Sprite sheet for a game, in exactly the same drawing style, camera angle, light and line as the attached image.
Background: one perfectly flat solid magenta color #FF00FF, no texture, no gradient, no ground, no shadow on the background.
A grid of 3 rows and 4 columns, all sprites the same scale, evenly spaced, not touching each other, nothing cropped: old tire, stack of two tires, rusty tin can, crumpled paper, broken roof tiles, pile of planks with nails, broken wooden crate, dented bucket, glass bottle, blue crumpled snack bag, old boot, clump of dry weeds.
Isometric view, orthographic, camera 30 degrees above the ground. Light from the upper left. Thin uneven dark brown outline (#4a342a). Flat matte colors. No text, no brand names, no grid lines.
```

**3c. Cachorro andando** (salve como `v3-flow/figuras-cachorro.png`)

```
Walk cycle sprite sheet for a game, in exactly the same drawing style, camera angle, light and line as the attached image.
Background: one perfectly flat solid magenta color #FF00FF, no ground, no shadow on the background.
The same caramel mixed-breed dog with a red collar, exactly the same size, colors and proportions in every frame. 2 rows and 4 columns.
Row 1: walking toward the lower left, 4 frames. Row 2: walking toward the lower right, 4 frames.
Isometric view, orthographic, camera 30 degrees above the ground. Light from the upper left in every frame. Thin uneven dark brown outline (#4a342a). Flat matte colors. No text, no grid lines.
```

## O que olhar antes de escolher a imagem

- As linhas do chão são paralelas? Se abrirem ou fecharem para o fundo, virou perspectiva e não encaixa no jogo.
- As sombras caem todas para a direita?
- Antes e depois parecem o **mesmo** lote?
- Nas figuras: todas no mesmo tamanho, o rosa é liso e o cachorro não muda de cara de um quadro para o outro?

Depois de salvar, `node fotografar.mjs montagem` refaz a imagem comparativa com elas dentro.
