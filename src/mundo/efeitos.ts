import { Container, Sprite } from 'pixi.js';
import type { Ponto } from '../contratos';
import type { Figuras, Peca } from './figuras';
import type { NomeDaMiudeza } from './miudezas';
import { CADENCIA } from '../mao/suavidade';
import { vestir } from './lote-no-mapa';

/**
 * O PRAZER DO GESTO
 *
 * Respostas curtas, de menos de meio segundo, no próprio quadrado. Nada aqui mexe a câmera nem muda o
 * jogo: se um efeito for pulado, nada se perde. Com `prefers-reduced-motion`, nada voa nem balança:
 * fica só um clarão no quadrado.
 *
 * Num arrasto rápido, ou com a mão grande, vários quadrados ficam prontos no mesmo instante. O jogo muda na
 * hora; a resposta de cada um começa um pouco depois da do anterior, e o olho vê uma onda, e não um bloco.
 */
const MAXIMO_NO_AR = 180;

interface Animacao {
  readonly inicio: number;
  readonly dura: number;
  /** `k` vai de 0 a 1. */
  readonly passo: (k: number) => void;
  readonly fim?: () => void;
  /** Só uma animação por coisa: a nova toma o lugar. */
  readonly dono?: object;
}

const macio = (k: number): number => 1 - (1 - k) ** 3;

export class Efeitos {
  /** Vai por cima das coisas, na mesma escala do mapa. */
  readonly camada = new Container();
  #animacoes: Animacao[] = [];
  #livres: Sprite[] = [];
  #noAr = 0;
  #vez = 0;
  /** Quando começa a resposta do quadrado de agora. */
  #comeco = 0;

  constructor(
    private readonly figuras: Figuras,
    private readonly calmo: () => boolean,
    private readonly agora: () => number,
  ) {}

  get ativos(): boolean {
    return this.#animacoes.length > 0;
  }

  avancar(): void {
    const t = this.agora();
    const vivas: Animacao[] = [];
    for (const a of this.#animacoes) {
      const k = Math.min(1, Math.max(0, (t - a.inicio) / a.dura));
      a.passo(k);
      if (k < 1) vivas.push(a);
      else a.fim?.();
    }
    this.#animacoes = vivas;
  }

  /** Chamar antes de responder a cada quadrado: dá a vez dele na fila. */
  proximoQuadrado(): void {
    const t = this.agora();
    this.#comeco = this.calmo() ? t : Math.min(t + CADENCIA.atrasoMaximo, Math.max(t, this.#comeco + CADENCIA.passo));
  }

  /**
   * Uma obra de compra. `passo` vai de 0 a 1 e termina no desenho que a fazenda pede: se limparem os efeitos
   * no meio (desfazer), é para lá que vai.
   */
  obra(dura: number, passo: (k: number) => void, fim?: () => void): void {
    this.#comeco = this.agora();
    this.#animar({ dura, passo, ...(fim && { fim }) });
  }

  /** O mapa mudou de âncora ou o lote saiu da tela: tudo que estava no ar some. */
  limpar(): void {
    for (const a of this.#animacoes) {
      a.passo(1);
      a.fim?.();
    }
    this.#animacoes = [];
  }

