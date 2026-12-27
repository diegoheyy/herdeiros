# Etapa 1, segunda volta: o que mudou depois de jogar

O Diego jogou a primeira versão em 2026-12-27 e disse: gesto muito duro, sem suavidade; falta indicação de como fazer; a galinha não pode ser só enfeite; clique errado precisa ter volta; o jogo guia no começo e depois deixa livre; a fazenda começa pequena e a casa aumenta. A proposta abaixo foi aprovada por ele no mesmo dia. A Etapa 1 só é publicada com isto pronto.

## Ordem dos chats

```
Rodada 4:  H Gesto e desfazer   I Regras do novo começo   J Desenhos novos
                      \                    |                    /
Rodada 5:             K Tutorial e junção (entrega para o Diego jogar)
```

H, I e J saem do ramo `e1-juncao` (2b242d8) e andam ao mesmo tempo. Ninguém junta na `main`.

**Para um não esperar o outro:** o começo novo fica atrás da opção `comecoNovo` de `criarRegras`, desligada por padrão. Com ela desligada, o jogo é o de hoje e todos os testes de tela continuam valendo. Quem liga é K.

## O que foi decidido

### Gesto
- O mapa anda com o dedo desde o primeiro ponto, sem ficar parado e depois pular.
- Ao soltar o mapa em movimento, ele desliza um pouco e para. Encostar o dedo para na hora. É continuação do gesto do jogador: a câmera continua sem nunca andar sozinha. Com "reduzir movimento" ligado no aparelho, não desliza.
- A luva segue o dedo com leveza e inclina no movimento. O trabalho acontece onde está o dedo, sem atraso.
- Cada quadrado feito responde com um movimento macio, em cadência ao arrastar.

### Desfazer
- Um botão volta o último **gesto inteiro** (a varrida, e não um quadrado), até 10 para trás.
- Volta tudo: chão, planta, moeda, semente, cesto. Vale também para compra e venda.
- O relógio não volta: o que já estava plantado antes continua crescendo.
- A lista não é salva: ao fechar o jogo, acaba. O estado desfeito é salvo como qualquer outro.

### Mini tutorial
- Uns 2 minutos, em 7 passos: limpar, preparar, plantar, regar, colher, vender, cuidar da galinha.
- Uma mãozinha mostra o gesto no lugar certo, e só aparece o botão daquele passo.
- Dá para pular, e dá para rever pelo menu. Quem já tem fazenda não é obrigado a passar por ele.
- Depois, jogo livre, com uma sugestão pequena de próximo objetivo que se pode ignorar.

### Fazenda pequena
- O jogador começa com 6 x 6 quadrados do lote (0, 0): o quarto de x 0 a 5 e y 0 a 5, encostado na sede.
- Os outros três quartos se compram barato, um de cada vez, na ordem que ele quiser entre os que encostam nos seus. Os lotes vizinhos só vão à venda com o lote (0, 0) inteiro.

### Casa em 3 tamanhos

| Nível | Casa | Libera |
|---|---|---|
| 1 | barraco | alface e 1 galinha |
| 2 | casinha (a de hoje) | cenoura e até 4 galinhas |
| 3 | casa com varanda | milho e até 8 galinhas |

### Galinhas
- O galinheiro começa velho e bagunçado; arrumar é um gesto. Aí chega a primeira galinha.
- Come alface ou milho **do cesto**. Alimentada, bota ovo depois de um tempo, também com o jogo fechado. O milho rende mais que a alface.
- O ovo espera no ninho. Recolher põe no cesto, e ele é vendido junto com a colheita.
- Com fome, só para de botar. Nunca morre, nunca foge.
- Tem de valer a pena: uma alface virar ovo rende mais do que vender a alface, contando o toque a mais.
- Vaca, porco e abelha continuam na Etapa 4.

### Tempos que o robô deve buscar (folga de 35%)

| Momento | Alvo |
|---|---|
| Primeira colheita | menos de 1 min |
| Primeira venda | menos de 2 min |
| Primeiro ovo recolhido | 3 min |
| Segundo quarto do lote | 3 min |
| Casinha | 6 min |
| Lote inteiro | 9 min |
| Casa com varanda | 15 min |
| 2º lote | 12 min |

São ponto de partida, sem o tempo do tutorial. Se dois alvos brigarem, propor no relatório.

### Fazenda que já existe
- O formato salvo sobe para a versão 2, com conversão e teste.
- Quem já joga não perde nada: fica com o lote inteiro, casa no nível 3 (já planta milho) e galinheiro por arrumar.

## Depois de sentir o gesto novo (2026-12-27)

O Diego testou a versão de H: o deslize e a luva ficaram bons e não mudam. Limpar ainda não está legal: pano não faz sentido no mato, e ele quer uma foice. E a caminhonete deve sair para vender e voltar.

### Foice no lugar do pano
- A ferramenta se chama **Foice**. O golpe é um arco largo, e o capim cai para o lado do corte, com folha voando. Som de corte no lugar do som de pano.
- Continua uma limpeza só: o mato é cortado e a tralha daquele quadrado pula fora, em direção à caminhonete.
- Corta 2 x 2 desde o começo. De um em um, limpar era trabalho e não prazer.
- Por dentro do código o nome segue `pano` até K trocar tudo de uma vez, para não brigar entre os ramos. A figura nova é `mao/foice`.

