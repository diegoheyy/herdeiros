import type { Ponto } from '../contratos';

/**
 * O que os dedos querem dizer, sem saber de mapa nem de desenho.
 *
 * - Mão livre: um dedo move o mapa; toque curto é toque.
 * - Com ferramenta: um dedo trabalha e dois movem o mapa.
 * - Quem vai pôr dois dedos põe um antes do outro. Por isso o primeiro espera um instante antes de
 *   trabalhar: se o segundo chegar nesse tempo, nada foi feito. A espera acaba logo que o dedo anda.
 * - Depois que o segundo dedo chega, só se volta a trabalhar levantando todos.
 */
export const FOLGA_DO_TOQUE = 8;
export const ESPERA_DO_SEGUNDO_DEDO_MS = 90;

export interface OuvinteDoGesto {
  /** O dedo encostou ou andou. A luva vai para lá, mesmo antes de trabalhar. */
  aoApontar(ponto: Ponto): void;
  aoComecarTrabalho(ponto: Ponto): void;
  aoTrabalhar(ponto: Ponto): void;
  /** Acabou, ou foi cancelado pelo segundo dedo. O que já foi feito fica. */
  aoPararTrabalho(): void;
  /** O chão que estava em `de` passa para `para`, crescendo `fator` vezes. */
  aoMoverMapa(de: Ponto, para: Ponto, fator: number): void;
  aoTocar(ponto: Ponto): void;
  /** Não há mais nenhum dedo na tela. */
  aoLargar(): void;
}

export interface Encosto {
  /** `false` para o mouse, que não tem segundo dedo. */
  readonly espera: boolean;
  /** Botão do meio ou da direita: move o mapa com qualquer ferramenta. */
  readonly soMapa: boolean;
}

type Modo = 'nada' | 'esperando' | 'trabalho' | 'mapa';

export class Gesto {
  #dedos = new Map<number, Ponto>();
  #modo: Modo = 'nada';
  #inicio: Ponto | null = null;
  #relogio: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly ouvinte: OuvinteDoGesto,
    private readonly comFerramenta: () => boolean,
  ) {}

  get dedos(): number {
    return this.#dedos.size;
  }

  get modo(): Modo {
    return this.#modo;
  }

  encostar(id: number, ponto: Ponto, { espera, soMapa }: Encosto): void {
    if (this.#dedos.has(id) || this.#dedos.size >= 2) return; // o terceiro dedo não conta
    this.#dedos.set(id, ponto);

    if (this.#dedos.size === 2) {
      this.#parar();
      this.#modo = 'mapa';
      return;
    }
    this.#inicio = ponto;
    this.#modo = soMapa ? 'mapa' : 'esperando';
    this.ouvinte.aoApontar(ponto);
    if (this.#modo === 'esperando' && this.comFerramenta()) {
      if (espera) this.#relogio = setTimeout(() => this.#trabalhar(), ESPERA_DO_SEGUNDO_DEDO_MS);
      else this.#trabalhar();
    }
  }

  mover(id: number, ponto: Ponto): void {
    const antes = this.#dedos.get(id);
    if (!antes) return;

    if (this.#modo === 'esperando') {
      // Dentro da folga nada anda; ao passar dela, anda tudo de uma vez e alcança o dedo.
      if (this.#inicio && distancia(this.#inicio, ponto) < FOLGA_DO_TOQUE) {
        this.ouvinte.aoApontar(ponto);
        return;
      }
      if (this.comFerramenta()) this.#trabalhar();
      else this.#modo = 'mapa';
    }
    this.#dedos.set(id, ponto);

    if (this.#modo === 'trabalho') {
      this.ouvinte.aoApontar(ponto);
      this.ouvinte.aoTrabalhar(ponto);
      return;
    }
    const outro = [...this.#dedos].find(([i]) => i !== id)?.[1];
    if (outro) {
      const fator = distancia(ponto, outro) / Math.max(1, distancia(antes, outro));
      this.ouvinte.aoMoverMapa(meio(antes, outro), meio(ponto, outro), fator);
    } else {
      this.ouvinte.aoApontar(ponto);
      this.ouvinte.aoMoverMapa(antes, ponto, 1);
    }
  }

  /** `cancelado`: o sistema tomou o dedo (ligação, gesto do aparelho). Não vale como toque. */
  soltar(id: number, ponto: Ponto, cancelado = false): void {
    if (!this.#dedos.delete(id)) return;
    const eraToque = this.#modo === 'esperando' && !cancelado;
    if (eraToque && this.comFerramenta()) this.#trabalhar();
    else if (eraToque) this.ouvinte.aoTocar(ponto);

    if (this.#dedos.size > 0) return; // ainda há um dedo: segue movendo o mapa
    this.#parar();
    this.#modo = 'nada';
    this.ouvinte.aoLargar();
  }

  /** Trocar de ferramenta no meio do gesto: o dedo que está na tela não faz mais nada. */
  interromper(): void {
    this.#parar();
    if (this.#dedos.size > 0) this.#modo = 'mapa';
  }

  #trabalhar(): void {
    clearTimeout(this.#relogio);
    if (this.#modo !== 'esperando' || !this.#inicio) return;
    this.#modo = 'trabalho';
    this.ouvinte.aoComecarTrabalho(this.#inicio);
  }

  #parar(): void {
    clearTimeout(this.#relogio);
    if (this.#modo === 'trabalho') this.ouvinte.aoPararTrabalho();
    this.#inicio = null;
  }
}

function distancia(a: Ponto, b: Ponto): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function meio(a: Ponto, b: Ponto): Ponto {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