  /** A lâmina passou: um risco claro no ar, para o lado do corte. */
  cortou(em: Ponto, lado: 1 | -1): void {
    if (this.calmo()) return;
    this.#comeco = this.agora();
    const peca = this.figuras.miudeza('rastro');
    this.#soltarPeca(peca, (s, k) => {
      s.position.set(em.x + lado * (-26 + 60 * macio(k)), em.y - 16);
      s.scale.set(peca.escala * (0.75 + 0.35 * k), peca.escala * (1 - 0.5 * k));
      s.rotation = lado * (-0.2 + 0.35 * k);
      s.alpha = 0.75 * (1 - k) ** 1.4;
    }, 190);
  }

  /**
   * O capim cortado tomba para o lado do corte, com folha voando. A tralha que havia ali pula fora na direção de
   * `ate`, que é a caminhonete.
   */
  limpou(em: Ponto, mato: Peca | null, tralha: Peca | null, lado: 1 | -1, ate: Ponto): void {
    if (this.#clarao(em)) return;
    if (mato) {
      const tomba = lado * this.#entre(1.15, 1.45);
      const longe = this.#entre(16, 30);
      this.#soltarPeca(mato, (s, k) => {
        const cai = Math.min(1, k / 0.6) ** 1.8; // tomba cada vez mais depressa, e fica um instante no chão
        s.position.set(em.x + lado * longe * macio(k), em.y - 12 * Math.sin(Math.PI * Math.min(1, k / 0.6)));
        s.rotation = tomba * cai;
        s.alpha = k > 0.66 ? (1 - k) / 0.34 : 1;
      }, 420);
    }
    // O que foi cortado fica um pouco deitado no chão, e some.
    const deitado = mato && this.figuras.enfeite('cenario/capimCortado', { variacao: this.#entre(0, 0.999) });
    if (deitado) {
      this.#soltarPeca(deitado, (s, k) => {
        s.position.set(em.x + lado * 12, em.y);
        s.scale.x = lado * deitado.escala;
        s.alpha = Math.min(1, Math.max(0, (k - 0.2) / 0.12)) * (k > 0.62 ? (1 - k) / 0.38 : 1);
      }, 1100);
    }
    if (tralha) this.#pular(tralha, em, ate);
    this.#espalhar({ x: em.x + lado * 14, y: em.y - 18 }, ['folhinha', 'talo', 'folhinha', 'talo', 'folhinha'], 40, 52, 460, lado * 34);
  }

  /** Um salto alto, girando, na direção da caminhonete. Longe dela, some no caminho. */
  #pular(peca: Peca, em: Ponto, ate: Ponto): void {
    const distancia = Math.hypot(ate.x - em.x, ate.y - em.y) || 1;
    const parte = Math.min(1, 300 / distancia);
    const [dx, dy, gira] = [(ate.x - em.x) * parte, (ate.y - em.y) * parte, this.#entre(2.4, 4) * Math.sign(ate.x - em.x || 1)];
    this.#soltarPeca(peca, (s, k) => {
      s.position.set(em.x + dx * k, em.y + dy * k - 130 * 4 * k * (1 - k) * 0.8);
      s.rotation = gira * k;
      s.scale.set(peca.escala * (1 - 0.5 * k * k));
      s.alpha = k > 0.75 ? (1 - k) / 0.25 : 1;
    }, 620);
  }

  /** A colheita cai na caçamba: `ate` é ela. */
  carregou(ate: Ponto, frutas: readonly Peca[]): void {
    if (this.calmo()) return;
    frutas.forEach((peca, i) => {
      this.#comeco = this.agora() + i * 55;
      const de = this.#entre(-46, 46);
      this.#soltarPeca(peca, (s, k) => {
        s.position.set(ate.x + de * (1 - k * 0.7), ate.y - 150 * (1 - k * k));
        s.scale.set(peca.escala * 0.55);
        s.alpha = Math.min(1, k * 6) * (k > 0.9 ? (1 - k) / 0.1 : 1);
      }, 300);
    });
  }

  poeira(em: Ponto): void {
    if (this.calmo()) return;
    this.#comeco = this.agora();
    const [dx, cresce] = [this.#entre(-12, 12), this.#entre(0.9, 1.5)];
    const peca = this.figuras.miudeza('poeira');
    this.#soltarPeca(peca, (s, k) => {
      s.position.set(em.x + dx * k, em.y - 26 * macio(k));
      s.scale.set(peca.escala * (0.5 + cresce * macio(k)));
      s.alpha = 0.75 * (1 - k);
    }, 620);
  }

  /** Terra que vira: o canteiro sobe do chão e os torrões pulam. */
  preparou(em: Ponto, chao: Sprite | null): void {
    if (this.#clarao(em)) return;
    if (chao) this.#crescer(chao, 0.8, 0.55, 210);
    this.#espalhar(em, ['torrao', 'torrao', 'torrao', 'torrao'], 44, 44, 330);
  }

  plantou(em: Ponto, corpo: Sprite): void {
    if (this.#clarao(em)) return;
    this.#crescer(corpo, 0.4, 0.2, 260);
    for (let i = 0; i < 3; i++) {
      const x = em.x + (i - 1) * 20;
      this.#soltar('semente', (s, k) => s.position.set(x, em.y - 54 * (1 - k * k) - 6), 190 + i * 45);
    }
  }

  regou(em: Ponto, corpo: Sprite): void {
    if (this.#clarao(em)) return;
    for (let i = 0; i < 5; i++) {
      const [x, y] = [em.x + this.#entre(-38, 38), em.y + this.#entre(-14, 12)];
      this.#soltar('gota', (s, k) => {
        s.position.set(x, y - 70 * (1 - k * k));
        s.alpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      }, 210 + i * 35);
    }
    this.balancou(corpo, 0.16);
  }

  /** A mão que joga o milho (`comMilho`), e o que salta dali. Serve também de festa para uma obra. */
  racao(em: Ponto, comMilho = true): void {
    if (this.#clarao(em)) return;
    this.#comeco = this.agora();
    const mao = comMilho && this.figuras.enfeite('mao/racao');
    if (mao) {
      this.#soltarPeca(mao, (s, k) => {
        s.position.set(em.x, em.y - 12 - 10 * Math.sin(Math.PI * Math.min(1, k * 2)));
        s.alpha = k > 0.8 ? (1 - k) / 0.2 : 1;
      }, 700);
    }
    this.#espalhar(em, ['semente', 'brilho', 'semente', 'folhinha', 'semente'], 46, 44, 500);
  }

  /** O que foi colhido salta para o cesto, onde quer que a mão esteja na hora de cair. */
  colheu(em: Ponto, planta: Peca | null, cesto: () => Ponto): void {
    if (this.#clarao(em)) return;
    this.#espalhar(em, ['folhinha', 'torrao', 'folhinha'], 30, 30, 280);
    if (!planta) return;
    this.#soltarPeca(planta, (s, k) => {
      const fim = cesto();
      const ida = k * k * (3 - 2 * k);
      s.position.set(em.x + (fim.x - em.x) * ida, em.y + (fim.y - em.y) * ida - 90 * Math.sin(Math.PI * k));
      s.scale.set(planta.escala * (1 - 0.68 * ida));
      s.rotation = 0.5 * ida;
      s.alpha = k > 0.88 ? (1 - k) / 0.12 : 1;
    }, 400);
  }

  /** Desfeito: o que havia no quadrado volta ao lugar, sem alarde. */
  voltou(em: Ponto, corpo: Sprite, chao: Sprite | null): void {
    if (this.#clarao(em)) return;
    this.#crescer(corpo, 0.82, 0.6, 240);
    if (chao) this.#crescer(chao, 0.93, 0.93, 200);
    this.#soltar('brilho', (s, k) => {
      s.position.set(em.x, em.y);
      s.alpha = 0.45 * (1 - k) ** 2;
    }, 300);
  }

  /** Planta que balança quando a mão passa. O pé fica parado. */
  balancou(corpo: Sprite, forca = 0.12): void {
    if (this.calmo()) return;
    this.#animar({
      dono: corpo,
      inicio: this.agora(),
      dura: 460,
      passo: (k) => {
        if (!corpo.destroyed) corpo.skew.x = forca * Math.sin(k * Math.PI * 3) * (1 - k);
      },
    });
  }

  /** Com menos movimento pedido, é este o único efeito. Devolve se é o caso. */
  #clarao(em: Ponto): boolean {
    if (!this.calmo()) return false;
    this.#soltar('brilho', (s, k) => {
      s.position.set(em.x, em.y);
      s.alpha = 0.6 * (1 - k);
    }, 260);
    return true;
  }

  #crescer(alvo: Sprite, deX: number, deY: number, dura: number): void {
    const [x, y] = [alvo.scale.x, alvo.scale.y];
    this.#animar({
      dono: alvo,
      dura,
      passo: (k) => {
        if (alvo.destroyed) return;
        const salto = macio(k) + 0.14 * Math.sin(k * Math.PI);
        alvo.scale.set(k < 1 ? x * (deX + (1 - deX) * salto) : x, k < 1 ? y * (deY + (1 - deY) * salto) : y);
      },
    });
  }

  #espalhar(em: Ponto, nomes: readonly NomeDaMiudeza[], longe: number, alto: number, dura: number, vento = 0): void {
    nomes.forEach((nome, i) => {
      const lado = (i / (nomes.length - 1)) * 2 - 1;
      const [dx, sobe, gira] = [vento + lado * longe + this.#entre(-12, 12), alto * this.#entre(0.7, 1.4), this.#entre(-3, 3)];
      this.#soltar(nome, (s, k) => {
        s.position.set(em.x + dx * k, em.y - 8 - sobe * 4 * k * (1 - k) + 12 * k);
        s.rotation = gira * k;
        s.alpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      }, dura * this.#entre(0.85, 1.15));
    });
  }

  /** Farelo só aparece na vez do seu quadrado. */
  #soltar(nome: NomeDaMiudeza, passo: (s: Sprite, k: number) => void, dura: number): void {
    const inicio = this.#comeco;
    this.#soltarPeca(this.figuras.miudeza(nome), (s, k) => {
      s.visible = this.agora() >= inicio;
      passo(s, k);
    }, dura);
  }

  /** O que estava no quadrado (mato, tralha, planta) espera a vez parado no lugar. */
  #soltarPeca(peca: Peca, passo: (s: Sprite, k: number) => void, dura: number): void {
    if (this.#noAr >= MAXIMO_NO_AR) return; // num gesto enorme, os últimos ficam sem farelo
    this.#noAr++;
    const s = this.#livres.pop() ?? new Sprite();
    vestir(s, peca);
    s.rotation = 0;
    s.alpha = 1;
    s.visible = true;
    this.camada.addChild(s);
    this.#animar({
      dura,
      passo: (k) => passo(s, k),
      fim: () => {
        this.camada.removeChild(s);
        this.#livres.push(s);
        this.#noAr--;
      },
    });
  }

  #animar(a: Omit<Animacao, 'inicio'> & Partial<Pick<Animacao, 'inicio'>>): void {
    if (a.dono) {
      const antiga = this.#animacoes.findIndex((b) => b.dono === a.dono);
      if (antiga >= 0) this.#animacoes.splice(antiga, 1)[0]!.passo(1);
    }
    this.#animacoes.push({ inicio: this.#comeco, ...a });
    a.passo(0);
  }

  /** Variação de enfeite. Não é sorteio do jogo: só espalha os farelos. */
  #entre(a: number, b: number): number {
    this.#vez = (this.#vez * 16807 + 11) % 2147483647;
    return a + (b - a) * (this.#vez / 2147483647);
  }
}
