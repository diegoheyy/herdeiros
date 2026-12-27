# Herdeiros: plano do jogo

Nome escolhido pelo Diego em 2026-12-26 (antes, provisório: Roça Sem Fim). Plano de 2026-12-26. Estado: **aprovado pelo Diego em 2026-12-26**; etapa 1 em andamento.

## 1. O jogo em uma frase

Você herda um terreno abandonado e bagunçado, arruma tudo com a mão, planta, vende e vai crescendo, um lote de cada vez, até tocar uma região inteira que nunca acaba.

O jogo muda de cara conforme cresce, e é isso que evita enjoar:

| Fase | Você é | Você faz | Referência |
|---|---|---|---|
| Começo | a mão | limpa, planta, colhe, vende | arrumação do print, Supermarket Simulator |
| Meio | o dono | contrata, compra máquina, atende pedidos | Hay Day, Township |
| Grande | o prefeito da roça | pinta setores, abre estrada, resolve gargalo | Cities: Skylines |

Regra central: **tudo que o jogador já fez muito com a mão, ele pode passar para alguém fazer.** A mão nunca some, só deixa de ser obrigação.

## 2. O que a pesquisa mostrou

| Jogo | O que copiar | O que evitar |
|---|---|---|
| Supermarket Simulator | ciclo comprar, vender, liberar licença, ampliar; ver o negócio pequeno virar grande | começo arrastado, apontado em várias análises |
| Hay Day | sem tutorial obrigatório: aprende-se pela lógica (galinha dá ovo, ovo vende); quase toda a economia foi reajustada no período de teste | espera paga para acelerar |
| Township | plantar, fabricar, entregar pedido, ampliar; o paiol como gargalo | a disposição da cidade não muda nada no jogo |
| Cities: Skylines | pintar área em vez de colocar peça por peça; cadeias de produção; marcos que liberam coisas | fazenda que ignora a produção local e importa tudo |
| Farm Together 2 | clima calmo, planta que não estraga | falta de conteúdo e repetição; terreno editável só no nível 30 |
| Jogos parados (idle) | custo e produção com fórmula; voltar e achar coisa pronta | números que explodem e perdem sentido |

**O nosso espaço:** no Township a posição das coisas não importa, e no Cities: Skylines a fazenda é só enfeite de cidade. Aqui, **onde você põe cada coisa muda o resultado** (distância, estrada, água, solo), numa fazenda que começa com a sua mão num canteiro.

Fora do jogo, por decisão: dinheiro real, anúncio, energia que acaba, planta que morre porque você saiu.

## 3. O que aprendemos com o Mosca n'Água

### Erros que não vamos repetir

| O que aconteceu | O que muda aqui |
|---|---|
| A primeira versão ficou bagunçada no celular e teve de ser refeita | tela de celular é a primeira a ser desenhada e testada, em todas as etapas |
| O desempenho num celular de verdade nunca foi medido, com até 1,4 milhão de triângulos na cena | 2D em vez de 3D, medidor de quadros no próprio jogo, e a etapa só fecha com medida no seu celular |
| Peixe fácil demais, depois briga longa demais: dificuldade ajustada no olho | todos os números num arquivo só, e um robô que joga e mede em quanto tempo se chega a cada ponto |
| Mapa terminava em parede invisível | o limite é sempre algo que se vê: mato alto e cerca velha do lote que ainda não é seu |
| Câmera movimentada enjoou | câmera parada, só anda com o seu dedo |
| Personagens e peixes feitos e refeitos por inteiro | estilo aprovado numa amostra antes de produzir o resto |
| Missão de acariciar bicho "não ficou legal" | nada de tarefa que não rende: todo gesto tem resultado na fazenda |
| Trocar `?v=N` na mão a cada envio, e o celular mostrando versão velha | nomes de arquivo automáticos por versão e aviso "tem versão nova" |
| Progresso salvo sem número de versão | salvamento com versão e conversão testada desde o primeiro dia |
| Testes rodados na mão, no navegador | testes automáticos a cada envio; sem passar, não publica |
| Sons que ninguém ouviu | som entra na lista de conferência do celular |

