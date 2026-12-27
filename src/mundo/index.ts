import { AlphaFilter, Application, Batcher, Container, Rectangle, type Sprite } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  chaveDoLote,
  indiceNoLote,
  loteDoQuadrado,
  loteGuardado,
  mesmoLugar,
  paraMundo,
  quadradoNoLote,
  quadradosAoAlcance,
  tempoDeJogo,
  type Acao,
  type ChaveLote,
  type CriarMundo,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Evento,
  type Mudanca,
  type Ponto,
  type Selecao,
  type Toque,
} from '../contratos';
import { Gesto } from '../mao/gesto';
import { Luva } from '../mao/luva';
import { quadradosNoCaminho } from '../mao/trajeto';
import { CameraDoMapa, cantoDoLote, lotesVisiveis } from './camera';
import { Efeitos } from './efeitos';
import { abrirFiguras, type Peca } from './figuras';
import { LoteNoMapa, lugarDaPlaca, sprite, type Arredores, type Cerca } from './lote-no-mapa';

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
/** Ritmo da fumaça, das galinhas e do vento. Devagar de propósito: poupa bateria e tem cara de desenho. */
const VIDA_MS = 130;
const ESPERA_DO_ENFEITE_MS = 2500;
/** O enfeite usa no máximo esta parte do tempo. Em aparelho sem fôlego, ele fica mais devagar. */
const PARTE_DO_ENFEITE = 0.2;
/** Folhas de figura por ordem de desenho: duas da arte, a de emergência e a das miudezas. Conta menor, placa fraca mais folgada. */
const FOLHAS_JUNTAS = 4;
const CRESCIMENTO_MS = 500;

