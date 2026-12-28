/**
 * TEMPO
 *
 * O estado nunca lê o relógio: quem manda a ação diz a hora, no campo `em`.
 * Há duas horas, e trocar uma pela outra é erro de compilação:
 *
 * - `HoraDoAparelho`: o que `Date.now()` devolve. Pode voltar, se alguém mexer no relógio.
 * - `TempoDeJogo`: nunca volta. É o que fica guardado na planta e o que se usa para saber a fase.
 *
 * Exemplo:
 * ```ts
 * const agora = tempoDeJogo(jogo.estado.relogio, Date.now());
 * const fase = regras.faseDaPlanta(planta, agora);
 * ```
 */
export type HoraDoAparelho = number;
export type TempoDeJogo = number & { readonly __tempo: 'jogo' };

export interface Relogio {
  /** Hora do aparelho na última ação aceita. */
  readonly ultimaHora: HoraDoAparelho;
  /** Quanto somar à hora do aparelho para ter o tempo de jogo. */
  readonly ajuste: number;
  /** Com o jogo em pausa: o tempo de jogo parou aqui, e fica aqui até continuar. */
  readonly pausadoEm?: TempoDeJogo;
}

/** Marca um número como tempo de jogo. Para regras e testes; a tela usa `tempoDeJogo`. */
export function comoTempoDeJogo(ms: number): TempoDeJogo {
  return ms as TempoDeJogo;
}

/** Consulta, não muda nada. Com o relógio do aparelho atrasado, o tempo de jogo fica parado. */
export function tempoDeJogo(relogio: Relogio, em: HoraDoAparelho): TempoDeJogo {
  return relogio.pausadoEm ?? comoTempoDeJogo(Math.max(em, relogio.ultimaHora) + relogio.ajuste);
}

/**
 * O que as regras fazem com o relógio a cada ação. Se a hora do aparelho voltou, o ajuste cresce
 * na mesma medida: o tempo de jogo segue de onde estava, sem voltar e sem ficar preso.
 */
export function acertarRelogio(relogio: Relogio, em: HoraDoAparelho): Relogio {
  const voltou = Math.max(0, relogio.ultimaHora - em);
  return { ultimaHora: em, ajuste: relogio.ajuste + voltou };
}
