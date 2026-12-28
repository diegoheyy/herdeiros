import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  LADO_DO_QUARTO,
  abrirChave,
  direcaoDoPasso,
  eEstrada,
  loteDoQuadrado,
  paraMundo,
  quadradoDoQuarto,
  type Ajudante,
  type Arvore,
  type ChaveQuarto,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type NomeDaFigura,
  type PainelDoSetor,
  type Ponto,
  type Setor,
  type TempoDeJogo,
  type VistaDoCampo,
} from '../contratos';
import { DADOS_DAS_ARVORES } from '../dados';
import type { Figuras } from './figuras';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';
import type { Efeitos } from './efeitos';

/**
 * O CAMPO NO MAPA (Etapa 5): a estrada do jogador, o pomar, o trator, a carreta, as cores dos setores e, de
 * longe, o nome e o que cada um faz. Tudo sai do estado; aqui é só o desenho.
 */

/** Mais longe que isto é a vista da fazenda: setores em cor, com nome. */
export const ZOOM_DE_LONGE = 0.24;
export const COR_DO_SETOR = [0xd9694f, 0x4f82bd, 0x6f9e3f, 0xd99a2b, 0x8d63a8, 0x2f9a90, 0xc25683, 0x86705c] as const;
/** Onde a carreta espera: na estrada, do lado de fora da porteira. */
/** Um lugar contado a partir do lote da casa, que é onde a estrada de sempre começa. */
const naSede = (x: number, y: number): Ponto => ({ x: x + LOTE_DA_SEDE.x * LADO_DO_LOTE, y: y + LOTE_DA_SEDE.y * LADO_DO_LOTE });
export const VAGA_DA_CARRETA: Ponto = naSede(15.5, 10.6);
const LONGE_DA_CARRETA = 45;
/** Quadrados por segundo do trator trabalhando. */
const PASSO_DO_TRATOR = 1.6;
const PARADO: ReadonlySet<PainelDoSetor['gargalo']> = new Set(['semAjudantes', 'maosParaColher', 'maosParaPlantar', 'semDinheiro', 'paiolCheio', 'faltaAdubo', 'semArvores']);

export interface CenaDoCampo {
  /** Relógio do desenho, em ms. */
  readonly t: number;
  readonly tempo: TempoDeJogo;
  readonly zoom: number;
  lote(endereco: EnderecoLote): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
  /** Muda quando as camadas trocam de referência. */
  readonly ancora: string;
  painel(setor: number): PainelDoSetor | null;
  /** Quando a carreta volta; `null` parada. */
  readonly carretaVolta: TempoDeJogo | null;
}

interface NoLote {
  dono: LoteNoMapa;
  readonly casa: Container;
  readonly corpo: Sprite;
  readonly sombra: Sprite;
  readonly sobre: Sprite[];
}

/** A fase da árvore que se desenha: muda, nova, grande e com fruta. */
export function faseDaArvore(a: Arvore, tempo: number): 0 | 1 | 2 | 3 {
  if (tempo >= a.prontaEm) return 3;
  const parte = (tempo - a.plantadaEm) / (DADOS_DAS_ARVORES[a.tipo].crescer * 1000);
  return parte >= 1 ? 2 : parte >= 0.3 ? 1 : 0;
}

/** O caminho do trator no setor: faixas de 3 fileiras, indo e voltando. */
function trajeto(setor: Setor): Ponto[] {
  return [...setor.quartos].sort().flatMap((quarto) => {
    const zero = quadradoDoQuarto(quarto, 0);
    const em = (x: number, y: number): Ponto => ({ x: zero.x + x, y: zero.y + y });
    return [em(0.8, 1.5), em(LADO_DO_QUARTO - 0.8, 1.5), em(LADO_DO_QUARTO - 0.8, 4.5), em(0.8, 4.5)];
  });
}

