import { ErroDeProgresso, type Estado, type Lote } from '../contratos';

/** Progresso como fica guardado, de qualquer versão. Só dados simples, que cabem em JSON. */
export interface ProgressoBruto {
  readonly formato: 'herdeiros';
  readonly versao: number;
  readonly salvoEm: number;
  /** Tudo menos os lotes. */
  readonly cabecalho: unknown;
  /** Só os lotes comprados ou mexidos. A chave é o endereço: "3,-2". */
  readonly lotes: Readonly<Record<string, unknown>>;
}

/** `conversoes[1]` leva da versão 1 para a 2, `conversoes[2]` da 2 para a 3... */
export type Conversoes = Readonly<Record<number, (antigo: ProgressoBruto) => Pick<ProgressoBruto, 'cabecalho' | 'lotes'>>>;

/** Uma versão do formato: como guardar o estado de hoje, como abrir, e como chegar até ela. */
export interface FormatoDeProgresso {
  readonly versao: number;
  readonly conversoes: Conversoes;
  guardarCabecalho(estado: Estado): unknown;
  guardarLote(lote: Lote): unknown;
  /** Confere tudo. Dá `ErroDeProgresso` se algo não fizer sentido. */
  abrir(progresso: ProgressoBruto): Estado;
}

export function empacotar(estado: Estado, salvoEm: number, formato: FormatoDeProgresso): ProgressoBruto {
  const lotes: Record<string, unknown> = {};
  for (const [chave, lote] of Object.entries(estado.lotes)) lotes[chave] = formato.guardarLote(lote);
  return { formato: 'herdeiros', versao: formato.versao, salvoEm, cabecalho: formato.guardarCabecalho(estado), lotes };
}

/** Confere, converte versão por versão até a de hoje e abre. */
export function desempacotar(bruto: unknown, formato: FormatoDeProgresso): Estado {
  let progresso = conferirCapa(bruto);
  if (progresso.versao > formato.versao) {
    throw new ErroDeProgresso(
      'versaoMaisNova',
      `Progresso da versão ${progresso.versao}, e este jogo só conhece até a ${formato.versao}`,
    );
  }
  while (progresso.versao < formato.versao) {
    const converter = formato.conversoes[progresso.versao];
    if (!converter) throw new ErroDeProgresso('ilegivel', `Falta a conversão da versão ${progresso.versao}`);
    try {
      progresso = { ...progresso, ...converter(progresso), versao: progresso.versao + 1 };
    } catch (causa) {
      throw new ErroDeProgresso('ilegivel', `Falhou a conversão da versão ${progresso.versao}`, { cause: causa });
    }
  }
  return formato.abrir(progresso);
}

function conferirCapa(bruto: unknown): ProgressoBruto {
  const p = bruto as Partial<ProgressoBruto> | null;
  if (
    typeof p !== 'object' || p === null || p.formato !== 'herdeiros' ||
    !Number.isInteger(p.versao) || p.versao! < 1 || typeof p.lotes !== 'object' || p.lotes === null
  ) {
    throw new ErroDeProgresso('ilegivel', 'Isto não é um progresso do jogo');
  }
  return p as ProgressoBruto;
}
