import {
  LADO_DO_PREDIO,
  PREDIOS,
  eEstrada,
  type Acao,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdPredio,
  type MotivoDaRecusa,
  type Sede,
  type SituacaoDaSede,
} from '../contratos';
import { DADOS_DAS_CULTURAS, SUCATA } from '../dados';
import { chaveDoQuadrado, ocupadosPorObra } from './campo';
import { eDoJogador } from './precos';
import { Rascunho } from './rascunho';

/** QUINTAL E PRÉDIOS DA CASA: ver `src/contratos/sede.ts`. */
export type AcaoDaSede = Extract<Acao, { tipo: 'mudarPredio' }>;

const VAZIA: Sede = { quintal: [], predios: {} };
const casasDoPredio = ({ x, y }: EnderecoQuadrado) => Array.from({ length: LADO_DO_PREDIO ** 2 }, (_, i) => ({ x: x + (i % LADO_DO_PREDIO), y: y + Math.floor(i / LADO_DO_PREDIO) }));

const existe = (estado: Estado, predio: IdPredio): boolean =>
  predio === 'paiol' ? !!estado.negocio : predio === 'alojamento' ? !!estado.gente?.alojamento : !!estado.bichos && Object.keys(estado.bichos.lugares).length > 0;

/** `null` antes de os pedidos abrirem: até lá sobra lugar. */
export function situacaoDaSede(estado: Estado): SituacaoDaSede | null {
  if (!estado.negocio) return null;
  return {
    predios: PREDIOS.filter((id) => existe(estado, id)).map((id) => ({ id, fora: !!estado.sede?.predios[id] })),
  };
}

export function podePredio(estado: Estado, predio: IdPredio, canto: EnderecoQuadrado): boolean {
  if (!existe(estado, predio)) return false;
  const { [predio]: _, ...outros } = estado.sede?.predios ?? {};
  const fora = ocupadosPorObra({ ...estado, sede: { quintal: [], predios: outros } });
  return casasDoPredio(canto).every((q) => eDoJogador(estado, q) && !eEstrada(q) && !fora.has(chaveDoQuadrado(q)));
}

/** Tira o que há no chão: planta volta em semente, tralha vira sucata, mato some. */
export function limparChao(estado: Estado, casas: readonly EnderecoQuadrado[]): { lotes: Estado['lotes']; moedas: number } {
  const rascunho = new Rascunho(estado);
  let moedas = 0;
  for (const q of casas) {
    const quadrado = rascunho.ler(q);
    if (!quadrado) continue;
    if (quadrado.planta) moedas += DADOS_DAS_CULTURAS[quadrado.planta.cultura].semente;
    if (quadrado.tralha) moedas += SUCATA[quadrado.tralha.tipo];
    rascunho.gravar(q, { chao: 'limpo', tralha: null, planta: null });
  }
  return { lotes: rascunho.pronto().lotes, moedas };
}

export function executarSede(estado: Estado, acao: AcaoDaSede, eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  if (!estado.negocio) return recusar('pedidoIndisponivel');
  const sede = estado.sede ?? VAZIA;
  const { predio, canto } = acao;
  const atual = sede.predios[predio];
  if (canto ? atual?.x === canto.x && atual.y === canto.y : !atual) return estado;
  const { [predio]: _, ...outros } = sede.predios;
  if (canto && !podePredio(estado, predio, canto)) return recusar('lugarOcupado');
  eventos.push({ tipo: 'mudouPredio', predio });
  if (!canto) return { ...estado, sede: { ...sede, predios: outros } };
  const { lotes, moedas } = limparChao(estado, casasDoPredio(canto));
  return { ...estado, lotes, moedas: estado.moedas + moedas, sede: { ...sede, predios: { ...outros, [predio]: { x: canto.x, y: canto.y } } } };
}
