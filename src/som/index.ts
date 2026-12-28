import { CAVALO_DE_PAU_MS, type Jogo } from '../contratos';
import { segundosDaViagem } from '../dados/melhorias';
import { criarPartitura } from './partitura';
import { preferenciaDoSom } from './preferencia';
import { RECEITAS, mesa, passarinho, vento, type NomeDoSom } from './receitas';

export { preferenciaDoSom } from './preferencia';

/**
 * SOM
 *
 * ```ts
 * ligarSom({ jogo });          // em src/main.ts, uma vez
 * tocarSom('botao');           // a tela, para o que não é ação do jogo
 * preferenciaDoSom.mudar(false);
 * ```
 *
 * O navegador só deixa tocar depois do primeiro toque do jogador. O contexto nasce antes, enquanto o jogo
 * abre, e espera parado: criá-lo trava a tela por até 0,4 s, e no primeiro toque isso caía bem no meio do
 * primeiro gesto. Com o jogo escondido ou o som desligado, o contexto fica suspenso, que é o
 * que para de verdade o fundo e a bateria.
 */
let tocar: (som: NomeDoSom, passo?: number, depois?: number) => void = () => {};

export function tocarSom(som: NomeDoSom): void {
  tocar(som);
}

/** Qualquer um serve de permissão. O iPhone aceita o fim do toque, não o começo. */
const GESTOS = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;

export function ligarSom({ jogo }: { readonly jogo: Jogo }): () => void {
  let ctx: AudioContext | null = null;
  let canais: ReturnType<typeof mesa> | null = null;
  let proximoPio: ReturnType<typeof setTimeout> | undefined;
  /** Até o jogador tocar, o som só espera. */
  let jaTocou = false;
  /** Vento e passarinho, uma vez por contexto. */
  let temFundo = false;
  const partitura = criarPartitura();

  // Em pausa o fundo para junto, e com ele o gasto de bateria.
  const querTocar = () => preferenciaDoSom.ligado && document.visibilityState === 'visible' && jogo.estado.relogio.pausadoEm === undefined;

  function criar(): void {
    if (ctx) return;
    try {
      ctx = new AudioContext({ latencyHint: 'interactive' });
    } catch (erro) {
      console.warn('Este aparelho não deixou criar o som', erro);
      soltarGestos();
      return;
    }
    // Fone que sai no meio do jogo, por exemplo: larga este e faz outro no próximo toque.
    const este = ctx;
    este.addEventListener('error', () => {
      if (ctx !== este) return;
      clearTimeout(proximoPio);
      ctx = null;
      canais = null;
      temFundo = false;
    });
    canais = mesa(ctx, ctx.destination);
    if (!jaTocou) ctx.suspend().catch(() => {}); // há navegador que o deixaria ligado antes do primeiro toque
  }

  function acordar(): void {
    if (!querTocar()) return;
    jaTocou = true;
    criar();
    if (!ctx || !canais) return;
    if (!temFundo) {
      temFundo = true;
      vento(ctx, canais.fundo, ctx.currentTime);
      agendarPio();
    }
    // Uma ligação no meio do jogo também para o som; o toque seguinte traz de volta.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function acertar(): void {
    if (!ctx || !jaTocou) return;
    if (querTocar()) ctx.resume().catch(() => {});
    else ctx.suspend().catch(() => {});
  }

  function agendarPio(): void {
    proximoPio = setTimeout(() => {
      if (ctx?.state === 'running' && canais) passarinho(ctx, canais.fundo, ctx.currentTime + 0.05);
      agendarPio();
    }, 4000 + Math.random() * 9000);
  }

  tocar = (som, passo, depois = 0) => {
    if (!ctx || !canais || !querTocar()) return;
    RECEITAS[som](ctx, canais.efeitos, ctx.currentTime + 0.005 + depois, passo);
  };

  function soltarGestos(): void {
    for (const gesto of GESTOS) window.removeEventListener(gesto, acordar, true);
  }
  for (const gesto of GESTOS) window.addEventListener(gesto, acordar, { capture: true, passive: true });
  document.addEventListener('visibilitychange', acertar);
  if (querTocar()) criar();

  /** A derrapada da volta, marcada na saída: a caminhonete faz a manobra pouco antes de chegar. */
  let chegada: ReturnType<typeof setTimeout> | undefined;

  const cancelar = [
    preferenciaDoSom.aoMudar((ligado) => (ligado ? acordar() : acertar())),
    jogo.aoMudar(({ acao, eventos }) => {
      if (acao.tipo === 'pausar' || acao.tipo === 'continuar') return acertar();
      if (acao.tipo === 'desfazer') return tocar('desfazer');
      if (eventos.some((e) => e.tipo === 'caminhoneteSaiu')) {
        clearTimeout(chegada);
        chegada = setTimeout(() => jogo.estado.viagem && tocar('chegada'), segundosDaViagem(jogo.estado.casa) * 1000 - CAVALO_DE_PAU_MS);
      }
      if (eventos.length === 0) return;
      for (const nota of partitura(eventos, performance.now())) tocar(nota.som, nota.passo, nota.depois);
    }),
  ];

  return () => {
    for (const parar of cancelar) parar();
    soltarGestos();
    document.removeEventListener('visibilitychange', acertar);
    clearTimeout(proximoPio);
    clearTimeout(chegada);
    tocar = () => {};
    void ctx?.close();
    ctx = null;
  };
}
