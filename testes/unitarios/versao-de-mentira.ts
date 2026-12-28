import { FORMATO_ATUAL } from '../../src/salvar';
import type { FormatoDeProgresso, ProgressoBruto } from '../../src/salvar/formato';

type Dados = Record<string, unknown>;

/**
 * Uma versão 12 que não existe, para provar a cadeia de conversão. Nela as moedas foram para dentro
 * de `cofre`, e cada lote ganhou a qualidade do solo.
 */
export const FORMATO_V12_DE_MENTIRA: FormatoDeProgresso = {
  versao: 12,
  conversoes: {
    ...FORMATO_ATUAL.conversoes,
    11: ({ cabecalho, lotes }) => paraV9(cabecalho as Dados, lotes),
  },
  guardarCabecalho: (estado) => paraV9(FORMATO_ATUAL.guardarCabecalho(estado) as Dados, {}).cabecalho,
  guardarLote: (lote) => ({ ...(FORMATO_ATUAL.guardarLote(lote) as Dados), solo: 100 }),
  abrir(progresso: ProgressoBruto) {
    const { cofre, ...resto } = progresso.cabecalho as Dados & { cofre: { moedas: number } };
    for (const lote of Object.values(progresso.lotes)) {
      if ((lote as Dados)['solo'] !== 100) throw new Error('lote sem solo');
    }
    return FORMATO_ATUAL.abrir({ ...progresso, cabecalho: { ...resto, moedas: cofre.moedas } });
  },
};

function paraV9({ moedas, ...resto }: Dados, lotes: ProgressoBruto['lotes']) {
  return {
    cabecalho: { ...resto, cofre: { moedas } },
    lotes: Object.fromEntries(Object.entries(lotes).map(([chave, lote]) => [chave, { ...(lote as Dados), solo: 100 }])),
  };
}
