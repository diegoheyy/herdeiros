# Etapa 7: Água, energia e solo

Detalhada em 2027-01-01, com o ok do Diego para fazer. Publicar só depois de ele ver. Regras de trabalho em [CLAUDE.md](../CLAUDE.md), visão geral em [PLANO.md](PLANO.md).

**Pronta quando:** dá para achar um problema só olhando o mapa, e resolver rende mais, sem punir quem não mexe.

## A regra que vem primeiro
A fazenda de hoje rende o que rende: água, energia e solo só **somam**. Nenhuma planta morre, nem cresce mais devagar, nem rende menos do que hoje. Sem água ou sem energia, tudo volta a ser como é hoje, e não pior.

## O que entra

### Obras
Seis obras pequenas, postas com o dedo em terra do jogador, pela mesma escolha de lugar das fábricas (prévia, "Pôr aqui", e só então paga). Planta sai do caminho, com a semente de volta. Mudam de lugar de graça, vendem-se por metade, têm níveis sem fim com preço por potência. Dá para ter quantas quiser de cada.

| Obra | Ocupa | Faz |
|---|---|---|
| Poço | 2 x 2 | enche a água, tanto por minuto; **dois poços perto um do outro dividem a água do chão e rendem menos** |
| Caixa-d'água | 2 x 2 | guarda mais água |
| Irrigador | 1 x 1 | molha sozinho quem é plantado em volta; o alcance cresce com o nível |
| Placa de sol | 1 x 1 | dá energia; **colada em árvore, fábrica ou outra obra, pega sombra e rende menos** |
| Cata-vento | 2 x 2 | dá mais energia; **perto de outro cata-vento, árvore ou fábrica, pega menos vento** |
| Bateria | 1 x 1 | guarda mais energia |

Sem caixa e sem bateria já cabe um pouco, para o primeiro poço e a primeira placa valerem sozinhos.

**Mudou em relação à proposta de 2026-12-28:** a placa não depende de dia e noite, que o jogo não tem. O que decide é o lugar, e a prévia mostra quanto vai render ali. Dia, noite e tempo ficam para as estações, na Etapa 9.

### Água
- Planta posta (por gente, trator ou mão) no alcance de um irrigador, com água guardada, gasta 1 de água e nasce **irrigada**: cresce mais depressa do que a regada. A conta é feita na hora de plantar, e vale igual com o jogo fechado.
- A água é uma só para a fazenda toda: não se puxa cano.
- **Com menos da metade da água, só bebe quem demora** (2 minutos ou mais para crescer). Um café irrigado ganha cerca de 140 vezes mais, por água gasta, do que uma alface: sem esta regra, um irrigador perto da alface secava a fazenda sem o jogador entender.

### Energia
- Cada fornada que começa com energia guardada gasta um tanto e rende 25% a mais, com os mesmos ingredientes. Sem energia, a fornada é a de hoje.

### Solo
- Cada quarto (6 x 6) tem **força do solo**, de 0 a 30% a mais na colheita. Começa em 0.
- Colher ali uma cultura diferente da última sobe a força; feijão sobe o dobro. Repetir a mesma desce devagar até 0, nunca abaixo.
- **Rotação:** o jogador escolhe de 2 a 3 culturas para a horta, e quem trabalha nela alterna sozinho. Só quando ele liga. Sem isso, a horta planta o que sempre plantou.

### Mapas coloridos
- No painel "Áreas", uma fileira troca a vista entre **Áreas**, **Água**, **Energia** e **Solo**, com legenda de uma linha.
- Água: verde irrigada, laranja fora do alcance, e as obras em destaque. Energia: cada placa, cata-vento e fábrica com a cor do quanto aproveita. Solo: do laranja (0) ao verde (30%).
- Em cada mapa, o pior ponto ganha um sinal. Tocar nele abre o que resolve: "Pôr irrigador aqui", "Mudar de lugar", "Ligar rotação".

## Uma novidade por vez
São seis obras, rotação e três mapas: juntos, afogam. Cada um só aparece quando serve, com uma lição curta.

