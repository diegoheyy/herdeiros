# Contratos

O que uma parte do jogo pode esperar da outra. Cada arquivo começa com a explicação e um exemplo curto. Importar sempre da porta única:

```ts
import { criarJogo, type Estado } from '../contratos';
```

| Arquivo | O que define |
|---|---|
| `medidas.ts` | lote de 12 x 12, endereços, vista isométrica |
| `lote.ts`, `tralha.ts`, `planta.ts` | o que há em cada quadrado |
| `melhorias.ts` | melhorias e ferramentas |
| `estado.ts` | a fazenda inteira, e como trocar um pedaço dela |
| `acoes.ts`, `eventos.ts` | o que o jogador faz e o que acontece por causa disso |
| `jogo.ts` | guarda o estado, aplica ações, avisa quem ouve |
| `regras.ts` | tudo que se pergunta à economia |
| `tempo.ts`, `sorteio.ts` | hora e acaso como dados |
| `figuras.ts` | folha de figuras e índice |
| `telas.ts` | como o mapa e a camada de botões conversam |
| `salvamento.ts` | situação, exportar e importar |

## Quem faz e quem usa

| Chat | Entrega | Enquanto isso, usa |
|---|---|---|
| Mundo e mão | `CriarMundo` e `GeradorDeLote` | `provisorio/regras.ts` e `provisorio/tela.ts` |
| Regras e economia | `CriarRegras` | `provisorio/gerador.ts` |
| Tela e som | `CriarTela` | `provisorio/regras.ts` e `provisorio/mundo.ts` |
| Arte do MVP | `IndiceDeFiguras` com `FIGURAS_DA_ETAPA_1` | `conferirIndice` para se testar |

`src/main.ts` é o único lugar que liga as partes. A Junção troca ali cada `provisorio/` pelo definitivo e apaga a pasta.

## O caminho de um gesto

```
dedo → mundo → jogo.executar(ação) → regras.aplicar → estado novo + eventos
                                                        ├→ mundo redesenha o lote que mudou
                                                        ├→ tela mostra moedas, som toca
                                                        └→ salvamento grava o que mudou
```

## Mudar um contrato

Estes arquivos são da Fundação. Quem precisar de mudança avisa no relatório; se for campo novo no `Estado`, ler também `src/salvar/LEIAME.md`.
