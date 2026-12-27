# Etapa 1: O primeiro canteiro (MVP)

Visão geral, estética e regras em [PLANO.md](PLANO.md). Regras de trabalho em [CLAUDE.md](../CLAUDE.md).

## Ordem dos chats

```
Rodada 1:  A Fundação      B Prova de arte
                \             |  (Diego escolhe o estilo)
Rodada 2:  C Mundo e mão   D Regras e economia   E Tela e som   F Arte do MVP
                \             |                     |             /
Rodada 3:                  G Junção, medida e publicação
```

Dentro da rodada, os chats andam ao mesmo tempo. C, D e E só dependem de A, e usam figuras provisórias até F entregar.

## Decidido depois da rodada 1

- **Sede:** casinha, caminhonete, porteira e estrada ficam em `LOTE_DA_SEDE` (0, -1), encostado no lote inicial. Não se compra nem se planta ali.
- **Semente:** plantar já cobra. Não existe comprar semente separado.
- **Regar:** acelera o crescimento. Quem não rega não perde nada.
- **Mato e tralha:** saem juntos, numa limpeza só.
- **Zoom de trabalho:** com o lote inteiro na tela em pé, o quadrado fica pequeno demais para o dedo. O jogo abre mais perto, e o lote inteiro é um zoom para olhar.
- **Mão:** luva creme de punho azul, conforme `docs/ESTILO.md`.

## Decidido depois da rodada 2

- **Arte do MVP:** aprovada em 2026-12-26, com as 45 figuras do contrato e mais 5 (chão seco, estrada e cerca nova).
- **5º lote:** folga de 35% (13 a 27 min). Os outros tempos seguem com 25%.
- **Mão livre:** tocar num quadrado do jogador faz o próximo passo dele (limpar, preparar, plantar ou colher). Tocar na sede vende o cesto.
- **Números:** os do robô são estimativa até alguém jogar num celular de verdade.

## Decidido na Junção (falta o ok do Diego)

- **Começo e preços:** com o gerador de lotes definitivo, o jogo começa com 18 moedas, o 2º lote custa 580 e a subida é 1,7. Sem isso, o distraído passava dos 27 min no 5º lote.
- **2º lote do aplicado:** o teste passa com 15 partidas (4,6 min), mas em outras 45 deu 4,0, abaixo dos 4,5 do alvo. Os dois perfis ficam 1,8 vez distantes, e a folga de 25% só aceita 1,67. É o mesmo caso do 5º lote: ou a folga vai a 35%, ou espera-se a medida com gente.
- **Toque depois de varrida:** o navegador engolia o toque seguinte a um arrasto rápido. Mapa e botões recusam o gesto dele (`touchstart` e `touchmove`). Não tirar.
- **Sem figuras:** se a arte não baixar, o jogo abre em formas lisas (`src/mundo/sem-arte.ts`) e avisa.

## Segunda volta

Depois de jogar, o Diego pediu mudanças antes de publicar. Estão em [ETAPA-1-AJUSTES.md](ETAPA-1-AJUSTES.md).

## A. Fundação

**Donos:** raiz do projeto, `src/main.ts`, `src/contratos/`, `src/salvar/`, `.github/`, `testes/`.

- Vite, TypeScript estrito, PixiJS 8, Vitest e Playwright.
- `src/contratos/`: os tipos que todos usam (lote, quadrado, planta, ação do jogador, evento, estado, índice de figuras). É o que permite C, D, E e F trabalharem sem se esperar.
- Estado muda só por **ação** (`plantar`, `colher`, `comprarLote`...). A mesma sequência de ações dá sempre o mesmo resultado.
- Salvamento com versão, conversão entre versões, exportar e importar por código.
- GitHub Actions: tipos, testes, montagem. A publicação fica pronta, mas desligada.
- Medidor de quadros com `?fps`, mostrando média, pior momento e quantidade de desenhos por quadro.

**Pronto quando:** abre no celular e no computador uma tela com chão isométrico provisório que se arrasta com o dedo; os testes passam no GitHub; um progresso salvo na versão 1 abre numa versão 2 de mentira.

