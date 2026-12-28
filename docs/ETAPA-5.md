# Etapa 5: Setores e estradas

Detalhada em 2026-12-28. O Diego pediu para começar e ser chamado quando publicar. Regras de trabalho em [CLAUDE.md](../CLAUDE.md), visão geral em [PLANO.md](PLANO.md).

**Pronta quando:** mudar o traçado muda o lucro, e dá para ver por quê; dar ordem a uma fazenda de 17 lotes leva poucos toques; e quem já joga abre a fazenda sem perder nada nem render menos.

A fazenda de verdade dele está em `testes/progressos/etapa-4.json`: 17 lotes, 1.450 plantas, 23 ajudantes, 40 galinhas, tudo liberado e 181 mil moedas sobrando. É o caso principal: ali falta o que comprar e sobra ajudante para mandar um por um.

## O que entra

### Setores
- Pintar com o dedo uma área de qualquer tamanho e dizer o que ela é: **horta** (com a cultura), **pomar** ou **pasto**. Cada um tem cor e nome, que o jogador pode trocar.
- Os ajudantes são postos **no setor**, e não um por um: mais e menos em cada função, com um botão "o jogo escolhe".
- O painel do setor diz o que rende por minuto e qual é o gargalo, em uma frase: "Faltam mãos para colher", "Sem estrada", "Falta adubo", "Paiol cheio".
- As áreas e funções de hoje continuam valendo e viram setores sozinhas, sem mudar o que cada um faz.

### Pomar
- Laranjeira e bananeira: planta uma vez, demora para crescer e depois dá fruta para sempre, de tempos em tempos. Ocupam 2 x 2.

### Estradas
- Arrasta-se o dedo e a estrada aparece, ligada à estrada sem fim ou à sede. Desfazer vale; tirar devolve metade.
- Setor encostado em estrada ligada à sede rende até 40% mais: quanto mais curto o caminho, maior o ganho. Sem estrada, rende o que rende hoje: **ninguém perde nada com a mudança**.
- Ao desenhar, o ganho de cada setor aparece na hora, antes de confirmar.

### Trator e carreta
- **Trator:** um ajudante dirige. Prepara, planta e colhe em faixas de 3, e faz o serviço de uns 4 ajudantes. Só trabalha em setor ligado por estrada.
- **Carreta:** segundo veículo, para entregar pedido e vender ao mesmo tempo que o caminhão. Também anda pela estrada.
- Os dois têm níveis sem fim, com preço por potência.

### Vista da fazenda
- De longe, o mapa mostra os setores em cor, com nome, um ícone do que produz e um sinal no que está parado. Tocar abre o painel do setor.

### Bichos sem limite
- Curral e chiqueiro ganham níveis: cada nível dá mais 4 vagas, sem fim. Dá para ter mais de um de cada, em lugares diferentes.
- Caixas de abelha e galinhas também sobem sem fim, com preço por potência. De perto, desenha até 12 por lugar e mostra o número.
- **Esterqueira maior:** cada nível curte mais depressa. Hoje a dele tem 1.294 esperando e curte 1 a cada 10 s.

## Consertos que vão junto
- Fazenda adiantada aberta em outro aparelho não mostra o tutorial do começo.
- Aviso de ajudante sem serviço, visível de longe e com botão que resolve: na fazenda dele há dois parados sem ele notar.

## Regras que não mudam
- Celular em pé primeiro, nenhum botão novo na barra de baixo. Nada acontece do nada. Desfazer, pausa, contorno e "quanto falta" valem para tudo que é novo. O que está no paiol só sai por ordem do jogador.
- Salvamento na versão 8, com conversão de todas as anteriores.
- Preços altos sobem por potência, e não dobrando.

## Medidas do robô
| O quê | Alvo |
|---|---|
| Na fazenda dele, com estrada e setores bem postos | pelo menos 40% a mais por minuto que hoje |
| Na fazenda dele, compras boas ao alcance | sempre 3 ou mais, por 2 horas de jogo |
| Primeira estrada, para quem começa do zero | 80 min, folga de 35% |
| Trator | 110 min, folga de 35% |

## Peso
- A fazenda dele, de perto e de longe, não pode ficar mais lenta que na versão de hoje. Medir antes e depois.

## Partes
1. Contratos, regras, salvamento e robô.
2. Desenhos, mapa, tela, sons, guia e testes.