| Aparece | Quando |
|---|---|
| Água: poço, caixa, irrigador e o mapa dela | 10 lotes |
| Energia: placa, cata-vento, bateria e o mapa dela | tem uma fábrica e já pôs um poço |
| Solo: rotação e o mapa dele | tem duas hortas e três culturas liberadas |

## Regras que não mudam
- Celular em pé primeiro; nenhum botão novo na barra de baixo; nada acontece do nada. Desfazer, pausa e "quanto falta" valem para tudo que é novo.
- Preço por potência. Salvamento na versão 13, com conversão de todas as anteriores.
- Nomes provisórios, o Diego escolhe: Poço, Caixa-d'água, Irrigador, Placa de sol, Cata-vento, Bateria, Força do solo, Rotação.

## Medidas do robô
| O quê | Alvo |
|---|---|
| Fazenda do Diego (`testes/progressos/v11-exemplo.json`) sem usar nada novo | igual à de hoje, moeda por moeda |
| Fazenda do Diego com irrigação, energia e rotação | de 30% a 60% a mais por minuto |
| Primeiro poço, começando do zero | 170 min, folga de 35% |
| Dinheiro alto: compras boas ao alcance com 40 milhões de moedas | sempre 3 ou mais, por 2 horas |

## Peso
Medir com `node robo/peso/medir.mjs <pasta montada>` antes e depois. Os trechos "parado", "arrastar", "afastar" e "longe" não podem ficar mais lentos que a medida de partida abaixo. Folha nova de até 400 KB, baixada só quando a fazenda usar.

Partida, neste computador com o processador freado 6 vezes (2027-01-01):

| Trecho | Antes da arrumação | Depois dela |
|---|---|---|
| parado | 42 q/s, pior 1% 100 ms | 55 q/s, pior 1% 53 ms |
| arrastar | 25 q/s, pior 1% 163 ms | 48 q/s, pior 1% 87 ms |
| afastar | 11 q/s, pior 1% 380 ms | 20 q/s, pior 1% 190 ms |
| longe, arrastando | 22 q/s, pior 1% 192 ms | 41 q/s, pior 1% 83 ms |

No celular do Diego, antes da arrumação (vídeo de 2027-01-01): média de 54 a 81 quadros por segundo, com travadas de 67 a 256 ms.

## Entrou também, a pedido do Diego
- **Metas da fazenda:** três por vez, do tamanho dela, e uma bandeirinha no quintal por meta recebida. `src/regras/metas.ts`.
- **A volta depois de horas em fatias:** 12 horas fora são uns 4 s de conta; agora a tela não trava. `Jogo.passarAosPoucos`.
- **Cada pessoa fica na sua área.** O porquê está em [ORGANIZAR.md](ORGANIZAR.md).
- Consertos do [laudo](LAUDO-DO-JOGO.md), menos a redução das folhas de terra e planta, que ele não quis.

## O que se mediu no fim (2027-01-01)
| O quê | Alvo | Deu |
|---|---|---|
| Sem usar nada novo | igual | igual, antes de as pessoas passarem a ficar na sua área |
| Com irrigação, energia e rotação | 30% a 60% a mais | 38% na 1ª hora, 47% na 5ª; custa 13 milhões |
| Primeiro poço | 110 a 230 min | 116 (distraído), 228 (aplicado) |
| Cada um na sua área, fazenda de 35 pessoas | | 5% menos venda por minuto; 2% depois de "Repartir" |
| Peso: parado, arrastar, afastar, longe | não piorar | 55, 52, 22 e 45 quadros por segundo (antes 42, 25, 11 e 22) |

## Partes, uma de cada vez
1. Regras, números, salvamento v13, robô e testes de regras. Dono de `src/regras/`, `src/dados/`, `src/salvar/`, `robo/`, `testes/unitarios/`, `testes/progressos/`.
2. Desenhos e mapa. Dono de `arte/mvp/`, `public/figuras/`, `src/mundo/`.
3. Telas, lições e sons, com os testes de tela. Dono de `src/tela/`, `src/som/`, `testes/tela/`.

Os contratos (`src/contratos/`) são de quem coordena. A chave `etapa7` em `src/main.ts` só liga na junção.
