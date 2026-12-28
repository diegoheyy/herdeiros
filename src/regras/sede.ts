import {
  LADO_DO_LOTE,
  LADO_DO_PREDIO,
  LADO_DO_QUARTO,
  LOTE_DA_SEDE,
  PREDIOS,
  eEstrada,
  quadradoDoQuarto,
  type Acao,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdPredio,
  type MotivoDaRecusa,
  type Sede,
  type SituacaoDaSede,
} from '../contratos';
import { DADOS_DAS_CULTURAS, POTENCIA_DO_QUINTAL, PRECO_DO_QUINTAL, SUCATA } from '../dados';
import { chaveDoQuadrado, ocupadosPorObra, quartoDe } from './campo';
import { comSetores, quartoDoJogador } from './campo-acoes';
import { reservaCheia } from './gente';
import { eDoJogador } from './precos';
import { Rascunho } from './rascunho';

/** QUINTAL E PRÉDIOS DA CASA: ver `src/contratos/sede.ts`. */
export type AcaoDaSede = Extract<Acao, { tipo: 'aumentarQuintal' | 'tirarQuintal' | 'mudarPredio' }>;

const VAZIA: Sede = { quintal: [], predios: {} };
const casasDoQuarto = (quarto: ChaveQuarto) => Array.from({ length: LADO_DO_QUARTO ** 2 }, (_, i) => quadradoDoQuarto(quarto, i));
const casasDoPredio = ({ x, y }: EnderecoQuadrado) => Array.from({ length: LADO_DO_PREDIO ** 2 }, (_, i) => ({ x: x + (i % LADO_DO_PREDIO), y: y + Math.floor(i / LADO_DO_PREDIO) }));

const existe = (estado: Estado, predio: IdPredio): boolean =>
  predio === 'paiol' ? !!estado.negocio : predio === 'alojamento' ? !!estado.gente?.alojamento : !!estado.bichos && Object.keys(estado.bichos.lugares).length > 0;

/** `null` antes de os pedidos abrirem: até lá sobra lugar. */
export function situacaoDaSede(estado: Estado): SituacaoDaSede | null {
  if (!estado.negocio) return null;
  return {
    quintal: estado.sede?.quintal ?? [],
    predios: PREDIOS.filter((id) => existe(estado, id)).map((id) => ({ id, fora: !!estado.sede?.predios[id] })),
  };
}

/** O preço de juntar mais `quantos` de uma vez. */
export function precoDoQuintal(estado: Estado, quantos: number): number {
  const ja = estado.sede?.quintal.length ?? 0;
  let total = 0;
  for (let n = ja; n < ja + quantos; n++) total += Math.round((PRECO_DO_QUINTAL * (n + 1) ** POTENCIA_DO_QUINTAL) / 10) * 10;
  return total;
}

/** Encosta no lote da casa ou no quintal que já há (contando os `marcados`), é do jogador e não tem curral em cima. */
export function podeQuintal(estado: Estado, quarto: ChaveQuarto, marcados: readonly ChaveQuarto[] = []): boolean {
  const ja = estado.sede?.quintal ?? [];
  if (!estado.negocio || ja.includes(quarto) || !quartoDoJogador(estado, quarto)) return false;
  const { x, y } = quadradoDoQuarto(quarto, 0);
  const encosta = [[-1, 0], [LADO_DO_QUARTO, 0], [0, -1], [0, LADO_DO_QUARTO]].some(([dx, dy]) => {
    const q = { x: x + dx!, y: y + dy! };
    const naCasa = Math.floor(q.x / LADO_DO_LOTE) === LOTE_DA_SEDE.x && Math.floor(q.y / LADO_DO_LOTE) === LOTE_DA_SEDE.y;
    const chave = quartoDe(q);
    return naCasa || ja.includes(chave) || marcados.includes(chave);
  });
  const { bichos } = estado;
  return encosta && !Object.values(bichos?.lugares ?? {}).includes(quarto) && !bichos?.mais?.some((m) => m.quarto === quarto);
}

export function podePredio(estado: Estado, predio: IdPredio, canto: EnderecoQuadrado): boolean {
  if (!existe(estado, predio)) return false;
  const { [predio]: _, ...outros } = estado.sede?.predios ?? {};
  const fora = ocupadosPorObra({ ...estado, sede: { quintal: [], predios: outros } });
  return casasDoPredio(canto).every((q) => eDoJogador(estado, q) && !eEstrada(q) && !fora.has(chaveDoQuadrado(q)));
}

/** Tira o que há no chão: planta volta em semente, tralha vira sucata, mato some. */
function limparChao(estado: Estado, casas: readonly EnderecoQuadrado[]): { lotes: Estado['lotes']; moedas: number } {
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
  switch (acao.tipo) {
    case 'aumentarQuintal': {
      const novos: ChaveQuarto[] = [];
      for (const q of acao.quartos) if (!novos.includes(q) && podeQuintal(estado, q, novos)) novos.push(q);
      if (!novos.length) return recusar('lugarOcupado');
      const custo = precoDoQuintal(estado, novos.length);
      if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
      const { lotes, moedas } = limparChao(estado, novos.flatMap(casasDoQuarto));
      eventos.push({ tipo: 'aumentouQuintal', quartos: novos, custo });
      const maior: Estado = { ...estado, lotes, moedas: estado.moedas - custo + moedas, sede: { ...sede, quintal: [...sede.quintal, ...novos] } };
      // Quintal não é mais área de ninguém.
      const setores = estado.campo?.setores;
      return setores?.some((s) => s.quartos.some((q) => novos.includes(q))) ? comSetores(maior, setores.map((s) => ({ ...s, quartos: s.quartos.filter((q) => !novos.includes(q)) })), acao.em) : maior;
    }

    case 'tirarQuintal': {
      const fora = sede.quintal.filter((q) => acao.quartos.includes(q));
      if (!fora.length) return estado;
      const fica = { ...estado, sede: { ...sede, quintal: sede.quintal.filter((q) => !fora.includes(q)) } };
      const moedas = Math.floor(precoDoQuintal(fica, fora.length) / 2);
      eventos.push({ tipo: 'tirouQuintal', quartos: fora, moedas });
      return { ...fica, moedas: estado.moedas + moedas };
    }

    case 'mudarPredio': {
      const { predio, canto } = acao;
      const atual = sede.predios[predio];
      if (canto ? atual?.x === canto.x && atual.y === canto.y : !atual) return estado;
      const { [predio]: _, ...outros } = sede.predios;
      eventos.push({ tipo: 'mudouPredio', predio });
      if (!canto) return { ...estado, sede: { ...sede, predios: outros } };
      if (!podePredio(estado, predio, canto)) {
        eventos.pop();
        return recusar('lugarOcupado');
      }
      const { lotes, moedas } = limparChao(estado, casasDoPredio(canto));
      return { ...estado, lotes, moedas: estado.moedas + moedas, sede: { ...sede, predios: { ...outros, [predio]: { x: canto.x, y: canto.y } } } };
    }
  }
}