export const criarMundo: CriarMundo = async ({ raiz, jogo, regras, figuras: indice, hora }) => {
  Batcher.defaultOptions.maxTextures = FOLHAS_JUNTAS;
  const app = new Application();
  await app.init({
    preference: 'webgl',
    resizeTo: raiz,
    antialias: false, // as figuras já têm a borda lisa
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio, 2),
    background: CAMPO,
  });
  app.stage.eventMode = 'none'; // os gestos são tratados aqui, direto no canvas
  app.ticker.remove(app.render, app); // quem manda desenhar é `quadro`
  const tela = app.canvas;
  raiz.append(tela);

  const figuras = await abrirFiguras(indice);
  const agora = () => performance.now();
  const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calmo = () => menosMovimento.matches;

  // ---------- camadas ----------
  const chao = new Container({ isRenderGroup: true });
  const sombras = new Container({ isRenderGroup: true });
  const coisas = new Container({ isRenderGroup: true });
  const efeitos = new Efeitos(figuras, calmo, agora);
  const porCima = new Container({ isRenderGroup: true });
  const alvo = new Container({ visible: false });
  porCima.addChild(alvo, efeitos.camada);
  // As sombras se juntam opacas e só depois ficam transparentes: duas sobrepostas não escurecem.
  const sombraUnida = new Container();
  const areaDaTela = new Rectangle();
  sombraUnida.addChild(sombras);
  sombraUnida.filters = [new AlphaFilter({ alpha: 0.27, resolution: 1, antialias: 'off' })];
  sombraUnida.filterArea = areaDaTela;
  const luva = new Luva(figuras, calmo, agora);
  app.stage.addChild(chao, sombraUnida, coisas, porCima, luva.corpo);
  const camadasDoMapa = [chao, sombras, coisas, porCima];

  // ---------- lotes ----------
  const camera = new CameraDoMapa();
  const desenhados = new Map<ChaveLote, LoteNoMapa>();
  let ancora: EnderecoLote = { x: 0, y: 0 };
  let selecao: Selecao = { ferramenta: 'livre', cultura: 'alface' };
  let sujo = true;
  let zoomDasPlacas = 0;

  const tempo = () => tempoDeJogo(jogo.estado.relogio, hora());
  const eMeu = (lote: EnderecoLote) => loteGuardado(jogo.estado, lote)?.dono ?? false;
  const aVenda = (lote: EnderecoLote) => regras.precoDoLote(jogo.estado, lote) !== null;

  function arredoresDe(lote: EnderecoLote): Arredores {
    // Toda cerca é da beira de trás de alguém: assim nenhuma sai em dobro, e a ordem fica certa.
    const cercado = (vizinho: EnderecoLote): Cerca | null => {
      const daSede = mesmoLugar(lote, LOTE_DA_SEDE) || mesmoLugar(vizinho, LOTE_DA_SEDE);
      if (daSede) return mesmoLugar(lote, { x: 0, y: 0 }) ? null : 'nova'; // a casa se abre para a horta
      if (!aVenda(lote) && !aVenda(vizinho)) return null;
      return eMeu(lote) || eMeu(vizinho) ? 'nova' : 'velha';
    };
    return {
      preco: regras.precoDoLote(jogo.estado, lote),
      cercaX: cercado({ x: lote.x, y: lote.y - 1 }),
      cercaY: cercado({ x: lote.x - 1, y: lote.y }),
      placa: lugarDaPlaca(lote, eMeu),
    };
  }

  /** Posição na camada, contada da âncora. */
  const naCamada = (p: Ponto): Ponto => {
    const c = cantoDoLote(ancora);
    return { x: p.x - c.x, y: p.y - c.y };
  };

  function posicionar(item: LoteNoMapa): void {
    const { x, y } = naCamada(item.canto);
    for (const camada of [item.chao, item.sombras, item.coisas]) camada.position.set(x, y);
  }

  function tirar(item: LoteNoMapa): void {
    item.destruir();
    desenhados.delete(item.chave);
  }

  function arrumarLotes(): void {
    const { zoom, centro } = camera;
    const meio = loteDoQuadrado(camera.noChao({ x: camera.largura / 2, y: camera.altura / 2 }));
    if (Math.max(Math.abs(meio.x - ancora.x), Math.abs(meio.y - ancora.y)) > LONGE_DA_ANCORA) {
      ancora = meio;
      efeitos.limpar();
      desenhados.forEach(posicionar);
      if (alvo.visible) marcarAlvo(null);
    }

    const visiveis = lotesVisiveis(centro, camera.largura / zoom, camera.altura / zoom, ALTURA_DAS_COISAS);
    const ficam = new Set(visiveis.map(chaveDoLote));
    for (const item of desenhados.values()) if (!ficam.has(item.chave)) tirar(item);

    let entrou = false;
    const ctx = { figuras, regras, semente: jogo.estado.semente };
    for (const endereco of visiveis) {
      if (desenhados.has(chaveDoLote(endereco))) continue;
      const item = new LoteNoMapa(ctx, regras.lote(jogo.estado, endereco), arredoresDe(endereco), tempo());
      posicionar(item);
      item.ajustarPlaca(zoom);
      desenhados.set(item.chave, item);
      chao.addChild(item.chao);
      sombras.addChild(item.sombras);
      coisas.addChild(item.coisas);
      entrou = true;
    }
    if (entrou) {
      // Lotes do fundo primeiro, para os da frente cobrirem.
      const ordem = [...desenhados.values()].sort((a, b) => a.canto.y - b.canto.y);
      ordem.forEach((item, i) => {
        chao.setChildIndex(item.chao, i);
        coisas.setChildIndex(item.coisas, i);
      });
    }
    if (zoom !== zoomDasPlacas) {
      zoomDasPlacas = zoom;
      for (const item of desenhados.values()) item.ajustarPlaca(zoom);
    }
  }

  function quadro(): void {
    viver();
    if (efeitos.ativos || luva.ativa) sujo = true;
    if (!sujo) return;
    arrumarLotes();
    efeitos.avancar();
    luva.avancar();
    const c = cantoDoLote(ancora);
    const [x, y] = [(c.x - camera.centro.x) * camera.zoom + camera.largura / 2, (c.y - camera.centro.y) * camera.zoom + camera.altura / 2];
    for (const camada of camadasDoMapa) {
      camada.position.set(x, y);
      camada.scale.set(camera.zoom);
    }
    app.render();
    // Depois do último passo de um efeito ainda falta um quadro, com tudo no lugar.
    sujo = efeitos.ativos || luva.ativa;
  }

  /** As plantas crescem sem ninguém mandar ação. */
  const crescimento = setInterval(() => {
    const t = tempo();
    for (const item of desenhados.values()) if (item.temPlanta && item.atualizar(item.lote, t)) sujo = true;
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
    if (t < proximaVida || calmo()) return;
    const sede = desenhados.get(chaveDoLote(LOTE_DA_SEDE))?.sede;
    sede?.mexer(t);
    let ventou = false;
    // De longe o balanço não se vê: não gasta.
    if (camera.zoom >= ZOOM_DO_VENTO) for (const item of desenhados.values()) ventou = item.ventar(t) || ventou;
    proximaVida = t + VIDA_MS;
    if (!sede && !ventou) return;
    enfeitou = t;
    sujo = true;
  }

  // ---------- o jogo mudou ----------
  function aoMudar({ acao, antes, estado, eventos }: Mudanca): void {
    if (estado.lotes !== antes.lotes) {
      if (acao.tipo === 'comprarLote') {
        // Cercas, placas e preços mudam em volta. É raro: refaz os que estão na tela.
        efeitos.limpar();
        for (const item of [...desenhados.values()]) tirar(item);
      } else {
        const visuais = eventos.map(oQueHavia);
        const t = tempo();
        for (const item of desenhados.values()) {
          const guardado = loteGuardado(estado, item.lote);
          if (guardado && guardado !== item.lote) item.atualizar(guardado, t);
        }
        eventos.forEach((evento, i) => responder(evento, visuais[i]!));
      }
    }
    sujo = true;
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
    switch (evento.tipo) {
      case 'limpou':
        return efeitos.limpou(em, antes.corpo, evento.tralha && antes.tralha);
      case 'preparou':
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
  let trabalho: { ponto: Ponto; ultimo: EnderecoQuadrado | null; parou: boolean; avisouDeOutro: boolean } | null = null;

  function marcarAlvo(ponto: Ponto | null): void {
    const { ferramenta } = selecao;
    const centro = ponto && ferramenta !== 'livre' ? inteiro(camera.noChao(ponto)) : null;
    const quadrados = centro ? quadradosAoAlcance(centro, regras.alcance(jogo.estado, ferramenta)).filter((q) => eMeu(loteDoQuadrado(q))) : [];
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
    trabalho.ultimo = quadrado;

    const todos = quadradosAoAlcance(quadrado, regras.alcance(jogo.estado, selecao.ferramenta));
    const meus = todos.filter((q) => eMeu(loteDoQuadrado(q)));
    if (meus.length === 0) {
      // Terra dos outros: as regras avisam, mas uma vez só por gesto.
      if (trabalho.avisouDeOutro) return;
      trabalho.avisouDeOutro = true;
    }
    for (const q of meus) {
      const item = desenhados.get(chaveDoLote(loteDoQuadrado(q)));
      if (item && quadradoNoLote(item.lote, q).planta) efeitos.balancou(item.noQuadrado(indiceNoLote(q))!.corpo);
    }
    const acao = acaoDaFerramenta(selecao, hora(), meus.length > 0 ? meus : todos);
    if (!acao) return;
    for (const evento of jogo.executar(acao)) {
      if (evento.tipo === 'recusou') {
        // Sem dinheiro ou de cesto cheio, insistir no resto do gesto só repetiria o aviso.
        if (evento.motivo !== 'loteDeOutro') trabalho.parou = true;
      } else luva.bater();
    }
    sujo = true;
  }

  const ouvintesDoToque = new Set<(toque: Toque) => void>();
  const gesto = new Gesto(
    {
      aoApontar(ponto) {
        luva.apontar(ponto);
        marcarAlvo(ponto);
      },
      aoComecarTrabalho(ponto) {
        const p = camera.noChao(ponto);
        trabalho = { ponto: p, ultimo: null, parou: false, avisouDeOutro: false };
        trabalharEm(inteiro(p));
      },
      aoTrabalhar(ponto) {
        if (!trabalho) return;
        const p = camera.noChao(ponto);
        for (const q of quadradosNoCaminho(trabalho.ponto, p)) trabalharEm(q);
        trabalho.ponto = p;
      },
      aoPararTrabalho() {
        trabalho = null;
      },
      aoMoverMapa(de, para, fator) {
        camera.mover(de, para, fator);
        marcarAlvo(null);
      },
      aoTocar(ponto) {
        const quadrado = inteiro(camera.noChao(ponto));
        const toque: Toque = { quadrado, lote: loteDoQuadrado(quadrado), naTela: ponto };
        for (const ouvinte of [...ouvintesDoToque]) ouvinte(toque);
      },
      aoLargar() {
        luva.largar();
        marcarAlvo(null);
      },
    },
    () => selecao.ferramenta !== 'livre',
  );

  const lugarDoEvento = (e: MouseEvent, caixa = tela.getBoundingClientRect()): Ponto => ({ x: e.clientX - caixa.left, y: e.clientY - caixa.top });

  function aoEncostar(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    tela.setPointerCapture(e.pointerId);
    const mouse = e.pointerType === 'mouse';
    gesto.encostar(e.pointerId, lugarDoEvento(e), { espera: !mouse, soMapa: mouse && e.button !== 0 });
    mostrarCursor();
  }

  function aoMover(e: PointerEvent): void {
    if (gesto.dedos === 0) {
      if (e.pointerType !== 'mouse' || selecao.ferramenta === 'livre') return;
      luva.apontar(lugarDoEvento(e)); // o mouse leva a luva mesmo sem apertar
      marcarAlvo(lugarDoEvento(e));
      return;
    }
    // Num arrasto rápido, o navegador junta vários avisos num só. A curva inteira está aqui.
    const caixa = tela.getBoundingClientRect();
    const juntos = e.getCoalescedEvents?.() ?? [];
    for (const parte of juntos.length > 0 ? juntos : [e]) gesto.mover(e.pointerId, lugarDoEvento(parte, caixa));
  }

  function aoSoltar(e: PointerEvent): void {
    gesto.soltar(e.pointerId, lugarDoEvento(e), e.type !== 'pointerup');
    mostrarCursor();
  }

  function aoSair(e: PointerEvent): void {
    if (gesto.dedos === 0 && e.pointerType === 'mouse') marcarAlvo(null);
  }

  function aoRolar(e: WheelEvent): void {
    e.preventDefault();
    const passo = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
    // Pinça no touchpad chega como roda com Ctrl e passos bem menores.
    camera.mover(lugarDoEvento(e), lugarDoEvento(e), Math.exp(-passo * (e.ctrlKey ? 0.01 : 0.0015)));
    if (gesto.dedos === 0) marcarAlvo(lugarDoEvento(e));
    sujo = true;
  }

  /** Com a luva na tela, a seta do mouse atrapalha. */
  function mostrarCursor(): void {
    tela.style.cursor = selecao.ferramenta !== 'livre' || gesto.dedos > 0 ? 'none' : 'grab';
  }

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
  camera.zoom = CameraDoMapa.zoomAoAbrir(camera.largura, camera.altura);
  app.renderer.on('resize', medir);
  const pararDeOuvir = jogo.aoMudar(aoMudar);
  app.ticker.add(quadro);

  return {
    get camera() {
      return { centro: camera.noChao({ x: camera.largura / 2, y: camera.altura / 2 }), zoom: camera.zoom };
    },
    usar(nova) {
      if (nova.ferramenta === selecao.ferramenta && nova.cultura === selecao.cultura) return;
      gesto.interromper();
      selecao = nova;
      luva.segurar(nova.ferramenta);
      marcarAlvo(null);
      mostrarCursor();
    },
    irPara(lote) {
      camera.centro = paraMundo({ x: (lote.x + 0.5) * LADO_DO_LOTE, y: (lote.y + 0.5) * LADO_DO_LOTE });
      sujo = true;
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
    destruir() {
      pararDeOuvir();
      gesto.interromper();
      clearInterval(crescimento);
      app.destroy({ removeView: true }, { children: true });
      figuras.destruir();
    },
  };
};

const centroDo = (q: EnderecoQuadrado): Ponto => paraMundo({ x: q.x + 0.5, y: q.y + 0.5 });
const inteiro = (p: Ponto): EnderecoQuadrado => ({ x: Math.floor(p.x) + 0, y: Math.floor(p.y) + 0 });

function acaoDaFerramenta({ ferramenta, cultura }: Selecao, em: number, alvos: readonly EnderecoQuadrado[]): Acao | null {
  switch (ferramenta) {
    case 'livre':
      return null;
    case 'pano':
      return { tipo: 'limpar', em, alvos };
    case 'enxada':
      return { tipo: 'preparar', em, alvos };
    case 'semente':
      return { tipo: 'plantar', em, alvos, cultura };
    case 'regador':
      return { tipo: 'regar', em, alvos };
    case 'cesto':
      return { tipo: 'colher', em, alvos };
  }
}
