# Robô

Joga o jogo em tempo acelerado, pelas mesmas ações do jogador, gastando em cada gesto o tempo que uma pessoa gastaria. Serve para ajustar os números sem ser no olho.

```
npm run robo
```

| Arquivo | O que tem |
|---|---|
| `perfis.ts` | quanto demora cada coisa para o distraído e para o aplicado |
| `robo.ts` | como ele decide e trabalha |
| `momentos.ts` | a mesma fazenda plantada com cada cultura, e com e sem galinhas, para ver se algo ganha sempre ou não vale nada |
| `tabela.ts` | as medidas e os alvos |
| `principal.ts` | escreve as tabelas |

`testes/unitarios/robo-comeco.test.ts` cobra os alvos do começo novo a cada envio, com 60 partidas por perfil. `robo.test.ts` cobra os do jogo sem `comecoNovo`, e sai junto com ele.

## Como mexer na economia

1. Mude um número em `src/dados/`.
2. Rode `npm run robo` e compare as tabelas.
3. Alvo estourou? Volte o número ou mude outro. **Não mude o perfil para caber**: os tempos dele só mudam se alguém medir gente jogando.

## O que ele não sabe

- Os tempos de gente são estimativa, ainda não medidos num celular.
- Não se cansa, não explora e não se distrai com enfeite.
- O terreno é o do jogo (`src/mundo/gerador.ts`).
- Compra sempre o objetivo mais barato (quarto, casa ou lote). Quem escolher outra ordem terá outros tempos.
- Os tempos não contam o tutorial.

## No limite

O 5º lote do distraído dá 31,7 min, para um teto de 32,4. Se algo o atrasar mais, é o primeiro alvo a estourar.
