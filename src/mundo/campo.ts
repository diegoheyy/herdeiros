import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  LADO_DO_QUARTO,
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
import { moverTrator, tratorNaArea, tratorNaVaga, vagaDoTrator, type Trator } from './tratores';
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
/** De quanto em quanto se pergunta de novo por que um trator parou, e quanto fica à vista o ganho de uma rua nova. */
const MOTIVO_MS = 2000;
const GANHO_MS = 7000;
/** Quantos tratores sem motorista e quantos trechos soltos ganham aviso. */
const PARADOS_A_VISTA = 3;
const LETRA = 'Trebuchet MS, Arial, sans-serif';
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
  /** Ruas que não chegam na casa, e um ponto de cada trecho para o aviso. */
  readonly soltas: readonly string[];
  readonly trechosSoltos: readonly Ponto[];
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

export function montarCampo(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean) {
  const estradas = new Container();
  // Cada um no seu grupo: parados, não entram na remontagem de quem anda no mapa.
  const marcas = new Graphics({ isRenderGroup: true });
  const nomes = new Container({ isRenderGroup: true });
  /** Por que um trator parou, a rua que não chega na casa e o que cada área ganhou. */
  const baloes = new Container();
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
  /** Um por motorista. O jogo abre com cada um onde estaria; depois disso, todos andam. */
  const tratores = new Map<number, Trator>();
  let abriu = false;
  let quando = 0;
  /** Os tratores parados na porteira sem ninguém: o toque neles leva às áreas. */
  let semMotorista: Ponto[] = [];
  const motivos = new Map<number, { em: number; texto: string }>();
  let avisosDosTratores: { em: Ponto; texto: string }[] = [];
  let ganhos: { setor: number; texto: string; ate: number }[] = [];

  /** Só para trator parado: a conta da área é cara, então vale por um tempo. */
  function porQueParou(i: number, setor: number, cena: CenaDoCampo): string {
    const agora = performance.now();
    const velho = motivos.get(i);
    if (velho && agora - velho.em < MOTIVO_MS) return velho.texto;
    const p = cena.painel(setor);
    const texto = p?.gargalo === 'semDinheiro' ? 'Faltam moedas' : p?.gargalo === 'paiolCheio' ? 'Paiol cheio' : p?.plantadas ? 'Esperando crescer' : 'Sem serviço';
    motivos.set(i, { em: agora, texto });
    return texto;
  }

  function porBaloes(estado: Estado, cena: CenaDoCampo): boolean {
    const agora = performance.now();
    ganhos = ganhos.filter((g) => g.ate > agora);
    const lista: { em: Ponto; sobe: number; texto: string; cor: number }[] = [];
    if (cena.zoom >= ZOOM_DE_LONGE) for (const { em, texto } of avisosDosTratores) lista.push({ em, sobe: 135, texto, cor: 0xfbe3a4 });
    for (const em of cena.trechosSoltos) lista.push({ em, sobe: 60, texto: 'Não chega na casa', cor: 0xf3c9b8 });
    for (const g of ganhos) {
      const setor = estado.campo?.setores.find((x) => x.id === g.setor);
      if (setor) lista.push({ em: meioDoSetor(setor), sobe: 40, texto: g.texto, cor: 0xcfe0a4 });
    }
    const tamanho = Math.min(3, Math.max(1, 0.55 / cena.zoom));
    let mudou = false;
    for (const sobra of baloes.children.slice(lista.length)) {
      sobra.destroy({ children: true });
      mudou = true;
    }
    lista.forEach(({ em, sobe, texto, cor }, i) => {
      let balao = baloes.children[i] as Container | undefined;
      const chave = `${texto}:${cor}`;
      if (balao && balao.label !== chave) {
        balao.destroy({ children: true });
        balao = undefined;
      }
      if (!balao) {
        balao = new Container({ label: chave });
        baloes.addChildAt(balao, i);
        const fundo = balao.addChild(new Graphics());
        const letras = balao.addChild(new Text({ text: texto, style: { fontFamily: LETRA, fontSize: 30, fontWeight: '700', fill: '#4a342a' } }));
        letras.anchor.set(0.5);
        fundo.roundRect(-letras.width / 2 - 18, -27, letras.width + 36, 54, 24).fill({ color: cor }).stroke({ color: 0x4a342a, width: 4 });
        mudou = true;
      }
      const p = cena.naCamada(paraMundo(em));
      const y = p.y - sobe;
      if (balao.x !== p.x || balao.y !== y || balao.scale.x !== tamanho) mudou = true;
      balao.position.set(p.x, y);
      balao.scale.set(tamanho);
    });
    return mudou;
  }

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
    const soltas = new Set(cena.soltas);
    const por = (x: number, y: number, alfa: number) => {
      const mascara = (tem(x + 1, y) ? 1 : 0) + (tem(x, y + 1) ? 2 : 0) + (tem(x - 1, y) ? 4 : 0) + (tem(x, y - 1) ? 8 : 0);
      const peca = figuras.enfeite('terra/trilha', { variacao: (mascara + 0.5) / 16 });
      if (!peca) return;
      const s = estradas.addChild(sprite(peca, cena.naCamada(paraMundo({ x: x + 0.5, y: y + 0.5 }))));
      s.alpha = alfa;
    };
    for (const texto of feitas ?? []) {
      const [x, y] = texto.split(',').map(Number) as [number, number];
      por(x, y, soltas.has(texto) ? 0.4 : 1);
    }
    for (const q of previa ?? []) por(q.x, q.y, 0.7);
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
      // Na pausa a hora do desenho para, e eles param junto.
      const passou = Math.min(1, Math.max(0, (cena.t - quando) / 1000));
      quando = cena.t;
      avisosDosTratores = [];
      dirigem.forEach(([a, i], n) => {
        const setor = campo.setores.find((s) => s.id === a.setor) ?? null;
        if (!setor) return;
        const chave = `trator${n}`;
        vivos.add(chave);
        const temServico = a.tarefa !== null;
        let t = tratores.get(i);
        if (!t || calmo()) tratores.set(i, (t = temServico && (calmo() || !abriu) ? tratorNaArea(setor) : tratorNaVaga(n)));
        if (!calmo()) moverTrator(t, passou, { n, nivel: campo.tratores[n] ?? 0, temServico, setor, estradas: campo.estradas });
        motoristas.set(i, t.lugar);
        const andando = !calmo() && t.onde !== 'vaga' && (temServico || t.onde !== 'servico');
        if (!temServico && !andando) avisosDosTratores.push({ em: t.lugar, texto: porQueParou(i, setor.id, cena) });
        else motivos.delete(i);
        mudou = noLote(veiculos, chave, cena, t.lugar, 'movel/trator', { ms: cena.t, sequencia: andando ? 'andando' : 'parada', direcao: direcaoDoPasso(t.anda.x, t.anda.y) }).mudou || mudou;
      });
      for (const i of [...tratores.keys()]) if (!dirigem.some(([, j]) => i === j)) tratores.delete(i);
      abriu = true;
      // Trator sem motorista espera na beira da estrada, ao lado da porteira.
      semMotorista = [];
      for (let n = dirigem.length; n < campo.tratores.length && n < dirigem.length + PARADOS_A_VISTA; n++) {
        const chave = `trator${n}`;
        vivos.add(chave);
        const vaga = vagaDoTrator(n);
        semMotorista.push(vaga);
        avisosDosTratores.push({ em: vaga, texto: 'Sem motorista' });
        mudou = noLote(veiculos, chave, cena, vaga, 'movel/trator', { sequencia: 'parada', direcao: 'SE' }).mudou || mudou;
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

  /** O quarto mais perto do meio do setor, que é sempre terra dele. */
  function meioDoSetor(setor: Setor): Ponto {
    const meios = setor.quartos.map((q: ChaveQuarto) => {
      const z = quadradoDoQuarto(q, 0);
      return { x: z.x + 3, y: z.y + 3 };
    });
    const meio = { x: meios.reduce((s, m) => s + m.x, 0) / meios.length, y: meios.reduce((s, m) => s + m.y, 0) / meios.length };
    return meios.reduce((a, b) => (Math.hypot(b.x - meio.x, b.y - meio.y) < Math.hypot(a.x - meio.x, a.y - meio.y) ? b : a));
  }

  function porNome(setor: Setor, cena: CenaDoCampo): void {
    const em = meioDoSetor(setor);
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
    baloes,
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
      mudou = porMarcas(estado, cena) || mudou;
      return porBaloes(estado, cena) || mudou;
    },
    /** Uma rua abriu: cada área que ganhou diz quanto, por alguns segundos. */
    ganhou(setores: readonly { readonly id: number; readonly depois: number }[]): void {
      ganhos = setores.map((s) => ({ setor: s.id, texto: `Rua ligada: +${s.depois}%`, ate: performance.now() + GANHO_MS }));
    },
    /** O dedo está num trator sem motorista (ou no balão dele). */
    tratorParado: (toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): boolean =>
      zoom >= ZOOM_DE_LONGE &&
      semMotorista.some((em) => {
        const p = naTela(paraMundo(em));
        return Math.abs(toque.x - p.x) < Math.max(24, 80 * zoom) && toque.y < p.y + 20 * zoom && toque.y > p.y - 175 * zoom;
      }),
  };
}
