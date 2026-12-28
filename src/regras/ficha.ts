import { comoTempoDeJogo, type Cotacao, type Estado, type FichaDaCultura, type IdCultura, type IdProduto, type Planta, type TempoDeJogo } from '../contratos';
import { DADOS_DAS_CULTURAS } from '../dados';
import { fatorDaFama } from './industria';
import { precoComum, precoDeHoje } from './mercado';

/** Menos de 3% para um lado ou para o outro não vale seta. */
const FOLGA = 0.03;

export function cotacao(estado: Estado, produto: IdProduto, agora: TempoDeJogo): Cotacao {
  const hoje = precoDeHoje(estado, produto, agora).preco;
  const media = Math.round(precoComum(produto) * fatorDaFama(estado.industria, produto));
  return { hoje, media, tendencia: hoje > media * (1 + FOLGA) ? 'sobe' : hoje < media * (1 - FOLGA) ? 'desce' : '' };
}

/** `prontaEm` é a mesma conta que o canteiro usa: a ficha não tem tempo próprio. */
export function fichaDaCultura(estado: Estado, cultura: IdCultura, agora: TempoDeJogo, prontaEm: (planta: Planta) => TempoDeJogo): FichaDaCultura {
  const zero = comoTempoDeJogo(0);
  const preco = cotacao(estado, cultura, agora);
  const custo = DADOS_DAS_CULTURAS[cultura].semente;
  return {
    ...preco,
    custo,
    tempo: prontaEm({ cultura, plantadaEm: zero, regadaEm: null }),
    tempoRegada: prontaEm({ cultura, plantadaEm: zero, regadaEm: zero }),
    lucro: preco.hoje - custo,
  };
}
