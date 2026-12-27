import { comoTempoDeJogo, type Estado, type Evento, type TempoDeJogo, type Viagem } from '../contratos';
import { comExperiencia } from './niveis';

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
  const chegou = { ...estado, moedas: estado.moedas + viagem.moedas, viagem: null };
  if (!chegou.negocio || viagem.experiencia === undefined) return chegou;
  if (viagem.pedido) eventos.push({ tipo: 'pedidoPago', experiencia: viagem.experiencia });
  return { ...chegou, negocio: comExperiencia(chegou.negocio, viagem.experiencia, eventos) };
}
