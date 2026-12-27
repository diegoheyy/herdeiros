import type { NomeDaSequencia, Ponto } from '../contratos';

/**
 * A VIAGEM DA CAMINHONETE
 *
 * Carrega, sai pela porteira, some na estrada, volta, faz a curva na frente da casa e para na vaga, virada como
 * estava. É conta pura do tempo, no molde de `ondeAnda` das galinhas: quem chama diz há quanto tempo ela saiu e
 * quanto a viagem dura, e não há nada para guardar entre um quadro e outro. Lugares em quadrados da sede.
 *
 * ```ts
 * const onde = ondeVai(agora - saiuEm, 8000);
 * const onde = ondeVai(agora - saiuEm, 8000, desfeitaEm - saiuEm); // a venda foi desfeita no caminho
 * ```
 */
export const VIAGEM_MS = 8000;
export const VAGA: Ponto = { x: 7.6, y: 10 };
/** Fora da porteira. Ali ela já sumiu. */
const SUMIU: Ponto = { x: 13.6, y: 10 };
/** A porteira fica em x = 12: dela até aqui, a caminhonete vai sumindo na poeira. */
const COMECA_A_SUMIR = 11.9;

/** Em partes da viagem. O resto, até 1, é a volta. */
const CARREGOU = 0.07;
const SAIU = 0.31;
const VOLTOU = 0.6;
/** A ré, quando a venda é desfeita na saída, nunca é mais curta que isto. */
const RE_MINIMA_MS = 600;

/** Entra de frente, passa da vaga, dobra na frente da casa e encosta virada para a porteira. */
const VOLTA: readonly Ponto[] = [SUMIU, { x: 11, y: 10 }, { x: 8, y: 9.35 }, { x: 5.7, y: 9.35 }, { x: 5.7, y: 10 }, VAGA];

export interface OndeVai {
  readonly lugar: Ponto;
  /** Para que lado está virada: serve em `direcaoDoPasso`. Sempre um dos lados do quadrado. */
  readonly virada: Ponto;
  readonly sequencia: NomeDaSequencia;
  readonly cheia: boolean;
  /** 1 é inteira; 0 é na estrada, fora da vista. */
  readonly aparece: number;
}

const PARA_FORA: Ponto = { x: 1, y: 0 };
export const NA_VAGA: OndeVai = { lugar: VAGA, virada: PARA_FORA, sequencia: 'parada', cheia: false, aparece: 1 };

const macio = (k: number): number => k * k * (3 - 2 * k);
const limitar = (k: number): number => Math.min(1, Math.max(0, k));

/** Quanto tempo ela fica fora da vaga, em ms desde a saída. Depois disto, `ondeVai` é sempre `NA_VAGA`. */
export function fimDaViagem(dura: number, desfeitaAos: number | null = null): number {
  if (desfeitaAos === null) return dura;
  const parte = desfeitaAos / dura;
  if (parte <= CARREGOU) return desfeitaAos;
  if (parte < SAIU) return desfeitaAos + tempoDaRe(dura, parte);
  if (parte < VOLTOU) return desfeitaAos + (1 - VOLTOU) * dura;
  return dura;
}

export function ondeVai(passou: number, dura: number, desfeitaAos: number | null = null): OndeVai {
  if (passou < 0 || passou >= fimDaViagem(dura, desfeitaAos)) return NA_VAGA;
  if (desfeitaAos === null || passou <= desfeitaAos) return normal(passou / dura, false);

  const parte = desfeitaAos / dura;
  if (parte < SAIU) {
    // Ainda dava para vê-la: volta de ré, do ponto exato em que estava.
    const k = macio(limitar((passou - desfeitaAos) / tempoDaRe(dura, parte)));
    const de = normal(parte, true).lugar;
    return noCaminho({ x: de.x + (VAGA.x - de.x) * k, y: de.y + (VAGA.y - de.y) * k }, PARA_FORA, true);
  }
  // Já tinha sumido: volta agora, com a carga. Já voltando: segue, e nada muda.
  return parte < VOLTOU ? normal(VOLTOU + (passou - desfeitaAos) / dura, true) : normal(passou / dura, false);
}

const tempoDaRe = (dura: number, parte: number): number => Math.max(RE_MINIMA_MS, (parte - CARREGOU) * dura * 1.1);

/** A viagem sem imprevisto. `cargaNaVolta`: se volta com o que levou. */
function normal(parte: number, cargaNaVolta: boolean): OndeVai {
  if (parte < CARREGOU) return { ...NA_VAGA, cheia: true };
  if (parte < SAIU) {
    const k = ((parte - CARREGOU) / (SAIU - CARREGOU)) ** 1.6; // arranca devagar
    return noCaminho({ x: VAGA.x + (SUMIU.x - VAGA.x) * k, y: VAGA.y }, PARA_FORA, true);
  }
  const cheia = cargaNaVolta && parte >= VOLTOU;
  if (parte < VOLTOU) return { lugar: SUMIU, virada: PARA_FORA, sequencia: 'andando', cheia: true, aparece: 0 };
  const k = 1 - (1 - limitar((parte - VOLTOU) / (1 - VOLTOU))) ** 1.5; // chega freando
  const { lugar, virada } = naVolta(k);
  return noCaminho(lugar, virada, cheia);
}

function noCaminho(lugar: Ponto, virada: Ponto, cheia: boolean): OndeVai {
  return { lugar, virada, sequencia: 'andando', cheia, aparece: 1 - macio(limitar((lugar.x - COMECA_A_SUMIR) / (SUMIU.x - 0.2 - COMECA_A_SUMIR))) };
}

const TRECHOS = VOLTA.slice(1).map((ate, i) => {
  const de = VOLTA[i]!;
  const [dx, dy] = [ate.x - de.x, ate.y - de.y];
  // Virada para o lado do quadrado em que mais anda: a figura só tem quatro.
  const virada = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  return { de, ate, virada, tamanho: Math.hypot(dx, dy) };
});
const TAMANHO_DA_VOLTA = TRECHOS.reduce((soma, t) => soma + t.tamanho, 0);

function naVolta(k: number): { lugar: Ponto; virada: Ponto } {
  let falta = k * TAMANHO_DA_VOLTA;
  for (const { de, ate, virada, tamanho } of TRECHOS) {
    if (falta <= tamanho) {
      const p = falta / tamanho;
      return { lugar: { x: de.x + (ate.x - de.x) * p, y: de.y + (ate.y - de.y) * p }, virada };
    }
    falta -= tamanho;
  }
  return { lugar: VAGA, virada: PARA_FORA };
}
