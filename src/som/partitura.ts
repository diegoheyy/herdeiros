import { OBRAS_DA_AGUA, type Evento, type IdObra } from '../contratos';
import type { NomeDoSom } from './receitas';

/** O que tocar por causa de uma ação. Separado do Web Audio para poder ser testado. */
export interface Nota {
  readonly som: NomeDoSom;
  /** Atraso em segundos, para o que aconteceu junto não virar um estalo só. */
  readonly depois: number;
  readonly passo?: number;
}

/** Sem colher por este tempo, a sequência volta ao tom do começo. */
const FIM_DA_SEQUENCIA_MS = 1200;
/** Menos que isto entre dois sons iguais é barulho, não ritmo. */
const INTERVALO_MS = 45;
/** Colhendo 2 x 2 saem quatro eventos de uma vez. Mais que isso não se ouve. */
const JUNTOS = 4;

const SOM_DO_EVENTO: Record<Exclude<Evento['tipo'], 'colheu' | 'caminhoneteVoltou' | 'faltouSalario'>, NomeDoSom> = {
  limpou: 'foice',
  preparou: 'enxada',
  plantou: 'semente',
  regou: 'agua',
  comprouLote: 'compra',
  comprouMelhoria: 'compra',
  caminhoneteSaiu: 'motor',
  comprouQuarto: 'compra',
  melhorouCasa: 'compra',
  comprouGalinha: 'compra',
  arrumouGalinheiro: 'martelo',
  alimentou: 'semente',
  recolheuOvos: 'colher',
  vizinhaAjudou: 'presente',
  abriuOsPedidos: 'presente',
  guardou: 'colher',
  pegou: 'colher',
  melhorouPaiol: 'compra',
  entregouPedido: 'compra',
  trocouPedido: 'semente',
  pedidoPago: 'presente',
  subiuDeNivel: 'presente',
  comprouLicenca: 'compra',
  recusou: 'recusa',
  contratou: 'presente',
  melhorouAjudante: 'compra',
  melhorouAlojamento: 'compra',
  ajudanteFez: 'semente',
  comprouLicencaDeBicho: 'compra',
  pos: 'martelo',
  vendeuLugar: 'compra',
  comprouBicho: 'compra',
  bichoComeu: 'semente',
  bichoDeu: 'presente',
  recolheuDosBichos: 'colher',
  adubou: 'semente',
  abriuEstrada: 'martelo',
  tirouEstrada: 'enxada',
  plantouArvore: 'semente',
  arrancouArvore: 'foice',
  colheuFruta: 'colher',
  comprouVeiculo: 'motor',
  melhorouLugar: 'compra',
  posFabrica: 'martelo',
  posObra: 'martelo',
  vendeuObra: 'compra',
  melhorouObra: 'compra',
  mudouRotacao: 'semente',
  metaPronta: 'presente',
  recebeuMeta: 'moeda',
  trocouMeta: 'semente',
  vendeuFabrica: 'compra',
  melhorouFabrica: 'compra',
  pediuNaFabrica: 'semente',
  fabricou: 'presente',
  mudouAMarca: 'compra',
  arrumouSetores: 'presente',
  repartiu: 'presente',
  arrancouPlantas: 'compra',
  mudouPredio: 'martelo',
  ganhouFama: 'moeda',
};

export function criarPartitura(): (eventos: readonly Evento[], agoraMs: number) => Nota[] {
  const ultimaVez = new Map<NomeDoSom, number>();
  let colhidos = 0;
  let ultimaColheita = -Infinity;

  return (eventos, agora) => {
    const notas: Nota[] = [];
    const jaNesta = new Set<NomeDoSom>();
    let juntos = 0;

    const pode = (som: NomeDoSom, intervalo: number): boolean => {
      if (jaNesta.has(som) || agora - (ultimaVez.get(som) ?? -Infinity) < intervalo) return false;
      jaNesta.add(som);
      ultimaVez.set(som, agora);
      return true;
    };

    for (const evento of eventos) {
      if (evento.tipo === 'colheu') {
        if (agora - ultimaColheita > FIM_DA_SEQUENCIA_MS) colhidos = 0;
        ultimaColheita = agora;
        if (juntos < JUNTOS) notas.push({ som: 'colher', depois: juntos * 0.05, passo: colhidos });
        juntos++;
        colhidos++;
      } else if (evento.tipo === 'caminhoneteVoltou') {
        const quantos = Object.values(evento.itens).reduce((soma, n) => soma + n, 0);
        notas.push({ som: 'moeda', depois: 0, passo: Math.min(6, 1 + Math.ceil(quantos / 3)) });
      } else if (evento.tipo !== 'faltouSalario') {
        const som = SOM_DO_EVENTO[evento.tipo];
        // A recusa se repete a cada quadrado do arrasto: uma por segundo basta.
        if (pode(som, som === 'recusa' ? 1000 : INTERVALO_MS)) notas.push({ som, depois: 0 });
        // A casa nova, além da compra, se ouve sendo erguida.
        if (evento.tipo === 'melhorouCasa' && pode('martelo', INTERVALO_MS)) notas.push({ som: 'martelo', depois: 0.3 });
        // A obra, escondida na fumaça: serra e martelo até ela baixar.
        if ((evento.tipo === 'melhorouCasa' || evento.tipo === 'arrumouGalinheiro') && pode('serra', INTERVALO_MS)) {
          notas.push({ som: 'serra', depois: 0.1 }, { som: 'martelo', depois: 1 }, { som: 'serra', depois: 1.3 });
        }
        // Um "pop" por ovo, no tempo em que cada um voa.
        // A obra de água ou de energia se ouve pegando, além do martelo.
        if (evento.tipo === 'posObra') {
          const dela = (OBRAS_DA_AGUA as readonly IdObra[]).includes(evento.obra) ? 'bomba' : 'estalo';
          if (pode(dela, INTERVALO_MS)) notas.push({ som: dela, depois: 0.25 });
        }
        if (evento.tipo === 'recebeuMeta' && pode('festa', INTERVALO_MS)) notas.push({ som: 'festa', depois: 0.25 });
        if (evento.tipo === 'recolheuOvos') for (let i = 1; i < Math.min(6, evento.quantidade); i++) notas.push({ som: 'colher', depois: i * 0.18, passo: i });
        // Tralha que vira sucata: uma moedinha por cima do corte.
        if (evento.tipo === 'limpou' && evento.moedas > 0 && pode('moeda', 150)) notas.push({ som: 'moeda', depois: 0.06, passo: 1 });
      }
    }
    return notas;
  };
}
