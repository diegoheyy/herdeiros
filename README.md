# Herdeiros

Jogo de fazenda para celular e computador, direto no navegador. Começa num terreno abandonado que você arruma com a mão e cresce sem limite, lote por lote.

**Estado:** etapas 1 a 6 publicadas. A 7 (água, energia e solo) está pronta no ramo `e7-agua`, à espera do ok do Diego. Faltam a 8, a 9 e a 10.

- [Plano e as 10 etapas](docs/PLANO.md)
- [Etapa 1, o MVP, dividida em tarefas](docs/ETAPA-1.md)
- [Regras de trabalho](CLAUDE.md)

## Rodar

Precisa do Node 24.

| Comando | Para quê |
|---|---|
| `npm ci` | instalar |
| `npm run dev` | abrir no navegador, com atualização na hora |
| `npm run tipos` | conferir os tipos |
| `npm run teste` | testes das regras e do salvamento |
| `npm run teste:tela` | testes no navegador, em quatro tamanhos de tela (na primeira vez, `npx playwright install chromium`) |
| `npm run robo` | o robô joga e escreve a tabela de tempos |
| `npm run figuras` | desenhar de novo as folhas de figuras |
| `npm run build` | montar em `dist/` |

No endereço do jogo: `?fps` mostra o medidor de quadros, e `?lote=1000000,-3` abre nesse lote.

Para entender o código, começar por [src/contratos/LEIAME.md](src/contratos/LEIAME.md). O salvamento está em [src/salvar/LEIAME.md](src/salvar/LEIAME.md).
