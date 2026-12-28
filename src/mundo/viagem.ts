import { CAVALO_DE_PAU_MS, cavaloDePau, type NomeDaSequencia, type Ponto } from '../contratos';

/**
 * A VIAGEM DA CAMINHONETE
 *
 * Carrega, sai pela porteira, anda pela estrada até longe (fora da tela de quem olhava na saída), faz a volta,
 * e para na vaga, virada como estava. Na chegada dá um cavalo de pau; enquanto a figura do giro não baixou, passa
 * na frente da casa. Ela nunca some: quem a segue com o mapa a vê.
 * É conta pura do tempo: quem chama diz há quanto tempo saiu, quanto a viagem dura e até onde vai. Lugares em
 * quadrados da sede.
 *
 * ```ts
 * const onde = ondeVai(agora - saiuEm, 8000, null, 30);
 * const onde = ondeVai(agora - saiuEm, 8000, desfeitaEm - saiuEm, 30); // a venda foi desfeita no caminho
 * ```
 */
export const VIAGEM_MS = 8000;
export const VAGA: Ponto = { x: 7.6, y: 10 };
/** O mais perto que ela faz a volta, para sempre passar bem da porteira. */
export const LONGE_MINIMO = 18;
export const LONGE_MAXIMO = 90;

/** Em partes da viagem. De `FOI` até 1 é a volta. */
const CARREGOU = 0.07;
const FOI = 0.5;
/** A manobra nunca toma mais que esta parte da volta, em viagem curta. */
const MANOBRA_MAXIMA = 0.6;
/** Quadrados por segundo com que ela entra no cavalo de pau. */
const ENTRA = 3.8;
/** A ré, quando a venda é desfeita na ida, nunca é mais curta que isto. */
const RE_MINIMA_MS = 600;

export interface OndeVai {
  readonly lugar: Ponto;
  /** Para que lado está virada: serve em `direcaoDoPasso`. Sempre um dos lados do quadrado. */
  readonly virada: Ponto;
  readonly sequencia: NomeDaSequencia;
  readonly cheia: boolean;
  /** No cavalo de pau: o ângulo da figura do giro, que os quatro lados de `virada` não dão. */
  readonly volta?: number;
}

const PARA_FORA: Ponto = { x: 1, y: 0 };
export const NA_VAGA: OndeVai = { lugar: VAGA, virada: PARA_FORA, sequencia: 'parada', cheia: false };

const macio = (k: number): number => k * k * (3 - 2 * k);
const limitar = (k: number): number => Math.min(1, Math.max(0, k));

/** Quanto tempo ela fica fora da vaga, em ms desde a saída. Depois disto, `ondeVai` é sempre `NA_VAGA`. */
export function fimDaViagem(dura: number, desfeitaAos: number | null = null): number {
  if (desfeitaAos === null) return dura;
  const parte = desfeitaAos / dura;
  if (parte <= CARREGOU) return desfeitaAos;
  return parte < FOI ? desfeitaAos + tempoDaRe(dura, parte) : dura;
}

/** Há quantos ms, a partir da saída, o cavalo de pau começa. */
export const inicioDaManobra = (dura: number): number => dura - Math.min(CAVALO_DE_PAU_MS, dura * (1 - FOI) * MANOBRA_MAXIMA);

export function ondeVai(passou: number, dura: number, desfeitaAos: number | null = null, longe = LONGE_MINIMO, cavalo = false): OndeVai {
  if (passou < 0 || passou >= fimDaViagem(dura, desfeitaAos)) return NA_VAGA;
  // A venda desfeita volta com carga, e carregada não há giro.
  const giro = cavalo && desfeitaAos === null;
  if (desfeitaAos === null || passou <= desfeitaAos) return giro && passou >= dura * FOI ? chegando(passou, dura, longe) : normal(passou / dura, longe);

  const parte = desfeitaAos / dura;
  if (parte >= FOI) return normal(passou / dura, longe); // já voltava: segue, e nada muda
  // Volta de ré, do ponto exato em que estava, com a carga.
  const k = macio(limitar((passou - desfeitaAos) / tempoDaRe(dura, parte)));
  const de = normal(parte, longe).lugar;
  return { lugar: { x: de.x + (VAGA.x - de.x) * k, y: de.y + (VAGA.y - de.y) * k }, virada: PARA_FORA, sequencia: 'andando', cheia: true };
}

const tempoDaRe = (dura: number, parte: number): number => Math.max(RE_MINIMA_MS, (parte - CARREGOU) * dura * 0.8);

/** A volta com cavalo de pau: reta pela estrada, de frente, e a manobra até a vaga. */
function chegando(passou: number, dura: number, longe: number): OndeVai {
  const comeca = inicioDaManobra(dura);
  if (passou < comeca) {
    const ate = VAGA.x + cavaloDePau(0).x;
    // Chega à manobra na velocidade em que a manobra começa, senão dá um soluço: o que sobra ou falta de
    // estrada se acerta longe, onde quase não se vê.
    const [tudo, falta, caminho] = [(comeca - dura * FOI) / 1000, (comeca - passou) / 1000, longe - ate];
    const x = ate + ENTRA * falta + (caminho - ENTRA * tudo) * (falta / tudo) ** 2;
    return { lugar: { x, y: VAGA.y }, virada: { x: -1, y: 0 }, sequencia: 'andando', cheia: false };
  }
  const { x, y, volta } = cavaloDePau((passou - comeca) / (dura - comeca));
  return { lugar: { x: VAGA.x + x, y: VAGA.y + y }, virada: { x: -1, y: 0 }, sequencia: 'andando', cheia: false, volta };
}

/** A viagem sem imprevisto. */
function normal(parte: number, longe: number): OndeVai {
  if (parte < CARREGOU) return { ...NA_VAGA, cheia: true };
  if (parte < FOI) {
    const k = ((parte - CARREGOU) / (FOI - CARREGOU)) ** 1.6; // arranca devagar
    return { lugar: { x: VAGA.x + (longe - VAGA.x) * k, y: VAGA.y }, virada: PARA_FORA, sequencia: 'andando', cheia: true };
  }
  const k = 1 - (1 - limitar((parte - FOI) / (1 - FOI))) ** 1.5; // chega freando
  const { lugar, virada } = naVolta(k, longe);
  return { lugar, virada, sequencia: 'andando', cheia: false };
}

/** Vem de frente, passa da vaga, dobra na frente da casa e encosta virada para a porteira. Acima dela passam os tratores. */
function naVolta(k: number, longe: number): { lugar: Ponto; virada: Ponto } {
  const pontos: Ponto[] = [{ x: longe, y: 10 }, { x: 11, y: 10 }, { x: 8, y: 10.65 }, { x: 5.7, y: 10.65 }, { x: 5.7, y: 10 }, VAGA];
  const trechos = pontos.slice(1).map((ate, i) => ({ de: pontos[i]!, ate, tamanho: Math.hypot(ate.x - pontos[i]!.x, ate.y - pontos[i]!.y) }));
  let falta = k * trechos.reduce((soma, t) => soma + t.tamanho, 0);
  for (const { de, ate, tamanho } of trechos) {
    if (falta <= tamanho) {
      const p = falta / tamanho;
      const [dx, dy] = [ate.x - de.x, ate.y - de.y];
      // Virada para o lado do quadrado em que mais anda: a figura só tem quatro.
      const virada = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
      return { lugar: { x: de.x + dx * p, y: de.y + dy * p }, virada };
    }
    falta -= tamanho;
  }
  return { lugar: VAGA, virada: PARA_FORA };
}
