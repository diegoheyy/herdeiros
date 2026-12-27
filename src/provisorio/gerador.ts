import {
  LOTE_DA_SEDE,
  QUADRADOS_NO_LOTE,
  TRALHAS,
  mesmoLugar,
  quadradoDoIndice,
  sortear,
  type GeradorDeLote,
  type Quadrado,
} from '../contratos';

/** PROVISÓRIO, até `src/mundo/gerador.ts`. Tudo mato, com tralha em um a cada cinco quadrados. */
const TEM_TRALHA = 1;
const QUAL_TRALHA = 2;

const LIMPO: Quadrado = { chao: 'limpo', tralha: null, planta: null };
const MATO: Quadrado = { chao: 'mato', tralha: null, planta: null };
const MATO_COM_TRALHA: readonly Quadrado[] = TRALHAS.map((tipo) => ({ ...MATO, tralha: { tipo } }));

export const gerarLoteProvisorio: GeradorDeLote = (semente, endereco) => ({
  x: endereco.x,
  y: endereco.y,
  dono: false,
  quadrados: Array.from({ length: QUADRADOS_NO_LOTE }, (_, indice) => {
    if (mesmoLugar(endereco, LOTE_DA_SEDE)) return LIMPO;
    const { x, y } = quadradoDoIndice(endereco, indice);
    if (sortear(semente, TEM_TRALHA, x, y) >= 0.2) return MATO;
    return MATO_COM_TRALHA[Math.floor(sortear(semente, QUAL_TRALHA, x, y) * TRALHAS.length)] ?? MATO;
  }),
});
