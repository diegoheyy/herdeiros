# Herdeiros: regras para quem trabalha aqui

Jogo de crescer uma fazenda sem limite, no navegador, com celular em primeiro lugar.
Antes de começar, ler `docs/PLANO.md` e o arquivo da etapa atual (`docs/ETAPA-1.md`).

## Sempre

- Celular em pé é a primeira tela a testar. Depois deitado (844x390) e computador.
- A `main` está sempre jogável. O que não está pronto fica desligado por chave.
- Mexer só nos arquivos de que o seu chat é dono. Precisa de outro? Avisar no relatório final, não editar.
- Mudou o formato do progresso salvo? Subir a versão, escrever a conversão e o teste. Todo exemplo em `testes/progressos/` tem de continuar abrindo.
- Números de equilíbrio só em `src/dados/`. Depois de mudar, rodar o robô e mostrar a tabela de tempos.
- `src/regras/` nunca importa nada de tela.
- Nome de coisa do jogo é escolha do Diego: na dúvida, propor.

## Nunca

- Publicar, tornar o repositório público ou juntar na `main` sem o ok do Diego.
- Colocar no repositório prints de referência, fotos pessoais, música ou desenho de terceiros.
- Parede invisível, câmera que se mexe sozinha, tarefa que não rende nada, planta que morre por ausência.
- Coisa que aparece ou muda do nada: toda compra, construção ou chegada mostra acontecendo.
- Dizer que está liso no celular sem medida em celular de verdade.

## Como trabalhar

- Cada chat usa a própria cópia (`git worktree`) e o próprio ramo, com o nome `e1-<assunto>`.
- Estilo visual novo: apresentar 4 versões numa imagem só e esperar a escolha.
- O Diego usa o mesmo painel do navegador: testar em aba própria.
- Relatório final curto: o que ficou pronto, o que foi testado e como, o que ficou de fora.
