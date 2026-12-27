# Contratos

O que uma parte do jogo pode esperar da outra. Cada arquivo começa com a explicação e um exemplo curto. Importar sempre da porta única:

```ts
import { criarJogo, type Estado } from '../contratos';
```

| Arquivo | O que define |
|---|---|
| `medidas.ts` | lote de 12 x 12, endereços, vista isométrica |
| `lote.ts`, `tralha.ts`, `planta.ts` | o que há em cada quadrado |
| `quarto.ts` | os quatro pedaços do lote (0, 0) |
| `casa.ts`, `galinha.ts` | os três tamanhos da casa, o galinheiro e os ovos |
| `viagem.ts` | a caminhonete que leva o cesto e volta com a moeda |
| `melhorias.ts` | melhorias e ferramentas |
| `estado.ts` | a fazenda inteira, e como trocar um pedaço dela |
| `acoes.ts`, `eventos.ts` | o que o jogador faz e o que acontece por causa disso |
| `jogo.ts` | guarda o estado, aplica ações, avisa quem ouve |
| `regras.ts` | tudo que se pergunta à economia |
| `tempo.ts`, `sorteio.ts` | hora e acaso como dados |
| `figuras.ts` | folha de figuras e índice |
| `telas.ts` | como o mapa e a camada de botões conversam |
| `salvamento.ts` | situação, exportar, importar e recomeçar |

## Quem faz

| Pasta | Entrega |
|---|---|
| `src/mundo/`, `src/mao/` | `CriarMundo` e `GeradorDeLote` |
| `src/regras/`, `src/dados/` | `CriarRegras` |
| `src/tela/`, `src/som/` | `CriarTela` e o som |
| `src/salvar/` | `Salvamento` |
| `arte/mvp/` | `public/figuras/`, com o `IndiceDeFiguras` |

`src/main.ts` é o único lugar que liga as partes.

## O caminho de um gesto

```
dedo → mundo → jogo.executar(ação) → regras.aplicar → estado novo + eventos
                                                        ├→ mundo redesenha o lote que mudou
                                                        ├→ tela mostra moedas, som toca
                                                        └→ salvamento grava o que mudou
```

## Mudar um contrato

Quem precisar de mudança e não for dono avisa no relatório. Se for campo novo no `Estado`, ler também `src/salvar/LEIAME.md`.
