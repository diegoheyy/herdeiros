import { AlphaFilter, Application, Batcher, Container, Rectangle, Sprite, type Texture } from 'pixi.js';
import {
  TODAS_AS_CULTURAS,
  PRODUTOS,
  type IdCultura,
  type NomeDaFigura,
  arrumarNoCesto,
  DETALHES_DA_CASA,
  LADO_DO_LOTE,
  NIVEL_DO_CAMINHAO,
  NIVEL_DO_SOBRADO,
  MELHORIAS,
  LOTE_DA_SEDE,
  OBRAS_DA_AGUA,
  PREDIOS,
  casasDaObra,
  QUINTAL_PADRAO,
  QUARTOS,
  abrirChave,
  chaveDoLote,
  indiceNoLote,
  loteDoQuadrado,
  loteGuardado,
  lotesDoJogador,
  mesmoLugar,
  noQuintalDaCasa,
  paraMundo,
  quadradoDoIndice,
  quadradoNoLote,
  quadradosAoAlcance,
  tempoDeJogo,
  type Acao,
  type ChaveLote,
  type CoisaDaSede,
  type CriarMundo,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  quadradoDoQuarto,
  type IdProduto,
  type Lote,
  type Mudanca,
  type Ponto,
  type Produtos,
  type Selecao,
  type Toque,
  LADO_DO_QUARTO,
  type ChaveQuarto,
  type Pintura,
} from '../contratos';
import { Gesto } from '../mao/gesto';
import { Luva } from '../mao/luva';
import { Deslize, falta } from '../mao/movimento';
import { RODA } from '../mao/suavidade';
import { quadradosNoCaminho } from '../mao/trajeto';
import { FUMACA_MS, cercar, erguer, fumacar, reformar, type Marco } from './obras';
import { RASTRO_MS, montarCaminhonete } from './caminhonete';
import { CameraDoMapa, cantoDoLote, linhaVisivel, loteAparece, lotesVisiveis } from './camera';
import { montarMatoDeLonge } from './mato-de-longe';
import { aqui, arrumarPara, passaPeloRamo, saidaDoPatio, quantasCasinhas, GUARDA_DA_CASINHA } from './arrumacao';
import { comTom, montarNuvens, TOM } from './clima';
import { Efeitos } from './efeitos';
import { abrirFiguras, type Peca } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { montarPredios, ondeFica } from './predios';
import { ALTURA_DO_CONSERTO, PORTEIRA, comedouro, ninho, tamanhoDoPaiol, type Construcao, type VidaNaSede } from './sede';
import { LONGE_MAXIMO, LONGE_MINIMO, VAGA, fimDaViagem, inicioDaManobra, ondeVai } from './viagem';
import { LoteNoMapa, lugarDaPlaca, sprite, type Arredores, type Terreno } from './lote-no-mapa';
import { montarContornos } from './contorno';
import { montarBandeirinhas } from './bandeirinhas';
import { montarBichos, type PreviaSemObra } from './bichos';
import { ZOOM_DE_LONGE, montarCampo } from './campo';
import { montarIndustria } from './industria';
import { ePreviaDeObra, montarNatureza, type CenaDaNatureza } from './natureza';
import { desdeQueVi, encher } from './relogios';
import { qualidadeDoAparelho } from './qualidade';

/**
 * O MUNDO: o mapa desenhado e os gestos.
 *
 * Como não treme longe da origem: cada lote é posto em relação a um lote âncora, sempre perto da
 * tela, e a câmera desconta a mesma âncora em precisão dupla. A placa de vídeo só vê número pequeno.
 *
 * Como fica leve: mover o mapa muda só a posição das camadas, sem refazer nenhum lote; mudar um
 * quadrado troca só a textura dele; todas as figuras saem de poucas folhas; e, com nada mudando, a
 * tela não é desenhada de novo.
 */
/** A cor do chão seco: o que ainda não foi desenhado parece mais campo. */
const CAMPO = 0xeee5cf;
/** Altura da coisa mais alta fora da sede (milho e placa grande), em unidades do mundo. */
const ALTURA_DAS_COISAS = 230;
/** A que distância da âncora, em lotes, se escolhe outra. */
const LONGE_DA_ANCORA = 24;
const ZOOM_DO_VENTO = 0.35;
/** Daqui para perto se veem os anéis, o contorno que chama e o balanço dos avisos. O celular em pé abre em 0,34. */
const ZOOM_DE_PERTO = 0.3;
/** Mais longe que isto se vê a fazenda inteira: o mato que não é dele nem está à venda vira um desenho só, que se repete. */
const ZOOM_DA_FAZENDA = 0.18;
/** Ritmo da fumaça, das galinhas e do vento. Devagar de propósito: poupa bateria e tem cara de desenho. */
const VIDA_MS = 130;
/** Sozinhas, as nuvens redesenham o mapa de tanto em tanto, e param quando ninguém mexe há um tempo: é bateria. */
const NUVEM_SOZINHA_MS = 500;
const NUVEM_SEM_TOQUE_MS = 10_000;
const ESPERA_DO_ENFEITE_MS = 2500;
/** O enfeite usa no máximo esta parte do tempo. Em aparelho sem fôlego, ele fica mais devagar. */
const PARTE_DO_ENFEITE = 0.2;
/** Folhas de figura por ordem de desenho: duas da arte, a de emergência e a das miudezas. Conta menor, placa fraca mais folgada. */
const FOLHAS_JUNTAS = 4;
const CRESCIMENTO_MS = 500;
const POEIRA_MS = 95;
/** Passo das pás e das gotinhas das obras. */
const NATUREZA_MS = 150;
/** Com o dedo no mapa, quanto de cada quadro vai para montar terra nova. O resto dela entra nos quadros seguintes. */
const MONTAR_MS = 6;
/** Quantos lotes fora da tela ficam prontos para entrar: os que acabaram de sair e os vizinhos, montados com o mapa parado. */
const LOTES_GUARDADOS = 24;
/** Com o mapa parado por este tempo, adianta os vizinhos, um por vez. */
const ADIANTAR_MS = 200;
/** Contado de quando a página abriu. */
const ESPERA_DO_LONGE_MS = 6000;
/** Um desenho que custa mais que isto é de aparelho lento. A 30 quadros por segundo são 33. */
const SEM_FOLEGO_MS = 45;
/** Depois de comer, a galinha fica este tempo bicando no comedouro. */
const COMENDO_MS = 5000;
/** Com a casa neste nível já se baixa a folha da casa grande, para a primeira obra mostrar o sobrado. */
const NIVEL_DA_FOLHA = 3;
/** Largura de tela que cabe a horta do começo e a caminhonete inteira, em unidades do mundo. */
const CABE_AO_ABRIR = 1150;

import { GENTE_MS, montarGente } from './gente';
import { nomeDoAjudante } from '../contratos';

