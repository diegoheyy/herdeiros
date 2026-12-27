import type { Ponto } from '../contratos';
import { DESLIZE } from './suavidade';

/**
 * Contas de movimento por TEMPO. Dão o mesmo lugar com 30, 60 ou 120 quadros por segundo, porque cada
 * passo é a solução exata para o tempo que passou, e não um tanto fixo por quadro.
 */

/** Que parte do caminho falta depois de `ms`, para quem chega em `demora`. */
export const falta = (ms: number, demora: number): number => Math.exp(-Math.max(0, ms) / demora);

/**
 * Quem persegue um alvo que foi de `alvoAntes` até `alvo` durante `ms`, sem dar tranco. Devolve o lugar novo.
 */
export function perseguir(lugar: number, alvoAntes: number, alvo: number, ms: number, demora: number): number {
  if (ms <= 0) return lugar;
  const atraso = ((alvo - alvoAntes) / ms) * demora;
  return alvo - atraso + (lugar - alvoAntes + atraso) * falta(ms, demora);
}

/**
 * O DESLIZE DO MAPA
 *
 * Continuação do gesto do jogador: só existe se o dedo soltou o mapa em movimento, é curto e para sozinho.
 */
export class Deslize {
  /** Cada passo vale de `desde` até `quando`. Num aparelho lento, o arrasto inteiro pode ser um passo só. */
  #passos: { desde: number; quando: number; x: number; y: number; zoom: number }[] = [];
  #vx = 0;
  #vy = 0;
  #ultimo = 0;
  /** Hora do último sinal do dedo: encostou ou andou. */
  #sinal = -Infinity;

  get ativo(): boolean {
    return this.#vx !== 0 || this.#vy !== 0;
  }

  /** Um dedo encostou: é daqui que se conta o tempo do primeiro passo. */
  encostar(quando: number): void {
    this.parar();
    this.#sinal = quando;
  }

  /** O dedo levou o mapa de `de` para `para`, crescendo `fator` vezes. */
  anotar(de: Ponto, para: Ponto, fator: number, quando: number): void {
    this.#passos.push({ desde: this.#sinal, quando, x: para.x - de.x, y: para.y - de.y, zoom: Math.log(fator) });
    this.#sinal = quando;
    while (this.#passos[0] && quando - this.#passos[0].quando > DESLIZE.janela) this.#passos.shift();
  }

  /** O dedo soltou o mapa. Se vinha andando, o mapa continua. */
  soltar(quando: number): void {
    const passos = this.#passos.filter((p) => quando - p.quando <= DESLIZE.janela);
    this.parar();
    const [primeiro, ultimo] = [passos[0], passos.at(-1)];
    if (!primeiro || !ultimo || quando - ultimo.quando > DESLIZE.descanso) return;
    // Dedo que parou no meio e depois jogou: o passo que atravessa a parada fica de fora, senão a média sairia lenta.
    const parouAntes = passos.length > 1 && primeiro.quando - primeiro.desde > DESLIZE.janela;
    const contam = parouAntes ? passos.slice(1) : passos;
    const tempo = ultimo.quando - contam[0]!.desde;
    if (tempo <= 0) return;
    // Numa pinça um dedo sai antes do outro, e o que ficou jogaria o mapa para o lado.
    if (Math.abs(passos.reduce((s, p) => s + p.zoom, 0)) > DESLIZE.semZoom) return;
    const soma = contam.reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), { x: 0, y: 0 });
    const velocidade = Math.hypot(soma.x, soma.y) / tempo;
    if (velocidade < DESLIZE.minima) return;
    const freio = Math.min(1, DESLIZE.maxima / velocidade) / tempo;
    this.#vx = soma.x * freio;
    this.#vy = soma.y * freio;
    this.#ultimo = quando;
  }

  parar(): void {
    this.#passos = [];
    this.#vx = this.#vy = 0;
  }

  /** Quanto o mapa anda até `quando`, em px. */
  avancar(quando: number): Ponto {
    const resta = falta(quando - this.#ultimo, DESLIZE.dura);
    const andou = { x: this.#vx * DESLIZE.dura * (1 - resta), y: this.#vy * DESLIZE.dura * (1 - resta) };
    this.#ultimo = Math.max(this.#ultimo, quando);
    this.#vx *= resta;
    this.#vy *= resta;
    if (Math.hypot(this.#vx, this.#vy) < DESLIZE.parada) this.parar();
    return andou;
  }
}

/**
 * O RITMO DO GOLPE
 *
 * `bater` a cada quadrado feito. Um só dá um golpe inteiro; em sequência, um emenda no outro sem parar no meio,
 * mais depressa ou mais devagar conforme os quadrados chegam.
 */
export class Ritmo {
  #inicio = -Infinity;
  #dura = 1;
  #pedidos = 0;
  #ultimoPedido = -Infinity;
  #intervalo = Infinity;
  #vez = 0;

  constructor(private readonly tempos: { readonly dura: number; readonly rapido: number; readonly varia: number }) {}

  get ativo(): boolean {
    return this.#inicio > -Infinity;
  }

  /** O lado do golpe em curso, ou do que começar agora. */
  get ladoDoProximo(): 1 | -1 {
    return (this.ativo ? this.#vez : this.#vez + 1) % 2 ? 1 : -1;
  }

  bater(agora: number): void {
    const passou = agora - this.#ultimoPedido;
    this.#ultimoPedido = agora;
    // Média com o passado recente: um quadrado mais demorado não quebra o ritmo.
    this.#intervalo = passou > this.tempos.dura * 2 || this.#intervalo === Infinity ? passou : this.#intervalo * 0.6 + passou * 0.4;
    if (this.ativo) this.#pedidos = 1;
    else this.#comecar(agora);
  }

  parar(): void {
    this.#inicio = -Infinity;
    this.#pedidos = 0;
  }

  /** `altura` de 0 a cerca de 1 e de volta a 0; `lado` alterna entre -1 e 1. Parado, a altura é 0. */
  em(agora: number): { altura: number; lado: 1 | -1 } {
    while (this.ativo && agora >= this.#inicio + this.#dura) {
      const fim = this.#inicio + this.#dura;
      if (this.#pedidos === 0) this.parar();
      else {
        this.#pedidos = 0;
        this.#comecar(fim);
      }
    }
    const lado = this.#vez % 2 ? 1 : -1;
    if (!this.ativo) return { altura: 0, lado };
    // Sobe depressa, volta devagar, e nas duas pontas está parado: por isso emenda sem tranco.
    const k = Math.max(0, (agora - this.#inicio) / this.#dura) ** 0.7;
    return { altura: this.#forca * ((1 - Math.cos(2 * Math.PI * k)) / 2), lado };
  }

  /** Cada golpe um pouco diferente do anterior, sempre na mesma ordem. */
  get #forca(): number {
    return 1 + this.tempos.varia * Math.sin(this.#vez * 2.4);
  }

  #comecar(quando: number): void {
    this.#vez++;
    this.#inicio = quando;
    this.#dura = Math.min(this.tempos.dura, Math.max(this.tempos.rapido, this.#intervalo));
  }
}