**Aprendido na primeira versão deste jogo:** nada só decorativo que pareça fazer parte do jogo, todo toque errado tem volta, e o começo guia antes de soltar o jogador.

### Acertos que ficam

- Mostrar **4 versões numa imagem só** para você escolher.
- Um chat por assunto, cada um com a sua cópia e os seus arquivos. Juntou sem conflito.
- Link aberto que funciona no celular sem instalar.
- Ver a coisa acontecer no cenário, e não num menu ("pesca no visual").
- Gente e bicho de fundo sempre com algum movimento.
- Publicar só com o seu ok. Palavras do jogo escolhidas por você (passaguá).

## 4. Estética

Referência: os dois prints da cozinha (antes e depois). Eles servem de **estilo**, não de cópia: os desenhos são nossos e os prints não entram no repositório.

- Vista isométrica fixa, sem girar.
- Traço marrom-escuro fino, levemente irregular, como caneta.
- Cor lavada: creme, azul-acinzentado, verde-sálvia, madeira clara, luz amarela de tarde.
- Sombra chapada, em um ou dois tons, sem brilho plástico.
- **Riqueza de tralha:** o charme do print está na quantidade de coisinhas. Lote abandonado tem lata, pneu, tábua, mato, telha quebrada.
- **A mãozinha** gorducha é o jogador. Muda conforme a tarefa: pano, enxada, regador, semente, cesto.
- **Antes e depois:** todo lote novo chega bagunçado e termina bonito. É a recompensa que se repete no jogo inteiro.

### O maior risco do projeto

Chegar na qualidade do print. Por isso a arte é a primeira coisa a ser provada, com a **mesma cena** (um lote antes e depois, casinha, três plantas, a mão) feita de formas diferentes:

1. Desenho vetorial por código, com traço irregular.
2. Modelo 3D simples com contorno, fotografado em 2D (facilita bicho e gente andando).
3. Imagem gerada por IA no Google Flow, com instruções prontas para você rodar, depois recortada.
4. Mistura: cenário de um jeito, personagens de outro.

**Escolha do Diego em 2026-12-26: a versão 4 (mistura).** Cenário, plantas e tralha em desenho por código; gente, bicho e veículo a partir do modelo 3D. A mão é a luva creme de punho azul (opção D). O guia completo está em `docs/ESTILO.md`, no ramo `e1-arte` até ser juntado.

O jogo recebe todas do mesmo jeito (folha de figuras e um índice), então dá para trocar a arte depois sem refazer o jogo.

## 5. Técnica

| Assunto | Decisão | Por quê |
|---|---|---|
| Plataforma | navegador, instalável na tela inicial | o mesmo link no celular e no computador |
| Tela | em pé é a principal no celular; deitado e computador também funcionam | gestão se joga com um polegar, e o print é em pé |
| Desenho | PixiJS 8 (2D acelerado) | 2D é muito mais leve que o 3D da pesca |
| Linguagem | TypeScript, com Vite | com vários chats mexendo, o compilador pega o erro antes de você |
| Testes | Vitest (regras) e Playwright (tela) | rodam sozinhos no GitHub |
| Publicação | GitHub Pages por Actions | igual ao da pesca, mas só publica se passar nos testes |
| Salvamento | IndexedDB, mais código para copiar e guardar | o Safari pode apagar dados de site após 7 dias sem uso; instalado na tela inicial, em princípio não |

### Como a fazenda fica infinita de verdade

