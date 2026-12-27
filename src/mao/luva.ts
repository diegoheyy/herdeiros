import { Container, Sprite } from 'pixi.js';
import type { IdFerramenta, Ponto } from '../contratos';
import type { Figuras } from '../mundo/figuras';
import { vestir } from '../mundo/lote-no-mapa';

/**
 * A LUVA
 *
 * Tamanho fixo na tela, qualquer que seja o zoom. O apoio da figura é o dedo do jogador, e a luva está
 * desenhada acima dele, para não ser tapada. Com ferramenta, fica na tela o tempo todo, parada onde o
 * dedo a deixou. Com a mão livre, só aparece enquanto segura o mapa.
 */
const GOLPE_MS = 190;

/** Quanto a luva sai do lugar no golpe, por ferramenta. `v` vai de 0 a 1 e volta. */
const GOLPES: Record<IdFerramenta, (v: number, lado: number) => { x: number; y: number; giro: number }> = {
  livre: () => ({ x: 0, y: 0, giro: 0 }),
  pano: (v, lado) => ({ x: 12 * v * lado, y: 3 * v, giro: 0.08 * v * lado }),
  enxada: (v) => ({ x: 3 * v, y: -12 * v, giro: 0.32 * v }),
  semente: (v) => ({ x: 0, y: 7 * v, giro: -0.06 * v }),
  regador: (v) => ({ x: 0, y: -4 * v, giro: -0.16 * v }),
  cesto: (v) => ({ x: 0, y: 6 * v, giro: 0.05 * v }),
};

export class Luva {
  readonly corpo = new Container({ visible: false });
  #figura = new Sprite();
  #ferramenta: IdFerramenta = 'livre';
  #tamanho = 1;
  #golpe = -Infinity;
  #lado = 1;
  #estreou = false;

  constructor(
    private readonly figuras: Figuras,
    private readonly calmo: () => boolean,
    private readonly agora: () => number,
  ) {
    this.corpo.addChild(this.#figura);
    this.#vestir();
  }

  get lugar(): Ponto {
    return this.corpo.position;
  }

  get ativa(): boolean {
    return this.agora() - this.#golpe < GOLPE_MS;
  }

  segurar(ferramenta: IdFerramenta): void {
    this.#ferramenta = ferramenta;
    this.#golpe = -Infinity;
    this.#vestir();
    this.corpo.visible = ferramenta !== 'livre';
  }

  /** Menor no celular, para não cobrir a horta. Antes do primeiro toque, espera à direita. */
  ajustar(largura: number, altura: number): void {
    this.#tamanho = Math.min(largura, altura) < 600 ? 0.8 : 1;
    if (!this.#estreou) this.corpo.position.set(largura * 0.62, altura * 0.56);
    this.#vestir();
  }

  apontar(p: Ponto): void {
    this.#estreou = true;
    this.corpo.position.set(p.x, p.y);
    this.corpo.visible = true;
  }

  largar(): void {
    if (this.#ferramenta === 'livre') this.corpo.visible = false;
  }

  /** Um golpe curto a cada quadrado feito. Em sequência, um emenda no outro. */
  bater(): void {
    if (this.calmo() || this.ativa) return;
    this.#golpe = this.agora();
    this.#lado = -this.#lado;
  }

  avancar(): void {
    const k = Math.min(1, (this.agora() - this.#golpe) / GOLPE_MS);
    const { x, y, giro } = GOLPES[this.#ferramenta](Math.sin(Math.PI * k), this.#lado);
    this.#figura.position.set(x, y);
    this.#figura.rotation = giro;
  }

  #vestir(): void {
    vestir(this.#figura, this.figuras.peca(`mao/${this.#ferramenta}`), this.#tamanho);
    this.avancar();
  }
}
