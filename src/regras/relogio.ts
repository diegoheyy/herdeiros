import { acertarRelogio, tempoDeJogo, type HoraDoAparelho, type Relogio } from '../contratos';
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
export function levarRelogio(relogio: Relogio, em: HoraDoAparelho): Relogio {
  const acertado = acertarRelogio(relogio, em);
  const passou = tempoDeJogo(acertado, em) - tempoDeJogo(relogio, relogio.ultimaHora);
  const demais = Math.max(0, passou - MAXIMO);
  return { ...acertado, ajuste: acertado.ajuste - demais };
}
