# Robô

Joga o jogo em tempo acelerado, pelas mesmas ações do jogador, gastando em cada gesto o tempo que uma pessoa gastaria. Serve para ajustar os números sem ser no olho.

```
npm run robo
```

| Arquivo | O que tem |
|---|---|
| `perfis.ts` | quanto demora cada coisa para o distraído e para o aplicado |
| `robo.ts` | como ele decide e trabalha |
| `momentos.ts` | a mesma fazenda plantada com cada cultura, para ver se alguma ganha sempre |
| `tabela.ts` | as medidas e os alvos |
| `principal.ts` | escreve as tabelas |

`testes/unitarios/robo.test.ts` cobra os alvos a cada envio.

## Como mexer na economia

1. Mude um número em `src/dados/`.
2. Rode `npm run robo` e compare as três tabelas.
3. Alvo estourou? Volte o número ou mude outro. **Não mude o perfil para caber**: os tempos dele só mudam se alguém medir gente jogando.

## O que ele não sabe

- Os tempos de gente são estimativa, ainda não medidos num celular.
- Não se cansa, não explora e não se distrai com enfeite.
- O terreno é o de `src/provisorio/gerador.ts`. Na Junção, trocar em `tabela.ts` pelo de `src/mundo/`.