### Viagem da caminhonete
- Ao vender, o cesto vai para a caçamba, a caminhonete sai pela porteira, some na estrada e volta vazia. **A moeda entra quando ela volta.**
- A viagem dura cerca de 8 s, por horário (`viagem`, com quando saiu, o que levou e quanto vale), e termina também com o jogo fechado.
- Enquanto ela está fora dá para continuar colhendo, mas não para vender de novo. O botão mostra que ela está na estrada.
- Desfazer a venda no meio da viagem traz a carga de volta para o cesto.
- Figura: `movel/caminhonete` ganha a sequência `andando` e a versão vazia, nas quatro direções.

### Estrada sem fim
O Diego aprovou a caminhonete, mas "ela sumindo não é tão legal, entrando num mato fechado": o caminho tem de continuar para sempre.
- A estrada sai da porteira e segue em linha reta, sem fim, para o lado de x crescente: linhas 9 e 10 dos lotes (n, -1), com n de 1 em diante.
- É estrada de verdade no mundo: sem mato, sem tralha e sem cerca atravessada, não se planta nela, e o lote por onde passa vem com esses 24 quadrados a menos (o preço ou a placa dizem isso).
- A caminhonete **nunca some na frente do jogador**. Ela anda até sair da tela. Com o mapa afastado, vai até longe na estrada, dá a volta e retorna à vista.
- Quem já tinha planta ou canteiro nessa faixa recebe de volta o que gastou, na conversão do progresso.
- A estrada é a semente das Etapas 5 e 8 (estradas e vila): deixar fácil de continuar, sem construir nada disso agora.

### Números
- Alface pronta em 17 s. Alvo do 5º lote: 24 min.

## Nomes combinados

Valem para os três chats. Precisa mudar um? Avisar no relatório.

**Estado (I):** `quartos` (quais dos 4 do lote (0, 0) são do jogador), `casa` (1 a 3), `galinheiro` (`arrumado`, `galinhas` com quando cada uma comeu e o quê, e os ovos por conta, nunca "quanto falta").

**Ações (I):** `comprarQuarto`, `melhorarCasa`, `arrumarGalinheiro`, `comprarGalinha`, `alimentar` (qual galinha, com qual cultura), `recolherOvos`. Produto novo no cesto: `ovo`.

**Jogo (H):** `jogo.comecarGesto()` marca o início de um gesto; `jogo.desfazer(em)` volta até a última marca; `jogo.podeDesfazer`. Compra e venda contam como um gesto cada. Quem redesenha pelo `aoMudar` tem de receber o desfazer também.

**Figuras (J):** `cenario/barraco`, `cenario/casaVaranda`, `cenario/galinheiroVelho`, `cenario/galinheiro`, `cenario/ninho0` a `cenario/ninho3` (0, 1, 2 e 3 ou mais ovos), `cenario/comedouroVazio`, `cenario/comedouroCheio`, `cenario/ovo`, `mao/racao`, e a sequência `comendo` da galinha.

**Lugares na sede, em quadrados a partir do canto dela:** as três casas no apoio de hoje (2,2; 8), ocupando no máximo 4 x 3, sem tapar a horta nem a estrada (linhas 9 e 10). Galinheiro em (8,5; 3), 3 x 2. Ninho em (7; 5) e comedouro em (9,5; 5,6).

## H. Gesto e desfazer

**Donos:** `src/mao/`, `src/mundo/`, `src/tela/`, `src/som/`, `src/contratos/jogo.ts`, `src/contratos/telas.ts` e os testes deles.

**Pronto quando:** as seções Gesto e Desfazer acima funcionam no jogo de hoje, em celular e computador; o defeito do toque que comprava sozinho e o do toque engolido continuam cobertos por teste; e o Diego tem um endereço para sentir o gesto.

## I. Regras do novo começo

**Donos:** `src/regras/`, `src/dados/`, `src/salvar/`, `robo/`, `src/contratos/` (menos `jogo.ts`, `telas.ts` e `figuras.ts`), `testes/progressos/` e os testes deles.

**Pronto quando:** com `comecoNovo` ligado, o robô joga o começo inteiro nos dois perfis, com a tabela de tempos; com ele desligado, nada muda na tela; e um progresso da versão 1 abre na 2 sem perder nada.

## J. Desenhos novos

**Donos:** `arte/` (menos `prova/`), `public/figuras/`, `src/contratos/figuras.ts` e o teste das figuras.

**Pronto quando:** as figuras acima estão nas folhas, no estilo já aprovado, com uma terceira folha se precisar e no máximo 1,4 MB no total; e o Diego viu a sede montada nos três tamanhos de casa.

## K. Tutorial e junção (rodada 5)

**Donos:** tudo, no ramo `e1-final`, que sai de `e1-juncao` e recebe `e1-desenhos`, `e1-comeco` e `e1-gesto`.

1. Junta os três ramos e liga `comecoNovo`: quartos, casa em 3 tamanhos, galinheiro, galinhas, ninho, foice e viagem com a moeda na volta.
2. Estrada sem fim.
3. Ao abrir no celular em pé, cabem na tela a horta de 6 x 6 e a caminhonete inteira.
4. Mini tutorial, como na seção "Mini tutorial".
5. Limpeza: `pano` vira `foice` por dentro, o começo antigo sai do código, e saem as figuras que ninguém usa.

**Pronto quando:** alguém que nunca viu o jogo consegue vender a primeira colheita e recolher o primeiro ovo só com o tutorial; uma fazenda da versão 1 abre sem perder nada; os testes passam no GitHub; e o Diego tem o endereço para jogar no celular.
