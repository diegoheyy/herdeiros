import { Container, type Sprite } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  direcaoDoPasso,
  loteDoQuadrado,
  paradoSemMoeda,
  quadradoDoQuarto,
  type Ajudante,
  type EnderecoLote,
  type Estado,
  type NomeDaFigura,
  type NomeDaSequencia,
  type Ponto,
  type TempoDeJogo,
} from '../contratos';
import { SALARIO, SEGUNDOS_DA_TAREFA, SEGUNDOS_DE_CHEGADA } from '../dados';
import { montarAreas } from './areas';
import type { Figuras } from './figuras';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { encher } from './relogios';
import { GALINHEIRO, PORTEIRA } from './sede';
import { VAGA } from './viagem';

/**
 * A GENTE NO MAPA
 *
 * O que cada um faz e quando termina vem do estado; aqui é só o desenho: onde está agora, andando até a
 * tarefa e trabalhando nela. Quem está fora da tela não ganha desenho. As posições são em quadrados do mundo.
 */
export const GENTE_MS = 66;
/** Parados a menos disto, em quadrados, dividem um balão. */
const JUNTOS = 4;
/** O passo mais lento, em quadrados por segundo. Longe, anda mais depressa para chegar a tempo. */
const PASSO = 2.6;
const ROUPAS = ['movel/ajudante1', 'movel/ajudante2', 'movel/ajudante3'] as const satisfies readonly NomeDaFigura[];

const naSede = (p: Ponto): Ponto => ({ x: LOTE_DA_SEDE.x * LADO_DO_LOTE + p.x, y: LOTE_DA_SEDE.y * LADO_DO_LOTE + p.y });
/** Onde espera quem acabou de chegar: na frente da casa, em fila. */
const espera = (i: number): Ponto => naSede({ x: 4.7 + (i % 6) * 0.95, y: 7.9 - (Math.floor(i / 6) % 3) * 0.55 });

export interface CenaDaGente {
  /** Relógio do desenho, em ms. */
  readonly t: number;
  readonly tempo: TempoDeJogo;
  /** O ajudante cuja área está sendo pintada. */
  readonly pintando: number | null;
  /** De quem se quer ver a área: o do painel aberto e o que está debaixo do ponteiro. */
  readonly vendo: readonly (number | null)[];
  readonly zoom: number;
  nome(i: number): string;
  lote(endereco: EnderecoLote): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
  aVista(p: Ponto): boolean;
  /** Muda quando as camadas trocam de referência. */
  readonly ancora: string;
}

interface Boneco {
  x: number;
  y: number;
  visto: number;
  desenho: { corpo: Sprite; sombra: Sprite } | null;
  anel?: Sprite;
}

interface Meta {
  readonly para: Ponto;
  /** O que faz quando chega lá. */
  readonly fazendo: NomeDaSequencia;
  readonly olha: Ponto;
}

/** Aonde vai e o que faz. `null`: fica onde está. */
function meta(a: Ajudante, i: number, tempo: number): Meta {
  const olha = { x: 0, y: 1 };
  const chegada = (tempo - a.contratadoEm) / (SEGUNDOS_DE_CHEGADA * 1000);
  if (chegada < 1) {
    // Vem pela estrada, entra pela porteira e para na frente da casa.
    const k = Math.max(0, chegada);
    const pontos = [naSede({ x: PORTEIRA.x + 9, y: 9.6 }), naSede({ x: PORTEIRA.x - 0.5, y: 9.6 }), espera(i)];
    const [de, ate, u] = k < 0.7 ? [pontos[0]!, pontos[1]!, k / 0.7] : [pontos[1]!, pontos[2]!, (k - 0.7) / 0.3];
    return { para: { x: de.x + (ate.x - de.x) * u, y: de.y + (ate.y - de.y) * u }, fazendo: 'andando', olha: { x: ate.x - de.x, y: ate.y - de.y } };
  }
  if (a.funcao === null) return { para: espera(i), fazendo: 'parada', olha };
  const { tarefa } = a;
  if (!tarefa) {
    const chave = a.area[0];
    const onde = chave ? quadradoDoQuarto(chave, 0) : null;
    return { para: onde ? { x: onde.x + 0.6 + (i % 5) * 0.8, y: onde.y + 0.6 } : espera(i), fazendo: 'descansando', olha };
  }
  if (tarefa.onde === 'galinheiro') return { para: naSede({ x: GALINHEIRO.x - 0.6, y: GALINHEIRO.y + 2.4 }), fazendo: 'galinhas', olha: { x: 0, y: -1 } };
  if (tarefa.onde === 'porteira') return { para: naSede({ x: VAGA.x - 1.2, y: VAGA.y - 0.7 }), fazendo: 'vender', olha: { x: 1, y: 0 } };
  const parte = Math.min(0.999, Math.max(0, 1 - (a.terminaEm - tempo) / (SEGUNDOS_DA_TAREFA * 1000)));
  const casa = tarefa.casas[Math.floor(parte * tarefa.casas.length)] ?? 0;
  const q = quadradoDoQuarto(tarefa.onde, casa);
  return { para: { x: q.x + 0.82, y: q.y + 0.82 }, fazendo: a.funcao, olha: { x: -1, y: 0 } };
}