1. **Mundo por lotes.** Cada lote tem 12 x 12 quadrados e um endereço (x, y) sem limite. O terreno nasce de uma semente fixa: o mesmo endereço dá sempre o mesmo lote.
2. **Salva só o que mudou.** Lote intocado não ocupa nada.
3. **Desenha só o que aparece.** Longe da tela, o lote sai da memória de vídeo.
4. **Planta é horário, não contagem.** Guarda-se quando foi plantada; o resto é conta. Mil plantas custam o mesmo que uma, e funciona com o jogo fechado.
5. **Lote longe vira resumo.** Fora da tela, os funcionários não andam: o lote calcula "produz tanto por minuto". Perto, você vê todos trabalhando. Os dois jeitos têm de dar o mesmo resultado, e isso tem teste.
6. **Três alturas de zoom.** Mão (planta a planta), fazenda (setores e estradas), região (mapa de lotes).

### Economia

- Preço do lote cresce por potência, não por exponencial: ponto de partida `100 x n^1,8`. Com exponencial, a expansão travaria e o "infinito" seria só no nome.
- Melhorias (ferramenta, máquina, funcionário) sobem cerca de 15% por nível.
- Com o jogo fechado, a produção segue **até encher o paiol**. É um limite que se entende e dá motivo para voltar.
- Nunca se fica preso: sem dinheiro e sem semente, a vizinha dá alface.

### Para nenhuma etapa quebrar

- A `main` está sempre jogável. Coisa pela metade fica desligada por chave.
- Cada etapa entregue ganha uma marca (`etapa-1`, `etapa-2`...) e dá para voltar a ela.
- Ao fechar uma etapa, um progresso real dela é guardado como exemplo. **Todas as versões seguintes têm de abrir todos os exemplos antigos.**
- Mudar decisão antiga pode. Se algo sair do jogo, a conversão devolve ao jogador o dinheiro investido.
- As regras do jogo não conhecem a tela. Dá para trocar o visual sem tocar na economia, e o contrário.

## 6. As 10 etapas

Cada uma termina publicada, jogável e com o seu ok. A ordem depois da 3 pode mudar conforme o que você sentir jogando.

| # | Etapa | O que você ganha | Fica pronta quando |
|---|---|---|---|
| **1** | **O primeiro canteiro (MVP)** | limpar o lote, preparar a terra, plantar 3 culturas, colher arrastando, vender na caminhonete, galinhas que comem da horta e botam ovo, casa em 3 tamanhos, mini tutorial, desfazer, comprar lotes vizinhos sem limite | dá 20 minutos de jogo no seu celular, fecha e volta sem perder nada |
| 2 | Pedidos e licenças | quadro de pedidos da vizinhança, paiol com limite, preço que varia, 10 culturas, níveis | sempre há dois caminhos bons para gastar o dinheiro |
| 3 | Gente na roça | contratar, dar função e área, funcionário que anda e trabalha, produção com o jogo fechado | um lote inteiro roda sem você tocar |
| 4 | Bichos | vaca, porco, abelha (a galinha já veio na 1); ração vem da plantação, esterco volta para ela | bicho e planta se alimentam um do outro |
| 5 | Setores e estradas | pintar horta, pomar, pasto; estrada, trator, carreta; zoom de fazenda | mudar o traçado muda o lucro, e dá para ver por quê |
| 6 | Da roça à marca | moinho, queijaria, doce, café; produto com a marca da sua fazenda | há cadeias de três passos e gargalo visível |
| 7 | Água, energia e solo | poço, irrigação, sol e vento, rotação de cultura, mapas coloridos de diagnóstico | dá para achar um problema só olhando o mapa |
| 8 | A vila | casas dos funcionários, feira, escola, visitantes, hotel fazenda | a vila cresce por causa da fazenda, e a fazenda por causa da vila |
| 9 | Terras novas | serra, cerrado, várzea e litoral, cada um com clima e culturas; estações; trem e mapa da região | duas regiões diferentes precisam uma da outra |
| 10 | Sem fim | grandes contratos, metas que se renovam, herança (recomeçar com vantagem), modo foto, cópia do progresso entre aparelhos | uma fazenda enorme de teste roda lisa no seu celular |

