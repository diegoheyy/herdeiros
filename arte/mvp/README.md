# Arte do MVP (etapa 1, tarefa F)

`npm run figuras` desenha tudo e grava `public/figuras/`: seis folhas WebP (as duas últimas, com `depois`, só têm enfeite de movimento e são menores) e o `indice.json` do contrato (`src/contratos/figuras.ts`). Leva uns 20 segundos e usa o Chrome instalado. Regras de desenho: `docs/ESTILO.md`.

| Comando | O que sai |
|---|---|
| `npm run figuras` | as folhas e o índice (`QUALIDADE=.9` muda a compressão) |
| `node arte/mvp/gerar.mjs ver tralha/lata` | `saida/ver-*.png`, só as figuras com esse nome. `K=4` aumenta, `CRUZ=1` marca o apoio |
| `node arte/mvp/gerar.mjs cena` | `saida/*.jpg`: a cena montada a partir das folhas, como o jogo faz, e o painel com todas as figuras |

## Pastas

- `desenho/base.js`: blocos comuns e o corte de cada quadro. `terras.js`, `plantas.js`, `tralhas.js`, `maos.js`, `cenario.js`, `casas.js`, `quintal.js`, `moveis.js`: as figuras.
- `folhas.js`: junta nas folhas e escreve o índice. Quadro repetido ocupa um lugar só. O que leva `novo: true` entra depois do resto, e os recortes antigos não mudam de lugar.
- `cena.js`: as cenas de conferência. O motor do traço e o do modelo 3D continuam em `arte/prova/`, sem mudança.

## Figura nova

Pôr uma entrada em `LISTA['grupo/nome']` com `modo` e `quadros: [{ d, s }]`. `d(t)` desenha e `s` faz a sombra, os dois com o apoio em (0, 0). O que anda usa `foto` no lugar de `d` (ver `moveis.js`). Depois: `ver`, olhar, `npm run figuras`, `cena`, olhar de novo.

## Como o jogo usa

- **Chão** (`terra/seco`, `limpo`, `preparado`, `molhado`, `estradaX`, `estradaY`): em ordem de `x + y`, por baixo de tudo. Passa 2 a 6 px (em 2x) do losango; o vizinho cobre a sobra. O que chega na beira é igual em todos os quadros, por isso não há costura.
- **`terra/mato`** é só o capim, sem chão, do mais ralo ao mais alto. Entra na ordem de profundidade, antes da tralha do mesmo quadrado.
- **Sombra**: já vem na cor `#6d5a78`, opaca. Juntar numa camada e pôr a 27%, em multiplicar.
- **Planta**: somar ao `ms` um valor sorteado por quadrado, senão a horta balança toda junta.
- **`cercaX` / `cercaY`**: a velha, 3 variações. `cercaNovaX` / `cercaNovaY`: a nova. Apoio no meio do tramo; mourão nas duas pontas, igual ao do vizinho, então a cerca fecha em qualquer canto.
- **`fumaca`**: mesmo apoio da casinha. A boca da chaminé fica 43 px à esquerda e 268 px acima dele (zoom 1).
- **Casa em 3 tamanhos** (`barraco`, `casinha`, `casaVaranda`): mesmo apoio e mesma boca de chaminé. Trocar a figura e deixar a `fumaca` onde está.
- **`ninho0` a `ninho3`**, **`comedouroVazio` / `comedouroCheio`**, **`galinheiroVelho` / `galinheiro`**: mesmo apoio dentro de cada grupo, é só trocar.
- **`ovo`**: grande, para botão (43 x 53 px no zoom 1). O do ninho tem 0,63 do tamanho dele.
- **Galinha**: `comendo` bica na altura do cocho; `comFome` é murcha, com rabo, asa e crista caídos e olho meio fechado.
- **Caminhonete**: `parada` e `andando` com carga, `paradaVazia` e `andandoVazia` sem. Andando, a figura é a parada, com o apoio subindo e descendo, mais as duas rodas em `sobre`, desenhadas por cima no mesmo apoio.
- **`porteiraFrente`**: só o mourão da frente. Porteira inteira por baixo da caminhonete, este por cima: ela passa pelo meio.
- **Cavalo de pau** (`movel/caminhoneteGirando`): 32 quadros, uma volta inteira no sentido do relógio a partir de SE. O caminho é `cavaloDePau(k)` e o quadro é `quadroDoGiro(figura, volta)`, em `src/contratos/figuras.ts`. `cenario/marcaDePneu` vai no chão, com o apoio na vaga; `cenario/poeira`, nas rodas de trás.
- **Cesto em camadas**: `mao/cestoFundo`, as peças de `arrumarNoCesto(cesto, cabe)` (`colheita/*`) e `mao/cestoFrente`, tudo no mesmo apoio. `mao/cesto`, já cheio, é o antigo.
- **`foice`**: apoio na barriga da lâmina. **`capimCortado`**: cai para a direita; espelhar em x para o outro lado.
- **`placa`**: área de escrita, em px do zoom 1 a partir do apoio: x de -56 a 56, y de -82 a -42.
- **Luva**: o apoio é o ponto do dedo do jogador, e a luva fica acima dele.
