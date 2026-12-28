import { Container, type Sprite } from 'pixi.js';
import { CAVALO_DE_PAU_MS, cavaloDePau, direcaoDoPasso, paraMundo, type Marca, type Ponto } from '../contratos';
import type { Figuras } from './figuras';
import { desenharSelo } from './industria';
import { sprite, vestir } from './lote-no-mapa';
import { PORTEIRA } from './sede';
import { NA_VAGA, VAGA, type OndeVai } from './viagem';

/** A terra das rodas de trás: onde ficam, de quanto em quanto sai e quanto dura. */
const POEIRA = { atras: 0.95, aoLado: 0.5, cadaMs: 38, viveMs: 750 } as const;
/** A marca de pneu aparece com a manobra, fica um pouco e apaga. */
const MARCA = { forte: 0.6, ficaMs: 1500, apagaMs: 1500 } as const;
/** Depois de quanto tempo do começo da manobra não sobra nada dela. */
export const RASTRO_MS = CAVALO_DE_PAU_MS + MARCA.ficaMs + MARCA.apagaMs;

/** Onde ela foi desenhada por último, para os tratores desviarem. */
export let CAMINHONETE: OndeVai = NA_VAGA;

/**
 * A caminhonete, numa camada só dela e fora de qualquer lote: ela anda pela estrada muito além da sede, e continua
 * andando com a casa fora da tela. Lugares em quadrados da sede.
 */
export interface CaminhoneteNoMapa {
  readonly rua: Container;
  readonly corpo: Sprite;
  /** Põe a caminhonete onde `ondeVai` disser. Devolve se mudou alguma coisa. */
  dirigir(onde: OndeVai, ms: number, caminhao?: boolean): boolean;
  /** Marca de pneu, poeira e o tranco da parada, `ha` ms depois de começar o cavalo de pau; `null` limpa. */
  rastro(ha: number | null): boolean;
  /** O selo da marca na lateral da carga. */
  marcar(marca: Marca | null): void;
}

export function montarCaminhonete(figuras: Figuras): CaminhoneteNoMapa {
  const rua = new Container();
  const nada = figuras.miudeza('vazio');
  const sombra = sprite(nada, { x: 0, y: 0 });
  const marca = sprite(nada, paraMundo(VAGA));
  const terra = new Container();
  const carro = new Container();
  const corpo = sprite(nada, { x: 0, y: 0 });
  carro.addChild(corpo);
  marca.visible = false;
  rua.addChild(marca, sombra, carro, terra);
  // Ela passa no meio da porteira: a porteira inteira por baixo (na sede), e só o mourão da frente por cima.
  const mourao = figuras.enfeite('cenario/porteiraFrente');
  if (mourao) rua.addChild(sprite(mourao, paraMundo(PORTEIRA)));
  let desenhada = '';
  let selo: Container | null = null;
  let marcada: Marca | null = null;
  let tranco = 0;
  const dirigir = (onde: OndeVai, ms: number, caminhao = false): boolean => {
    CAMINHONETE = onde;
    const { lugar, virada, sequencia, cheia, volta } = onde;
    const peca = (volta !== undefined && figuras.giro(volta, caminhao)) || figuras.caminhonete(cheia, { ms, sequencia, direcao: direcaoDoPasso(virada.x, virada.y) }, caminhao);
    const p: Ponto = paraMundo(lugar);
    const agora = [p.x, p.y, peca.textura.uid, ...peca.sobre.map((r) => r.textura.uid)].join();
    if (agora === desenhada) return false;
    desenhada = agora;
    vestir(corpo, peca);
    // As rodas, por cima. São sempre as mesmas duas ou três peças, que trocam de quadro.
    while (carro.children.length - (selo ? 1 : 0) < 1 + peca.sobre.length) carro.addChild(sprite(nada, { x: 0, y: 0 }));
    carro.children.slice(1).filter((x) => x !== selo).forEach((roda, i) => vestir(roda as Sprite, peca.sobre[i] ?? nada));
    carro.position.set(p.x, p.y + tranco);
    vestir(sombra, peca.sombra ?? nada);
    if (selo) {
      carro.addChild(selo); // por cima das rodas novas
      // Só de frente: na manobra e na volta, de costas, a lateral é outra.
      selo.visible = volta === undefined && direcaoDoPasso(virada.x, virada.y) === 'SE';
      const [x, y] = caminhao ? [-83, -90] : [-40, -30];
      selo.scale.set(caminhao ? 1.4 : 1);
      selo.position.set(x, y);
    }
    sombra.alpha = 0.27;
    sombra.position.set(p.x, p.y);
    return true;
  };

  let havia = false;
  const rastro = (ha: number | null): boolean => {
    if (ha === null || ha >= RASTRO_MS) {
      if (!havia) return false;
      havia = marca.visible = false;
      tranco = 0;
      desenhada = '';
      for (const s of terra.children) s.visible = false;
      return true;
    }
    havia = true;
    const risco = figuras.enfeite('cenario/marcaDePneu');
    marca.visible = risco !== null;
    if (risco) {
      vestir(marca, risco);
      const fica = CAVALO_DE_PAU_MS + MARCA.ficaMs;
      marca.alpha = MARCA.forte * (ha < fica ? Math.min(1, ha / CAVALO_DE_PAU_MS) : 1 - (ha - fica) / MARCA.apagaMs);
    }
    const parado = (ha - CAVALO_DE_PAU_MS) / 1000;
    const novo = parado > 0 ? -2.5 * Math.exp(-7 * parado) * Math.abs(Math.sin(20 * parado)) : 0;
    if (novo !== tranco) desenhada = '';
    tranco = novo;

    let usadas = 0;
    const primeira = Math.max(0, Math.ceil((ha - POEIRA.viveMs) / POEIRA.cadaMs));
    for (let j = primeira; j * POEIRA.cadaMs <= Math.min(ha, CAVALO_DE_PAU_MS); j++) {
      const nuvem = figuras.enfeite('cenario/poeira', { variacao: (j % 3) / 3 });
      if (!nuvem) break;
      const saiu = j * POEIRA.cadaMs;
      const { x, y, volta } = cavaloDePau(saiu / CAVALO_DE_PAU_MS);
      const [fx, fy] = [Math.cos(volta * 2 * Math.PI), Math.sin(volta * 2 * Math.PI)];
      const lado = j % 2 ? POEIRA.aoLado : -POEIRA.aoLado;
      const idade = (ha - saiu) / POEIRA.viveMs;
      const p = paraMundo({ x: VAGA.x + x - fx * POEIRA.atras - fy * lado, y: VAGA.y + y - fy * POEIRA.atras + fx * lado });
      const s = (terra.children[usadas] as Sprite | undefined) ?? terra.addChild(sprite(nada, { x: 0, y: 0 }));
      vestir(s, nuvem, 0.6 + idade);
      s.position.set(p.x, p.y - 24 * idade);
      s.alpha = Math.max(0, 0.8 * (1 - idade));
      s.visible = true;
      usadas++;
    }
    for (const s of terra.children.slice(usadas)) s.visible = false;
    return true;
  };
  const marcar = (marca: Marca | null): void => {
    if (marca === marcada) return;
    marcada = marca;
    selo?.destroy({ children: true });
    selo = marca && desenharSelo(marca, 15);
    desenhada = '';
  };
  dirigir(NA_VAGA, 0);
  return { rua, corpo, dirigir, rastro, marcar };
}