**Por que funcionários já na 3:** as reclamações do gênero se concentram em começo arrastado e repetição. Automatizar cedo ataca as duas.

## 7. O MVP por dentro

**Entra:** 1 lote inicial abandonado, tralha para limpar com a mão, terra, alface, cenoura e milho, colheita arrastando o dedo, caminhonete na porteira, moedas, compra de lotes vizinhos, 3 melhorias (mão maior, cesto maior, regador), som, salvar, instalar na tela inicial.

**Não entra:** pedidos, funcionários, outros bichos, estradas, fábricas, história.

**Mudou em 2026-12-27, depois que o Diego jogou:** começo pequeno, mini tutorial, desfazer, galinhas de verdade, casa que cresce e gesto mais suave. O detalhe, e os tempos novos, em [ETAPA-1-AJUSTES.md](ETAPA-1-AJUSTES.md).

| Cultura | Semente | Venda | Tempo |
|---|---|---|---|
| Alface | 2 | 5 | 20 s |
| Cenoura | 5 | 13 | 1 min |
| Milho | 12 | 34 | 3 min |

São valores de partida, para o robô calibrar até bater estes tempos:

| Momento | Alvo |
|---|---|
| Primeiro gesto que dá prazer (limpar algo) | 5 segundos |
| Primeira colheita | menos de 1 minuto |
| Primeira venda | menos de 2 minutos |
| Segundo lote | cerca de 6 minutos |
| Quinto lote | cerca de 20 minutos |

O detalhe das tarefas está em [ETAPA-1.md](ETAPA-1.md).

## 8. Como trabalhamos

- **Este chat é o de planejamento.** Diego e Claude decidem aqui; o código sai em outros chats.
- Cada chat recebe uma tarefa, uma cópia própria do projeto e a lista dos arquivos que são dele.
- Um chat de junção fecha cada etapa: une, testa, mede e prepara para o seu ok.
- Depois de jogar, você volta aqui, e só então detalhamos a etapa seguinte. As etapas 2 a 10 são direção, não contrato.

## 9. Decisões que podem mudar

| Decisão | Alternativa |
|---|---|
| Celular em pé como tela principal | deitado, como na pesca |
| 2D | 3D com cara de desenho, se a prova de arte mostrar que fica melhor |
| Repositório privado por enquanto | público, necessário para o link do GitHub Pages na conta gratuita |
| Sem dinheiro real | reavaliar só depois da etapa 10 |

## Fontes

- [AppMagic: jogos de simulador no Steam em 2026](https://appmagic.rocks/blog/steam-simulation-games-2026/?hl=en)
- [GameTyrant: análise do Supermarket Simulator](https://gametyrant.com/news/supermarket-simulator-review-why-are-these-games-so-addicting) e [Sirus Gaming](https://sirusgaming.com/supermarket-simulator-review/)
- [Deconstructor of Fun: Hay Day](https://www.deconstructoroffun.com/blog//2013/01/behind-success-of-hay-day.html) e [Township](https://www.deconstructoroffun.com/blog/2020/10/13/how-playrix-township-became-a-billion-dollar-game)
- [Guia da indústria agrícola do Cities: Skylines](https://guidestrats.com/cities-skylines-farming-industry-guide/) e [discussão sobre importação](https://steamcommunity.com/app/255710/discussions/0/3187992458108290504)
- [Resumo de avaliações do Farm Together 2](https://vaporlens.app/app/2418520/farm_together_2)
- [Eric Guan: princípios de jogos idle](https://ericguan.substack.com/p/idle-game-design-principles) e [The Math of Idle Games](https://gamedeveloper.com/design/the-math-of-idle-games-part-i)
- [Sylves: grades infinitas](https://www.boristhebrave.com/docs/sylves/1/articles/concepts/infinity.html)
- [PixiJS: dicas de desempenho](https://pixijs.com/8.x/guides/concepts/performance-tips)
- [web.dev: armazenamento no navegador](https://web.dev/articles/storage-for-the-web)