function andarNo(pontos: readonly Ponto[], quanto: number): { lugar: Ponto; anda: Ponto } {
  const trechos = pontos.map((de, i) => {
    const ate = pontos[(i + 1) % pontos.length]!;
    return { de, ate, tamanho: Math.hypot(ate.x - de.x, ate.y - de.y) };
  });
  let falta = quanto % trechos.reduce((s, t) => s + t.tamanho, 0);
  for (const { de, ate, tamanho } of trechos) {
    if (falta <= tamanho) {
      const k = tamanho ? falta / tamanho : 0;
      const [dx, dy] = [ate.x - de.x, ate.y - de.y];
      return { lugar: { x: de.x + dx * k, y: de.y + dy * k }, anda: Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) } };
    }
    falta -= tamanho;
  }
  return { lugar: pontos[0]!, anda: { x: 1, y: 0 } };
}

export function montarCampo(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean) {
  const estradas = new Container();
  // Cada um no seu grupo: parados, não entram na remontagem de quem anda no mapa.
  const marcas = new Graphics({ isRenderGroup: true });
  const nomes = new Container({ isRenderGroup: true });
  const arvores = new Map<string, NoLote>();
  const veiculos = new Map<string, NoLote>();
  let vista: VistaDoCampo | null = null;
  let feito = '';
  /** Onde está o trator de cada motorista, para o balão e o toque dele. */
  const motoristas = new Map<number, Ponto>();
  let listaDasEstradas: readonly string[] | undefined;
  let listaDaPrevia: readonly EnderecoQuadrado[] | undefined;
  /** As árvores que já apareceram: a nova sobe do chão. */
  let conhecidas: Set<string> | null = null;
  let trocas = 0;

  const losango = (cena: CenaDoCampo, x: number, y: number, lado: number) =>
    [{ x, y }, { x: x + lado, y }, { x: x + lado, y: y + lado }, { x, y: y + lado }].flatMap((p) => {
      const c = cena.naCamada(paraMundo(p));
      return [c.x, c.y];
    });

  function porEstradas(estado: Estado, cena: CenaDoCampo): boolean {
    const feitas = estado.campo?.estradas;
    const previa = vista?.estrada;
    const chegou = figuras.enfeite('terra/trilha') !== null;
    const chave = `${cena.ancora}:${chegou}:${trocas}`;
    if (feitas === listaDasEstradas && previa === listaDaPrevia && chave === feito) return false;
    [listaDasEstradas, listaDaPrevia, feito] = [feitas, previa, chave];
    for (const velho of estradas.removeChildren()) velho.destroy();
    if (!chegou) return true;
    const todas = new Set(feitas);
    for (const q of previa ?? []) todas.add(`${q.x},${q.y}`);
    const tem = (x: number, y: number) => todas.has(`${x},${y}`) || eEstrada({ x, y });
    const por = (x: number, y: number, apagada: boolean) => {
      const mascara = (tem(x + 1, y) ? 1 : 0) + (tem(x, y + 1) ? 2 : 0) + (tem(x - 1, y) ? 4 : 0) + (tem(x, y - 1) ? 8 : 0);
      const peca = figuras.enfeite('terra/trilha', { variacao: (mascara + 0.5) / 16 });
      if (!peca) return;
      const s = estradas.addChild(sprite(peca, cena.naCamada(paraMundo({ x: x + 0.5, y: y + 0.5 }))));
      if (apagada) s.alpha = 0.7;
    };
    for (const texto of feitas ?? []) {
      const [x, y] = texto.split(',').map(Number) as [number, number];
      por(x, y, false);
    }
    for (const q of previa ?? []) por(q.x, q.y, true);
    return true;
  }

  const tirar = (mapa: Map<string, NoLote>, chave: string): boolean => {
    const d = mapa.get(chave);
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombra.destroyed) d.sombra.destroy();
    mapa.delete(chave);
    return true;
  };

  /** Põe ou atualiza uma figura dentro do lote em que ela está, na ordem de profundidade. */
  function noLote(mapa: Map<string, NoLote>, chave: string, cena: CenaDoCampo, em: Ponto, nome: NomeDaFigura, pedido: Parameters<Figuras['enfeite']>[1], fundo = 0): { mudou: boolean; novo: NoLote | null } {
    const lote = loteDoQuadrado({ x: Math.floor(em.x), y: Math.floor(em.y) });
    const item = cena.lote(lote);
    const peca = item && figuras.enfeite(nome, pedido);
    if (!item || !peca) return { mudou: tirar(mapa, chave), novo: null };
    let d = mapa.get(chave);
    let mudou = false;
    let novo: NoLote | null = null;
    if (!d || d.casa.destroyed || d.sombra.destroyed) {
      tirar(mapa, chave);
      const casa = new Container();
      d = novo = { dono: item, casa, corpo: casa.addChild(sprite(peca, { x: 0, y: 0 })), sombra: sprite(peca.sombra ?? figuras.miudeza('vazio'), { x: 0, y: 0 }), sobre: [] };
      mapa.set(chave, d);
      mudou = true;
    }
    const local = { x: em.x - lote.x * LADO_DO_LOTE, y: em.y - lote.y * LADO_DO_LOTE };
    const p = paraMundo(local);
    if (d.dono !== item) mudou = true;
    d.dono = item;
    if (d.casa.x !== p.x || d.casa.y !== p.y || d.casa.parent !== item.coisas) mudou = true;
    d.casa.position.copyFrom(p);
    item.encaixar(d.casa, local.x + local.y + fundo);
    if (d.sombra.parent !== item.sombras) item.sombras.addChild(d.sombra);
    d.sombra.position.copyFrom(p);
    if (d.corpo.texture !== peca.textura) mudou = true;
    vestir(d.corpo, peca);
    vestir(d.sombra, peca.sombra ?? figuras.miudeza('vazio'));
    while (d.sobre.length > peca.sobre.length) d.sobre.pop()!.destroy();
    peca.sobre.forEach((r, i) => {
      const s = (d.sobre[i] ??= d.casa.addChild(sprite(r, { x: 0, y: 0 })));
      if (s.texture !== r.textura) mudou = true;
      vestir(s, r);
    });
    return { mudou, novo };
  }

  function porArvores(estado: Estado, cena: CenaDoCampo): boolean {
    let mudou = false;
    const vivas = new Set<string>();
    for (const a of estado.campo?.arvores ?? []) {
      const chave = `${a.x},${a.y}`;
      vivas.add(chave);
      const r = noLote(arvores, chave, cena, { x: a.x + 1, y: a.y + 1 }, `cenario/${a.tipo}${faseDaArvore(a, cena.tempo)}`, undefined);
      mudou = r.mudou || mudou;
      if (r.novo && conhecidas && !conhecidas.has(chave) && !calmo()) erguer(efeitos, r.novo.corpo, r.novo.sombra, { x: r.novo.casa.x + r.novo.dono.coisas.x, y: r.novo.casa.y + r.novo.dono.coisas.y });
    }
    conhecidas = vivas;
    for (const chave of [...arvores.keys()]) if (!vivas.has(chave)) mudou = tirar(arvores, chave) || mudou;
    return mudou;
  }

  function porVeiculos(estado: Estado, cena: CenaDoCampo): boolean {
    let mudou = false;
    const vivos = new Set<string>();
    const campo = estado.campo;
    motoristas.clear();
    if (campo) {
      const dirigem = (estado.gente?.ajudantes ?? []).flatMap((a, i): [Ajudante, number][] => (a.funcao === 'trator' ? [[a, i]] : []));
      dirigem.forEach(([a, i], n) => {
        const setor = campo.setores.find((s) => s.id === a.setor);
        if (!setor) return;
        const chave = `trator${n}`;
        vivos.add(chave);
        const trabalha = a.tarefa !== null && !calmo();
        const passo = PASSO_DO_TRATOR * (1 + (campo.tratores[n] ?? 0) * 0.12);
        const { lugar, anda } = andarNo(trajeto(setor), trabalha ? (cena.t / 1000) * passo + n * 7 : n * 2);
        motoristas.set(i, lugar);
        mudou = noLote(veiculos, chave, cena, lugar, 'movel/trator', { ms: cena.t, sequencia: trabalha ? 'andando' : 'parada', direcao: direcaoDoPasso(anda.x, anda.y) }).mudou || mudou;
      });
      // Trator sem motorista espera na beira da estrada, ao lado da porteira.
      for (let n = dirigem.length; n < campo.tratores.length && n < dirigem.length + 3; n++) {
        const chave = `trator${n}`;
        vivos.add(chave);
        mudou = noLote(veiculos, chave, cena, naSede(19 + (n - dirigem.length) * 2.6, 10.6), 'movel/trator', { sequencia: 'parada', direcao: 'SE' }).mudou || mudou;
      }
      if (campo.carreta !== null) {
        vivos.add('carreta');
        const viagem = campo.viagemDaCarreta;
        const k = viagem && cena.carretaVolta !== null && !calmo() ? Math.min(1, Math.max(0, (cena.tempo - viagem.saiuEm) / (cena.carretaVolta - viagem.saiuEm))) : null;
        const x = VAGA_DA_CARRETA.x + (k === null ? 0 : Math.sin(Math.PI * k) * LONGE_DA_CARRETA);
        const volta = k !== null && k > 0.5;
        const sequencia = k === null ? 'paradaVazia' : volta ? 'andandoVazia' : 'andando';
        mudou = noLote(veiculos, 'carreta', cena, { x, y: VAGA_DA_CARRETA.y }, 'movel/carreta', { ms: cena.t, sequencia, direcao: volta ? 'NO' : 'SE' }, 1).mudou || mudou;
      }
    }
    for (const chave of [...veiculos.keys()]) if (!vivos.has(chave)) mudou = tirar(veiculos, chave) || mudou;
    return mudou;
  }

  let marcado = '';
  const sinais: Container[] = [];
  let paineis: readonly (PainelDoSetor | null)[] = [];
  let contados: readonly Setor[] | null = null;
  let proximo = 0;
  let contadoEm = 0;
  function porMarcas(estado: Estado, cena: CenaDoCampo): boolean {
    const longe = cena.zoom < ZOOM_DE_LONGE;
    const comNomes = longe || !!vista?.setores;
    const setores = estado.campo?.setores ?? [];
    // A conta de cada setor é cara numa fazenda grande: um de cada vez, para nenhum quadro carregar todas.
    if (comNomes && contados !== setores) [contados, paineis] = [setores, setores.map((s) => cena.painel(s.id))];
    else if (comNomes && setores.length && performance.now() - contadoEm > 250) {
      contadoEm = performance.now(); // a hora do desenho para na pausa
      proximo = (proximo + 1) % setores.length;
      paineis = paineis.with(proximo, cena.painel(setores[proximo]!.id));
    }
    const chave = JSON.stringify([
      cena.ancora,
      comNomes ? Math.round(cena.zoom * 100) : 0,
      comNomes ? setores.map((s) => [s.id, s.cor, s.nome, s.cultura, s.quartos]) : 0,
      comNomes && figuras.enfeite('colheita/alface') !== null,
      vista?.setores ?? false,
      vista?.marcas ?? 0,
    ]);
    // O sinal de parado só aparece e some pela transparência: refazer a placa remontaria o mapa inteiro.
    const sinalizar = (): boolean => {
      let mudou = false;
      sinais.forEach((sinal, i) => {
        const alfa = paineis[i] && PARADO.has(paineis[i]!.gargalo) ? 1 : 0;
        if (sinal.alpha !== alfa) [sinal.alpha, mudou] = [alfa, true];
      });
      return mudou;
    };
    if (chave === marcado) return sinalizar();
    marcado = chave;
    marcas.clear();
    sinais.length = 0;
    for (const velho of nomes.removeChildren()) velho.destroy({ children: true });
    if (comNomes) {
      setores.forEach((setor) => {
        const cor = COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!;
        // A terra só ganha cor enquanto se mexe nas áreas. De longe, sem isso, ficam as placas com o nome.
        if (vista?.setores) {
          for (const quarto of setor.quartos) {
            const z = quadradoDoQuarto(quarto, 0);
            marcas.poly(losango(cena, z.x, z.y, LADO_DO_QUARTO)).fill({ color: cor, alpha: longe ? 0.55 : 0.34 }).stroke({ color: cor, width: longe ? 10 : 6 });
          }
        }
        porNome(setor, cena);
      });
    }
    for (const m of vista?.marcas ?? []) marcas.poly(losango(cena, m.quadrado.x, m.quadrado.y, m.lado)).fill({ color: m.cor, alpha: 0.4 }).stroke({ color: m.cor, width: 5 });
    sinalizar();
    return true;
  }

  function porNome(setor: Setor, cena: CenaDoCampo): void {
    const meios = setor.quartos.map((q: ChaveQuarto) => {
      const z = quadradoDoQuarto(q, 0);
      return { x: z.x + 3, y: z.y + 3, lote: abrirChave(q) };
    });
    // O nome vai no quarto mais perto do meio do setor, que é sempre terra dele.
    const meio = { x: meios.reduce((s, m) => s + m.x, 0) / meios.length, y: meios.reduce((s, m) => s + m.y, 0) / meios.length };
    const em = meios.reduce((a, b) => (Math.hypot(b.x - meio.x, b.y - meio.y) < Math.hypot(a.x - meio.x, a.y - meio.y) ? b : a));
    const placa = nomes.addChild(new Container());
    const nome = setor.nome || `${setor.tipo === 'horta' ? 'Horta' : setor.tipo === 'pomar' ? 'Pomar' : 'Pasto'} ${setor.id}`;
    const letras = new Text({ text: nome, style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '700', fill: '#4a342a' } });
    letras.anchor.set(0, 0.5);
    const icone = figuras.enfeite(`colheita/${setor.tipo === 'pomar' ? 'laranja' : setor.tipo === 'pasto' ? 'leite' : setor.cultura}` as NomeDaFigura);
    const largo = letras.width + (icone ? 56 : 0) + 28;
    placa.addChild(new Graphics()).roundRect(-largo / 2, -28, largo, 56, 22).fill({ color: 0xfbf5e8 }).stroke({ color: COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!, width: 7 });
    if (icone) {
      const s = placa.addChild(sprite(icone, { x: -largo / 2 + 40, y: 0 }));
      s.scale.set(icone.escala * 1.3);
    }
    letras.position.set(-largo / 2 + (icone ? 70 : 14), 0);
    placa.addChild(letras);
    {
      const aviso = placa.addChild(new Container());
      sinais.push(aviso);
      aviso.position.set(largo / 2, -28);
      aviso.addChild(new Graphics()).circle(0, 0, 22).fill({ color: 0xc4483a }).stroke({ color: 0xfbf5e8, width: 5 });
      const sinal = aviso.addChild(new Text({ text: '!', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '900', fill: '#fbf5e8' } }));
      sinal.anchor.set(0.5);
    }
    const p = cena.naCamada(paraMundo(em));
    placa.position.set(p.x, p.y);
    placa.scale.set(Math.min(3, Math.max(1, 0.5 / cena.zoom)));
  }

  return {
    estradas,
    marcas,
    nomes,
    get vista() {
      return vista;
    },
    motorista: (i: number): Ponto | null => motoristas.get(i) ?? null,
    ver(nova: VistaDoCampo | null): void {
      vista = nova;
      trocas++;
    },
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDoCampo): boolean {
      let mudou = porEstradas(estado, cena);
      mudou = porArvores(estado, cena) || mudou;
      mudou = porVeiculos(estado, cena) || mudou;
      return porMarcas(estado, cena) || mudou;
    },
  };
}
