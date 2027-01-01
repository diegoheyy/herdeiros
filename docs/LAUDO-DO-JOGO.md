# Laudo: Herdeiros

Feito em 2027-01-01 com as skills `deixebonitomeujogo` (visual, telas e peso) e `roteiro-de-jogo` (se dá vontade de continuar), na versão `ddfc0cb` mais a arrumação do mapa do ramo `e7-agua`.

O jogo está bonito e com estilo próprio: traço, cor e luz são os mesmos em tudo. O maior problema técnico é a **memória de desenho**, acima do que um iPhone costuma aguentar. O maior problema de jogo é **não haver para onde ir com muito dinheiro**: no vídeo de 2027-01-01 são 42,7 milhões de moedas paradas.

## Medidas

Notebook com placa AMD integrada, tela de 390 x 760 em densidade 2, fazenda `v11-exemplo.json` (17 lotes, 35 ajudantes, 6 fábricas).

| O quê | Deu | Referência da skill |
|---|---|---|
| Tempo de quadro, parado | 16 ms; pior 51 ms; 1 engasgo em 4 s | até 16,7 ms |
| Trabalho do processador por quadro | 1 ms; 5 ms nos piores | |
| Ordens de desenho | 56 perto, cerca de 100 de longe | até 100; alerta em 200 |
| Triângulos | 20 mil | até 500 mil |
| Shaders criados no meio do jogo | 0 | 0 |
| **Memória de textura** | **258 MB perto, 265 MB de longe** | **até 150 MB; acima, o iPhone pode fechar a aba** |
| Erros no console | nenhum | nenhum |

As travadas ao arrastar e afastar já foram tratadas: a tabela de antes e depois está em [ETAPA-7.md](ETAPA-7.md#peso).

## Fazer primeiro

| # | O quê | Por quê | Ganho esperado | Esforço | Risco |
|---|---|---|---|---|---|
| 1 | Folhas grandes de coisa rápida ou pequena em metade do tamanho: os giros da caminhonete e do caminhão (folhas 5 e 11) e a casa e o descanso (9, 10 e 13) | cada folha cheia custa 21 MB; a do giro serve para 1 segundo de manobra (`src/mundo/figuras.ts`, `baixarFolha`) | de 258 para perto de 185 MB, pela conta das folhas | baixo | casa menos nítida bem de perto: comparar em foto |
| 2 | No celular, também as 4 folhas de base em metade | são 85 MB, e no zoom em que o jogo abre a figura é desenhada com menos pontos do que a folha tem | perto de 120 MB | baixo | perde nitidez no zoom máximo: **mostrar o par de fotos antes** |
| 3 | "−66/min" no alto passa a dizer que é salário | `src/tela/index.ts:611` mostra só o gasto com salário, em cima das moedas: parece que a fazenda dá prejuízo | clareza | baixo | nenhum |
| 4 | Balões de fábricas vizinhas não se cobrem | dois "O que fazer?" um sobre o outro (`src/mundo/industria.ts:131`) | clareza | baixo | nenhum |
| 5 | De longe, áreas vizinhas dividem um sinal só, com o número | cinco "!" amontoados escondem os ícones das hortas (`src/mundo/campo.ts:476`). O mapa colorido da etapa 7 depende disto | o problema se acha olhando | médio | nenhum |
| 6 | O mato de longe sem parecer carimbo | o mesmo trecho se repete em fileiras bem visíveis (`src/mundo/mato-de-longe.ts`): manchas grandes e suaves de tom por cima | visual | baixo | custo mínimo, uma figura a mais |

Medido depois: o item 1 deu 220 MB perto e 229 MB de longe (antes, 265 e 311). O item 2 daria 154 MB, e **o Diego escolheu não usar** em 2027-01-01: o jogo vai em breve para outras plataformas.

## Visual: pergunta por pergunta

| Pergunta | Resposta |
|---|---|
| Acha-se o que importa em meio segundo? | De perto, sim: placa, balões e caminhão se destacam. De longe, não (item 5) |
| A luz tem direção? | Sim, sempre a mesma, com tom de fim de tarde |
| As coisas encostam no chão? | Sim, com sombra chapada na mesma direção |
| Algo parece de outro jogo? | Não |
| Repetição visível? | No mato de longe (item 6). Nas hortas grandes também, mas ali é o assunto |
| Botões da mesma família? | Sim |

## O jogo: o que dá vontade de continuar

### O que está bom
- Todo toque errado tem volta, e toda parada diz o motivo ("Falta trigo", "Paiol cheio").
- O que se fez muito com a mão passa para alguém: é a regra central do plano, e ela se cumpre.
- Há cadeias de três passos e o lugar das coisas pesa (estrada, abelha).

### O que falta
1. **Um objetivo à vista.** Entre a fábrica e a etapa 10, nada diz "estou indo para ali". As metas que se renovam estão só na última etapa. Sugestão: trazer uma versão pequena já na 7, com três metas da fazenda por vez e prêmio que se vê no quintal.
2. **A herança.** O jogo se chama Herdeiros e a herança só chega na etapa 10. Sugestão: plantar a ideia na 8, com um álbum da família que ganha uma página a cada marco. Na 10 ele vira o recomeço com vantagem.

### Prova em papel da etapa 7

Conta simples, sem paiol nem salário. Não é gente jogando.

| Decisão | Resultado | O que mudou no plano |
|---|---|---|
| Onde gastar água | 1 de água rende 43 moedas no café, 7 no milho e 0,3 na alface | com menos de metade da água, só bebe quem demora 2 minutos ou mais |
| Onde pôr o poço | qualquer lugar dava no mesmo: escolha sem sentido | poços perto se dividem |
| Alternar ou repetir | trigo e feijão juntos rendem mais que só trigo e menos que só feijão; milho e feijão rendem mais que os dois sozinhos | nada: há escolha de verdade |
| Quantas coisas novas de uma vez | seis obras, rotação e três mapas juntos | cada grupo aparece na sua hora |

### Etapas 8 a 10
| Etapa | Cuidado |
|---|---|
| 8. A vila | casa, feira e escola têm de mudar alguma regra; só para enfeitar, ferem a regra "nada só decorativo" |
| 9. Terras novas | a maior de todas: dividir em terras e clima, e depois trem e região. Sem o item 1 deste laudo, as figuras novas não cabem na memória do celular |
| 10. Sem fim | fica mais leve se as metas e o álbum já existirem |

## Já está bom, não mexer
Estilo do desenho, luz, sombra, botões, pausa para organizar, desfazer, número de ordens de desenho, shaders.

## Fica de fora, e por quê
- Trocar de motor, 3D, névoa, reflexo e brilho na tela inteira: não combinam com o traço e pesam no celular.
- Dia e noite: fica para as estações, na etapa 9.

## Não consegui verificar
- Memória e travadas no celular do Diego depois da arrumação: só abrindo nele, com `?fps`.
- Se o iPhone dele já fechou a aba alguma vez por memória.
- Som, e quanto tempo alguém joga antes de cansar.