export const criarMundo: CriarMundo = async ({ raiz, jogo, regras, figuras: indice, hora }) => {
  Batcher.defaultOptions.maxTextures = FOLHAS_JUNTAS;
  const app = new Application();
  const nivel = qualidadeDoAparelho(Math.min(window.devicePixelRatio, 2));
  /** Quando foi o último quadro da volta anterior do relógio, se houve desenho nela. */
  let seguido: number | null = null;
  await app.init({
    preference: 'webgl',
    resizeTo: raiz,
    antialias: false, // as figuras já têm a borda lisa
    autoDensity: true,
    resolution: nivel.qualidade.resolucao,
    background: comTom(CAMPO),
  });
  app.stage.eventMode = 'none'; // os gestos são tratados aqui, direto no canvas
  app.ticker.remove(app.render, app); // quem manda desenhar é `quadro`
  const tela = app.canvas;
  raiz.append(tela);

  const figuras = await abrirFiguras(indice, jogo.estado.casa >= NIVEL_DO_CAMINHAO);
  arrumarPara(jogo.estado);
  // Os canteiros e as árvores do quintal, que toda fazenda tem desde o primeiro dia.
  for (const { figura } of [...aqui.enfeites, ...GUARDA_DA_CASINHA]) figuras.chamar(figura);
  const agora = () => performance.now();
  const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calmo = () => menosMovimento.matches;
  const emPausa = () => jogo.estado.relogio.pausadoEm !== undefined;
  /** O relógio do enfeite (vento, galinhas, nuvens, bichos, ajudantes): em pausa ele para junto com o jogo. */
  let paradoEm: number | null = null;
  const horaDaVida = () => (emPausa() ? (paradoEm ??= agora()) : ((paradoEm = null), agora()));

  // ---------- camadas ----------
  const chao = new Container({ isRenderGroup: true });
  const sombras = new Container({ isRenderGroup: true });
  const coisas = new Container({ isRenderGroup: true });
  const efeitos = new Efeitos(figuras, calmo, agora); // na pausa se constrói: a obra termina mesmo com o tempo parado
  const porCima = new Container({ isRenderGroup: true });
  const alvo = new Container({ visible: false });
  const alertas = new Container();
  /** Quanto falta de cada coisa. De longe somem, para o mapa continuar leve. */
  const relogios = new Container();
  const anelDaCaminhonete = new Sprite({ visible: false });
  relogios.addChild(anelDaCaminhonete);
  const contornos = montarContornos();
  porCima.addChild(alvo, contornos.camada, relogios, alertas, efeitos.camada);
  // As sombras se juntam opacas e só depois ficam transparentes: duas sobrepostas não escurecem.
  const sombraUnida = new Container();
  const areaDaTela = new Rectangle();
  sombraUnida.addChild(sombras);
  sombraUnida.filters = [new AlphaFilter({ alpha: 0.27, resolution: 1, antialias: 'off' })];
  sombraUnida.filterArea = areaDaTela;
  const luva = new Luva(figuras, calmo, agora);
  // O clima: o tom quente nas camadas do mapa (os avisos e anéis por cima ficam como são) e nuvens.
  for (const camada of [chao, sombras, coisas]) camada.tint = TOM;
  const nuvens = montarNuvens();
  app.stage.addChild(chao, sombraUnida, coisas, nuvens.camada, porCima, luva.corpo);
  let comNuvem = false;
  /** Quando o jogador mexeu pela última vez; abrir o jogo conta. */
  let toque = agora();
  const mexeu = () => {
    toque = agora();
  };
  const TOQUES = ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const;
  for (const tipo of TOQUES) window.addEventListener(tipo, mexeu, { capture: true, passive: true });
  const gente = montarGente(figuras, calmo);
  relogios.addChild(gente.relogios);
  app.stage.addChildAt(gente.areas, 1); // no chão, debaixo das sombras
  app.stage.addChildAt(gente.beiras, app.stage.getChildIndex(coisas) + 1); // por cima das plantas
  alertas.addChild(gente.baloes);
  const criacao = montarBichos(figuras, efeitos, calmo, (e) => regras.avisosDosBichos(e), () => naSede(ondeFica(jogo.estado, 'esterqueira')));
  const predios = montarPredios(figuras, efeitos, calmo);
  app.stage.addChildAt(criacao.chao, 1); // a prévia marca o chão
  alertas.addChild(criacao.baloes);
  porCima.addChild(criacao.fantasma);
  const campo = montarCampo(figuras, efeitos, calmo);
  app.stage.addChildAt(campo.estradas, 1); // no chão, por cima da terra
  porCima.addChildAt(campo.marcas, 0);
  porCima.addChild(campo.nomes, campo.baloes);
  const camadasDoMapa = [campo.estradas, chao, criacao.chao, gente.areas, sombras, coisas, gente.beiras, nuvens.camada, porCima];
  /** A área que o painel pede, e a do ajudante debaixo do ponteiro. */
  let areaDoPainel: number | null = null;
  let areaApontada: number | null = null;
  let pintura: Pintura | null = null;
  let pintado: string | null = null;

  // ---------- lotes ----------
  const camera = new CameraDoMapa();
  const caminhonete = montarCaminhonete(figuras);
  const industria = montarIndustria(figuras, efeitos, calmo, caminhonete.rua, (e) => regras.situacaoDaIndustria(e)?.fabricas ?? []);
  alertas.addChild(industria.baloes);
  const bandeirinhas = montarBandeirinhas(efeitos, calmo);
  const natureza = montarNatureza(figuras, efeitos, calmo, regras);
  // Como as cores das áreas, o mapa colorido vai por cima das plantas e por baixo de anéis, contornos e avisos.
  porCima.addChildAt(natureza.cores, 0);
  porCima.addChild(natureza.marcas, natureza.fantasma, natureza.sinal);
  const desenhados = new Map<ChaveLote, LoteNoMapa>();
  /** Montados e fora da tela, do mais antigo para o mais novo. Voltam conferidos, sem montar de novo. */
  const guardados = new Map<ChaveLote, LoteNoMapa>();
  /** O dedo está levando o mapa: a terra que falta entra aos poucos, da mais perto do meio para a beira. */
  let aosPoucos = false;
  let faltaMontar = false;
  /** Os vizinhos que ainda dá para adiantar, e desde quando a câmera está neste lugar. */
  let vizinhos: EnderecoLote[] = [];
  let paradaDesde = 0;
  let parada = '';
  const mato = montarMatoDeLonge(app.renderer, (lote) => new LoteNoMapa({ figuras, regras, semente: jogo.estado.semente }, regras.lote(jogo.estado, lote), arredoresDe(lote), tempo()));
  mato.camada.tint = TOM;
  app.stage.addChildAt(mato.camada, 0);
  tela.addEventListener('webglcontextrestored', () => {
    mato.esquecer();
    sujo = true;
  });
  let ancora: EnderecoLote = { x: 0, y: 0 };
  let selecao: Selecao = { ferramenta: 'livre', cultura: 'alface' };
  let sujo = true;
  let zoomDasPlacas = 0;

  const tempo = () => tempoDeJogo(jogo.estado.relogio, hora());
  const eMeu = (lote: EnderecoLote) => loteGuardado(jogo.estado, lote)?.dono ?? false;
  const aVenda = (lote: EnderecoLote) => regras.precoDoLote(jogo.estado, lote) !== null;

  /** As ruas do jogador, para a cerca do quintal se abrir onde uma chega. */
  let ruasDe: readonly string[] | undefined;
  let asRuas: ReadonlySet<string> = new Set();
  function ruas({ campo: c }: Estado): ReadonlySet<string> {
    if (c?.estradas !== ruasDe) [ruasDe, asRuas] = [c?.estradas, new Set(c?.estradas)];
    return asRuas;
  }

  function arredoresDe(lote: EnderecoLote): Arredores {
    const terreno: Terreno = {
      meu: (q) => noQuintalDaCasa(q) || regras.eDoJogador(jogo.estado, q),
      aVenda,
      quintal: noQuintalDaCasa,
      saida: saidaDoPatio,
      passagem: (q) => passaPeloRamo(q) || ruas(jogo.estado).has(`${q.x},${q.y}`),
    };
    return {
      preco: regras.precoDoLote(jogo.estado, lote),
      terreno,
      placa: lugarDaPlaca(lote, eMeu),
      quartos:
        mesmoLugar(lote, { x: 0, y: 0 }) && !jogo.estado.quartos.every(Boolean)
          ? { donos: jogo.estado.quartos, precos: QUARTOS.map((q) => regras.precoDoQuarto(jogo.estado, q)) }
          : null,
    };
  }

  /** Posição na camada, contada da âncora. */
  const naCamada = (p: Ponto): Ponto => {
    const c = cantoDoLote(ancora);
    return { x: p.x - c.x, y: p.y - c.y };
  };

  function posicionar(item: LoteNoMapa): void {
    const { x, y } = naCamada(item.canto);
    for (const camada of camadasDe(item)) camada.position.set(x, y);
  }

  /** Saiu da tela: fica guardado, e o mais antigo dá o lugar. */
  function guardar(item: LoteNoMapa): void {
    desenhados.delete(item.chave);
    for (const camada of camadasDe(item)) camada.removeFromParent();
    guardados.delete(item.chave);
    guardados.set(item.chave, item);
    for (const [chave, velho] of guardados) {
      if (guardados.size <= LOTES_GUARDADOS) break;
      velho.destruir();
      guardados.delete(chave);
    }
  }

  /** Cerca, placa ou preço mudou: nenhum lote montado vale mais, nem os que estão fora da tela. */
  function tirarTodos(): void {
    for (const item of [...desenhados.values(), ...guardados.values()]) item.destruir();
    desenhados.clear();
    guardados.clear();
    aosPoucos = false;
  }

  const montar = (endereco: EnderecoLote): LoteNoMapa => new LoteNoMapa({ figuras, regras, semente: jogo.estado.semente }, regras.lote(jogo.estado, endereco), arredoresDe(endereco), tempo());

  /** Com o mapa parado, deixa pronto o que o próximo arrasto vai mostrar: um lote por quadro. */
  function adiantar(): void {
    if (gesto.dedos > 0 || agora() - paradaDesde < ADIANTAR_MS) return;
    const endereco = vizinhos.shift();
    // Os vizinhos prontos, adianta a vista de longe. Primeiro o jogo abre e responde ao dedo.
    if (!endereco) return void (agora() > ESPERA_DO_LONGE_MS && mato.adiantar());
    const chave = chaveDoLote(endereco);
    if (desenhados.has(chave) || guardados.has(chave) || guardados.size >= LOTES_GUARDADOS) return;
    guardados.set(chave, montar(endereco));
  }

  /** De quantos lotes dele, e de que tela, é a conta do mais longe. */
  let enquadrado = '';
  /** Os lotes que se desenham inteiros de qualquer distância: os dele, os que tocam o quintal e os que estão à venda. */
  let deSempre: readonly EnderecoLote[] = [];
  function enquadrar(): void {
    const { estado } = jogo;
    const dele: readonly EnderecoLote[] = lotesDoJogador(estado);
    const chave = [dele.length, estado.quartos, camera.largura, camera.altura].join();
    if (chave === enquadrado) return;
    enquadrado = chave;
    const daCasa: EnderecoLote[] = [LOTE_DA_SEDE, ...QUINTAL_PADRAO.map((q) => ({ x: abrirChave(q).x, y: abrirChave(q).y }))];
    camera.enquadrar([LOTE_DA_SEDE, ...dele]);
    const volta = [...dele, ...daCasa].flatMap(({ x, y }) => [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]);
    deSempre = [...new Map([...dele, ...daCasa, ...volta.filter(aVenda)].map((l) => [chaveDoLote(l), { x: l.x, y: l.y }])).values()];
  }

  function arrumarLotes(): void {
    enquadrar();
    const { zoom, centro } = camera;
    const meio = loteDoQuadrado(camera.noChao({ x: camera.largura / 2, y: camera.altura / 2 }));
    if (Math.max(Math.abs(meio.x - ancora.x), Math.abs(meio.y - ancora.y)) > LONGE_DA_ANCORA) {
      ancora = meio;
      efeitos.limpar();
      desenhados.forEach(posicionar);
      if (alvo.visible) marcarAlvo(null);
    }

    const naTela = [centro, camera.largura / zoom, camera.altura / zoom, ALTURA_DAS_COISAS] as const;
    const deLonge = zoom < ZOOM_DA_FAZENDA;
    const visiveis = deLonge ? deSempre.filter((l) => loteAparece(l, ...naTela)) : lotesVisiveis(...naTela);
    if (deLonge) {
      const inteiros = new Set(visiveis.map(chaveDoLote));
      mato.mostrar(camera, linhaVisivel(LOTE_DA_SEDE.y, ...naTela).filter((l) => !inteiros.has(chaveDoLote(l))));
    } else mato.mostrar(null);
    // Quem desenha o quintal todo é o lote da casa, mesmo com só a beira dele na tela.
    if (visiveis.some((v) => LOTES_DO_QUINTAL.has(chaveDoLote(v))) && !visiveis.some((v) => mesmoLugar(v, LOTE_DA_SEDE))) visiveis.push(LOTE_DA_SEDE);
    const ficam = new Set(visiveis.map(chaveDoLote));
    for (const item of [...desenhados.values()]) if (!ficam.has(item.chave)) guardar(item);

    let entrou = false;
    const faltam = visiveis.filter((l) => !desenhados.has(chaveDoLote(l)));
    const devagar = aosPoucos && desenhados.size > 0;
    if (devagar) {
      // O quintal é desenhado pelo lote da casa: ele vem antes dos vizinhos.
      const longe = (l: EnderecoLote) => (mesmoLugar(l, LOTE_DA_SEDE) ? -1 : Math.hypot(l.x - meio.x, l.y - meio.y));
      faltam.sort((a, b) => longe(a) - longe(b));
    }
    const ate = agora() + MONTAR_MS;
    faltaMontar = false;
    for (const endereco of faltam) {
      if (devagar && entrou && agora() > ate) {
        faltaMontar = true;
        break;
      }
      const pronto = guardados.get(chaveDoLote(endereco));
      const item = pronto ?? montar(endereco);
      if (pronto) {
        guardados.delete(pronto.chave);
        pronto.atualizar(regras.lote(jogo.estado, endereco), tempo());
      }
      naturezaEm = 0;
      posicionar(item);
      item.ajustarPlaca(zoom);
      desenhados.set(item.chave, item);
      chao.addChild(item.chao);
      sombras.addChild(item.sombras);
      coisas.addChild(item.coisas);
      alertas.addChild(item.alerta);
      relogios.addChild(item.relogios);
      item.sede?.mostrar(vidaNaSede());
      if (item.sede) porBandeirinhas(item);
      entrou = true;
    }
    if (entrou) {
      // Lotes do fundo primeiro, para os da frente cobrirem. O da casa vem depois do que está ao lado, porque o quintal avança nele.
      const ordem = [...desenhados.values()].sort((a, b) => a.canto.y - b.canto.y || Number(a.sede !== null) - Number(b.sede !== null));
      ordem.forEach((item, i) => {
        chao.setChildIndex(item.chao, i);
        coisas.setChildIndex(item.coisas, i);
      });
      // As peças novas já saem com o anel e o contorno: esperar a próxima conta era aparecerem depois.
      contar();
    }
    if (!faltaMontar) aosPoucos = false;
    const onde = `${centro.x},${centro.y},${zoom},${camera.largura},${camera.altura}`;
    if (onde !== parada) {
      parada = onde;
      paradaDesde = agora();
      const [largura, altura] = [camera.largura / zoom, camera.altura / zoom];
      vizinhos = deLonge ? [] : lotesVisiveis(centro, largura * 1.7, altura * 1.5, ALTURA_DAS_COISAS).filter((l) => !ficam.has(chaveDoLote(l)));
      if (vizinhos.length > LOTES_GUARDADOS) vizinhos = [];
    }
    if (zoom !== zoomDasPlacas) {
      zoomDasPlacas = zoom;
      for (const item of desenhados.values()) item.ajustarPlaca(zoom);
    }
  }

  // ---------- o que continua depois do gesto ----------
  const deslize = new Deslize();
  /** Zoom pedido na roda do mouse e ainda não feito. `resta` é o logaritmo do fator. */
  let roda: { em: Ponto; resta: number; quando: number } | null = null;

  /** O gesto acabou agora mesmo e o mapa ainda termina de chegar. Nada disto começa sem o jogador. */
  function continuar(): void {
    const t = agora();
    if (deslize.ativo) {
      camera.mover({ x: 0, y: 0 }, deslize.avancar(t));
      sujo = aosPoucos = true;
    }
    if (roda) {
      const parte = Math.abs(roda.resta) < 0.002 ? roda.resta : roda.resta * (1 - falta(t - roda.quando, RODA.demora));
      const antes = camera.zoom;
      camera.mover(roda.em, roda.em, Math.exp(parte));
      const noLimite = camera.zoom === antes && parte !== 0;
      roda = parte === roda.resta || noLimite ? null : { ...roda, resta: roda.resta - parte, quando: t };
      sujo = aosPoucos = true;
    }
  }

  function pararOMapa(): void {
    deslize.parar();
    roda = null;
    aosPoucos = false;
  }

  // ---------- a sede e a caminhonete ----------
  function vidaNaSede(): VidaNaSede {
    const { casa, galinheiro, bichos: criacao } = jogo.estado;
    const t = tempo();
    return {
      casa,
      paiol: jogo.estado.negocio ? tamanhoDoPaiol(jogo.estado.negocio.nivelDoPaiol) : null,
      arrumado: galinheiro.arrumado,
      total: galinheiro.galinhas.length,
      galinhas: galinheiro.galinhas.slice(0, GALINHAS).map((g) => (g.comeu && t - g.comeu.quando < COMENDO_MS ? 'comendo' : regras.situacaoDaGalinha(g, t))),
      ovos: regras.ovosNoNinho(jogo.estado, t),
      alojamento: jogo.estado.gente?.alojamento ?? 0,
      esterqueira: Object.keys(criacao?.lugares ?? {}).length > 0,
      folhaNova: figuras.enfeite('cenario/alojamento') !== null,
      jardim: GUARDA_DA_CASINHA.every((g) => figuras.enfeite(g.figura) !== null),
      fora: PREDIOS.filter((p) => jogo.estado.sede?.predios[p]),
      folhaGrande: casa >= NIVEL_DO_SOBRADO && figuras.enfeite('cenario/sobrado') !== null,
    };
  }

  /** Ovo, fome e fim da refeição chegam só com o tempo, sem ação nenhuma. */
  function mostrarSede(): void {
    const item = desenhados.get(chaveDoLote(LOTE_DA_SEDE));
    if (item?.sede?.mostrar(vidaNaSede())) sujo = item.avisosVelhos = true;
    if (viverPredios()) sujo = true;
    if (item?.sede && porBandeirinhas(item)) sujo = true;
  }

  const porBandeirinhas = (item: LoteNoMapa): boolean => bandeirinhas.mostrar(jogo.estado.metas?.feitas ?? 0, item);

  const viverPredios = (): boolean => jogo.estado.sede !== undefined && predios.mover(jogo.estado, vidaNaSede(), (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null);

  /** Os avisos de colher desviam das placas e construções de todos os lotes na tela. */
  function porAvisos(): void {
    const itens = [...desenhados.values()];
    if (!itens.some((i) => i.avisosVelhos)) return;
    const todos = itens.flatMap((i) => i.obstaculos().map((o) => ({ o, canto: i.canto })));
    for (const item of itens) {
      item.avisar(todos.map(({ o, canto }) => new Rectangle(o.x + canto.x - item.canto.x, o.y + canto.y - item.canto.y, o.width, o.height)));
    }
  }

  /** A viagem que o desfazer tirou da fazenda continua só no desenho, até a caminhonete chegar. */
  let desfeita: { saiu: number; dura: number; aos: number } | null = null;
  /** Até onde esta viagem vai: escolhido na saída, para ela fazer a volta fora da tela. */
  let destino: { saiu: number; longe: number } | null = null;
  let ondeEsta: Ponto = VAGA;
  let naRua = false;
  let ultimaPoeira = 0;
  /** Quando começa o último cavalo de pau, no relógio do jogo: a marca e a poeira ficam depois que a viagem acaba. */
  let manobraEm: number | null = null;

  const viagemNoEstado = (estado: Estado) => {
    const volta = regras.viagemVoltaEm(estado);
    return estado.viagem && volta !== null ? { saiu: estado.viagem.saiuEm as number, dura: volta - estado.viagem.saiuEm } : null;
  };

  function longeDaTela(): number {
    for (let x = Math.max(LONGE_MINIMO, PORTEIRA.x + 6); x < LONGE_MAXIMO; x += 2) {
      const p = camera.naTela(naSede({ x, y: VAGA.y }));
      if (p.x > camera.largura + 150 || p.y > camera.altura + 150) return x + 3;
    }
    return LONGE_MAXIMO;
  }

  function partir(carga: Produtos): void {
    desfeita = null;
    // Carga mista: um de cada cultura por vez, até encher.
    const frutas = [0, 1, 2, 3].flatMap((i) => PRODUTOS.filter((c) => (carga[c] ?? 0) > i).flatMap((c) => ((TODAS_AS_CULTURAS as readonly string[]).includes(c) ? figuras.enfeite(`planta/${c as IdCultura}/3`) : figuras.enfeite(`colheita/${c}` as NomeDaFigura)) ?? []));
    const p = naCamada(naSede(VAGA));
    efeitos.carregou({ x: p.x - 42, y: p.y - 52 }, frutas.slice(0, 8));
  }

  /** Põe a caminhonete no lugar de agora. Devolve se o desenho mudou. */
  function dirigir(): boolean {
    const t = tempo();
    let viagem = viagemNoEstado(jogo.estado);
    let aos: number | null = null;
    if (desfeita && t - desfeita.saiu < fimDaViagem(desfeita.dura, desfeita.aos)) [viagem, aos] = [desfeita, desfeita.aos];
    else desfeita = null;
    if (viagem && destino?.saiu !== viagem.saiu) destino = { saiu: viagem.saiu, longe: longeDaTela() };
    const cavalo = !calmo() && figuras.giro(0, jogo.estado.casa >= NIVEL_DO_CAMINHAO) !== null;
    let onde = ondeVai(viagem ? t - viagem.saiu : -1, viagem?.dura ?? 1, aos, destino?.longe, cavalo);
    if (aos !== null || calmo()) manobraEm = null;
    else if (viagem && cavalo) manobraEm = viagem.saiu + inicioDaManobra(viagem.dura);
    const ha = manobraEm === null ? null : t - manobraEm;
    if (ha !== null && ha >= RASTRO_MS) manobraEm = null;
    const rastro = caminhonete.rastro(ha === null || ha < 0 ? null : ha);
    naRua = viagem !== null && t - viagem.saiu < fimDaViagem(viagem.dura, aos);
    // Com menos movimento pedido, ela não anda: fica na vaga, e o botão conta que ela saiu.
    if (calmo()) onde = { ...onde, lugar: VAGA, virada: { x: 1, y: 0 }, sequencia: 'parada' };
    ondeEsta = onde.lugar;
    // Fica por cima do lote em que está e por baixo do que vem na frente dele.
    const embaixo = desenhados.get(chaveDoLote({ x: LOTE_DA_SEDE.x + Math.floor(onde.lugar.x / LADO_DO_LOTE), y: LOTE_DA_SEDE.y }));
    if (embaixo) {
      const c = naCamada(cantoDoLote(LOTE_DA_SEDE));
      caminhonete.rua.position.set(c.x, c.y);
      if (caminhonete.rua.parent !== coisas) coisas.addChild(caminhonete.rua);
      const i = coisas.getChildIndex(embaixo.coisas);
      const atual = coisas.getChildIndex(caminhonete.rua);
      if (atual !== i + 1) coisas.setChildIndex(caminhonete.rua, atual < i ? i : i + 1);
    }
    if (!caminhonete.dirigir(onde, horaDaVida(), jogo.estado.casa >= NIVEL_DO_CAMINHAO)) return rastro;
    if (!emPausa() && onde.sequencia === 'andando' && onde.volta === undefined && agora() - ultimaPoeira > POEIRA_MS) {
      ultimaPoeira = agora();
      const { lugar, virada } = onde;
      efeitos.poeira(naCamada(naSede({ x: lugar.x - virada.x * 0.9, y: lugar.y - virada.y * 0.9 })));
    }
    return true;
  }

  /** O que da sede está debaixo do dedo. A conta é na tela, com o meio de cada desenho um pouco acima do pé. */
  function coisaNa(ponto: Ponto): CoisaDaSede | null {
    const t = agora();
    const vida = vidaNaSede();
    const alvos: [CoisaDaSede, Ponto, number, number][] = [
      ['casa', aqui.casa, 110, 170],
      ['galinheiro', aqui.galinheiro, 70, 130],
      // O balão de "Arrumar" também é o galinheiro.
      ...(vida.arrumado ? [] : ([['galinheiro', aqui.galinheiro, ALTURA_DO_CONSERTO + 38, 90]] as [CoisaDaSede, Ponto, number, number][])),
      ['ninho', ninho(), 20, 62],
      ['comedouro', comedouro(), 16, 70],
      ['caminhonete', VAGA, 50, 110],
      ...(vida.paiol ? ([['paiol', ondeFica(jogo.estado, 'paiol'), 70, 120], ['quadro', aqui.quadro, 55, 80]] as [CoisaDaSede, Ponto, number, number][]) : []),
      ...(vida.esterqueira ? ([['esterqueira', ondeFica(jogo.estado, 'esterqueira'), 30, 80]] as [CoisaDaSede, Ponto, number, number][]) : []),
      ...vida.galinhas.map((s, i): [CoisaDaSede, Ponto, number, number] => ['galinha', ondeAnda(i, t, s).lugar, 25, 48]),
    ];
    let melhor: CoisaDaSede | null = null;
    let menor = 1;
    for (const [coisa, em, sobe, raio] of alvos) {
      const p = camera.naTela(naSede(em));
      const distancia = Math.hypot(ponto.x - p.x, ponto.y - (p.y - sobe * camera.zoom)) / Math.max(24, raio * camera.zoom);
      if (distancia < menor) [melhor, menor] = [coisa, distancia];
    }
    return melhor;
  }

  /** Quanto o último desenho custou, visto de fora: a placa trabalha sem avisar. */
  let custo = 0;
  let desenhouEm = -Infinity;
  let medirCusto = false;
  let ruaMudou = false;

  let arrumados = 0;
  function quadro(): void {
    const t = agora();
    if (medirCusto) custo = t - desenhouEm;
    medirCusto = false;
    viver();
    continuar();
    ruaMudou = dirigir() || ruaMudou;
    if (jogo.estado.gente && viverGente()) ruaMudou = true;
    if (viverBichos()) ruaMudou = true;
    if (viverCampo()) ruaMudou = true;
    if (viverIndustria()) ruaMudou = true;
    if (viverNatureza()) ruaMudou = true;
    if (t - arrumados > GENTE_MS) {
      arrumados = t;
      if (viverPredios()) ruaMudou = true;
    }
    if (efeitos.ativos) sujo = true;
    const antes = seguido;
    seguido = null;
    if (!sujo) {
      adiantar();
      if (!luva.ativa && !ruaMudou) return;
      // Aparelho sem fôlego: a luva que termina de chegar e a caminhonete cedem a vez ao dedo. Elas são conta do
      // tempo, então não se atrasam: só aparecem em menos quadros.
      if (custo > SEM_FOLEGO_MS && t - desenhouEm < custo * 2) return;
    }
    arrumarLotes();
    porAvisos();
    if (viverNatureza()) sujo = true; // lote que acabou de entrar já sai com a obra dele
    dirigir(); // se a sede acabou de entrar na tela, a caminhonete já entra no lugar certo
    efeitos.avancar();
    luva.avancar();
    const c = cantoDoLote(ancora);
    const [x, y] = [(c.x - camera.centro.x) * camera.zoom + camera.largura / 2, (c.y - camera.centro.y) * camera.zoom + camera.altura / 2];
    for (const camada of camadasDoMapa) {
      camada.position.set(x, y);
      camada.scale.set(camera.zoom);
    }
    relogios.visible = camera.zoom >= ZOOM_DE_PERTO;
    // Com "reduzir movimento" nada passa; em aparelho sem fôlego, cedem a vez ao jogo.
    comNuvem = nuvens.mover(horaDaVida(), camera, !calmo() && !nivel.qualidade.noUltimo, naCamada);
    const viagem = viagemNoEstado(jogo.estado);
    const andou = viagem && tempo() < viagem.saiu + viagem.dura ? (tempo() - viagem.saiu) / viagem.dura : null;
    encher(figuras, anelDaCaminhonete, andou);
    const onde = naCamada(naSede(ondeEsta));
    anelDaCaminhonete.position.set(onde.x, onde.y - 120);
    contornar();
    desenhouEm = agora();
    medirCusto = true;
    // Trocar a resolução limpa a tela: troca aqui, para o desenho novo sair no mesmo instante, sem piscar.
    const nova = nivel.automatica && antes !== null ? nivel.qualidade.registrar(desenhouEm - antes) : null;
    if (nova !== null) app.renderer.resize(app.screen.width, app.screen.height, nova);
    seguido = desenhouEm;
    app.render();
    ruaMudou = false;
    // Depois do último passo de um efeito ainda falta um quadro, com tudo no lugar.
    sujo = efeitos.ativos || faltaMontar;
  }

  let gentes = 0;
  /** Na vista de longe gente e bicho são pontos: um passo mais folgado poupa remontar a fazenda inteira. */
  const passoDaGente = () => (camera.zoom < ZOOM_DE_LONGE ? GENTE_MS * 4 : GENTE_MS);
  /** Os ajudantes andam no mesmo passo do enfeite; fora da tela não se desenham. */
  function viverGente(): boolean {
    const t = agora();
    if (t - gentes < passoDaGente()) return false;
    gentes = t;
    return gente.mover(jogo.estado, {
      t: horaDaVida(),
      tempo: tempo(),
      pintando: pintura?.ajudante ?? null,
      vendo: [areaDoPainel, areaApontada],
      zoom: camera.zoom,
      nome: (i) => nomeDoAjudante(jogo.estado, i),
      noTrator: (i) => campo.motorista(i),
      lote: (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null,
      naCamada: (p) => naCamada(paraMundo(p)),
      aVista: (p) => {
        const { x, y } = camera.naTela(paraMundo(p));
        return x > -80 && x < camera.largura + 80 && y > -40 && y < camera.altura + 160;
      },
      ancora: chaveDoLote(ancora),
    });
  }

  let criados = 0;
  /** A folha da terra adubada chegou depois de o lote ser desenhado: veste de novo uma vez. */
  let comAdubo = false;
  /** Os bichos andam no mesmo passo do enfeite. Sem licença de bicho, não há o que fazer. */
  function viverBichos(): boolean {
    const t = agora();
    if (t - criados < passoDaGente()) return false;
    criados = t;
    let mudou = false;
    if (!comAdubo && jogo.estado.bichos && figuras.enfeite('terra/adubado')) {
      comAdubo = true;
      for (const item of desenhados.values()) mudou = item.atualizar(item.lote, tempo()) || mudou;
      mostrarSede();
    }
    return (
      criacao.mover(jogo.estado, {
        t: horaDaVida(),
        tempo: tempo(),
        zoom: camera.zoom,
        lote: (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null,
        naCamada: (p) => naCamada(p),
        ancora: chaveDoLote(ancora),
      }) || mudou
    );
  }

  let fabricado = 0;
  let comCafe = false;
  let usouAsFabricas = false;
  const usaAsFabricas = (e: Estado) => !!e.industria || !!e.negocio?.licencas.includes('cafe');
  function viverIndustria(): boolean {
    const t = agora();
    // Desfeita a primeira, o desenho ainda precisa sair.
    usouAsFabricas ||= usaAsFabricas(jogo.estado);
    if (!usouAsFabricas || t - fabricado < passoDaGente()) return false;
    fabricado = t;
    figuras.chamarFabricas();
    // A folha chegou: o café que a cana guardava o lugar aparece.
    if (!comCafe && figuras.enfeite('planta/cafe/0')) {
      comCafe = true;
      if (Object.values(jogo.estado.lotes).some((l) => l.quadrados.some((q) => q.planta?.cultura === 'cafe'))) tirarTodos();
      sujo = true;
    }
    caminhonete.marcar(jogo.estado.industria?.marca ?? null);
    return industria.mover(jogo.estado, {
      t: horaDaVida(),
      zoom: camera.zoom,
      lote: (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null,
      naCamada: (p) => naCamada(p),
    });
  }

  let naturezaEm = 0;
  let usouANatureza = false;
  let aguaEm = -Infinity;
  let temAgua = false;
  const mapaDaVista = () => (campo.vista?.mapa === undefined || campo.vista.mapa === 'setores' ? null : campo.vista.mapa);
  const cenaDaNatureza = (): CenaDaNatureza => ({
    t: horaDaVida(),
    zoom: camera.zoom,
    perto: camera.zoom >= ZOOM_DE_PERTO,
    longe: camera.zoom < ZOOM_DE_LONGE,
    temAgua,
    mapa: mapaDaVista(),
    ancora: chaveDoLote(ancora),
    lote: (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null,
    naCamada: (p) => naCamada(p),
    aVista: (p) => {
      const { x, y } = camera.naTela(paraMundo(p));
      return x > -120 && x < camera.largura + 120 && y > -60 && y < camera.altura + 320 * camera.zoom + 60;
    },
  });
  /** Obras, prévia e mapa colorido, em passo folgado: mais ainda na vista de longe. */
  function viverNatureza(): boolean {
    const t = agora();
    const { estado } = jogo;
    const obras = estado.natureza?.obras.length ?? 0;
    // Desfeita a primeira, o desenho ainda precisa sair.
    usouANatureza ||= obras > 0 || natureza.temPrevia || mapaDaVista() !== null;
    if (!usouANatureza || t - naturezaEm < (camera.zoom < ZOOM_DE_LONGE ? NATUREZA_MS * 4 : NATUREZA_MS)) return false;
    naturezaEm = t;
    if (obras || natureza.temPrevia) figuras.chamarNatureza();
    // A conta da água é cara numa fazenda grande: de vez em quando basta, e só com irrigador.
    if (t - aguaEm > 2000 && estado.natureza?.obras.some((o) => o.tipo === 'irrigador')) {
      aguaEm = t;
      temAgua = (regras.situacaoDaNatureza(estado, tempo())?.agua.tem ?? 0) > 0;
    }
    return natureza.mover(estado, cenaDaNatureza());
  }

  let cuidados = 0;
  /** A fazenda usa algum desenho do campo, ou está para usar. */
  const usaOCampo = (e: Estado) =>
    campo.vista !== null || !!(e.campo && (e.campo.estradas.length || e.campo.arvores.length || e.campo.tratores.length || e.campo.carreta !== null)) || !!(e.bichos && (e.bichos.esterqueira || e.bichos.niveis || e.bichos.mais));
  let trechosDe: readonly string[] | null = null;
  let achados: Ponto[] = [];
  /** Cada trecho de rua que não chega na casa ganha um aviso só, até quatro. */
  function trechos(): { soltas: readonly string[]; trechosSoltos: readonly Ponto[] } {
    const soltas = regras.ruasSoltas(jogo.estado);
    if (soltas !== trechosDe) {
      trechosDe = soltas;
      achados = [];
      const resta = new Set(soltas);
      for (const comeco of soltas) {
        if (!resta.delete(comeco) || achados.length >= 4) continue;
        const [x, y] = comeco.split(',').map(Number) as [number, number];
        achados.push({ x: x + 0.5, y: y + 0.5 });
        const fila = [comeco];
        for (const texto of fila) {
          const [a, b] = texto.split(',').map(Number) as [number, number];
          for (const v of [`${a + 1},${b}`, `${a - 1},${b}`, `${a},${b + 1}`, `${a},${b - 1}`]) if (resta.delete(v)) fila.push(v);
        }
      }
    }
    return { soltas, trechosSoltos: achados };
  }

  function viverCampo(): boolean {
    const t = agora();
    if (!jogo.estado.campo || t - cuidados < GENTE_MS) return false;
    cuidados = t;
    if (usaOCampo(jogo.estado)) figuras.chamarCampo();
    return campo.mover(jogo.estado, {
      t: horaDaVida(),
      tempo: tempo(),
      zoom: camera.zoom,
      lote: (endereco) => desenhados.get(chaveDoLote(endereco)) ?? null,
      naCamada: (p) => naCamada(p),
      ancora: chaveDoLote(ancora),
      painel: (setor) => regras.painelDoSetor(jogo.estado, setor, tempo()),
      ...trechos(),
      carretaVolta: regras.carretaVoltaEm(jogo.estado),
    });
  }

  /** O que está debaixo do ponteiro ou do dedo, se tiver contorno. */
  let apontado: Sprite | null = null;
  let largou: ReturnType<typeof setTimeout> | null = null;
  /** Força do contorno que chama sozinho, no instante de agora. */
  let pulso = 0.7;
  let chamando: Sprite[] = [];

  function figuraDa(coisa: CoisaDaSede): Sprite | null {
    if (coisa === 'caminhonete') return caminhonete.corpo;
    const sede = desenhados.get(chaveDoLote(LOTE_DA_SEDE))?.sede;
    if (coisa === 'paiol' || coisa === 'esterqueira') {
      const fora = predios.figura(coisa);
      if (fora) return fora.corpo;
    }
    if (!sede) return null;
    if (coisa === 'ninho') return sede.ninho;

    return coisa === 'casa' || coisa === 'galinheiro' || coisa === 'paiol' || coisa === 'quadro' || coisa === 'esterqueira' ? sede.construcao(coisa).corpo : null;
  }

  function figuraEm(ponto: Ponto): Sprite | null {
    const ajudante = gente.quemEsta(ponto, (p) => camera.naTela(paraMundo(p)), camera.zoom);
    if (ajudante !== null) return gente.corpo(ajudante);
    const coisa = coisaNa(ponto);
    if (coisa) return figuraDa(coisa);
    const lugar = bichoEm(ponto);
    if (lugar) return criacao.figura(lugar.o, lugar.quadrado);
    const fabrica = fabricaEm(ponto);
    if (fabrica) return industria.figura(fabrica.fabrica);
    const obra = obraEm(ponto);
    if (obra !== null) return natureza.figura(obra);
    for (const item of desenhados.values()) {
      for (const { figura } of item.precos) {
        const p = figura.toGlobal({ x: 0, y: 0 });
        if (Math.hypot(ponto.x - p.x, ponto.y - (p.y - 45 * camera.zoom)) < Math.max(28, 65 * camera.zoom)) return figura;
      }
    }
    return null;
  }

  const bichoEm = (ponto: Ponto) => criacao.quemEsta(jogo.estado, camera.noChao(ponto), ponto, (p) => camera.naTela(p), camera.zoom);

  const fabricaEm = (ponto: Ponto) => (camera.zoom < ZOOM_DE_LONGE ? null : industria.quemEsta(camera.noChao(ponto), ponto, (p) => camera.naTela(p), camera.zoom));

  const obraEm = (ponto: Ponto) => (camera.zoom < ZOOM_DE_LONGE ? null : natureza.quemEsta(camera.noChao(ponto), ponto, (p) => camera.naTela(p), camera.zoom));
  const noPior = (ponto: Ponto) => mapaDaVista() !== null && natureza.noPior(ponto, (p) => camera.naTela(p), camera.zoom);

  function apontar(figura: Sprite | null): void {
    if (largou !== null) clearTimeout(largou);
    largou = null;
    if (figura === apontado) return;
    apontado = figura;
    const quem = jogo.estado.gente?.ajudantes.findIndex((_, i) => figura !== null && gente.corpo(i) === figura) ?? -1;
    areaApontada = quem < 0 ? null : quem;
    gentes = 0;
    sujo = true;
  }

  /** O que tem coisa para fazer agora. */
  function chamados(): Sprite[] {
    const { estado } = jogo;
    const t = tempo();
    const livre = estado.moedas - regras.reservado(estado);
    const tem = (preco: number | null | undefined) => preco !== null && preco !== undefined && preco <= livre;
    const lista: (Sprite | null)[] = [];
    if (!estado.galinheiro.arrumado) lista.push(figuraDa('galinheiro'));
    else if (regras.ovosNoNinho(estado, t) > 0) lista.push(figuraDa('ninho'));
    if (!estado.viagem && regras.pedidos(estado, t).some((p) => p.jaChegou && Object.keys(p.falta).length === 0)) lista.push(figuraDa('quadro'));
    if (MELHORIAS.some((m) => tem(regras.precoDaMelhoria(estado, m))) || tem(regras.proximaCasa(estado)?.preco)) lista.push(figuraDa('casa'));
    for (const item of desenhados.values()) for (const { figura, preco } of item.precos) if (tem(preco)) lista.push(figura);
    return [...lista.filter((s) => s !== null), ...criacao.chamando(), ...industria.chamando()];
  }

  function contornar(): void {
    const perto = camera.zoom >= ZOOM_DE_PERTO;
    const lista = perto ? chamando.filter((f) => f !== apontado).map((figura) => ({ figura, forca: pulso })) : [];
    // No mapa de água, as obras de água ficam em destaque, de perto e de longe.
    const destaques = mapaDaVista() === 'agua' ? natureza.destaques(OBRAS_DA_AGUA, cenaDaNatureza()).filter((f) => f !== apontado).map((figura) => ({ figura, forca: 1 })) : [];
    contornos.mostrar(apontado ? [...lista, ...destaques, { figura: apontado, forca: 1 }] : [...lista, ...destaques]);
  }

  /** Um quarto por vez, sem repetir na mesma passada. */
  function pintarEm(ponto: Ponto, comeco: boolean): void {
    const q = inteiro(camera.noChao(ponto));
    const lote = loteDoQuadrado(q);
    const [x, y] = [q.x - lote.x * LADO_DO_LOTE, q.y - lote.y * LADO_DO_LOTE];
    const chave: ChaveQuarto = `${lote.x},${lote.y}:${(x < LADO_DO_QUARTO ? 0 : 1) + (y < LADO_DO_QUARTO ? 0 : 2)}`;
    if (!comeco && chave === pintado) return;
    pintado = chave;
    if (eMeu(lote) && !QUINTAL_PADRAO.includes(chave)) pintura?.aoPassar(chave, comeco);
    sujo = true;
    gentes = 0;
  }

  const doPedido = desdeQueVi();
  /** Enche os anéis da sede e dos canteiros. */
  function contar(): void {
    const t = tempo();
    let mudou = false;
    for (const item of desenhados.values()) mudou = item.medir(t) || mudou;
    const sede = desenhados.get(chaveDoLote(LOTE_DA_SEDE))?.sede;
    if (sede) {
      const ovos = jogo.estado.galinheiro.galinhas.slice(0, GALINHAS).map((g) => {
        const bota = regras.botaEm(g);
        return g.comeu && bota !== null && t < bota ? (t - g.comeu.quando) / (bota - g.comeu.quando) : null;
      });
      const pedidos = regras.pedidos(jogo.estado, t).filter((p) => !p.jaChegou);
      const proximo = pedidos.length ? doPedido(Math.min(...pedidos.map((p) => p.chegaEm)), t) : null;
      mudou = sede.medir(ovos, proximo) || mudou;
    }
    const antes = chamando;
    chamando = chamados();
    if (antes.length !== chamando.length || antes.some((f, i) => f !== chamando[i])) mudou = true;
    if (mudou && camera.zoom >= ZOOM_DE_PERTO) sujo = true;
  }
  const contagem = setInterval(contar, 500);

  /** As plantas crescem sem ninguém mandar ação. */
  const crescimento = setInterval(() => {
    const t = tempo();
    for (const item of desenhados.values()) if (item.temPlanta && item.atualizar(item.lote, t)) sujo = true;
    mostrarSede();
  }, CRESCIMENTO_MS);

  let proximaVida = agora() + ESPERA_DO_ENFEITE_MS; // primeiro o jogo abre e responde ao dedo
  let enfeitou = 0;
  function viver(): void {
    const t = agora();
    if (enfeitou > 0) {
      // Quanto o quadro passado custou, visto de fora: a placa trabalha sem avisar.
      proximaVida = enfeitou + Math.max(VIDA_MS, (t - enfeitou) / PARTE_DO_ENFEITE);
      enfeitou = 0;
    }
    if (t < proximaVida || calmo() || emPausa()) return;
    const sede = desenhados.get(chaveDoLote(LOTE_DA_SEDE))?.sede;
    sede?.mexer(t);
    // Todos os avisos balançam juntos, e o brilho acende um instante a cada dois segundos. De longe o
    // balanço é de um pixel e redesenharia o mapa inteiro sem parar: ficam quietos.
    const perto = camera.zoom >= ZOOM_DE_PERTO;
    alertas.y = perto ? -7 * Math.abs(Math.sin(t / 260)) : 0;
    const brilha = perto && t % 2000 < 300;
    let avisando = false;
    for (const item of desenhados.values()) {
      item.brilhos.visible = brilha;
      avisando ||= perto && item.avisando;
    }
    let ventou = false;
    // De longe o balanço não se vê: não gasta.
    if (camera.zoom >= ZOOM_DO_VENTO) for (const item of desenhados.values()) ventou = item.ventar(t) || ventou;
    proximaVida = t + VIDA_MS;
    const chama = perto && chamando.length > 0;
    pulso = 0.3 + 0.6 * Math.abs(Math.sin(t / 450));
    const soNuvem = comNuvem && t - toque < NUVEM_SEM_TOQUE_MS && t - desenhouEm >= NUVEM_SOZINHA_MS;
    if (!sede && !ventou && !avisando && !chama && !soNuvem) return;
    enfeitou = t;
    sujo = true;
  }

  const chamarGente = (): void => {
    figuras.chamarGente();
    figuras.chamar('cenario/alojamento');
  };

  // ---------- o jogo mudou ----------
  function aoMudar({ acao, antes, estado, eventos }: Mudanca): void {
    const voltou = acao.tipo === 'desfazer';
    if (estado.casa >= NIVEL_DA_FOLHA) figuras.chamarSede();
    if (estado.gente) chamarGente();
    if (estado.gente !== antes.gente) gentes = 0;
    if (estado.campo !== antes.campo) {
      cuidados = 0;
      sujo = true;
    }
    if (estado.industria !== antes.industria) {
      fabricado = 0;
      sujo = true;
    }
    if (estado.natureza !== antes.natureza) {
      [naturezaEm, aguaEm] = [0, -Infinity];
      sujo = true;
    }
    if (estado.bichos) figuras.chamarBichos();
    if (estado.bichos !== antes.bichos) {
      criados = 0;
      // Antes da sede: a esterqueira nova entra junto.
      sujo = true;
    }
    for (const evento of eventos) anotarObra(evento);
    for (const evento of eventos) if (evento.tipo === 'abriuEstrada') campo.ganhou(regras.previaDaEstrada(antes, evento.quadrados).setores.filter((s) => s.depois > s.antes));
    if (!calmo()) {
      for (const e of eventos) {
        if (e.tipo === 'ajudanteFez') for (const q of e.quadrados ?? []) efeitos.poeira(naCamada(centroDo(q)));
      }
    }
    // Colhendo, o cesto enche quando a planta cai nele; vendendo ou desfazendo, na hora.
    if (eventos.some((e) => e.tipo === 'colheu') && !calmo()) enchendo ??= setTimeout(encherOCesto, CAI_NO_CESTO_MS);
    else if (estado.cesto !== antes.cesto || estado.melhorias !== antes.melhorias) {
      if (enchendo !== null) clearTimeout(enchendo);
      encherOCesto();
    }
    for (const evento of eventos) if (evento.tipo === 'caminhoneteSaiu') partir(evento.itens);
    for (const evento of eventos) responderNaSede(evento);
    if (voltou) {
      const havia = viagemNoEstado(antes);
      // A venda desfeita: ela volta de onde estiver, com a carga.
      if (havia && !estado.viagem && regras.viagemVoltaEm(antes)! > tempo()) desfeita = { ...havia, aos: tempo() - havia.saiu };
      gesto.interromper(); // o dedo que ainda está na tela não continua o que acabou de ser desfeito
      efeitos.limpar();
    }
    const comprouTerra = !calmo() && eventos.some((e) => e.tipo === 'comprouQuarto' || e.tipo === 'comprouLote');
    // Uma rua que chega no quintal, ou sai dele, abre ou fecha a cerca.
    const mudouABeira = estado.campo?.estradas !== antes.campo?.estradas && ruasNaBeira(estado) !== ruasNaBeira(antes);
    if (comprouTerra || (mudouABeira && !calmo() && !voltou)) refazerComObra();
    else if (estado.quartos !== antes.quartos || mudouABeira) {
      efeitos.limpar();
      tirarTodos();
    } else if (estado.lotes !== antes.lotes) {
      if (terrasMudaram(antes, estado)) {
        // Cercas, placas e preços mudam em volta. É raro: refaz os que estão na tela.
        efeitos.limpar();
        tirarTodos();
      } else {
        const visuais = eventos.map(oQueHavia);
        const t = tempo();
        for (const item of desenhados.values()) {
          const guardado = loteGuardado(estado, item.lote);
          if (!guardado || guardado === item.lote) continue;
          const havia = item.lote;
          item.atualizar(guardado, t);
          if (voltou) mostrarVolta(item, havia);
        }
        eventos.forEach((evento, i) => responder(evento, visuais[i]!));
      }
    }
    const obras = calmo() ? [] : eventos.filter((e) => e.tipo === 'comprouGalinha' || OBRA[e.tipo] !== undefined || (e.tipo === 'mudouPredio' && !estado.sede?.predios[e.predio]));
    // A foto de antes, para a construção velha encolher.
    const sede = desenhados.get(chaveDoLote(LOTE_DA_SEDE));
    const fotos = obras.map((e) => {
      const qual = obraDe(e);
      return qual && e.tipo !== 'abriuOsPedidos' && sede?.sede ? foto(predioFora(qual)?.corpo ?? sede.sede.construcao(qual).corpo) : null;
    });
    const desenho = sede?.sede;
    const guardavam = desenho && eventos.some((e) => e.tipo === 'abriuOsPedidos') ? (['paiol', 'quadro'] as const).map((q) => foto(desenho.construcao(q).corpo)) : null;
    const caminhaoNovo = !calmo() && eventos.some((e) => e.tipo === 'melhorouCasa' && e.nivel === NIVEL_DO_CAMINHAO) && !naRua;
    const caminhonetaVelha = caminhaoNovo ? foto(caminhonete.corpo) : null;
    mostrarSede();
    contar();
    // O caminhão chega debaixo de fumaça, como as obras.
    if (caminhonetaVelha) {
      dirigir();
      fumacar(efeitos, caminhonete.corpo, caminhonete.corpo, caminhonetaVelha, naCamada(naSede(VAGA)), figuras.miudeza('nuvem'), 280);
    }
    if (sede?.sede) obras.forEach((e, i) => construir(sede, e, fotos[i] ?? null, guardavam));
    // A esterqueira chega junto com o primeiro lugar de bicho.
    if (sede?.sede && !calmo() && !voltou && !Object.keys(antes.bichos?.lugares ?? {}).length && Object.keys(estado.bichos?.lugares ?? {}).length) {
      const { corpo, sombra } = sede.sede.construcao('esterqueira');
      erguer(efeitos, corpo, sombra, { x: corpo.x + sede.coisas.x, y: corpo.y + sede.coisas.y });
    }
    for (const evento of eventos) if (evento.tipo === 'comprouMelhoria') luva.festejar(FERRAMENTA_DA_MELHORIA[evento.melhoria], { x: camera.largura / 2, y: camera.altura * 0.36 });
    sujo = true;
  }

  const FERRAMENTA_DA_MELHORIA = { mao: 'enxada', cesto: 'cesto', regador: 'regador' } as const;

  const foto = (s: Sprite): { textura: Texture; ax: number; ay: number; escala: number } => ({ textura: s.texture, ax: s.anchor.x, ay: s.anchor.y, escala: s.scale.x });

  /** Que construção cada acontecimento levanta ou reforma. */
  const OBRA: Partial<Record<Evento['tipo'], Construcao>> = {
    melhorouCasa: 'casa',
    arrumouGalinheiro: 'galinheiro',
    abriuOsPedidos: 'paiol',
    melhorouPaiol: 'paiol',
    trocouPedido: 'quadro',
    melhorouAlojamento: 'casinha0',
  };

  /** A última casinha: é nela que se vê o alojamento crescer. */
  const casinhaNova = (): Construcao => `casinha${Math.max(0, quantasCasinhas(jogo.estado.gente?.alojamento ?? 0, aqui.casinhas.length) - 1)}`;

  /** Do nível 6 em diante a obra é no detalhe que chega, e não na casa. */
  const obraDe = (e: Evento): Construcao | undefined => e.tipo === 'melhorouAlojamento' ? casinhaNova() : (e.tipo === 'melhorouCasa' && e.nivel > NIVEL_DO_CAMINHAO ? `detalhe${(e.nivel - NIVEL_DO_CAMINHAO - 1) % DETALHES_DA_CASA}` : OBRA[e.tipo]);

  /** O que é novo no lugar dos bichos sobe do chão quando o desenho for criado. */
  function anotarObra(evento: Evento): void {
    if (evento.tipo === 'posFabrica') industria.construir(evento.fabrica);
    if (evento.tipo === 'recebeuMeta') bandeirinhas.recebeu();
    if (evento.tipo === 'posObra' || evento.tipo === 'melhorouObra') natureza.construir(evento.id);
    if (evento.tipo === 'vendeuObra' && !calmo()) for (const q of casasDaObra({ tipo: evento.obra, x: evento.onde.x, y: evento.onde.y })) efeitos.poeira(naCamada(centroDo(q)));
    if (evento.tipo === 'mudouPredio') predios.construir(evento.predio);
    if (evento.tipo === 'comprouBicho') criacao.bichoNovo(evento.bicho, evento.numero);
    if (evento.tipo !== 'pos') return;
    const quarto = chaveDoQuarto(evento.onde);
    const primeiro = evento.lugar !== 'colmeia' && jogo.estado.bichos?.lugares[evento.lugar] === quarto;
    criacao.construir(evento.lugar === 'colmeia' ? `colmeia:${evento.onde.x},${evento.onde.y}` : primeiro ? evento.lugar : `${evento.lugar}@${quarto}`);
    if (primeiro && !evento.mudou) criacao.bichoNovo(evento.lugar === 'curral' ? 'vaca' : 'porco', 0);
  }

  const predioFora = (qual: Construcao) => (qual.startsWith('casinha') ? predios.figura('alojamento') : qual === 'paiol' || qual === 'esterqueira' ? predios.figura(qual) : null);
  /** Os desenhos de uma construção e o lugar dela na camada, esteja ou não no lote da casa. */
  function daObra(item: LoteNoMapa, qual: Construcao): { corpo: Sprite; sombra: Sprite; em: Ponto } {
    const fora = predioFora(qual);
    const { corpo, sombra } = fora ?? item.sede!.construcao(qual);
    const { coisas: dono } = fora?.dono ?? item;
    return { corpo, sombra, em: { x: corpo.x + dono.x, y: corpo.y + dono.y } };
  }

  function construir(item: LoteNoMapa, evento: Evento, velha: ReturnType<typeof foto> | null, guardavam: readonly ReturnType<typeof foto>[] | null): void {
    const sede = item.sede!;
    // Depois da última que se desenha, quem sai pela porta é ela: a chegada sempre se vê.
    const galinhaSai = (i: number, ms: number, espera = 0) => {
      const quem = Math.min(i, GALINHAS - 1);
      efeitos.obra(espera + ms, (k) => sede.chegar(quem, k < 1 ? Math.max(0, (k * (espera + ms) - espera) / ms) : null));
    };
    if (evento.tipo === 'comprouGalinha') return galinhaSai(evento.galinha, 1600);
    const levantar = (qual: Construcao) => {
      const { corpo, sombra, em } = daObra(item, qual);
      erguer(efeitos, corpo, sombra, em);
    };
    if (evento.tipo === 'abriuOsPedidos') {
      // A árvore e o canteiro que guardavam os lugares saem debaixo da fumaça.
      (['paiol', 'quadro'] as const).forEach((qual, i) => {
        const { corpo, sombra, em } = daObra(item, qual);
        if (guardavam) fumacar(efeitos, corpo, sombra, guardavam[i]!, em, figuras.miudeza('nuvem'), qual === 'paiol' ? 200 : 120);
        else levantar(qual);
      });
      return;
    }
    if (evento.tipo === 'trocouPedido') return levantar('quadro');
    if (evento.tipo === 'melhorouAlojamento') {
      // Casinha nova: a fumaça cobre o canteiro que guardava o lugar. Nas outras melhorias, a última se levanta de novo.
      const qual = casinhaNova();
      const { corpo, sombra, em } = daObra(item, qual);
      return velha && velha.textura !== corpo.texture ? fumacar(efeitos, corpo, sombra, velha, em, figuras.miudeza('nuvem'), 170) : levantar(qual);
    }
    if (evento.tipo === 'mudouPredio') {
      const prontas = quantasCasinhas(jogo.estado.gente?.alojamento ?? 0, aqui.casinhas.length);
      if (evento.predio !== 'alojamento') levantar(evento.predio);
      else for (let i = 0; i < prontas; i++) levantar(`casinha${i}`);
      return;
    }
    const { corpo, sombra, em } = daObra(item, obraDe(evento)!);
    if (velha) {
      if (evento.tipo === 'melhorouPaiol') reformar(efeitos, corpo, sombra, velha, em);
      else fumacar(efeitos, corpo, sombra, velha, em, figuras.miudeza('nuvem'), evento.tipo !== 'melhorouCasa' ? 250 : evento.nivel > NIVEL_DO_CAMINHAO ? 150 : evento.nivel >= NIVEL_DO_SOBRADO ? 340 : 300);
    }
    if (evento.tipo === 'arrumouGalinheiro') galinhaSai(0, 2200, FUMACA_MS); // sai depois que a fumaça baixa
  }

  /** Comprou terra: cercas e placas mudam em volta. Refaz os lotes e mostra o que saiu e o que entrou. */
  function refazerComObra(): void {
    efeitos.limpar();
    const antes = new Map<string, Marco>();
    for (const item of desenhados.values()) {
      for (const [chave, marco] of item.marcos) {
        marco.coisa.removeFromParent();
        marco.coisa.position.x += item.coisas.x;
        marco.coisa.position.y += item.coisas.y;
        antes.set(chave, marco);
      }
    }
    tirarTodos();
    arrumarLotes();
    const entram: Marco[] = [];
    const ficam = new Set<string>();
    for (const item of desenhados.values()) {
      for (const [chave, marco] of item.marcos) {
        if (antes.has(chave)) ficam.add(chave);
        else entram.push(marco);
      }
    }
    const saem: Marco[] = [];
    for (const [chave, marco] of antes) {
      if (ficam.has(chave)) marco.coisa.destroy({ children: true });
      else saem.push(marco);
    }
    cercar(efeitos, saem, entram);
  }

  /** Quanto a planta colhida leva para cair no cesto. */
  const CAI_NO_CESTO_MS = 400;
  let enchendo: ReturnType<typeof setTimeout> | null = null;

  function encherOCesto(): void {
    enchendo = null;
    luva.encher(arrumarNoCesto(jogo.estado.cesto, regras.tamanhoDoCesto(jogo.estado)));
    sujo = true;
  }

  /** Produtos que voam de um ponto a outro: do cesto ao paiol, ou de uma licença nova até as sementes. */
  function voar(produtos: readonly IdProduto[], de: Ponto, ate: () => Ponto): void {
    for (const produto of produtos.slice(0, 6)) {
      efeitos.proximoQuadrado();
      efeitos.colheu(de, figuras.enfeite(`colheita/${produto}` as Parameters<typeof figuras.enfeite>[0]), ate);
    }
  }

  function responderNaSede(evento: Evento): void {
    if (evento.tipo === 'recolheuDosBichos') {
      // Sai do lugar de cada um e vai para o alto, onde fica o paiol da conta.
      const { bichos: b } = jogo.estado;
      for (const [produto, n] of Object.entries(evento.itens) as [IdProduto, number][]) {
        const quarto = b?.lugares[produto === 'leite' ? 'curral' : 'chiqueiro'];
        const q = produto === 'mel' ? b?.colmeias[0] : quarto && quadradoDoQuarto(quarto, 14);
        if (q) voar(Array.from({ length: Math.min(3, n) }, () => produto), naCamada(centroDo(q)), () => naCamada(camera.noMundo({ x: camera.largura / 2, y: 40 })));
      }
    }
    if (evento.tipo === 'guardou') {
      const produtos = Object.entries(evento.itens).flatMap(([p, n]) => Array.from({ length: Math.min(2, n) }, () => p as IdProduto));
      voar(produtos, naCamada(camera.noMundo({ x: camera.largura / 2, y: camera.altura * 0.72 })), () => naCamada(naSede(ondeFica(jogo.estado, 'paiol'))));
      efeitos.racao(naCamada(naSede(ondeFica(jogo.estado, 'paiol'))), false);
    }
    if (evento.tipo === 'pegou') {
      const produtos = Object.entries(evento.itens).flatMap(([p, n]) => Array.from({ length: Math.min(3, n) }, () => p as IdProduto));
      voar(produtos, naCamada(naSede(ondeFica(jogo.estado, 'paiol'))), () => naCamada(camera.noMundo({ x: camera.largura / 2, y: 40 })));
    }
    if (evento.tipo === 'comprouLicenca') {
      voar([evento.cultura, evento.cultura, evento.cultura], naCamada(camera.noMundo({ x: camera.largura / 2, y: camera.altura * 0.4 })), () => naCamada(camera.noMundo({ x: camera.largura / 2, y: camera.altura - 40 })));
    }
    if (evento.tipo === 'alimentou') efeitos.racao(naCamada(naSede(comedouro())));
      }

  function mostrarVolta(item: LoteNoMapa, havia: Lote): void {
    havia.quadrados.forEach((quadrado, i) => {
      const lugar = quadrado !== item.lote.quadrados[i] && item.noQuadrado(i);
      if (!lugar) return;
      efeitos.proximoQuadrado();
      efeitos.voltou(naCamada(centroDo(quadradoDoIndice(item.lote, i))), lugar.corpo, lugar.chao);
    });
  }

  /** Figuras do quadrado antes da mudança: são elas que saem voando. */
  function oQueHavia(evento: Evento): { corpo: Peca | null; tralha: Peca | null } {
    const nada = { corpo: null, tralha: null };
    if (!('alvo' in evento)) return nada;
    const havia = desenhados.get(chaveDoLote(loteDoQuadrado(evento.alvo)))?.noQuadrado(indiceNoLote(evento.alvo));
    if (!havia) return nada;
    const foto = (s: Sprite | null): Peca | null => s && { textura: s.texture, ax: s.anchor.x, ay: s.anchor.y, escala: s.scale.x };
    return { corpo: havia.vazio ? null : foto(havia.corpo), tralha: foto(havia.tralha) };
  }

  function responder(evento: Evento, antes: { corpo: Peca | null; tralha: Peca | null }): void {
    if (!('alvo' in evento)) return;
    const item = desenhados.get(chaveDoLote(loteDoQuadrado(evento.alvo)));
    const lugar = item?.noQuadrado(indiceNoLote(evento.alvo));
    if (!lugar) return;
    const em = naCamada(centroDo(evento.alvo));
    efeitos.proximoQuadrado();
    switch (evento.tipo) {
      case 'limpou':
        return efeitos.limpou(em, antes.corpo, evento.tralha && antes.tralha, luva.lado, naCamada(naSede(VAGA)));
      case 'preparou':
      case 'adubou':
        return efeitos.preparou(em, lugar.chao);
      case 'plantou':
        return efeitos.plantou(em, lugar.corpo);
      case 'regou':
        return efeitos.regou(em, lugar.corpo);
      case 'colheu':
        return efeitos.colheu(em, antes.corpo, () => {
          const { x, y } = luva.lugar;
          return naCamada(camera.noMundo({ x, y: y - 26 })); // a boca do cesto
        });
    }
  }

  // ---------- a mão ----------
  let trabalho: { ponto: Ponto; ultimo: EnderecoQuadrado | null; parou: boolean } | null = null;

  const alcance = (ferramenta: Selecao['ferramenta']) => regras.alcance(jogo.estado, ferramenta);
  /** Terra dele, ou uma árvore antiga que ficou no quintal da casa: a fruta dela se colhe. */
  const eMeuQuadrado = (q: EnderecoQuadrado) => regras.eDoJogador(jogo.estado, q) || (noQuintalDaCasa(q) && !!jogo.estado.campo?.arvores.some((a) => q.x - a.x >= 0 && q.x - a.x <= 1 && q.y - a.y >= 0 && q.y - a.y <= 1));

  function marcarAlvo(ponto: Ponto | null): void {
    const { ferramenta } = selecao;
    const centro = ponto && ferramenta !== 'livre' ? inteiro(camera.noChao(ponto)) : null;
    const quadrados = centro ? quadradosAoAlcance(centro, alcance(ferramenta)).filter(eMeuQuadrado) : [];
    alvo.visible = quadrados.length > 0;
    while (alvo.children.length < quadrados.length) alvo.addChild(sprite(figuras.miudeza('alvo'), { x: 0, y: 0 }));
    alvo.children.forEach((marca, i) => {
      const q = quadrados[i];
      marca.visible = q !== undefined;
      if (q) marca.position.copyFrom(naCamada(centroDo(q)));
    });
    sujo = true;
  }

  function trabalharEm(quadrado: EnderecoQuadrado): void {
    if (!trabalho || trabalho.parou) return;
    if (trabalho.ultimo && mesmoLugar(trabalho.ultimo, quadrado)) return;
    const comeco = trabalho.ultimo === null;
    trabalho.ultimo = quadrado;

    const todos = quadradosAoAlcance(quadrado, alcance(selecao.ferramenta));
    const meus = todos.filter(eMeuQuadrado);
    // Fora da terra dele nada acontece, e o gesto segue: cerca, estrada, quintal ou lote alheio não o
    // encerram. Só quem começa ali ouve o porquê, das regras.
    if (meus.length === 0 && !comeco) return;
    for (const q of meus) {
      const item = desenhados.get(chaveDoLote(loteDoQuadrado(q)));
      if (item && quadradoNoLote(item.lote, q).planta) efeitos.balancou(item.noQuadrado(indiceNoLote(q))!.corpo);
    }
    const acao = acaoDaFerramenta(selecao, hora(), meus.length > 0 ? meus : todos);
    if (!acao) return;
    if (selecao.ferramenta === 'foice' && meus.length > 0) efeitos.cortou(naCamada(centroDo(quadrado)), luva.lado);
    for (const evento of jogo.executar(acao)) {
      if (evento.tipo === 'recusou') {
        // Sem dinheiro ou de cesto cheio, insistir no resto do gesto só repetiria o aviso.
        if (evento.motivo === 'faltaDinheiro' || evento.motivo === 'cestoCheio' || evento.motivo === 'semAdubo') trabalho.parou = true;
      } else luva.bater();
    }
    sujo = true;
  }

  let tracado: Ponto | null = null;
  const ouvintesDoToque = new Set<(toque: Toque) => void>();
  const gesto = new Gesto(
    {
      aoApontar(ponto) {
        luva.apontar(ponto);
        marcarAlvo(ponto);
      },
      aoComecarTrabalho(ponto) {
        if (pintura) return pintarEm(ponto, true);
        if (campo.vista?.traco) {
          const p = camera.noChao(ponto);
          tracado = p;
          campo.vista.traco(inteiro(p), true);
          return;
        }
        // Galinha, ninho e casa se tocam com qualquer coisa na mão: ali não há o que arar.
        const coisa = coisaNa(ponto);
        if (coisa || bichoEm(ponto) || fabricaEm(ponto) || obraEm(ponto) !== null || noPior(ponto)) return avisarToque(ponto, coisa);
        const p = camera.noChao(ponto);
        trabalho = { ponto: p, ultimo: null, parou: false };
        jogo.comecarGesto(); // a varrida inteira se desfaz de uma vez
        trabalharEm(inteiro(p));
      },
      aoTrabalhar(ponto) {
        if (pintura) return pintarEm(ponto, false);
        if (campo.vista?.traco) {
          const p = camera.noChao(ponto);
          if (tracado) for (const q of quadradosNoCaminho(tracado, p)) campo.vista.traco(q, false);
          tracado = p;
          return;
        }
        if (!trabalho) return;
        const p = camera.noChao(ponto);
        for (const q of quadradosNoCaminho(trabalho.ponto, p)) trabalharEm(q);
        trabalho.ponto = p;
      },
      aoPararTrabalho() {
        trabalho = null;
        tracado = null;
      },
      aoMoverMapa(de, para, fator) {
        apontar(null);
        camera.mover(de, para, fator);
        aosPoucos = true;
        deslize.anotar(de, para, fator, momento);
        marcarAlvo(null);
      },
      aoSoltarMapa() {
        if (!calmo()) deslize.soltar(momento);
      },
      aoTocar(ponto) {
        avisarToque(ponto, coisaNa(ponto));
      },
      aoLargar() {
        // No dedo o contorno fica um instante depois de soltar, para dar tempo de ver.
        if (largou !== null) clearTimeout(largou);
        largou = setTimeout(() => apontar(null), 250);
        luva.largar();
        marcarAlvo(null);
      },
    },
    () => pintura !== null || !!campo.vista?.traco || selecao.ferramenta !== 'livre',
  );

  function avisarToque(naTela: Ponto, coisa: CoisaDaSede | null): void {
    const quadrado = inteiro(camera.noChao(naTela));
    // Com a fazenda inteira na tela, gente e bicho são menores que o dedo: o toque é na área ou no lote.
    const aFazenda = camera.zoom < ZOOM_DA_FAZENDA;
    if (aFazenda) coisa = null;
    const ajudante = aFazenda ? null : gente.quemEsta(naTela, (p) => camera.naTela(paraMundo(p)), camera.zoom);
    // O balão é desenhado por cima de tudo: ele ganha da casa e da caminhonete que estiverem atrás.
    const achado = ajudante === null && !aFazenda ? bichoEm(naTela) : null;
    const bicho = achado && (achado.balao || !coisa) ? { o: achado.o, quadrado: achado.quadrado } : null;
    const fabrica = ajudante === null && !bicho ? fabricaEm(naTela) : null;
    const trator = ajudante === null && !bicho && !fabrica ? campo.tratorParado(naTela, (p) => camera.naTela(p), camera.zoom) : null;
    let setor: number | null = null;
    // A placa de uma área pode ter andado para não cobrir a vizinha: quem toca nela quer a dela.
    const placa = camera.zoom < ZOOM_DE_LONGE && ajudante === null ? campo.placaEm(naTela, (p) => camera.naTela(p), camera.zoom) : null;
    if (camera.zoom < ZOOM_DE_LONGE && ajudante === null) {
      const quarto = chaveDoQuarto(quadrado);
      setor = placa ?? jogo.estado.campo?.setores.find((s) => s.quartos.includes(quarto))?.id ?? null;
    }
    const obra = ajudante === null && !bicho && !fabrica && !coisa && trator === null ? obraEm(naTela) : null;
    // O sinal é desenhado por cima de tudo: quem toca nele quer o conselho, e não o que está atrás.
    const pior = noPior(naTela);
    const achados: Toque = { quadrado, setor, lote: noQuintalDaCasa(quadrado) ? LOTE_DA_SEDE : loteDoQuadrado(quadrado), naTela, coisa: ajudante === null && !bicho && !fabrica?.balao ? coisa : null, ajudante, bicho, fabrica: fabrica && (fabrica.balao || !coisa) ? fabrica.fabrica : null, trator, obra };
    const livre = { coisa: null, ajudante: null, bicho: null, fabrica: null, trator: null, obra: null };
    const toque: Toque = pior ? { ...achados, ...livre, setor: null, pior } : placa !== null ? { ...achados, ...livre } : achados;
    for (const ouvinte of [...ouvintesDoToque]) ouvinte(toque);
  }

  /** Hora do aviso que está sendo tratado: a do dedo, e não a de quando o navegador entregou. */
  let momento = 0;
  const lugarDoEvento = (e: MouseEvent, caixa = tela.getBoundingClientRect()): Ponto => ({ x: e.clientX - caixa.left, y: e.clientY - caixa.top });

  function aoEncostar(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    tela.setPointerCapture(e.pointerId);
    const mouse = e.pointerType === 'mouse';
    deslize.encostar(e.timeStamp);
    apontar(figuraEm(lugarDoEvento(e)));
    gesto.encostar(e.pointerId, lugarDoEvento(e), { espera: !mouse, soMapa: mouse && e.button !== 0 });
    mostrarCursor();
  }

  function aoMover(e: PointerEvent): void {
    if (gesto.dedos === 0) {
      if (e.pointerType !== 'mouse') return;
      apontar(figuraEm(lugarDoEvento(e)));
      if (selecao.ferramenta === 'livre') return;
      luva.apontar(lugarDoEvento(e)); // o mouse leva a luva mesmo sem apertar
      marcarAlvo(lugarDoEvento(e));
      return;
    }
    // Num arrasto rápido, o navegador junta vários avisos num só. A curva inteira está aqui.
    const caixa = tela.getBoundingClientRect();
    const juntos = e.getCoalescedEvents?.() ?? [];
    for (const parte of juntos.length > 0 ? juntos : [e]) {
      momento = parte.timeStamp;
      gesto.mover(e.pointerId, lugarDoEvento(parte, caixa));
    }
  }

  function aoSoltar(e: PointerEvent): void {
    momento = e.timeStamp;
    gesto.soltar(e.pointerId, lugarDoEvento(e), e.type !== 'pointerup');
    mostrarCursor();
  }

  function aoSair(e: PointerEvent): void {
    if (gesto.dedos === 0 && e.pointerType === 'mouse') marcarAlvo(null);
  }

  function aoRolar(e: WheelEvent): void {
    e.preventDefault();
    const passo = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
    const em = lugarDoEvento(e);
    deslize.parar();
    // Pinça no touchpad chega como roda com Ctrl, em passos miúdos: essa já é macia, e segue o dedo direto.
    if (e.ctrlKey || calmo()) camera.mover(em, em, Math.exp(-passo * (e.ctrlKey ? 0.01 : 0.0015)));
    else roda = { em, resta: (roda?.resta ?? 0) - passo * 0.0015, quando: roda?.quando ?? agora() };
    if (gesto.dedos === 0) marcarAlvo(em);
    sujo = true;
  }

  /** Com a luva na tela, a seta do mouse atrapalha. */
  function mostrarCursor(): void {
    tela.style.cursor = selecao.ferramenta !== 'livre' ? 'none' : gesto.dedos > 0 ? 'grabbing' : 'grab';
  }

  // Encostar em qualquer lugar, mesmo num botão, para o mapa na hora.
  raiz.addEventListener('pointerdown', pararOMapa, true);
  const semMenu = (e: Event) => e.preventDefault();
  const semClique = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
  tela.addEventListener('pointerdown', aoEncostar);
  tela.addEventListener('pointermove', aoMover);
  tela.addEventListener('pointerup', aoSoltar);
  tela.addEventListener('pointercancel', aoSoltar);
  tela.addEventListener('lostpointercapture', aoSoltar);
  tela.addEventListener('pointerleave', aoSair);
  tela.addEventListener('wheel', aoRolar, { passive: false });
  tela.addEventListener('contextmenu', semMenu);
  // Sem isto, o navegador manda um clique depois do toque, no botão que o próprio toque acabou de abrir.
  tela.addEventListener('touchend', semClique, { passive: false });
  // E sem isto, ele acha que uma varrida rápida é rolagem com embalo, e engole o toque seguinte para
  // "parar a rolagem": o jogador colhe varrendo, toca em Vender e nada acontece.
  tela.addEventListener('touchstart', semClique, { passive: false });
  mostrarCursor();

  // ---------- tamanho da tela ----------
  function medir(): void {
    camera.largura = app.screen.width;
    camera.altura = app.screen.height;
    areaDaTela.width = app.screen.width;
    areaDaTela.height = app.screen.height;
    luva.ajustar(camera.largura, camera.altura);
    sujo = true;
  }
  medir();
  camera.zoom = Math.min(CameraDoMapa.zoomAoAbrir(camera.largura, camera.altura), camera.largura / CABE_AO_ABRIR);
  app.renderer.on('resize', medir);
  if (jogo.estado.casa >= NIVEL_DA_FOLHA) figuras.chamarSede();
  if (jogo.estado.gente) chamarGente();
  if (jogo.estado.bichos) figuras.chamarBichos();
  encherOCesto(); // quem já jogava abre com o que tinha colhido
  const pararDeOuvir = jogo.aoMudar(aoMudar);
  app.ticker.add(quadro);

  /** O pé de cada coisa da casa, em quadrados do quintal. */
  const ondeEstaACoisa = (coisa: CoisaDaSede): Ponto => ({ esterqueira: ondeFica(jogo.estado, 'esterqueira'), paiol: ondeFica(jogo.estado, 'paiol'), quadro: aqui.quadro, casa: aqui.casa, galinheiro: aqui.galinheiro, ninho: ninho(), comedouro: comedouro(), caminhonete: VAGA, galinha: ondeAnda(0, agora(), vidaNaSede().galinhas[0]).lugar })[coisa];

  return {
    get camera() {
      return { centro: camera.noChao({ x: camera.largura / 2, y: camera.altura / 2 }), zoom: camera.zoom };
    },
    usar(nova) {
      if (nova.ferramenta === selecao.ferramenta && nova.cultura === selecao.cultura && nova.adubo === selecao.adubo) return;
      gesto.interromper();
      selecao = nova;
      luva.segurar(nova.ferramenta);
      marcarAlvo(null);
      mostrarCursor();
    },
    irPara(lote) {
      pararOMapa();
      camera.centro = paraMundo({ x: (lote.x + 0.5) * LADO_DO_LOTE, y: (lote.y + 0.5) * LADO_DO_LOTE });
      sujo = true;
    },
    irAteCoisa(coisa) {
      pararOMapa();
      camera.centro = naSede(ondeEstaACoisa(coisa));
      sujo = true;
    },
    sedeNaTela(coisa) {
      const em = ondeEstaACoisa(coisa);
      const p = camera.naTela(naSede(em));
      const sobe = { esterqueira: 30, paiol: 70, quadro: 55, casa: 110, galinheiro: 70, ninho: 20, comedouro: 16, caminhonete: 50, galinha: 25 }[coisa];
      return { x: p.x, y: p.y - sobe * camera.zoom };
    },
    mostrarArea(ajudante) {
      if (ajudante === areaDoPainel) return;
      areaDoPainel = ajudante;
      gentes = 0;
    },
    irAteQuadrado(quadrado) {
      deslize.parar();
      // De longe demais não se vê a fábrica: aproxima o bastante. O painel cobre a metade de baixo: ela fica no alto.
      camera.zoom = Math.max(camera.zoom, ZOOM_DE_PERTO);
      const p = centroDo(quadrado);
      const emPe = camera.altura > camera.largura;
      camera.centro = emPe ? { x: p.x, y: p.y + (camera.altura * 0.17) / camera.zoom } : p;
      sujo = true;
    },
    irAteAjudante(i) {
      deslize.parar();
      camera.centro = paraMundo(gente.onde(i));
      sujo = true;
    },
    ajudanteNaTela(i) {
      const p = camera.naTela(paraMundo(gente.onde(i)));
      return { x: p.x, y: p.y - 50 * camera.zoom };
    },
    pintar(nova) {
      gesto.interromper();
      pintura = nova;
      pintado = null;
      gentes = 0;
      sujo = true;
      mostrarCursor();
    },
    campo(nova) {
      const desenhava = !!campo.vista?.traco;
      if (!!nova?.traco !== desenhava) gesto.interromper();
      campo.ver(nova);
      if (nova) figuras.chamarCampo();
      cuidados = naturezaEm = 0;
      sujo = true;
      mostrarCursor();
    },
    verDeLonge() {
      pararOMapa();
      enquadrar();
      camera.centro = camera.fazenda.centro;
      camera.zoom = camera.fazenda.zoom;
      cuidados = 0;
      sujo = true;
    },
    previa(nova) {
      naturezaEm = 0;
      sujo = true;
      natureza.previa(ePreviaDeObra(nova) ? nova : null);
      if (ePreviaDeObra(nova)) {
        figuras.chamarNatureza();
        criacao.previa(null);
        criados = 0;
        return;
      }
      if (nova && nova.o !== 'colmeia' && nova.o !== 'curral' && nova.o !== 'chiqueiro' && !(PREDIOS as readonly string[]).includes(nova.o)) figuras.chamarFabricas();
      criacao.previa(nova as PreviaSemObra | null);
      criados = 0;
    },
    pontoNaTela(quadrado) {
      return camera.naTela(centroDo(quadrado));
    },
    aoTocar(ouvinte) {
      ouvintesDoToque.add(ouvinte);
      return () => ouvintesDoToque.delete(ouvinte);
    },
    get lotesDesenhados() {
      return desenhados.size;
    },
    semArte: figuras.incompletas,
    porNuvens(onde) {
      nuvens.fixar(onde);
      sujo = true;
    },
    get resolucao() {
      return app.renderer.resolution;
    },
    get caminhonete() {
      const { x, y } = camera.naTela(naSede(ondeEsta));
      return { naEstrada: naRua || jogo.estado.viagem !== null, aVista: x > 0 && x < camera.largura && y > 0 && y < camera.altura };
    },
    destruir() {
      pararDeOuvir();
      gesto.interromper();
      raiz.removeEventListener('pointerdown', pararOMapa, true);
      for (const tipo of TOQUES) window.removeEventListener(tipo, mexeu, true);
      clearInterval(crescimento);
      clearInterval(contagem);
      if (largou !== null) clearTimeout(largou);
      if (enchendo !== null) clearTimeout(enchendo);
      app.destroy({ removeView: true }, { children: true });
      figuras.destruir();
    },
  };
};

/** Lugar da sede, em ponto do mundo. */
const naSede = (p: Ponto): Ponto => paraMundo({ x: LOTE_DA_SEDE.x * LADO_DO_LOTE + p.x, y: LOTE_DA_SEDE.y * LADO_DO_LOTE + p.y });
const camadasDe = (item: LoteNoMapa) => [item.chao, item.sombras, item.coisas, item.alerta, item.relogios];
const centroDo = (q: EnderecoQuadrado): Ponto => paraMundo({ x: q.x + 0.5, y: q.y + 0.5 });
const LOTES_DO_QUINTAL: ReadonlySet<ChaveLote> = new Set(QUINTAL_PADRAO.map((q) => q.split(':')[0] as ChaveLote));
/** As ruas do jogador que encostam na cerca do quintal, por dentro ou por fora. */
const ruasNaBeira = ({ campo }: Estado): string =>
  (campo?.estradas ?? [])
    .filter((e) => {
      const [x, y] = e.split(',').map(Number) as [number, number];
      const dentro = noQuintalDaCasa({ x, y });
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => noQuintalDaCasa({ x: x + dx!, y: y + dy! }) !== dentro);
    })
    .join(' ');
/** Se algum lote mudou de dono, comprando ou desfazendo a compra. */
function terrasMudaram(antes: Estado, depois: Estado): boolean {
  const ganhou = (de: Estado, para: Estado) => {
    for (const chave in para.lotes) {
      const [a, b] = [de.lotes[chave as ChaveLote], para.lotes[chave as ChaveLote]!];
      if (a !== b && b.dono && !a?.dono) return true;
    }
    return false;
  };
  return ganhou(antes, depois) || ganhou(depois, antes);
}
const chaveDoQuarto = (q: EnderecoQuadrado): ChaveQuarto => {
  const lote = loteDoQuadrado(q);
  const [x, y] = [q.x - lote.x * LADO_DO_LOTE, q.y - lote.y * LADO_DO_LOTE];
  return `${lote.x},${lote.y}:${(x < LADO_DO_QUARTO ? 0 : 1) + (y < LADO_DO_QUARTO ? 0 : 2)}`;
};
const inteiro = (p: Ponto): EnderecoQuadrado => ({ x: Math.floor(p.x) + 0, y: Math.floor(p.y) + 0 });

function acaoDaFerramenta({ ferramenta, cultura, adubo }: Selecao, em: number, alvos: readonly EnderecoQuadrado[]): Acao | null {
  switch (ferramenta) {
    case 'livre':
      return null;
    case 'foice':
      return { tipo: 'limpar', em, alvos };
    case 'enxada':
      return { tipo: 'preparar', em, alvos };
    case 'semente':
      return { tipo: 'plantar', em, alvos, cultura };
    case 'regador':
      return adubo ? { tipo: 'adubar', em, alvos } : { tipo: 'regar', em, alvos };
    case 'cesto':
      return { tipo: 'colher', em, alvos };
  }
}