export function montarGente(figuras: Figuras, calmo: () => boolean) {
  const areas = montarAreas();
  const bonecos: Boneco[] = [];
  const relogios = new Container();
  /** "Sem salário": um por grupo de parados. */
  const baloes = new Container();

  function chamarAtencao(estado: Estado, cena: CenaDaGente): boolean {
    const onde: Ponto[] = [];
    const tamanho = Math.min(2.2, Math.max(1, 0.55 / cena.zoom));
    (estado.gente?.ajudantes ?? []).forEach((a, i) => {
      const b = bonecos[i];
      if (b && paradoSemMoeda(a, estado.moedas, SALARIO) && !onde.some((p) => Math.hypot(p.x - b.x, p.y - b.y) < JUNTOS * tamanho)) onde.push({ x: b.x, y: b.y });
    });
    let mudou = false;
    for (const sobra of baloes.children.slice(onde.length)) {
      sobra.destroy();
      mudou = true;
    }
    const peca = figuras.miudeza('semSalario');
    onde.forEach((p, i) => {
      const balao = (baloes.children[i] as Sprite | undefined) ?? baloes.addChild(sprite(peca, { x: 0, y: 0 }));
      const em = cena.naCamada(p);
      const escala = peca.escala * tamanho;
      if (balao.x === em.x && balao.y === em.y - 112 && balao.scale.x === escala) return;
      balao.position.set(em.x, em.y - 112);
      balao.scale.set(escala);
      mudou = true;
    });
    return mudou;
  }

  function guardar(boneco: Boneco): void {
    if (!boneco.desenho) return;
    const { corpo, sombra } = boneco.desenho;
    if (!corpo.destroyed) corpo.destroy();
    if (!sombra.destroyed) sombra.destroy();
    boneco.desenho = null;
  }

  return {
    areas: areas.chao,
    beiras: areas.beiras,
    baloes,
    relogios,
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDaGente): boolean {
      const lista = estado.gente?.ajudantes ?? [];
      let mudou = areas.mostrar(lista, cena.t, { ...cena, calmo: calmo() });
      // Desfeita a contratação, o desenho sai junto.
      for (const sobra of bonecos.splice(lista.length)) {
        guardar(sobra);
        sobra.anel?.destroy();
        mudou = true;
      }
      lista.forEach((a, i) => {
        const { para, fazendo, olha } = meta(a, i, cena.tempo);
        const chegando = fazendo === 'andando';
        const boneco = (bonecos[i] ??= { x: para.x, y: para.y, visto: cena.t, desenho: null });
        const passou = Math.min(0.25, (cena.t - boneco.visto) / 1000);
        boneco.visto = cena.t;
        const [dx, dy] = [para.x - boneco.x, para.y - boneco.y];
        const falta = Math.hypot(dx, dy);
        const passo = Math.max(PASSO, falta / 1.5) * passou;
        let sequencia = fazendo;
        let anda = olha;
        if (chegando || falta <= passo || calmo()) [boneco.x, boneco.y] = [para.x, para.y];
        else {
          boneco.x += (dx / falta) * passo;
          boneco.y += (dy / falta) * passo;
          [sequencia, anda] = ['andando', { x: dx, y: dy }];
        }
        const anel = (boneco.anel ??= relogios.addChild(sprite(figuras.miudeza('vazio'), { x: 0, y: 0 })));
        const em = cena.naCamada(boneco);
        anel.position.set(em.x, em.y - 112);
        if (encher(figuras, anel, a.tarefa && cena.aVista(boneco) ? 1 - (a.terminaEm - cena.tempo) / (SEGUNDOS_DA_TAREFA * 1000) : null)) mudou = true;
        const item = cena.aVista(boneco) ? cena.lote(loteDoQuadrado({ x: Math.floor(boneco.x), y: Math.floor(boneco.y) })) : null;
        const peca = item && figuras.enfeite(ROUPAS[i % ROUPAS.length]!, { ms: cena.t + i * 137, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
        if (!item || !peca) {
          if (boneco.desenho) mudou = true;
          return guardar(boneco);
        }
        if (!boneco.desenho || boneco.desenho.corpo.destroyed) {
          boneco.desenho = { corpo: sprite(peca, { x: 0, y: 0 }), sombra: sprite(figuras.miudeza('vazio'), { x: 0, y: 0 }) };
        }
        const { corpo, sombra } = boneco.desenho;
        // Só pede desenho novo quando o quadro ou o lugar muda: parado, o mapa descansa.
        const [textura, x, y] = [corpo.texture, corpo.x, corpo.y];
        const p = cena.naCamada(boneco);
        const noLote = { x: p.x - item.coisas.x, y: p.y - item.coisas.y };
        vestir(corpo, peca);
        corpo.position.set(noLote.x, noLote.y);
        vestir(sombra, peca.sombra ?? figuras.miudeza('vazio'));
        sombra.position.set(noLote.x, noLote.y);
        if (sombra.parent !== item.sombras) item.sombras.addChild(sombra);
        const fora = corpo.parent !== item.coisas;
        if (fora || corpo.x !== x || corpo.y !== y) item.encaixar(corpo, boneco.x + boneco.y - (item.lote.x + item.lote.y) * LADO_DO_LOTE);
        if (fora || corpo.texture !== textura || corpo.x !== x || corpo.y !== y) mudou = true;
      });
      return chamarAtencao(estado, cena) || mudou;
    },
    corpo(i: number): Sprite | null {
      return bonecos[i]?.desenho?.corpo ?? null;
    },
    onde(i: number): Ponto {
      const b = bonecos[i];
      return b ? { x: b.x, y: b.y } : espera(i);
    },
    /** Quem está debaixo do dedo. */
    quemEsta(toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): number | null {
      let melhor: number | null = null;
      let menor = Math.max(26, 60 * zoom);
      bonecos.forEach((b, i) => {
        if (!b.desenho) return;
        const p = naTela(b);
        const d = Math.hypot(toque.x - p.x, toque.y - (p.y - 50 * zoom));
        if (d < menor) [melhor, menor] = [i, d];
      });
      return melhor;
    },
  };
}
