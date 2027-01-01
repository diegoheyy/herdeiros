import { acertarRelogio, tempoDeJogo, type Estado, type HoraDoAparelho, type Relogio } from '../contratos';
import { HORAS_ACEITAS_FORA } from '../dados';

const MAXIMO = HORAS_ACEITAS_FORA * 3_600_000;

/**
 * Leva o relógio até `em`, aceitando qualquer mudança que alguém faça na hora do aparelho:
 *
 * - **Para trás:** o tempo de jogo continua de onde estava (`acertarRelogio`). Ninguém fica preso
 *   esperando a hora antiga chegar de novo.
 * - **Para frente:** aceita até HORAS_ACEITAS_FORA de uma vez, e o que passar disso é descontado do
 *   ajuste. Quem dormiu ou viajou não percebe, porque toda planta fica pronta muito antes.
 * - **Trocar de fuso:** não é mudança nenhuma. `Date.now()` conta igual no mundo inteiro.
 *
 * O que NÃO dá para impedir sem servidor: adiantar o relógio alguns minutos para colher antes. É
 * igual a esperar esses minutos com o jogo fechado, e rende uma colheita por vez.
 */
/** Uma fatia da volta: o bastante para render, e pouco para não travar o aparelho. */
const FATIA = 20 * 60_000;

/**
 * A volta de quem ficou fora, em fatias: a fazenda com o relógio pronto e as horas para `passarTempo`, a última é `em`.
 * O que passa do máximo aceito sai aqui, de uma vez: contado por fatia, cada uma aceitaria o seu. `null`: cabe numa só.
 */
export function emFatias(estado: Estado, em: HoraDoAparelho): { readonly estado: Estado; readonly horas: readonly HoraDoAparelho[] } | null {
  const { relogio } = estado;
  if (relogio.pausadoEm !== undefined) return null;
  const agora = tempoDeJogo(relogio, relogio.ultimaHora);
  const passou = Math.min(MAXIMO, tempoDeJogo(acertarRelogio(relogio, em), em) - agora);
  if (passou <= FATIA * 2) return null;
  const sai = em - passou;
  const quantas = Math.ceil(passou / FATIA);
  return {
    estado: { ...estado, relogio: { ...relogio, ultimaHora: sai, ajuste: agora - sai } },
    horas: Array.from({ length: quantas }, (_, i) => (i === quantas - 1 ? em : sai + (i + 1) * FATIA)),
  };
}

export function levarRelogio(relogio: Relogio, em: HoraDoAparelho): Relogio {
  const acertado = acertarRelogio(relogio, em);
  const passou = tempoDeJogo(acertado, em) - tempoDeJogo(relogio, relogio.ultimaHora);
  const demais = Math.max(0, passou - MAXIMO);
  return { ...acertado, ajuste: acertado.ajuste - demais };
}
