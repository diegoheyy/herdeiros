/**
 * MEDIDOR DE QUADROS, ligado com `?fps` no endereço.
 *
 * Mostra a média, o pior momento e os desenhos por quadro dos últimos 10 segundos.
 * Tocar nele zera a conta: zere, jogue 10 segundos e leia.
 */
const JANELA_MS = 10_000;

export interface Medida {
  readonly quadros: number;
  readonly fpsMedio: number;
  /** Duração do quadro mais demorado. */
  readonly piorMs: number;
  /** O mesmo quadro, dito em quadros por segundo. */
  readonly piorFps: number;
  /** Média só dos quadros em que houve desenho: parado, o jogo não desenha. */
  readonly desenhosPorQuadro: number;
}

/** A conta, separada da tela para poder ser testada. */
export class ContaDeQuadros {
  #quadros: { fim: number; duracao: number; desenhos: number }[] = [];
  #ultimo: number | null = null;

  constructor(private readonly janelaMs = JANELA_MS) {}

  registrar(agora: number, desenhos: number): void {
    if (this.#ultimo !== null) {
      this.#quadros.push({ fim: agora, duracao: agora - this.#ultimo, desenhos });
    }
    this.#ultimo = agora;
    const vencidos = this.#quadros.findIndex((q) => q.fim > agora - this.janelaMs);
    if (vencidos > 0) this.#quadros.splice(0, vencidos);
  }

  /** O próximo quadro não conta o tempo parado (aba escondida, por exemplo). */
  pausar(): void {
    this.#ultimo = null;
  }

  zerar(): void {
    this.#quadros = [];
    this.#ultimo = null;
  }

  medir(): Medida {
    const quadros = this.#quadros.length;
    if (quadros === 0) return { quadros, fpsMedio: 0, piorMs: 0, piorFps: 0, desenhosPorQuadro: 0 };
    let tempo = 0;
    let desenhos = 0;
    let desenhados = 0;
    let piorMs = 0;
    for (const q of this.#quadros) {
      tempo += q.duracao;
      desenhos += q.desenhos;
      if (q.desenhos > 0) desenhados++;
      piorMs = Math.max(piorMs, q.duracao);
    }
    return {
      quadros,
      fpsMedio: tempo > 0 ? (quadros * 1000) / tempo : 0,
      piorMs,
      piorFps: piorMs > 0 ? 1000 / piorMs : 0,
      desenhosPorQuadro: desenhados > 0 ? desenhos / desenhados : 0,
    };
  }
}

/**
 * Liga o medidor na tela. Chamar ANTES de criar o desenho, porque ele conta as ordens de desenho
 * direto na placa de vídeo (WebGL), sem depender da biblioteca.
 */
export function ligarMedidor(raiz: HTMLElement, linhaExtra: () => string = () => ''): () => void {
  let desenhos = 0;
  const desfazer = contarDesenhos(() => desenhos++);
  const conta = new ContaDeQuadros();

  const painel = document.createElement('button');
  painel.type = 'button';
  painel.id = 'medidor';
  painel.title = 'Toque para zerar';
  painel.style.cssText =
    'position:fixed;z-index:10;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));' +
    'min-height:44px;padding:6px 10px;border:0;border-radius:8px;background:#2b211ce6;color:#fff6e3;' +
    'font:12px/1.4 ui-monospace,Consolas,monospace;text-align:left;white-space:pre;touch-action:manipulation';
  painel.addEventListener('click', () => conta.zerar());
  raiz.append(painel);

  const aoEsconder = () => conta.pausar();
  document.addEventListener('visibilitychange', aoEsconder);

  let pedido = 0;
  let ultimoTexto = -Infinity;
  const quadro = (agora: number) => {
    conta.registrar(agora, desenhos);
    desenhos = 0;
    if (agora - ultimoTexto >= 500) {
      ultimoTexto = agora;
      const m = conta.medir();
      painel.textContent = [
        `média ${m.fpsMedio.toFixed(0)} fps`,
        `pior  ${m.piorFps.toFixed(0)} fps (${m.piorMs.toFixed(0)} ms)`,
        `desenhos/quadro ${m.desenhosPorQuadro.toFixed(0)}`,
        linhaExtra(),
      ]
        .filter(Boolean)
        .join('\n');
    }
    pedido = requestAnimationFrame(quadro);
  };
  pedido = requestAnimationFrame(quadro);

  return () => {
    cancelAnimationFrame(pedido);
    document.removeEventListener('visibilitychange', aoEsconder);
    painel.remove();
    desfazer();
  };
}

const ORDENS = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'] as const;

function contarDesenhos(contar: () => void): () => void {
  const prototipo = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
  const originais = ORDENS.map((nome) => [nome, prototipo[nome]] as const);
  for (const [nome, original] of originais) {
    if (!original) continue;
    prototipo[nome] = function (this: unknown, ...args: unknown[]) {
      contar();
      return original.apply(this, args);
    };
  }
  return () => {
    for (const [nome, original] of originais) if (original) prototipo[nome] = original;
  };
}
