# Organizar com o tempo parado, quintal e lições

Pedido do Diego em 2026-12-28: a horta ficou pintada e confusa, mexer com tudo andando vira bagunça, o terreno da casa está apertado e toda novidade precisa de um tutorial curto.

## Pausa

- Em pausa vale organizar (áreas, estradas, ajudantes, quintal, prédios, compras e desfazer). Não vale colher, plantar, vender, entregar. A lista está em `src/regras/pausa.ts`.
- Quem foi mandado só começa ao continuar. Tempo parado não rende nada.
- Desenhar no mapa com o jogo andando para o tempo sozinho e continua no fim.
- A terra só ganha a cor das áreas com a lista "Áreas" aberta ou marcando uma. De longe ficam só as placas.

## Quintal

- O jogador junta pedaços de 6 x 6 da própria terra, encostados na casa. Sem limite. Preço 1.500 x (n + 1) ^ 1,5; tirar devolve metade.
- Paiol, alojamento e esterqueira mudam de lugar, de graça, para qualquer terra livre dele. Casa, galinheiro, quadro e caminhonete ficam.
- Salvamento na versão 10 (`estado.sede`).

## Lições

- `src/tela/licoes.ts`. O jogo oferece uma de cada vez, com 90 s de folga; ficam todas no menu, em "Lições".
- Novidade nova que não caiba num toque só entra ali, com `cabe`, `oferece`, `passos`, `feita` e `fim`.
