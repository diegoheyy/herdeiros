# Prova de arte (etapa 1, tarefa B)

A mesma cena, um lote antes e depois, de quatro jeitos. Comece por `saida/COMPARACAO.png`.

**Decisão do Diego em 2026-12-26: versão 4, com a mão D (luva).** As regras estão em `docs/ESTILO.md`. As quatro mãos comparadas estão em `saida/MAO.png` (`mao/mao.js`, `node fotografar.mjs mao`).

| | 1. Desenho por código | 2. Modelo 3D fotografado | 3. Google Flow | 4. Mistura |
|---|---|---|---|---|
| **Fazer uma figura nova** | uma função de desenho por figura. Simples para tralha e planta; cada ângulo ou pose é outro desenho | um modelo por figura. Mais trabalho na planta e no pano; ângulo e pose saem de graça | gerar, escolher, recortar e corrigir o que sair diferente. Depende do Diego em cada leva | cada figura pelo caminho mais fácil |
| **Animar** | balanço e fumaça: fácil. Andar e virar: ruim | andar, virar, bicar: fácil (`saida/v4-poses.png`) | ruim: a figura tende a mudar de um quadro para o outro | fácil |
| **Tamanho do arquivo** (medido, WebP em 2x) | alface 5 KB, milho 10 KB, casa 80 KB, caminhonete 37 KB | alface 4 KB, milho 7 KB, casa 81 KB, caminhonete 38 KB | não medido, falta a imagem | igual às outras duas |
| **Onde ganha** | folhas, telhado, mão, tralha | gente, bicho, caminhonete | pode ganhar em riqueza de detalhe | junta os dois ganhos |
| **Onde perde** | bicho e gente ficam presos num ângulo | plantas mais duras e mão menos simpática | mesmo ângulo e mesma luz não são garantidos | dois jeitos de trabalhar para manter |

**Recomendação: 4.** O cenário em desenho por código é o que chega mais perto da referência. O 3D entra só no que anda e vira, porque da etapa 3 em diante há funcionário, bicho e trator em várias direções. O traço, a cor e a luz são os mesmos nos dois, e a emenda não aparece.

O trabalho de fazer uma figura e a facilidade de animar são avaliação de quem fez a prova; os tamanhos foram medidos com `node fotografar.mjs figuras`.

## Contra a referência

- Chegou perto: ângulo, traço marrom irregular, sombra chapada lilás, luz amarela, mão gorducha, tralha com cor.
- Ainda atrás: a referência tem mais detalhe em cada objeto (rótulo, mancha, reflexo) e mais superfície lisa clara para o olho descansar.

## Pastas

- `comum/`: a cena (posições, luz, paleta) e o motor do traço. `three.min.js` é o Three.js r159, licença MIT.
- `v1-vetor/`, `v2-modelo3d/`, `v4-mistura/`: as versões. `v3-flow/INSTRUCOES.md`: textos prontos para o Flow.
- `saida/`: imagens prontas. `figuras/` são figuras soltas com transparência, como o jogo vai receber.

## Refazer as imagens

`node fotografar.mjs 1 2 4`, depois `node fotografar.mjs montagem`. Usa o Chrome instalado e o Playwright (se não estiver no projeto, apontar o caminho em `PLAYWRIGHT`).
