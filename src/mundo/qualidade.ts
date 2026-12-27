/**
 * QUALIDADE AUTOMÁTICA
 *
 * Em aparelho sem fôlego o desenho fica menor (menos pontos a pintar) e a tela o estica. Só conta quadro em
 * movimento, um atrás do outro: parado o jogo nem desenha. O nível é do aparelho, e fica guardado.
 */
const DEGRAUS = [2, 1.5, 1.25, 1] as const;
/** Acima disto, em média, o dedo sente. */
const LENTO_MS = 20;
/** Quanto movimento se junta antes de decidir. */
const JANELA_MS = 2000;
/** Janelas folgadas seguidas para subir um degrau: subir à toa faz trocar de novo. */
const FOLGA = 5;
/** Mais que isto não é quadro lento: é aba escondida ou o jogo carregando. */
const PAUSA_MS = 250;
const CHAVE = 'herdeiros.qualidade';

export class Qualidade {
  readonly #degraus: readonly number[];
  #i: number;
  /** O degrau mais alto que ainda vale tentar: o que já se mostrou pesado não se tenta de novo. */
  #teto = 0;
  #soma = 0;
  #quadros = 0;
  #folgas = 0;

  constructor(
    maxima: number,
    guardado: number | null,
    private readonly guardar: (resolucao: number) => void = () => {},
  ) {
    const degraus = DEGRAUS.filter((d) => d <= maxima);
    this.#degraus = degraus.length && degraus[0] === maxima ? degraus : [maxima, ...degraus];
    this.#i = Math.max(0, this.#degraus.indexOf(guardado ?? -1));
  }

  get resolucao(): number {
    return this.#degraus[this.#i]!;
  }

  /** Já desceu tudo o que dava: o enfeite pesado se desliga. */
  get noUltimo(): boolean {
    return this.#i > 0 && this.#i === this.#degraus.length - 1;
  }

  /** O tempo entre dois quadros seguidos de movimento. Devolve a resolução nova, quando é hora de trocar. */
  registrar(ms: number): number | null {
    if (ms > PAUSA_MS) return null;
    this.#soma += ms;
    this.#quadros++;
    if (this.#soma < JANELA_MS) return null;
    const lento = this.#soma / this.#quadros > LENTO_MS;
    this.#soma = this.#quadros = 0;
    if (lento) {
      this.#folgas = 0;
      if (this.#i === this.#degraus.length - 1) return null;
      this.#teto = ++this.#i;
    } else {
      if (++this.#folgas < FOLGA || this.#i <= this.#teto) return null;
      this.#folgas = 0;
      this.#i--;
    }
    this.guardar(this.resolucao);
    return this.resolucao;
  }
}

/** A deste aparelho. Nos testes (`?teste`) fica parada, senão a máquina lenta mudaria as fotos. */
export function qualidadeDoAparelho(maxima: number): { qualidade: Qualidade; automatica: boolean } {
  const endereco = new URLSearchParams(location.search);
  const automatica = !endereco.has('teste') || endereco.has('qualidade');
  let guardado: number | null = null;
  try {
    if (automatica) guardado = Number(localStorage.getItem(CHAVE)) || null;
  } catch {
    // Janela anônima: começa do alto.
  }
  const qualidade = new Qualidade(maxima, guardado, (r) => {
    try {
      localStorage.setItem(CHAVE, String(r));
    } catch {
      // Sem onde guardar, vale até fechar.
    }
  });
  return { qualidade, automatica };
}
