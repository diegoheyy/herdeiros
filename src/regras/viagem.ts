import { comoTempoDeJogo, type Estado, type Evento, type TempoDeJogo, type Viagem } from '../contratos';

export function voltaEm({ saiuEm }: Viagem, dura: number): TempoDeJogo {
  return comoTempoDeJogo(saiuEm + dura);
}

/**
 * Se já é hora, a caminhonete chega e a moeda entra. A viagem some junto com o pagamento, no mesmo
 * passo: não há como receber duas vezes, nem mexendo no relógio, porque o tempo de jogo não volta.
 */
export function comCaminhoneteDeVolta(estado: Estado, agora: TempoDeJogo, dura: number, eventos: Evento[]): Estado {
  const { viagem } = estado;
  if (!viagem || agora < voltaEm(viagem, dura)) return estado;
  eventos.push({ tipo: 'caminhoneteVoltou', itens: viagem.itens, moedas: viagem.moedas });
  return { ...estado, moedas: estado.moedas + viagem.moedas, viagem: null };
}
