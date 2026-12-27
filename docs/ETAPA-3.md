# Etapa 3: Gente na roça

Detalhada em 2026-12-27. O Diego valida as Etapas 2 e 3 juntas. Regras de trabalho em [CLAUDE.md](../CLAUDE.md), visão geral em [PLANO.md](PLANO.md).

**Pronta quando:** um lote inteiro roda sem o jogador tocar, com o jogo aberto e fechado; quem já joga abre a fazenda sem perder nada; e a mão continua valendo a pena.

## O que entra

### Contratar
- O primeiro ajudante aparece na casinha (nível 2), para a ajuda chegar cedo. Vem andando pela estrada e entra pela porteira.
- Cada novo ajudante custa mais que o anterior. A casa define quantos cabem: 1 na casinha, 3 na casa com varanda, e mais com o **alojamento**, construção nova na sede que aumenta em níveis sem limite.
- Salário pequeno, só enquanto trabalha. Sem moeda, ele senta e descansa: nunca vai embora, nunca deixa dívida.

### Função e área
- Cada ajudante tem uma função: **limpar** (corta e prepara), **plantar** (planta a cultura escolhida e rega), **colher** (leva ao paiol), **galinhas** (alimenta e recolhe ovos) ou **vender** (entrega os pedidos que o paiol já cobre e vende só o que passa do limite escolhido no painel dele, que começa em 80% do paiol; sem ninguém nesta função, nada sai do paiol sozinho).
- A área é pintada com o dedo, por quartos ou lotes inteiros, e aparece como uma cor suave no chão. Sem área, ele cuida do lote mais perto da casa.
- Trocar função ou área é de graça e na hora. Desfazer vale.

### Trabalhar
- Perto, o ajudante anda e faz cada tarefa na frente do jogador, com movimento e som próprios. Nada acontece do nada.
- Longe da tela e com o jogo fechado, vale a mesma conta por horário. Os dois jeitos dão o mesmo resultado, e isso tem teste.
- Fechado, a produção segue até o paiol encher. Ao voltar, um resumo curto do que cada um fez.
- É mais devagar que a mão do jogador: um ajudante cuida bem de um lote. Melhoria de ajudante: velocidade, em níveis.

### Guia
- Contratar, dar função e pintar área são apresentados pela mãozinha, em um passo cada.

## Regras que não mudam
- Celular em pé primeiro, poucos botões novos: tocar no ajudante abre o painel dele.
- Salvamento na versão 4, com conversão das anteriores. `testes/progressos/etapa-1.json` é a fazenda do Diego: 8 lotes e tudo no máximo.
- Cem ajudantes não podem pesar: desenha só os que aparecem, e a conta não cresce com o tempo fechado.

## Tempos para o robô (folga de 35%)

| Momento | Alvo |
|---|---|
| Primeiro ajudante | 8 min |
| 3 ajudantes | 20 min |
| Um lote rodando sozinho | 20 min |

O último era 25 min até 2026-12-27. É o mesmo momento do terceiro ajudante, então os dois alvos diferentes eram um erro do plano.

Um ajudante se paga em 5 a 10 minutos. Com o jogo aberto, a mão do jogador rende pelo menos o dobro de um ajudante.

## Também nesta etapa
- Os "dois caminhos bons para gastar" da Etapa 2 ficaram em 16 a 43%, contra 80%. Contratar é mais um caminho: medir de novo, sem mudar o alvo.

## Partes
1. Contratos, regras, salvamento e robô.
2. Desenho do ajudante, mapa, tela, guia e testes.
