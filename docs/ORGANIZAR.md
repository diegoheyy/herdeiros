# Organizar com o tempo parado, quintal e lições

Pedido do Diego em 2026-12-28: a horta ficou pintada e confusa, mexer com tudo andando vira bagunça, o terreno da casa está apertado e toda novidade precisa de um tutorial curto.

## Pausa

- Em pausa vale organizar (áreas, estradas, ajudantes, quintal, prédios, compras e desfazer). Não vale colher, plantar, vender, entregar. A lista está em `src/regras/pausa.ts`.
- Quem foi mandado só começa ao continuar. Tempo parado não rende nada.
- Desenhar no mapa com o jogo andando para o tempo sozinho e continua no fim.
- A terra só ganha a cor das áreas com a lista "Áreas" aberta ou marcando uma. De longe ficam só as placas.

## Quintal

- Toda fazenda tem de graça um quintal de 18 x 18: o lote da casa e mais cinco quartos dos lotes (0, -2), (1, -1) e (1, -2), mesmo sem ter comprado esses lotes. É chão da casa: não se planta nem se constrói nele (`noQuintalDaCasa`, em `src/contratos/sede.ts`).
- Quem compra um desses três lotes paga só o resto: metade, metade e três quartos do preço.
- A compra de pedaço acabou. `sede.quintal` guarda só os pedaços fora do padrão de quem já tinha comprado.
- Arrumação "a praça no meio", escolha do Diego em 2026-12-28 entre quatro: fonte no centro e, em volta, casinhas, descanso, galinhas e paiol. Os lugares estão em `src/mundo/arrumacao.ts`.
- O que cresce tem lugar guardado, com canteiro ou árvore até chegar: uma casinha a cada 3 melhorias do alojamento (até 6, e o número continua contando), e a fonte no nível 11 da casa.
- Colunas 12 a 17, linhas 6 a 8 e 11: pátio de máquinas, só chão. Linhas 9 e 10: estrada. A porteira fica na coluna 18.
- Cerca branca em toda a volta; ela se abre onde uma rua do jogador chega. Rua que encosta no quintal chegou em casa.
- Fazenda antiga com curral, fábrica, árvore, caixa, rua ou prédio em cima do quintal: nada disso se mexe. A coisa da casa vai para o lugar livre mais perto, e o enfeite some. Isso se decide ao abrir o jogo.
- Paiol, alojamento e esterqueira mudam de lugar, de graça, para qualquer terra livre dele. Casa, galinheiro, quadro e caminhonete ficam.
- Salvamento na versão 11: a conversão devolve o que foi pago pelos pedaços, paga as plantas do chão novo pelo valor da colheita e tira esses quartos das áreas de trabalho.

## Lições

- `src/tela/licoes.ts`. O jogo oferece uma de cada vez, com 90 s de folga; ficam todas no menu, em "Lições".
- Novidade nova que não caiba num toque só entra ali, com `cabe`, `oferece`, `passos`, `feita` e `fim`.

## Trator e rua à vista

- O trator é só desenho (`src/mundo/tratores.ts`): sai da porteira, vai pela rua até a área, faz as faixas e volta depois de 5 s sem serviço. Quem trabalha são as regras.
- Balões: "Sem motorista" (o toque pergunta para qual área ele vai), "Esperando crescer", "Paiol cheio", "Faltam moedas", "Sem serviço".
- Rua que não chega na casa (`regras.ruasSoltas`) aparece apagada, com "Não chega na casa". Ao abrir uma rua, cada área ligada mostra o ganho.

## Pessoas e áreas

- Nenhuma área nasce sozinha (antes nascia uma por pedaço que um ajudante cuidava). As que já existem não mudam sem ordem dele.
- Painel da pessoa e da área: fileira de cima troca de uma para outra; "Voltar" aparece quando se veio de outro painel. "Ajudantes", na pausa, abre direto na pessoa.
- Reorganizar, em "Áreas": Repartir, Arrumar para mim, Parar todos, Limpar a terra, Apagar áreas (`src/regras/setores.ts`). Tudo volta com Desfazer.
- "Pasto" saiu das opções: não fazia nada. Continua abrindo nas fazendas que têm.

## Mão, curral a mais e carreta (pedidos do Diego em 2026-12-28)

- A Mão só toca e move o mapa. Tocar na terra nunca limpa, ara, planta nem colhe: diz o que é e que ferramenta usar. Nenhuma luva aparece com ela.
- "Outro curral" (ou chiqueiro) usa a mesma escolha de lugar das fábricas: prévia, "Pôr aqui", e só então paga. Planta sai, com a semente de volta. Todos se desenham (`lugaresNoMapa`, em `src/mundo/bichos.ts`), os bichos se dividem entre eles, e cada um abre com um toque, muda de lugar e se vende.
- A carreta não estaciona. Com vendedor, uma venda vai na caminhonete e a seguinte na carreta: ela vem pela estrada, carrega no portão e vai embora. Com a caminhonete fora, o botão Vender chama a carreta.

## Equipe da área, trator e pedido da vez (escolha do Diego em 2026-12-30)

A fazenda dele (`testes/progressos/v11-exemplo.json`) tinha 35 ajudantes, 8 tratores e nenhum pedido saindo há 18 horas de jogo: quem vendia nivelava tudo em umas 20 unidades, fábricas e bichos comiam o que os pedidos pediam, e o ovo enchia o paiol. Entre quatro caminhos ele escolheu a equipe da área, com o pedido da vez à vista.

- **Equipe.** Quem está numa área colhe, planta e limpa, nesta ordem, e **não sai dela** (pedido do Diego em 2027-01-01: antes ajudava as outras com a sua em dia, e com o paiol cheio largava a colheita pronta para plantar na área de ninguém). A função guardada (`plantar`, `colher`, `limpar`) não importa ali: vale `daEquipe`, em `src/contratos/gente.ts`. Fora de área cada um continua com um serviço só.
- **Quantas pessoas.** `src/regras/equipe.ts` divide o serviço da área (cada quadrado colhido e plantado uma vez por safra) pelo que uma pessoa faz por minuto. A lista de áreas diz quanto sobra ou falta em cada uma.
- **Repartir** leva pessoas e tratores para onde fazem falta. Não mexe em bichos, vendas, fábricas nem em quem tem lugar pintado só dele. O aviso de parados reparte só os parados.
- **Trator.** Um toque em "Pôr trator", ou num trator parado, e o jogo acha quem dirige: quem está parado, quem sobra em outra área ou alguém da própria. Diz quem foi. Quem desce volta para a equipe. Cada motorista tem o seu trator (`Ajudante.trator`, versão 12 do progresso): pôr um novo não troca os outros de lugar.
- **O paiol guarda o que é dos pedidos** (`src/regras/guardado.ts`): o mais adiantado primeiro, até 55% do paiol, pulando o que ninguém produz. Vendedor, fábrica, bicho e galinha não pegam o que é deles, e o que sobra na fazenda não toma o lugar do que falta. Os números estão em `src/dados/negocio.ts`.
- **Pedido da vez**: aberto, com quanto já há de cada coisa e de onde vem o resto.
- Medida: `npm run robo dele`.

Fica para depois, a pedido dele: rever o preço do paiol, que no nível 48 já custa perto de 1 milhão por melhoria.
