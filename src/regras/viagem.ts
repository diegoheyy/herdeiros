import { comoTempoDeJogo, type Estado, type Evento, type TempoDeJogo, type Viagem } from '../contratos';
import { FOLGA_DA_CARRETA } from '../dados';
import { ligacao } from './campo';
import { comFama } from './industria';
import { comExperiencia } from './niveis';

export function voltaEm({ saiuEm }: Viagem, dura: number): TempoDeJogo {
  return comoTempoDeJogo(saiuEm + dura);
}

/**
 * Se já é hora, a caminhonete chega e a moeda entra. A viagem some junto com o pagamento, no mesmo
 * passo: não há como receber duas vezes, nem mexendo no relógio, porque o tempo de jogo não volta.
 */
export const duracaoDaCarreta = (dura: number, nivel: number): number => Math.round((dura * FOLGA_DA_CARRETA) / (FOLGA_DA_CARRETA + nivel));

/** Há carreta parada, com estrada para andar. */
export const carretaLivre = ({ campo }: Estado): boolean => !!campo && campo.carreta !== null && !campo.viagemDaCarreta && ligacao(campo.estradas).passos.size > 0;

export function comCarretaDeVolta(estado: Estado, agora: TempoDeJogo, dura: number, eventos: Evento[]): Estado {
  const viagem = estado.campo?.viagemDaCarreta;
  if (!viagem || agora < voltaEm(viagem, duracaoDaCarreta(dura, estado.campo!.carreta!))) return estado;
  eventos.push({ tipo: 'caminhoneteVoltou', itens: viagem.itens, moedas: viagem.moedas, carreta: true });
  const chegou = { ...estado, moedas: estado.moedas + viagem.moedas, campo: { ...estado.campo!, viagemDaCarreta: null }, ...comAFama(estado, viagem, eventos) };
  if (!chegou.negocio || viagem.experiencia === undefined) return chegou;
  if (viagem.pedido) eventos.push({ tipo: 'pedidoPago', experiencia: viagem.experiencia });
  return { ...chegou, negocio: comExperiencia(chegou.negocio, viagem.experiencia, eventos) };
}

export function comCaminhoneteDeVolta(estado: Estado, agora: TempoDeJogo, dura: number, eventos: Evento[]): Estado {
  const { viagem } = estado;
  if (!viagem || agora < voltaEm(viagem, dura)) return estado;
  eventos.push({ tipo: 'caminhoneteVoltou', itens: viagem.itens, moedas: viagem.moedas });
  const chegou = { ...estado, moedas: estado.moedas + viagem.moedas, viagem: null, ...comAFama(estado, viagem, eventos) };
  if (!chegou.negocio || viagem.experiencia === undefined) return chegou;
  if (viagem.pedido) eventos.push({ tipo: 'pedidoPago', experiencia: viagem.experiencia });
  return { ...chegou, negocio: comExperiencia(chegou.negocio, viagem.experiencia, eventos) };
}

/** O que era de marca e chegou aos vizinhos vira fama. */
function comAFama({ industria }: Estado, { itens }: Viagem, eventos: Evento[]): Pick<Estado, 'industria'> {
  const nova = comFama(industria, itens, (quanto) => eventos.push({ tipo: 'ganhouFama', quanto }));
  return nova ? { industria: nova } : {};
}
