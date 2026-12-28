# Etapa 6: Da roça à marca

Detalhada em 2026-12-28. Aprovada pelo Diego para fazer e publicar. Regras de trabalho em [CLAUDE.md](../CLAUDE.md), visão geral em [PLANO.md](PLANO.md).

**Pronta quando:** há cadeias de três passos, o gargalo se vê no mapa, transformar rende mais que vender cru, e quem já joga abre a fazenda sem perder nada nem render menos.

## O que entra

### Fábricas
Ocupam um pedaço de 3 x 3 de terra do jogador, escolhido com o dedo, e podem mudar de lugar. Cada uma tem fila de trabalho e níveis sem fim, com preço por potência.

| Fábrica | Entra | Sai |
|---|---|---|
| Moinho | trigo; milho | farinha; fubá |
| Queijaria | leite | queijo |
| Engenho | cana | açúcar |
| Cozinha | morango, abóbora ou fruta do pomar, com açúcar | geleia e doce |
| Forno | farinha, ovo e açúcar; fubá e leite | pão e bolo |
| Torrefação | café | café torrado |

- Café é cultura nova, liberada por licença.
- Cadeias de três passos: cana, açúcar, geleia; trigo, farinha, pão.
- Só usa do paiol o que o jogador deixar, com a mesma pergunta dos bichos e o mesmo "deixando 20 guardados".
- Tudo por horário, igual com o jogo fechado. Fábrica parada mostra um balão com o motivo e leva ao painel certo.

### Marca
- O jogador escolhe o nome da marca (até 16 letras), a cor e um de 8 desenhos para o rótulo. Aparece nos potes, na placa da porteira e no caminhão. Dá para trocar.
- Vender produto com a marca dá **fama**. A fama aumenta aos poucos o preço dos produtos feitos, com ganho que vai diminuindo, e traz pedidos maiores. Nunca cai.

### Gente
- Função nova para ajudante: **fábrica**. Põe na fila sozinho o que rende mais com o que há no paiol.

### Ver o gargalo
- Painel "Produção": cada cadeia em uma linha, do campo ao pote, com o passo que está travando em destaque e um botão que leva até ele.

## Regras que não mudam
- Celular em pé primeiro, nenhum botão novo na barra de baixo. Nada acontece do nada. Desfazer, pausa, contorno e "quanto falta" valem para tudo que é novo.
- O nome da marca é texto do jogador: mostrar sempre como texto puro.
- Formato salvo sobe uma versão, com conversão de todas as anteriores. Preço por potência, e não dobrando.
- Nomes provisórios: o Diego escolhe depois.

## Medidas do robô
| O quê | Alvo |
|---|---|
| Vender transformado, contra vender cru na mesma terra | de 40% a 90% a mais |
| Na fazenda do Diego (`testes/progressos/etapa-4.json`), compras boas ao alcance | sempre 3 ou mais, por 2 horas |
| Primeira fábrica, começando do zero | 130 min, folga de 35% |
| Primeira cadeia de três passos | 160 min, folga de 35% |

## Peso
A fazenda dele não pode ficar mais lenta que na versão anterior. Folhas novas até 1,2 MB, baixadas só quando a fazenda usar.

## O que o robô mediu (2026-12-28)
`npm run robo fabricas terra|fazenda|comeco`

| O quê | Alvo | Deu |
|---|---|---|
| Transformado contra cru, na mesma terra | 40% a 90% a mais | trigo 43%, cana 45%, café 52%, milho 83% |
| Fazenda do Diego, só pondo as fábricas | não render menos | cerca de 11% a mais por minuto |
| Compras boas ao alcance, pior momento de 2 h | 3 ou mais | 4 ou mais |
| Primeira fábrica | 130 min (85 a 176) | aplicado 139; distraído 77, um pouco cedo |
| Primeira cadeia de três passos | 160 min (104 a 216) | aplicado 198; distraído 97, um pouco cedo |

## Decidido durante a noite, para o Diego confirmar
- Uma fábrica de cada tipo, com níveis sem fim: o nível aumenta quanto sai de cada vez, no mesmo tempo.
- A aba "Fábricas" aparece com 5 lotes. A cozinha e o forno esperam o que falta (açúcar, por exemplo) e dizem isso.
- O café é a 8ª licença, no nível 9.
- A placa da marca fica na beira da estrada, depois da porteira; o selo vai na lateral do caminhão.
- Nomes provisórios: Moinho, Queijaria, Engenho, Cozinha, Forno, Torrefação, Fama, Produção, e os dos produtos.
