# Salvamento

O jogo se salva sozinho no aparelho (IndexedDB, banco `herdeiros`), cerca de um segundo depois de cada mudança e ao sair da tela. O contrato que a tela usa está em `src/contratos/salvamento.ts`.

| Arquivo | O que faz |
|---|---|
| `formato.ts` | a capa do progresso, a versão e a cadeia de conversão |
| `v1.ts` | a versão 1: como guardar e como abrir, conferindo cada campo |
| `banco.ts` | duas vagas que se revezam, para a anterior sempre existir |
| `codigo.ts` | progresso em texto, para copiar e colar |
| `index.ts` | salvar sozinho, exportar e importar |

## Garantias

- **Só o que mudou.** Lote intocado não é salvo, e cada gravação só escreve os lotes diferentes.
- **Tudo ou nada.** Se a gravação falha, vale a anterior. Se a mais nova estiver com defeito, abre a anterior.
- **Nunca apaga o que não entende.** Progresso ilegível ou de versão mais nova desliga o salvamento.
- **Duas abas não se atropelam.** A que ficou para trás para de salvar e avisa (`outraAba`).
- **Cópias à parte** (depósito `copias`): `antes-da-versao-N`, ao converter, e `antes-de-importar`.

## Mudar o formato

Quando um campo do `Estado` entra, sai ou muda de sentido:

1. Criar `v2.ts` com o formato novo e `versao: 2`. O `v1.ts` publicado não muda mais.
2. Escrever a conversão em `conversoes`: `{ 1: (antigo) => ({ cabecalho, lotes }) }`. Ela recebe os dados salvos, sem depender dos tipos do jogo.
3. Apontar `FORMATO_ATUAL` para a versão nova.
4. Guardar um progresso da versão anterior em `testes/progressos/`. O teste abre todos os que estão lá.

Acrescentar um tipo de tralha, de cultura ou de melhoria não muda o formato. Tirar ou renomear, sim. Campo novo no `Estado` nem compila enquanto o formato não souber dele.

Exemplo completo, com uma versão 2 de mentira: `testes/unitarios/versao-de-mentira.ts`.
