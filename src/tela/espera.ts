import { el } from './elementos';

/** Enquanto a fazenda põe em dia o que fez com o jogo fechado. Cobre o mapa: um toque no meio obrigaria a conta a terminar de uma vez. */
export function criarEspera(raiz: HTMLElement) {
  const barra = el('span', {});
  const cartao = el('div', { class: 'espera', id: 'espera', role: 'status' }, el('div', { class: 'papel' }, el('p', {}, 'Vendo o que a fazenda fez…'), el('div', { class: 'barra-da-volta' }, barra)));
  cartao.hidden = true;
  raiz.append(cartao);
  return (parte: number | null): void => {
    cartao.hidden = parte === null;
    barra.style.width = `${Math.round((parte ?? 0) * 100)}%`;
  };
}