## B. Prova de arte

**Donos:** `arte/prova/`. Não depende de A.

- A mesma cena de quatro jeitos (ver "O maior risco" no plano): lote abandonado e o mesmo lote arrumado, casinha, alface, cenoura, milho, caminhonete e a mão.
- Uma imagem só, com as quatro versões lado a lado, no tamanho real de um celular em pé. Para a versão do Google Flow, entregar as instruções prontas e deixar o espaço marcado.
- Anotar em cada versão: tempo para fazer uma figura nova, facilidade de animar, tamanho do arquivo.
- Comparar lado a lado com os prints de referência, que ficam fora do repositório.

**Pronto quando:** o Diego escolhe uma. Aí sai `docs/ESTILO.md`, com paleta, espessura do traço, luz, tamanho do quadrado e o passo a passo para fazer uma figura nova.

## C. Mundo e mão

**Donos:** `src/mundo/`, `src/mao/`.

- Lotes de 12 x 12 nascidos da semente, sem limite de endereço; desenha só os visíveis.
- Arrastar, zoom com dois dedos ou roda do mouse, câmera sem movimento próprio.
- Mão que segue o dedo e muda com a tarefa; gesto contínuo (arrastar limpa, planta ou colhe vários).
- Distinguir arrastar o mapa de arrastar a tarefa: com ferramenta na mão, um dedo trabalha e dois movem.
- Lote que não é seu aparece com mato alto, cerca velha e placa de preço.

**Pronto quando:** dá para trabalhar 30 quadrados num gesto só sem mover o mapa sem querer, e ir a um lote a um milhão de casas de distância sem tremer.

## D. Regras e economia

**Donos:** `src/regras/`, `src/dados/`. Não importa nada de tela.

- Limpar, preparar, plantar, regar, colher, vender, comprar lote, comprar melhoria.
- Crescimento por horário, inclusive com o jogo fechado; proteção contra relógio do aparelho mudado.
- Todos os números em `src/dados/`.
- **Robô** com dois perfis (distraído e aplicado) que joga em tempo acelerado e imprime a tabela de tempos do plano.
- Saída para quem ficar sem dinheiro e sem semente.

**Pronto quando:** o robô bate os tempos do plano, nos dois perfis, com folga de 25% (35% no 5º lote), e nunca fica preso.

## E. Tela e som

**Donos:** `src/tela/`, `src/som/`, `public/`.

- Celular em pé primeiro: moedas em cima, ferramentas embaixo, ao alcance do polegar. Depois deitado e computador.
- Botão com pelo menos 44 px; texto do jogo em português simples.
- Ajuda por dica curta no lugar certo, sem tutorial obrigatório.
- Compra de lote e de melhoria sem sair do mapa.
- Sons curtos (pano, terra, colher, moeda) e um fundo de roça, com botão de desligar.
- Instalação na tela inicial e aviso "tem versão nova".

**Pronto quando:** nada se sobrepõe em 360x640, 390x844, 844x390 e 1920x1080.

## F. Arte do MVP

**Donos:** `arte/` (menos `prova/`), `public/figuras/`. Começa depois da escolha em B.

- Terra em 4 estados, 3 culturas em 4 fases, 15 tralhas, mato, cerca, porteira, casinha, caminhonete, placa, 6 mãos.
- Movimento mínimo em tudo que é vivo: planta que balança, galinha que passa, fumaça da chaminé.

**Pronto quando:** cabe em até duas folhas de 2048 x 2048 e o Diego aprova a cena montada.

## G. Junção, medida e publicação

**Donos:** tudo, e só neste momento.

- Junta as partes, corrige e roda todos os testes.
- Medida no celular do Diego com `?fps`. Alvo: 60 quadros por segundo, nunca menos de 30, com 25 lotes comprados.
- Guarda um progresso de verdade em `testes/progressos/etapa-1.json`.

**Pronto quando:** o Diego joga 20 minutos no celular, ouve os sons, fecha, volta e aprova. Só então: repositório público, link no ar e marca `etapa-1`.
