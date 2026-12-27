import { FORMATO_V1 } from '../../src/salvar/v1';
import type { FormatoDeProgresso, ProgressoBruto } from '../../src/salvar/formato';

type Dados = Record<string, unknown>;

/**
 * Uma versão 2 que não existe, para provar a cadeia de conversão. Nela as moedas foram para dentro
 * de `cofre`, e cada lote ganhou a qualidade do solo.
 */
export const FORMATO_V2_DE_MENTIRA: FormatoDeProgresso = {
  versao: 2,
  conversoes: {
    1: ({ cabecalho, lotes }) => paraV2(cabecalho as Dados, lotes),
  },
  guardarCabecalho: (estado) => paraV2(FORMATO_V1.guardarCabecalho(estado) as Dados, {}).cabecalho,
  guardarLote: (lote) => ({ ...(FORMATO_V1.guardarLote(lote) as Dados), solo: 100 }),
  abrir(progresso: ProgressoBruto) {
    const { cofre, ...resto } = progresso.cabecalho as Dados & { cofre: { moedas: number } };
    for (const lote of Object.values(progresso.lotes)) {
      if ((lote as Dados)['solo'] !== 100) throw new Error('lote sem solo');
    }
    return FORMATO_V1.abrir({ ...progresso, cabecalho: { ...resto, moedas: cofre.moedas } });
  },
};

function paraV2({ moedas, ...resto }: Dados, lotes: ProgressoBruto['lotes']) {
  return {
    cabecalho: { ...resto, cofre: { moedas } },
    lotes: Object.fromEntries(Object.entries(lotes).map(([chave, lote]) => [chave, { ...(lote as Dados), solo: 100 }])),
  };
}
