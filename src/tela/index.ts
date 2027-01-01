import { type IdMelhoria,
  FERRAMENTAS,
  TODAS_AS_CULTURAS,
  LOTE_DA_SEDE,
  MELHORIAS,
  QUADRADOS_NO_LOTE,
  QUARTOS,
  quadradoDoIndice,
  quartoDoQuadrado,
  lotesDoJogador,
  mesmoLugar,
  quadradoNoLote,
  quadradoDoQuarto,
  LADO_DO_QUARTO,
  tempoDeJogo,
  vizinhosDoLote,
  type Acao,
  type CoisaDaSede,
  type IdProduto,
  type IdRacao,
  type CriarTela,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Evento,
  type IdCultura,
  type IdFabrica,
  type IdFerramenta,
  type IdFuncao,
  type IdObra,
  type Mudanca,
  type TempoDeJogo,
  type Toque,
} from '../contratos';
import { LOTES_PARA_A_ESTRADA } from '../dados';
import { tocarSom } from '../som';
import { criarRenomeio } from './nome';
import { criarEspera } from './espera';
import { POR_MINUTO, criarPintura, criarResumo, nomeDoAjudante, parado, resumoDaVolta } from './gente';
import { type Aba, impedimentoDoLote, montarPainel, type Assunto } from './compras';
import { quantosNoCesto } from './contas';
import { criarDesenho, mandaNoCampo, nomeDoSetor, semServico, type PedidoDeDesenho } from './campo';
import { criarLicoes, type IdLicao } from './licoes';
import { detalheDaSemente, fichaEmIcones } from './ficha';
import { NOME_DO_LUGAR, NOME_DO_PREDIO, criarColocacao, criarRegas, ePredio, quartoDe, type Posta, type Posto } from './bichos';
import { eFabrica } from './industria';
import { NOME_DA_OBRA, eObra, situacao, type AcoesDaNatureza } from './natureza';
import type { AcoesDasMetas } from './metas';
import { criarApresentacoes, jaAdiantada } from './apresentar';
import { marcaDoRelogio, nomeDoProduto } from './negocio';
import { nomeDoGrupo, partesDaFazenda, type Parte } from './menus';
import { DICAS, aprendidas, escolherDica, type AlvoDaDica, type Dica, type IdDica, type Momento } from './dicas';
import { caber, el, escrever } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { guardar, lembrar } from './memoria';
import { criarMenu } from './menu';
import { NOME_DA_CULTURA, NOME_DA_FABRICA, NOME_DA_FERRAMENTA, RECUSAS, SITUACOES, USO_DA_FERRAMENTA, duracao, faltaParaComprar, moedas, numero } from './textos';
import { criarTutorial } from './tutorial';
import { vigiarVersao } from './versao';
import './tela.css';

/**
 * TELA
 *
 * Moedas e cesto em cima; ferramentas, sementes e compras embaixo, ao alcance do polegar. A camada
 * não recebe toque (`pointer-events: none`), só os botões: o resto do dedo chega ao mapa.
 *
 * Com a mão livre, tocar num quadrado seu faz o próximo passo dele. É o jeito de começar sem saber
 * de nada; as ferramentas fazem o mesmo em vários quadrados, arrastando.
 */
const RECADO_MS = 4000;
const DICA_MS = 9000;
/** Dica que ninguém seguiu descansa antes de voltar, e desiste depois de algumas vezes. */
const DESCANSO_DA_DICA_MS = 25_000;
const VEZES_DA_DICA = 4;
/** Desfeito o último, o botão ainda segura os toques por este tempo: quem toca depressa não acerta o mapa. */
const DESPEDIDA_DO_DESFAZER_MS = 700;
/** Quanto a obra do curral leva para subir. */
const OBRA_DO_LUGAR_MS = 1700;

export const criarTela: CriarTela = ({ raiz, jogo, regras, mundo, salvamento, hora }) => {
  let ferramenta: IdFerramenta = 'livre';
  let cultura: IdCultura = 'alface';
  let sementesAbertas = false;
  /** O Regador com adubo, e se a escolha entre os dois está à vista. */
  let comAdubo = false;
  let regasAbertas = false;
  let assunto: Assunto | null = null;
  /** Os painéis por onde se passou para chegar neste: o "Voltar" segue por eles. */
  let antesDeste: Assunto[] = [];
  let ultimaPessoa = 0;

  // ---------------------------------------------------------------- em cima
  const numeros = el('span', { id: 'numeros', class: 'so-leitor' });
  const valorDasMoedas = el('b');
  /** O que os ajudantes que estão trabalhando levam por minuto. */
  const gastoNaTela = el('small', { class: 'gasto', id: 'gasto' });
  const reservaNaTela = el('small', { class: 'gasto' });
  const moedasNaTela = el('button', { type: 'button', class: 'conta papel', id: 'moedas', aoClicar: () => explicarReserva() }, icone('moeda'), el('span', { class: 'carteira' }, valorDasMoedas, gastoNaTela, reservaNaTela));
  const valorDoCestoNaTela = el('b');
  const enchimento = el('i', { class: 'enchimento' });
  const cestoNaTela = el('button', { type: 'button', class: 'conta papel', id: 'cesto', aoClicar: () => guardarCesto() }, icone('cesto'), el('span', { class: 'medida' }, valorDoCestoNaTela, el('span', { class: 'trilho' }, enchimento)), icone('paiol', 'vai-ao-paiol'));
  const botaoDoMenu = el('button', { type: 'button', class: 'redondo papel', id: 'abrir-menu', 'aria-label': 'Menu', title: 'Menu', aoClicar: () => menu.abrir() }, icone('menu'));
  const botaoDePausa = el('button', { type: 'button', class: 'redondo papel', id: 'pausar', aoClicar: () => alternarPausa() });
  const barra = el('div', { class: 'topo', id: 'barra' }, numeros, moedasNaTela, cestoNaTela, botaoDePausa, botaoDoMenu);
  /** Em pausa, a faixa fica em cima o tempo todo, com a saída à mão. */
  const faixaDaPausa = el(
    'div',
    { class: 'pausado papel', id: 'pausado', role: 'status' },
    el('strong', {}, 'Pausado: organize com calma'),
    el('button', { type: 'button', class: 'forte', id: 'continuar', aoClicar: () => alternarPausa() }, 'Continuar'),
  );

  const recado = el('div', { class: 'recado papel', id: 'recado', role: 'status' });
  recado.hidden = true;
  const versaoNova = el(
    'div',
    { class: 'versao papel', id: 'versao-nova' },
    el('span', {}, 'Tem versão nova'),
    el('button', { type: 'button', class: 'forte', aoClicar: () => void atualizar() }, 'Atualizar'),
    el('button', { type: 'button', class: 'fechar', 'aria-label': 'Depois', aoClicar: () => (versaoNova.hidden = true) }, icone('fechar')),
  );
  versaoNova.hidden = true;

  // ---------------------------------------------------------------- embaixo
  const botoes = Object.fromEntries(
    FERRAMENTAS.map((id, i) => [
      id,
      el(
        'button',
        { type: 'button', class: 'ferramenta', 'data-ferramenta': id, 'aria-label': `${NOME_DA_FERRAMENTA[id]}: ${USO_DA_FERRAMENTA[id]}`, title: `${NOME_DA_FERRAMENTA[id]}: ${USO_DA_FERRAMENTA[id]} (${i + 1})`, aoClicar: () => aoTocarFerramenta(id) },
        icone(id),
        el('span', { class: 'nome' }, NOME_DA_FERRAMENTA[id]),
        el('kbd', {}, String(i + 1)),
      ),
    ]),
  ) as Record<IdFerramenta, HTMLButtonElement>;
  let etiqueta = icone(cultura, 'etiqueta');
  botoes.semente.append(etiqueta);
  const ferramentas = el('div', { class: 'ferramentas papel', id: 'ferramentas', role: 'toolbar', 'aria-label': 'Ferramentas' }, ...FERRAMENTAS.map((id) => botoes[id]));

  /** Em pausa a mão não trabalha: no lugar das ferramentas ficam os botões de organizar. */
  const deOrganizar = (id: string, desenho: NomeDoIcone, nome: string, aoClicar: () => void) =>
    el('button', { type: 'button', class: 'ferramenta', id: `organizar-${id}`, aoClicar }, icone(desenho), el('span', { class: 'nome' }, nome));
  const organizar = {
    areas: deOrganizar('areas', 'setor', 'Áreas', () => abrirPainel(assunto?.tipo === 'areas' ? null : { tipo: 'areas' })),
    estrada: deOrganizar('estrada', 'estrada', 'Estrada', () => desenharEstrada()),
    gente: deOrganizar('gente', 'livre', 'Ajudantes', () => {
      if (assunto?.tipo === 'ajudante') return abrirPainel(null);
      // Direto na pessoa: a última em que se mexeu, ou alguém sem serviço. As outras estão na fileira de cima.
      const [semNada] = semServico(jogo.estado);
      const quem = semNada ?? (jogo.estado.gente?.ajudantes[ultimaPessoa] ? ultimaPessoa : 0);
      assunto = null;
      if (jogo.estado.gente?.ajudantes.length) return abrirPainel({ tipo: 'ajudante', ajudante: quem });
      verGente();
    }),
    casa: deOrganizar('casa', 'casa', 'Prédios', () => abrirPainel(assunto?.tipo === 'predios' ? null : { tipo: 'predios' })),
    longe: deOrganizar('longe', 'cheia', 'Ver tudo', () => {
      if (assunto?.tipo !== 'areas') abrirPainel(null);
      mundo.verDeLonge();
    }),
  };
  const barraDeOrganizar = el('div', { class: 'ferramentas organizar papel', id: 'organizar', role: 'toolbar', 'aria-label': 'Organizar a fazenda' }, ...Object.values(organizar));

  const cartoes = TODAS_AS_CULTURAS.map((id) => {
    const dados = el('span', { class: 'ficha' });
    const botao = el(
      'button',
      { type: 'button', class: 'cartao', 'data-cultura': id, aoClicar: () => escolherCultura(id) },
      icone(id),
      el('strong', {}, NOME_DA_CULTURA[id]),
      dados,
    );
    return { id, botao, dados };
  });
  const detalhe = el('p', { id: 'detalhe', class: 'detalhe' });
  const sementes = el('div', { class: 'sementes papel', id: 'sementes', role: 'group', 'aria-label': 'Escolha a semente' }, detalhe, ...cartoes.map((c) => c.botao));

  const regas = criarRegas({ jogo, regras, hora, aoEscolher: escolherRega });

  const botaoMelhorar = el('button', { type: 'button', class: 'acao menu-de-baixo papel', id: 'melhorar', title: 'Loja (M)', aoClicar: () => (assunto?.tipo === 'melhorias' ? abrirPainel(null) : abrirLoja(null)) }, icone('melhorar'), el('span', {}, 'Loja'));
  const botaoFazenda = el('button', { type: 'button', class: 'acao menu-de-baixo papel', id: 'fazenda', title: 'Minha fazenda (F)', aoClicar: () => (daFazenda(assunto) ? abrirPainel(null) : abrirFazenda(parteDaVez)) }, icone('livre'), el('span', {}, 'Minha fazenda'));
  const ganhoDaVenda = el('b');
  const setaDaVenda = el('span', { class: 'seta-da-venda' });
  const nomeDaVenda = el('span', {}, 'Vender');
  const botaoVender = el('button', { type: 'button', class: 'acao vender papel', id: 'vender', title: 'Vender (V)', aoClicar: () => vender() }, icone('caminhonete'), nomeDaVenda, ganhoDaVenda, setaDaVenda);
  // Só o traço curvo já se entende, mas a palavra ajuda quem nunca viu. Muda de lugar com o painel, e nunca some por causa dele.
  const botaoDesfazer = el('button', { type: 'button', class: 'acao desfazer papel sumido', id: 'desfazer', title: 'Desfazer (Ctrl+Z)', aoClicar: desfazer }, icone('desfazer'), el('span', {}, 'Desfazer'));
  const renomear = el('div', { class: 'renomear-lugar' });
  const linha = el('div', { class: 'linha' }, botaoMelhorar, botaoFazenda, botaoDesfazer, botaoVender);
  const lugarDoPainel = el('div', { class: 'lugar-do-painel' });

  const camada = el(
    'div',
    { class: 'tela', id: 'tela' },
    barra,
    el('div', { class: 'avisos' }, faixaDaPausa, recado, versaoNova),
    el('div', { class: 'baixo' }, lugarDoPainel, linha, sementes, regas.barra, ferramentas, barraDeOrganizar),
    renomear,
  );
  // O que acontece num botão é só do botão, mesmo que o mapa escute os gestos na raiz.
  for (const tipo of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) {
    camada.addEventListener(tipo, (e) => e.stopPropagation(), { passive: true });
  }
  // Varrida que começa em cima de um botão: sem isto, o navegador a toma por rolagem com embalo e engole o
  // toque seguinte. Só o menu e a lista de um painel que não cabe rolam de verdade.
  camada.addEventListener(
    'touchmove',
    (e) => {
      const alvo = e.target instanceof Element ? e.target : null;
      const lista = alvo?.closest('.rolagem');
      const tira = alvo?.closest('.tira');
      const rola = alvo?.closest('dialog') || (tira && tira.scrollWidth > tira.clientWidth) || (lista && lista.scrollHeight > lista.clientHeight);
      if (e.cancelable && !rola) e.preventDefault();
    },
    { passive: false },
  );
  raiz.append(camada);

  const menu = criarMenu({ camada, regras, salvamento, hora, aoAtualizar: () => void atualizar(), aoTrocarFazenda, aoRever: () => rever(), licoes: () => licoes.lista(), aoVerLicao: (id) => licoes.comecar(id as IdLicao) });
  const tutorial = criarTutorial({
    raiz,
    jogo,
    regras,
    mundo,
    hora,
    camada,
    botoes,
    vender: botaoVender,
    ferramenta: () => ferramenta,
    aoAcabar: () => avisar('Agora é com você. Quando o ovo aparecer no ninho, toque nele.'),
  });
  camada.querySelector('.baixo')!.prepend(tutorial.cartao);
  const apresentacoes = criarApresentacoes({
    raiz,
    camada,
    jogo,
    regras,
    mundo,
    hora,
    cesto: cestoNaTela,
    semente: botoes.semente,
    regador: botoes.regador,
    assunto: () => assunto?.tipo ?? null,
    sementesAbertas: () => sementesAbertas,
    ocupada: () => menu.aberto || tutorial.ativo || pintura.ativa || desenho.ativo || resumo.aberto || colocacao.ativa || licoes.ativa,
  });
  camada.querySelector('.avisos')!.prepend(apresentacoes.cartao);

  const pintura = criarPintura({
    jogo,
    mundo,
    hora,
    lugar: camada.querySelector<HTMLElement>('.avisos')!,
    aoMudarPintura: aoMudarDesenho,
    aoPintar: (ajudante) => abrirPainel({ tipo: 'ajudante', ajudante }),
  });
  const desenho = criarDesenho({
    jogo,
    regras,
    mundo,
    hora,
    lugar: camada.querySelector<HTMLElement>('.avisos')!,
    fazer: (acao) => !fazer(acao).some((e) => e.tipo === 'recusou'),
    aoMudar: aoMudarDesenho,
    aoCriarSetor: (id) => abrirPainel({ tipo: 'setor', setor: id }),
    reorganizar,
  });

  /** O aviso de quem está parado sem serviço: fica na tela mesmo de longe, com o botão que resolve. */
  const textoDoParado = el('p', {});
  const avisoDeParado = el(
    'div',
    { class: 'tutorial papel parados', id: 'sem-servico', role: 'status' },
    textoDoParado,
    el('div', {}, el('button', { type: 'button', class: 'forte', id: 'resolver', aoClicar: () => resolverParados() }, 'Resolver')),
  );
  avisoDeParado.hidden = true;
  camada.querySelector('.avisos')!.append(avisoDeParado);
  function mostrarParados(): void {
    const quantos = jogo.estado.campo ? semServico(jogo.estado).length : 0;
    avisoDeParado.hidden = !quantos || assunto !== null || resumo.aberto || desenho.ativo || pintura.ativa || colocacao.ativa || tutorial.ativo || apresentacoes.ativa || licoes.ativa;
    if (quantos) escrever(textoDoParado, quantos === 1 ? '1 ajudante sem serviço' : `${quantos} ajudantes sem serviço`);
  }
  /** Contratar e alojamento, na Loja. */
  function verGente(): void {
    abrirLoja('gente');
  }
  /** Mudança grande: diz o que aconteceu, e o Desfazer fica à mão. */
  function reorganizar(acao: Acao): void {
    const antes = jogo.estado;
    const doTrator = assunto?.tipo === 'trator';
    const eventos = fazer(acao);
    if (eventos.some((e) => e.tipo === 'recusou')) return;
    const { campo, gente } = jogo.estado;
    if (acao.tipo === 'arrancarPlantas') {
      const e = eventos.find((v) => v.tipo === 'arrancouPlantas');
      return responder(e ? `${numero(e.plantas)} plantas saíram, e voltaram ${moedas(e.moedas)}.` : 'Não havia planta ali.');
    }
    const parados = (e: typeof antes) => e.gente?.ajudantes.filter((a) => a.funcao === null).length ?? 0;
    if (acao.tipo === 'pararTodos') return responder(`${numero(parados(jogo.estado) - parados(antes))} pessoas largaram o serviço. Bichos, vendas e fábricas seguem.`);
    const repartiu = eventos.find((e) => e.tipo === 'repartiu');
    if (repartiu) {
      const { mudaram, tratores } = repartiu;
      return responder(mudaram ? `${numero(mudaram)} ${mudaram === 1 ? 'pessoa mudou' : 'pessoas mudaram'} de lugar${tratores > 0 ? `, e ${numero(tratores)} ${tratores === 1 ? 'trator foi trabalhar' : 'tratores foram trabalhar'}` : ''}. Não gostou? Desfazer.` : 'Já está tudo bem repartido.');
    }
    if (acao.tipo === 'ajudanteNoSetor') {
      // O trator saiu do pátio, e o painel dele fechou: segue no da área.
      if (doTrator) abrirPainel({ tipo: 'setor', setor: acao.setor });
      return contarQuemMudou(antes, acao);
    }
    if (acao.tipo === 'arrumarSetores') return responder(`De ${antes.campo?.setores.length ?? 0} para ${campo!.setores.length} áreas, com as pessoas repartidas. Não gostou? Desfazer.`);
    if (acao.tipo === 'apagarSetores') {
      if (acao.setores) abrirPainel({ tipo: 'areas' });
      responder(`${acao.setores ? 'Área apagada.' : 'Áreas apagadas.'}${gente ? ' Quem trabalhava nelas continua no mesmo chão.' : ''}`);
    }
  }

  /** O jogo escolheu a pessoa: diz quem foi e de onde veio, para não parecer que alguém sumiu. */
  function contarQuemMudou(antes: typeof jogo.estado, { setor, quem, muda }: Extract<Acao, { tipo: 'ajudanteNoSetor' }>): void {
    const areas = jogo.estado.campo!.setores;
    const i = jogo.estado.gente!.ajudantes.findIndex((a, n) => a !== antes.gente?.ajudantes[n]);
    const era = antes.gente?.ajudantes[i];
    if (!era) return;
    const nome = nomeDoAjudante(jogo.estado, i);
    const aqui = nomeDoSetor(areas.find((s) => s.id === setor)!);
    const veio = era.setor !== undefined && era.setor !== setor ? areas.find((s) => s.id === era.setor) : undefined;
    if (muda < 0) return responder(quem === 'trator' ? `${nome} desceu do trator e ficou na equipe da ${aqui}.` : `${nome} saiu da ${aqui} e está sem serviço.`);
    const deOnde = veio ? ` Veio da ${nomeDoSetor(veio)}.` : '';
    if (quem === 'equipe') return responder(`${nome} entrou na equipe da ${aqui}.${deOnde}`);
    responder(`${nome} vai dirigir o trator na ${aqui}.${deOnde}`);
  }

  /** Põe cada parado onde mais faz falta; sem área nenhuma, abre o painel dele para escolher. */
  function resolverParados(): void {
    if (jogo.estado.campo?.setores.some((s) => s.tipo !== 'pasto')) {
      reorganizar({ tipo: 'repartirPessoas', em: hora(), soParados: true });
      return mostrarParados();
    }
    const [primeiro] = semServico(jogo.estado);
    if (primeiro !== undefined) abrirPainel({ tipo: 'ajudante', ajudante: primeiro });
    mostrarParados();
  }
  const resumo = criarResumo(camada);
  const esperar = criarEspera(camada);
  const colocacao = criarColocacao({ jogo, regras, mundo, hora, aoPor: porNoMapa, aoMudar: aoMudarDesenho });
  camada.querySelector('.avisos')!.prepend(colocacao.cartao);

  const licoes = criarLicoes({
    raiz,
    camada,
    jogo,
    regras,
    mundo,
    hora,
    assunto: () => assunto,
    desenhando: () => desenho.agora,
    colocando: () => colocacao.ativa,
    ocupada: () => menu.aberto || tutorial.ativo || resumo.aberto || apresentacoes.ativa || pintura.ativa,
    limpar() {
      largarDesenho();
      sementesAbertas = regasAbertas = false;
      if (ferramenta !== 'livre') usar('livre');
      abrirPainel(null);
    },
  });
  camada.querySelector('.avisos')!.prepend(licoes.cartao);

  const desenhando = () => desenho.ativo || pintura.ativa || colocacao.ativa;
  function largarDesenho(): void {
    desenho.parar();
    pintura.parar();
    colocacao.parar();
  }
  /** Desenhar com tudo andando é bagunça: o tempo para enquanto se desenha, e volta sozinho no fim. */
  let parouParaDesenhar = false;
  function aoMudarDesenho(): void {
    // Fora daqui: quem chama pode estar no meio de um aviso do jogo, e lá não se manda ação.
    queueMicrotask(() => {
      if (desenhando() && !emPausa()) {
        parouParaDesenhar = true;
        jogo.executar({ tipo: 'pausar', em: hora() });
      } else if (!desenhando() && parouParaDesenhar) {
        parouParaDesenhar = false;
        if (emPausa()) jogo.executar({ tipo: 'continuar', em: hora() });
      }
      mostrarPausa();
      apresentacoes.conferir([]);
      licoes.conferir([]);
      mostrarParados();
    });
  }
  function desenharEstrada(): void {
    const { campo, lotes } = jogo.estado;
    if (campo && !campo.estradas.length && Object.keys(lotes).length < LOTES_PARA_A_ESTRADA) return avisar(RECUSAS.faltaLote);
    comecarDesenho({ o: 'estrada' });
  }
  function comecarDesenho(pedido: PedidoDeDesenho): void {
    comecarNoMapa();
    desenho.comecar(pedido);
  }
  /** Guarda a ferramenta, fecha o que está aberto: o dedo agora é do mapa. */
  function comecarNoMapa(): void {
    abrirPainel(null);
    sementesAbertas = false;
    if (ferramenta !== 'livre') usar('livre');
    mostrarEscolhas();
    pintura.parar();
    colocacao.parar();
  }

  let depoisDaObra: ReturnType<typeof setTimeout> | undefined;
  function porFabrica(fabrica: IdFabrica, canto: EnderecoQuadrado): void {
    const mudou = Boolean(jogo.estado.industria?.fabricas.some((f) => f.tipo === fabrica));
    if (fazer({ tipo: 'porFabrica', em: hora(), fabrica, canto }).some((e) => e.tipo === 'recusou')) return;
    responder(mudou ? 'Mudado de lugar.' : `${NOME_DA_FABRICA[fabrica]}: está no lugar.`);
    // Terminada a obra, o painel já pergunta o que ela pode usar: ela começa parada.
    if (mudou) return;
    clearTimeout(depoisDaObra);
    depoisDaObra = setTimeout(() => {
      if (!assunto && !colocacao.ativa && !menu.aberto && jogo.estado.industria?.fabricas.some((f) => f.tipo === fabrica)) abrirPainel({ tipo: 'fabrica', fabrica });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : OBRA_DO_LUGAR_MS);
  }

  // ---------------------------------------------------------------- água, energia, solo e metas
  function porObra(obra: IdObra, canto: EnderecoQuadrado, qual?: number): void {
    const eventos = fazer({ tipo: 'porObra', em: hora(), obra, canto, ...(qual !== undefined && { qual }) });
    if (!eventos.some((e) => e.tipo === 'recusou')) responder(qual === undefined ? `${NOME_DA_OBRA[obra]} no lugar.` : 'Mudado de lugar.');
  }

  /** Quanto volta não vem nas consultas: pergunta-se às regras, sem mandar nada. Guarda até mudar alguma obra. */
  const vendas = new WeakMap<object, Map<number, number>>();
  function valorDaVenda(id: number): number {
    const { estado } = jogo;
    const obras = estado.natureza?.obras;
    if (!obras) return 0;
    let guardados = vendas.get(obras);
    if (!guardados) vendas.set(obras, (guardados = new Map()));
    let valor = guardados.get(id);
    if (valor === undefined) {
      const { eventos } = regras.aplicar(estado, { tipo: 'venderObra', em: estado.relogio.ultimaHora, obra: id });
      valor = eventos.reduce((v, e) => (e.tipo === 'vendeuObra' ? e.moedas : v), 0);
      guardados.set(id, valor);
    }
    return valor;
  }

  const acoesDaNatureza: AcoesDaNatureza = {
    por(obra, qual, canto) {
      comecarNoMapa();
      colocacao.comecar(obra, qual, canto);
    },
    vender(id) {
      const obra = jogo.estado.natureza?.obras.find((x) => x.id === id);
      if (!obra) return;
      const valor = valorDaVenda(id);
      abrirPainel(null);
      if (!fazer({ tipo: 'venderObra', em: hora(), obra: id }).some((e) => e.tipo === 'recusou')) responder(`Vendido: voltaram ${moedas(valor)}. Toque em Desfazer se foi sem querer.`);
    },
    melhorar(id) {
      const eventos = fazer({ tipo: 'melhorarObra', em: hora(), obra: id });
      for (const e of eventos) if (e.tipo === 'melhorouObra') responder(`${NOME_DA_OBRA[e.obra]}: agora no nível ${e.nivel + 1}.`);
    },
    valorDaVenda,
    mapa(qual) {
      abrirPainel({ tipo: 'areas', ...(qual !== 'setores' && { mapa: qual }) });
    },
    resolver(conselho) {
      if (conselho.tipo === 'ligarRotacao') return abrirPainel({ tipo: 'setor', setor: conselho.setor, modo: 'rotacao' });
      if (conselho.tipo === 'mudarObra') {
        const obra = jogo.estado.natureza?.obras.find((x) => x.id === conselho.obra);
        if (!obra) return;
        mundo.irAteQuadrado({ x: obra.x, y: obra.y });
        return acoesDaNatureza.por(obra.tipo, obra.id);
      }
      // Sem moeda, dizer agora é melhor que escolher o lugar à toa.
      const oferta = situacao(regras, jogo.estado, hora)?.ofertas.find((x) => x.tipo === conselho.obra);
      const guardado = regras.reservado(jogo.estado);
      const falta = oferta ? oferta.preco - (jogo.estado.moedas - guardado) : 0;
      if (falta > 0) {
        tocarSom('recusa');
        return avisar(faltaParaComprar(falta, guardado));
      }
      if (conselho.canto) mundo.irAteQuadrado(conselho.canto);
      acoesDaNatureza.por(conselho.obra, undefined, conselho.canto ?? undefined);
    },
    rotacao(setor, culturas) {
      const eventos = fazer({ tipo: 'mudarRotacao', em: hora(), setor, culturas });
      if (eventos.some((e) => e.tipo === 'recusou')) return;
      abrirPainel({ tipo: 'setor', setor });
      if (eventos.some((e) => e.tipo === 'mudouRotacao')) responder(culturas.length ? 'Rotação ligada: a horta vai alternar.' : 'Rotação desligada.');
    },
  };

  const acoesDasMetas: AcoesDasMetas = {
    receber: (numeroDaMeta) => void fazer({ tipo: 'receberMeta', em: hora(), numero: numeroDaMeta }),
    trocar: (numeroDaMeta) => {
      tocarSom('botao');
      fazer({ tipo: 'trocarMeta', em: hora(), numero: numeroDaMeta });
    },
  };

  /** O ponto no "Minha fazenda" enquanto houver prêmio para receber. */
  function sinalizarMetas(): void {
    const pronta = Boolean(regras.metas(jogo.estado)?.metas.some((m) => m.pronta));
    if (botaoFazenda.classList.contains('premio-esperando') === pronta) return;
    botaoFazenda.classList.toggle('premio-esperando', pronta);
    if (pronta) botaoFazenda.setAttribute('aria-label', 'Minha fazenda: há uma meta para receber');
    else botaoFazenda.removeAttribute('aria-label');
  }

  /** Painéis com conta que anda sozinha: refeitos no máximo uma vez por segundo. */
  const painelVivo = () => assunto !== null && (assunto.tipo === 'obra' || assunto.tipo === 'totais' || (assunto.tipo === 'areas' && assunto.mapa !== undefined));
  let desenhadoEm = 0;

  /** Aonde se produz o que falta: o setor que planta aquilo, o lugar do bicho ou a aba Campo. */
  function irAoCampo(produto: IdProduto): void {
    const { campo, bichos } = jogo.estado;
    if (produto === 'leite' && bichos?.lugares.curral) return cuidar('curral');
    const setor = campo?.setores.find((s) => s.tipo === 'horta' && s.cultura === produto);
    if (setor) return abrirPainel({ tipo: 'setor', setor: setor.id });
    abrirFazenda('areas');
    avisar(`Nenhuma área planta ${nomeDoProduto(produto).toLowerCase()}. Abra uma área e troque a cultura.`);
  }

  function porNoMapa(o: Posta, quadrado: EnderecoQuadrado, qual?: number | 'outro'): void {
    if (eFabrica(o)) return porFabrica(o, quadrado);
    if (eObra(o)) return porObra(o, quadrado, typeof qual === 'number' ? qual : undefined);
    if (ePredio(o)) {
      if (!fazer({ tipo: 'mudarPredio', em: hora(), predio: o, canto: quadrado }).some((e) => e.tipo === 'recusou')) responder(`${NOME_DO_PREDIO[o]} no lugar novo.`);
      return;
    }
    const atual = jogo.estado.bichos;
    const mudou = typeof qual === 'number' || (o !== 'colmeia' && qual === undefined && Boolean(atual?.lugares[o]));
    const quarto = quartoDe(quadrado).chave;
    const eventos = fazer(
      o === 'colmeia'
        ? { tipo: 'porColmeia', em: hora(), quadrado, ...(typeof qual === 'number' && { colmeia: qual }) }
        : qual === 'outro'
          ? { tipo: 'porOutroLugar', em: hora(), lugar: o, quarto }
          : { tipo: 'porLugar', em: hora(), lugar: o, quarto, ...(qual !== undefined && { outro: qual }) },
    );
    if (eventos.some((e) => e.tipo === 'recusou')) return;
    responder(mudou ? 'Mudado de lugar.' : o === 'colmeia' ? 'A caixa de abelha está no lugar.' : `${NOME_DO_LUGAR[o]} pronto.`);
    // Terminada a obra, o painel já pergunta o que o bicho pode comer: ele começa sem comer nada.
    if (!mudou && o !== 'colmeia') {
      clearTimeout(depoisDaObra);
      depoisDaObra = setTimeout(() => {
        if (!assunto && !colocacao.ativa && !menu.aberto && jogo.estado.bichos?.lugares[o]) cuidar(o, qual === 'outro' ? quadradoDoQuarto(quarto, 0) : undefined);
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : OBRA_DO_LUGAR_MS);
    }
  }

  function rever(): void {
    menu.fechar();
    abrirPainel(null);
    esconderDica();
    tutorial.rever();
  }

  // ---------------------------------------------------------------- recados e dicas
  const alvos: Record<AlvoDaDica, HTMLElement> = { ...botoes, vender: botaoVender, melhorar: botaoMelhorar };
  // Fazenda adiantada aberta num aparelho novo não recebe as dicas do começo.
  const feitas = new Set<string>(lembrar('dicas') === null && jaAdiantada(jogo.estado) ? DICAS.map((d) => d.id) : (lembrar('dicas') ?? '').split(',').filter(Boolean));
  const descanso = new Map<IdDica, { vezes: number; voltaEm: number }>();
  let recadoAte = 0;
  let dica: { qual: Dica; ate: number } | null = null;
  let jaLimpou = 0;
  let trocando = false;
  /** O recado na tela é resposta a um gesto: se o gesto for desfeito, ele sai junto. */
  let recadoDoGesto = false;

  function responder(texto: string): void {
    avisar(texto);
    recadoDoGesto = true;
  }

  function avisar(texto: string, aoTocar?: () => void): void {
    recadoDoGesto = false;
    esconderDica();
    recadoAte = performance.now() + Math.max(RECADO_MS, texto.length * 75) * (aoTocar ? 2 : 1);
    mostrarRecado(texto, false);
    if (!aoTocar) return;
    recado.classList.add('toca');
    recado.onclick = () => {
      recado.hidden = true;
      recadoAte = 0;
      aoTocar();
    };
  }

  function mostrarRecado(texto: string, eDica: boolean): void {
    escrever(recado, texto);
    recado.classList.toggle('dica', eDica);
    recado.classList.remove('toca');
    recado.onclick = null;
    recado.hidden = false;
  }

  function esconderDica(): void {
    if (!dica) return;
    if (dica.qual.alvo) alvos[dica.qual.alvo].classList.remove('chama');
    dica = null;
    recado.hidden = true;
  }

  function aprender(ids: readonly IdDica[]): void {
    const novas = ids.filter((id) => !feitas.has(id));
    if (novas.length === 0) return;
    for (const id of novas) feitas.add(id);
    guardar('dicas', [...feitas].join(','));
    if (dica && feitas.has(dica.qual.id)) esconderDica();
  }

  /** Meio segundo por vez: some o recado vencido e vê se cabe uma dica. */
  function cuidarDosRecados(): void {
    const agora = performance.now();
    if (recadoAte > 0) {
      if (agora < recadoAte) return;
      recadoAte = 0;
      recado.hidden = true;
    }
    if (document.visibilityState !== 'visible' || menu.aberto || assunto || tutorial.ativo || apresentacoes.ativa || pintura.ativa || desenho.ativo || colocacao.ativa || resumo.aberto || licoes.ativa || emPausa()) return esconderDica();
    if (feitas.size >= DICAS.length) return;

    const cansadas = [...descanso].filter(([, d]) => d.vezes >= VEZES_DA_DICA || agora < d.voltaEm).map(([id]) => id);
    const qual = escolherDica(olharFazenda(), new Set([...feitas, ...cansadas]));
    if (dica) {
      const venceu = agora >= dica.ate;
      if (venceu) {
        descanso.set(dica.qual.id, { vezes: (descanso.get(dica.qual.id)?.vezes ?? 0) + 1, voltaEm: agora + DESCANSO_DA_DICA_MS });
        if (dica.qual.soAviso) aprender([dica.qual.id]);
      }
      if (!venceu && qual?.id === dica.qual.id) return;
      esconderDica();
      if (venceu) return;
    }
    if (!qual || bolha) return; // o "+15" das moedas passa por cima do lugar da dica
    dica = { qual, ate: agora + DICA_MS };
    mostrarRecado(qual.texto, true);
    if (qual.alvo) alvos[qual.alvo].classList.add('chama');
  }

  /** Só olha os primeiros lotes: dica é para o começo do jogo, e a fazenda não tem limite. */
  function olharFazenda(): Momento {
    const { estado } = jogo;
    const agora = tempoDeJogo(estado.relogio, hora());
    const meus = lotesDoJogador(estado).slice(0, 4);
    let temMato = false;
    let limpos = 0;
    let temCanteiroVazio = false;
    let temPlantaSeca = false;
    let temPronta = false;
    for (const lote of meus) {
      for (let i = 0; i < QUADRADOS_NO_LOTE; i++) {
        const q = lote.quadrados[i]!;
        if (!regras.eDoJogador(estado, quadradoDoIndice(lote, i))) continue;
        if (q.chao === 'mato') temMato = true;
        else if (q.chao === 'limpo') limpos++;
        else if (!q.planta) temCanteiroVazio = true;
        else if (regras.faseDaPlanta(q.planta, agora) === 3) temPronta = true;
        else if (!regras.estaMolhada(q.planta, agora)) temPlantaSeca = true;
      }
    }
    const noCesto = quantosNoCesto(estado.cesto);
    const alcanca = (preco: number | null) => preco !== null && preco <= estado.moedas - regras.reservado(estado);
    return {
      ferramenta,
      temMato,
      limpos,
      jaLimpou,
      temCanteiroVazio,
      temPlantaSeca,
      temPronta,
      noCesto,
      cestoCheio: noCesto >= regras.tamanhoDoCesto(estado),
      podeComprarLote: !feitas.has('lote') && meus.flatMap(vizinhosDoLote).some((v) => alcanca(regras.precoDoLote(estado, v))),
      podeMelhorar: MELHORIAS.some((m) => alcanca(regras.precoDaMelhoria(estado, m))),
      temOvo: regras.ovosNoNinho(estado, agora) > 0,
      podeComprarPedaco: QUARTOS.some((q) => alcanca(regras.precoDoQuarto(estado, q))),
      podeAumentarCasa: alcanca(regras.proximaCasa(estado)?.preco ?? null),
      comDedo: matchMedia('(pointer: coarse)').matches,
    };
  }

  // ---------------------------------------------------------------- salário
  /** Menos que isto de salário guardado e as moedas avisam. */
  const MINUTOS_DE_FOLGA = 2;
  let avisouPouco = false;
  let avisouParado = false;
  /** O aviso de parada não se repete antes disto. */
  const ENTRE_AVISOS_DE_PARADA_MS = 5 * 60_000;
  let ultimoAvisoDeParada = -Infinity;
  const folga = (quantos: number) => quantos * POR_MINUTO * MINUTOS_DE_FOLGA;

  function explicarReserva(): void {
    const guardado = regras.reservado(jogo.estado);
    if (guardado > 0) avisar(`${moedas(guardado)} ficam guardadas para 2 minutos de salário: as compras não usam esse dinheiro.`);
  }

  function mostrarSalario(): void {
    const { estado } = jogo;
    const guardado = regras.reservado(estado);
    reservaNaTela.hidden = guardado === 0;
    moedasNaTela.classList.toggle('explica', guardado > 0);
    escrever(reservaNaTela, guardado ? `${numero(guardado)} para salário` : '');
    const trabalhando = estado.gente?.ajudantes.filter((a) => a.tarefa).length ?? 0;
    const pouco = trabalhando > 0 && estado.moedas < folga(trabalhando);
    gastoNaTela.hidden = trabalhando === 0;
    // "salário", e não um sinal de menos: sozinho, parecia prejuízo da fazenda.
    escrever(gastoNaTela, trabalhando ? `salário ${numero(trabalhando * POR_MINUTO)}/min` : '');
    gastoNaTela.classList.toggle('pouco', pouco);
    if (pouco && !avisouPouco) {
      avisouPouco = true;
      avisar('As moedas dão para menos de 2 minutos de salário.');
    } else if (estado.moedas >= folga(estado.gente?.ajudantes.length ?? 0) * 1.5) avisouPouco = false;

    const quem = estado.gente?.ajudantes.findIndex((a) => parado(a, estado)) ?? -1;
    if (quem < 0) avisouParado = false;
    else if (!avisouParado && performance.now() - ultimoAvisoDeParada >= ENTRE_AVISOS_DE_PARADA_MS) {
      avisouParado = true;
      ultimoAvisoDeParada = performance.now();
      avisar('Seus ajudantes pararam: faltam moedas. Venda a colheita e eles voltam sozinhos.', () => mundo.irAteAjudante(quem));
    }
  }

  // ---------------------------------------------------------------- mostrar
  let moedasMostradas = jogo.estado.moedas;
  let contagem = 0;

  function mostrarNumeros(): void {
    const { estado } = jogo;
    const noCesto = quantosNoCesto(estado.cesto);
    const { negocio } = estado;
    const agora = tempoDeJogo(estado.relogio, hora());
    const guarda = Boolean(negocio) && noCesto > 0;
    cestoNaTela.classList.toggle('guarda', guarda);
    cestoNaTela.setAttribute('aria-label', `Cesto: ${noCesto} de ${regras.tamanhoDoCesto(estado)}${guarda ? '. Toque para guardar no paiol' : ''}`);
    cestoNaTela.tabIndex = guarda ? 0 : -1;
    const cabem = regras.tamanhoDoCesto(estado);
    escrever(numeros, `${moedas(estado.moedas)}, cesto ${noCesto} de ${cabem}`);
    mostrarSalario();
    escrever(valorDoCestoNaTela, `${numero(noCesto)}/${numero(cabem)}`);
    enchimento.style.width = `${Math.min(100, (noCesto / Math.max(1, cabem)) * 100)}%`;
    cestoNaTela.classList.toggle('cheio', noCesto >= cabem);

    mostrarCaminhonete();
    const valor = noCesto === 0 ? 0 : negocio ? regras.valorDaVenda(estado, agora) : regras.valorDoCesto(estado);
    escrever(ganhoDaVenda, noCesto === 0 ? '' : `+${numero(valor)}`);
    // A seta diz se hoje se paga mais ou menos que o comum.
    const comum = negocio ? regras.valorDoCesto(estado) : 0;
    const seta = !negocio || noCesto === 0 ? '' : valor > comum * 1.03 ? 'sobe' : valor < comum * 0.97 ? 'desce' : '';
    if (setaDaVenda.dataset['seta'] !== seta) {
      setaDaVenda.dataset['seta'] = seta;
      setaDaVenda.replaceChildren(...(seta ? [icone(seta)] : []));
    }
    const precos = [...MELHORIAS.map((m) => regras.precoDaMelhoria(estado, m)), regras.proximaCasa(estado)?.preco ?? null, regras.precoDaGalinha(estado)];
    const oferta = regras.ofertaDeLicenca(estado);
    if (oferta?.culturas.length) precos.push(oferta.preco);
    if (oferta?.bicho) precos.push(oferta.precoDoBicho!);
    botaoMelhorar.classList.toggle('tem', precos.some((p) => (p ?? Infinity) <= estado.moedas - regras.reservado(estado)));

    for (const { id, botao, dados } of cartoes) {
      const ganhas = estado.sementes[id] ?? 0;
      const custo = regras.precoDaSemente(id);
      // A mais barata usa até o salário guardado.
      const podeUsar = custo <= regras.precoDaSemente('alface') ? estado.moedas : estado.moedas - regras.reservado(estado);
      const falta = ganhas === 0 && custo > podeUsar;
      const ficha = regras.fichaDaCultura(estado, id, agora);
      // O preço muda com o dia e com a venda: o cartão só se refaz quando algum número muda.
      const chave = JSON.stringify([ficha, ganhas]);
      if (dados.dataset['chave'] !== chave) {
        dados.dataset['chave'] = chave;
        const desenhada = fichaEmIcones(ficha);
        if (ganhas > 0) desenhada.firstElementChild!.replaceChildren(`${numero(ganhas)} grátis`);
        dados.replaceChildren(...desenhada.childNodes);
      }
      botao.classList.toggle('falta', falta);
    }
    if (sementesAbertas) escrever(detalhe, detalheDe(cultura));
    arrumar();
  }

  /** Com a sede fora da tela não se vê a caminhonete sair: o botão conta. Com ela à vista, basta olhar. */
  function mostrarCaminhonete(): void {
    const vazio = quantosParaVender() === 0;
    const { aVista, ...caminhonete } = mundo.caminhonete;
    const naEstrada = caminhonete.naEstrada && !carretaNoLugarDela();
    const conta = vazio && naEstrada && !aVista;
    botaoVender.classList.toggle('sumido', vazio && !conta);
    // Com o cesto cheio e ela fora, o botão também diz por que não vende.
    botaoVender.classList.toggle('na-estrada', naEstrada && (!vazio || conta));
    escrever(nomeDaVenda, naEstrada && (!vazio || conta) ? 'Na estrada' : 'Vender');
    const { viagem, relogio } = jogo.estado;
    const volta = regras.viagemVoltaEm(jogo.estado);
    const andou = viagem && volta !== null ? (tempoDeJogo(relogio, hora()) - viagem.saiuEm) / (volta - viagem.saiuEm) : 1;
    botaoVender.style.setProperty('--volta', `${Math.round(Math.min(1, Math.max(0, andou)) * 100)}%`);
  }

  /** O que a caminhonete leva se vender agora: só o cesto. */
  function quantosParaVender(): number {
    return quantosNoCesto(jogo.estado.cesto);
  }

  /** Medir custa: só quando algum número mudou de comprimento, ou a tela mudou de tamanho. */
  let comprimento = '';
  function arrumar(): void {
    const novo = [numero(jogo.estado.moedas), gastoNaTela.textContent, reservaNaTela.textContent, valorDoCestoNaTela.textContent, ganhoDaVenda.textContent, nomeDaVenda.textContent, setaDaVenda.dataset['seta'] ? '1' : ''].map((t) => t.length).join();
    if (novo === comprimento) return;
    comprimento = novo;
    caber(barra);
    caber(linha);
  }
  const aoMudarTamanho = () => {
    comprimento = '';
    arrumar();
  };

  /** As moedas sobem contando na venda; gastando, trocam na hora. */
  function mostrarMoedas(contando: boolean): void {
    cancelAnimationFrame(contagem);
    const [de, para] = [moedasMostradas, jogo.estado.moedas];
    // Mede com o número final, para a letra não encolher no meio da contagem.
    escrever(valorDasMoedas, numero(para));
    arrumar();
    if (!contando || para <= de || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      moedasMostradas = para;
      return;
    }
    escrever(valorDasMoedas, numero(de));
    const inicio = performance.now();
    const passo = (agora: number) => {
      const parte = Math.min(1, Math.max(0, (agora - inicio) / 550));
      moedasMostradas = Math.round(de + (para - de) * (1 - (1 - parte) ** 2));
      escrever(valorDasMoedas, numero(moedasMostradas));
      if (parte < 1) contagem = requestAnimationFrame(passo);
    };
    contagem = requestAnimationFrame(passo);
  }

  /** O "+15" embaixo das moedas. Num arrasto que rende várias vezes, é um só, que vai somando. */
  let bolha: { elemento: HTMLElement; soma: number; some: ReturnType<typeof setTimeout> } | null = null;
  function flutuar(ganho: number): void {
    const soma = ganho + (bolha?.soma ?? 0);
    if (bolha) {
      clearTimeout(bolha.some);
      bolha.elemento.remove();
    }
    const elemento = el('span', { class: 'flutua', 'aria-hidden': 'true' }, `+${numero(soma)}`);
    moedasNaTela.append(elemento);
    const some = setTimeout(() => {
      elemento.remove();
      bolha = null;
    }, 1100);
    bolha = { elemento, soma, some };
  }

  function esconderBolha(): void {
    if (!bolha) return;
    clearTimeout(bolha.some);
    bolha.elemento.remove();
    bolha = null;
  }

  let despedida: ReturnType<typeof setTimeout> | undefined;
  function mostrarDesfazer(): void {
    const { classList } = botaoDesfazer;
    if (jogo.podeDesfazer) {
      clearTimeout(despedida);
      classList.remove('sumido', 'acabou');
    } else if (!classList.contains('sumido') && !classList.contains('acabou')) {
      classList.add('acabou');
      despedida = setTimeout(() => classList.add('sumido'), DESPEDIDA_DO_DESFAZER_MS);
    }
  }

  function escolher(id: IdCultura): void {
    cultura = id;
    usar(ferramenta);
  }

  function mostrarEscolhas(): void {
    for (const id of FERRAMENTAS) botoes[id].setAttribute('aria-pressed', String(id === ferramenta));
    botoes.semente.setAttribute('aria-expanded', String(sementesAbertas));
    const nova = icone(cultura, 'etiqueta');
    etiqueta.replaceWith(nova);
    etiqueta = nova;
    const liberadas = regras.culturasLiberadas(jogo.estado);
    sementes.classList.toggle('muitas', liberadas.length > 3);
    if (!liberadas.includes(cultura)) escolher(liberadas[0]!);
    for (const { id, botao } of cartoes) {
      botao.setAttribute('aria-pressed', String(id === cultura));
      botao.hidden = !liberadas.includes(id); // o que pede casa maior aparece no painel da casa
    }
    sementes.hidden = !sementesAbertas || assunto !== null;
    if (sementesAbertas) escrever(detalhe, detalheDe(cultura));
    regas.mostrar(regasAbertas && ferramenta === 'regador' && assunto === null, comAdubo);
    camada.classList.toggle('comprando', assunto !== null);
    botaoFazenda.hidden = !partesDaFazenda(jogo.estado).length;
    apresentacoes.conferir([]); // abriu um painel: a mãozinha sai da frente
    licoes.conferir([]);
  }

  let realcado = '';
  /** Com o painel de um setor aberto, o mapa mostra qual é. */
  function realcarSetor(): void {
    if (desenho.ativo) return void (realcado = '');
    const setor = assunto?.tipo === 'setor' ? jogo.estado.campo?.setores.find((s) => s.id === (assunto as { setor: number }).setor) : undefined;
    const todas = assunto?.tipo === 'areas';
    const mapa = assunto?.tipo === 'areas' ? assunto.mapa : undefined;
    const chave = setor ? setor.quartos.join() : todas ? `todas ${mapa ?? ''}` : '';
    if (chave === realcado) return;
    realcado = chave;
    mundo.campo(todas ? { traco: null, estrada: [], setores: true, marcas: [], ...(mapa && { mapa }) } : setor ? { traco: null, estrada: [], setores: false, marcas: setor.quartos.map((q) => ({ quadrado: quadradoDoQuarto(q, 0), lado: LADO_DO_QUARTO, cor: 0xfbf5e8 })) } : null);
  }

  /** O que o relógio muda no painel aberto. */
  let marca = '';
  function mostrarPainel(): void {
    mundo.mostrarArea(assunto?.tipo === 'ajudante' ? assunto.ajudante : null);
    realcarSetor();
    desenhadoEm = performance.now();
    const foco = document.activeElement instanceof HTMLElement && lugarDoPainel.contains(document.activeElement) ? document.activeElement.dataset['foco'] : undefined;
    const painel =
      assunto &&
      montarPainel(assunto, {
        regras,
        estado: jogo.estado,
        aba: abaDaVez,
        aoTrocarAba: (aba) => {
          tocarSom('botao');
          abaDaVez = aba;
          mostrarPainel();
        },
        aoTrocarMenu: (qual) => (qual === 'loja' ? abrirLoja(null) : abrirFazenda(parteDaVez)),
        aoTrocarParte: abrirFazenda,
        aoEscolherGente: (escolha) => {
          tocarSom('botao');
          assunto = { tipo: 'gente', ...escolha };
          mostrarPainel();
        },
        aoMudarVarios: mudarVarios,
        aoVerPaiol: () => abrirPainel({ tipo: 'paiol' }),
        campo: {
          fazer: (acao) => !fazer(acao).some((e) => e.tipo === 'recusou'),
          comprar: (acao, recado) => {
            if (!fazer(acao).some((e) => e.tipo === 'recusou')) responder(recado);
          },
          desenhar: comecarDesenho,
          reorganizar,
          modoDoSetor: (id, modo, escolha) => {
            tocarSom('botao');
            assunto = { tipo: 'setor', setor: id, ...(modo && { modo }), ...(escolha && { escolha }) };
            mostrarPainel();
          },
          mudarPredio: (predio) => {
            comecarNoMapa();
            colocacao.comecar(predio);
          },
          abrirSetor: (id) => abrirPainel({ tipo: 'setor', setor: id }),
          verMaquinas: () => abrirLoja('maquinas'),
          renomear: (inicial, salvar) => renomeio.abrirTexto(inicial, salvar),
          verDeLonge: () => {
            abrirPainel(null);
            mundo.verDeLonge();
          },
        },
        industria: {
          fazer: (acao) => {
            tocarSom('botao');
            return !fazer(acao).some((e) => e.tipo === 'recusou');
          },
          comprar: (acao, recado) => {
            if (!fazer(acao).some((e) => e.tipo === 'recusou')) responder(recado);
          },
          por: (fabrica) => {
            abrirPainel(null);
            sementesAbertas = false;
            if (ferramenta !== 'livre') usar('livre');
            mostrarEscolhas();
            colocacao.comecar(fabrica);
          },
          vender: (fabrica) => {
            abrirPainel(null);
            fazer({ tipo: 'venderFabrica', em: hora(), fabrica });
            responder('Vendido pela metade. Toque em Desfazer se foi sem querer.');
          },
          abrir: (fabrica) => abrirFabrica(fabrica),
          ver: (qual) => abrirPainel({ tipo: qual }),
          aba: () => abrirLoja('fabricas'),
          irAoCampo,
          renomear: (inicial, letras, salvar) => renomeio.abrirTexto(inicial, salvar, letras),
        },
        natureza: acoesDaNatureza,
        metas: acoesDasMetas,
        aoFechar: () => abrirPainel(null),
        aoVoltar: antesDeste.length ? voltar : undefined,
        aoVerGente: verGente,
        aoComprarLote: (lote) => comprar({ tipo: 'comprarLote', em: hora(), lote }),
        aoComprarMelhoria: (melhoria) => comprar({ tipo: 'comprarMelhoria', em: hora(), melhoria }),
        aoComprarQuarto: (quarto) => comprar({ tipo: 'comprarQuarto', em: hora(), quarto }),
        aoMelhorarCasa: () => comprar({ tipo: 'melhorarCasa', em: hora() }),
        aoComprarGalinha: () => comprar({ tipo: 'comprarGalinha', em: hora() }),
        aoArrumarGalinheiro: () => {
          fazer({ tipo: 'arrumarGalinheiro', em: hora() });
          abrirPainel(null); // a obra se vê no mapa
        },
        hora,
        aoAvisar: (texto) => {
          tocarSom('recusa');
          avisar(texto);
        },
        aoGuardar: guardarCesto,
        aoPegar: (produto) => void fazer({ tipo: 'pegar', produto, em: hora() }),
        aoMelhorarPaiol: () => comprar({ tipo: 'melhorarPaiol', em: hora() }),
        aoEntregar: (vaga) => comprar({ tipo: 'entregarPedido', em: hora(), vaga }),
        aoTrocar: (vaga) => comprar({ tipo: 'trocarPedido', em: hora(), vaga }),
        aoComprarLicenca: (nova) => comprar({ tipo: 'comprarLicenca', em: hora(), cultura: nova }),
        aoFaltar: (quanto) => {
          tocarSom('recusa');
          avisar(faltaParaComprar(quanto, regras.reservado(jogo.estado)));
        },
        aoContratar: () => comprar({ tipo: 'contratar', em: hora() }),
        aoAlojar: () => comprar({ tipo: 'melhorarAlojamento', em: hora() }),
        aoAcelerar: (ajudante) => comprar({ tipo: 'melhorarAjudante', em: hora(), ajudante }),
        aoDarFuncao: (ajudante, funcao, nova) => {
          tocarSom('botao');
          fazer({ tipo: 'darFuncao', em: hora(), ajudante, funcao, ...(nova && { cultura: nova }) });
        },
        aoLimitar: (ajudante, vendeAcimaDe) => {
          tocarSom('botao');
          fazer({ tipo: 'darFuncao', em: hora(), ajudante, funcao: 'vender', vendeAcimaDe });
        },
        aoVerAjudante: (ajudante) => abrirPainel({ tipo: 'ajudante', ajudante }),
        aoDeixarAdubar: (ajudante, aduba) => {
          tocarSom('botao');
          fazer({ tipo: 'deixarAdubar', em: hora(), ajudante, aduba });
        },
        aoComprarLicencaDeBicho: (bicho) => comprar({ tipo: 'comprarLicencaDeBicho', em: hora(), bicho }),
        aoComprarBicho: (bicho) => comprar({ tipo: 'comprarBicho', em: hora(), bicho }),
        aoReservar: (bicho, reserva) => {
          tocarSom('botao');
          fazer({ tipo: 'reservarRacao', em: hora(), bicho, reserva });
        },
        aoRecolher: () => recolherDosBichos(),
        aoCuidar: (posto, quadrado) => cuidar(posto, quadrado),
        aoPor: (posto, qual) => {
          abrirPainel(null);
          sementesAbertas = false;
          if (ferramenta !== 'livre') usar('livre');
          mostrarEscolhas();
          colocacao.comecar(posto, qual);
        },
        aoVenderLugar: (posto, qual) => {
          abrirPainel(null);
          fazer(posto === 'colmeia' ? { tipo: 'venderColmeia', em: hora(), colmeia: qual! } : { tipo: 'venderLugar', em: hora(), lugar: posto, ...(qual !== undefined && { outro: qual }) });
          responder('Vendido pela metade. Toque em Desfazer se foi sem querer.');
        },
        aoRenomear: (ajudante) => renomeio.abrir(ajudante),
        aoPintar: (ajudante) => {
          abrirPainel(null);
          sementesAbertas = false;
          if (ferramenta !== 'livre') usar('livre');
          mostrarEscolhas();
          pintura.comecar(ajudante);
        },
      });
    if (!painel) assunto = null;
    const velho = lugarDoPainel.firstElementChild;
    const tiraVelha = velho?.querySelector<HTMLElement>('.tira');
    const [qualTira, rolou] = [tiraVelha?.dataset['tira'], tiraVelha?.scrollLeft ?? 0];
    const oMesmo = Boolean(painel) && velho?.getAttribute('aria-label') === painel!.getAttribute('aria-label');
    // Com ajudantes o tempo anda sozinho: painel igual não se refaz, senão o botão foge debaixo do dedo.
    if (!(oMesmo && velho!.innerHTML === painel!.innerHTML)) {
      const lista = velho?.querySelector('.rolagem');
      if (oMesmo && lista && velho!.getAttribute('data-aba') === painel!.getAttribute('data-aba')) {
        // A lista que rola continua a mesma: trocá-la cortaria o arrasto no meio e voltaria ao começo.
        for (const parte of ['header', '.abas', '.pe']) {
          const [antes, depois] = [velho!.querySelector(parte), painel!.querySelector(parte)];
          if (antes && depois && antes.innerHTML !== depois.innerHTML) antes.replaceWith(depois);
          else if (antes && !depois) antes.remove();
          else if (!antes && depois) velho!.append(depois);
        }
        const [antiga, nova] = [velho!.querySelector('.tira'), painel!.querySelector('.tira')];
        if (antiga && nova) antiga.replaceWith(nova);
        else if (antiga) antiga.remove();
        else if (nova) velho!.querySelector('header')!.after(nova);
        lista.replaceChildren(...painel!.querySelector('.rolagem')!.childNodes);
      } else {
        if (oMesmo) painel!.style.animation = 'none';
        lugarDoPainel.replaceChildren(...(painel ? [painel] : []));
      }
    }
    const tira = lugarDoPainel.querySelector<HTMLElement>('.tira');
    if (tira && tira !== tiraVelha) {
      // A fileira fica onde estava; recém-aberta, mostra logo quem está escolhido.
      if (tira.dataset['tira'] === qualTira) tira.scrollLeft = rolou;
      const marcada = tira.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (marcada) {
        const [m, t] = [marcada.getBoundingClientRect(), tira.getBoundingClientRect()];
        if (m.left < t.left || m.right > t.right) tira.scrollLeft += m.left - t.left - (t.width - m.width) / 2;
      }
    }
    marca = marcaDoRelogio({ regras, estado: jogo.estado, hora });
    if (foco) lugarDoPainel.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- escolher e comprar
  function usar(nova: IdFerramenta): void {
    ferramenta = nova;
    mundo.usar({ ferramenta, cultura, ...(nova === 'regador' && comAdubo && { adubo: true }) });
  }

  function escolherRega(adubo: boolean): void {
    tocarSom('botao');
    comAdubo = adubo;
    regasAbertas = false;
    usar('regador');
    mostrarEscolhas();
  }

  function escolherAdubo(): void {
    if (ferramenta !== 'regador') aoTocarFerramenta('regador');
    regasAbertas = true;
    mostrarEscolhas();
  }

  /** Abre o painel e leva o mapa até ela: quem abriu pela lista vê de qual se fala. */
  function abrirFabrica(fabrica: IdFabrica): void {
    const f = jogo.estado.industria?.fabricas.find((x) => x.tipo === fabrica);
    if (f) mundo.irAteQuadrado({ x: f.x + 1, y: f.y + 1 });
    abrirPainel({ tipo: 'fabrica', fabrica });
  }

  /** O lugar de um bicho: o quadrado é o canto do quarto dele. */
  function cuidar(posto: Posto, quadrado?: EnderecoQuadrado): void {
    const quarto = posto === 'colmeia' ? undefined : jogo.estado.bichos?.lugares[posto];
    const em = quadrado ?? (quarto ? quadradoDoQuarto(quarto, 0) : null);
    if (em) abrirPainel({ tipo: 'bicho', posto, quadrado: em });
  }

  function recolherDosBichos(): void {
    const eventos = fazer({ tipo: 'recolherDosBichos', em: hora() });
    if (!eventos.some((e) => e.tipo === 'recusou')) responder('Recolhido no cesto.');
  }

  function aoTocarFerramenta(id: IdFerramenta): void {
    tocarSom('botao');
    pintura.parar();
    const jaEstava = ferramenta === id;
    colocacao.parar();
    regasAbertas = id === 'regador' && (jaEstava ? !regasAbertas && comAdubo : true);
    assunto = null;
    mostrarPainel();
    if (id === 'semente') {
      sementesAbertas = jaEstava ? !sementesAbertas : true;
      usar('semente');
    } else {
      sementesAbertas = false;
      usar(jaEstava && !regasAbertas ? 'livre' : id); // tocar de novo guarda a ferramenta
    }
    mostrarEscolhas();
  }

  function escolherCultura(id: IdCultura): void {
    tocarSom('botao');
    cultura = id;
    sementesAbertas = false;
    usar('semente');
    mostrarEscolhas();
    // A fileira fecha na escolha: a conta completa passa num recado curto.
    avisar(detalheDe(id));
  }

  function detalheDe(id: IdCultura): string {
    const { estado } = jogo;
    return detalheDaSemente(NOME_DA_CULTURA[id], regras.fichaDaCultura(estado, id, tempoDeJogo(estado.relogio, hora())), (estado.bichos?.adubo ?? 0) > 0);
  }

  /** O assunto aberto na Loja (`null` é a lista deles) e a aba em que se ficou em "Minha fazenda". */
  let abaDaVez: Aba | null = null;
  let parteDaVez: Parte = 'gente';

  const daFazenda = (a: Assunto | null) => a?.tipo === 'gente' || a?.tipo === 'areas' || a?.tipo === 'pedidos' || a?.tipo === 'cuidar' || a?.tipo === 'totais';

  function abrirLoja(aba: Aba | null): void {
    abaDaVez = aba;
    if (assunto?.tipo === 'melhorias') {
      mostrarPainel();
      return mostrarEscolhas();
    }
    if (daFazenda(assunto)) assunto = null; // de um menu para o outro é troca, e não passo
    abrirPainel({ tipo: 'melhorias' });
  }

  function abrirFazenda(parte: Parte): void {
    const partes = partesDaFazenda(jogo.estado);
    parteDaVez = partes.includes(parte) ? parte : (partes[0] ?? 'gente');
    if (assunto) assunto = null;
    abrirPainel({ tipo: parteDaVez });
  }

  /** Os marcados mudam de uma vez, num gesto só: um Desfazer volta todos. */
  function mudarVarios(quem: readonly number[], mudanca: { readonly funcao: IdFuncao } | { readonly setor: number }): void {
    jogo.comecarGesto();
    let mudaram = 0;
    for (const ajudante of quem) {
      const acao: Acao = 'funcao' in mudanca ? { tipo: 'darFuncao', em: hora(), ajudante, funcao: mudanca.funcao } : { tipo: 'mandarParaSetor', em: hora(), ajudante, setor: mudanca.setor };
      if (!jogo.executar(acao).some((e) => e.tipo === 'recusou')) mudaram++;
    }
    assunto = { tipo: 'gente', grupo: 'funcao' in mudanca ? mudanca.funcao : 'equipe' };
    mostrarPainel();
    mostrarEscolhas();
    if (!mudaram) return;
    const setor = 'setor' in mudanca ? jogo.estado.campo?.setores.find((s) => s.id === mudanca.setor) : undefined;
    const para = 'funcao' in mudanca ? nomeDoGrupo(mudanca.funcao) : setor ? nomeDoSetor(setor) : '';
    responder(`${numero(mudaram)} ${mudaram === 1 ? 'pessoa foi' : 'pessoas foram'} para ${para}.`);
  }

  function abrirPainel(novo: Assunto | null): void {
    renomeio.fechar();
    if (novo) {
      desenho.parar();
      pintura.parar();
      colocacao.parar();
      regasAbertas = false;
    }
    if (novo?.tipo === 'melhorias') aprender(['melhorar']);
    if (novo) resumo.fechar();
    if (novo || assunto) tocarSom('botao');
    // De um painel para outro, guarda o caminho. Entre duas pessoas (ou duas áreas) é troca, e não passo.
    if (!novo || !assunto) antesDeste = [];
    else if (novo.tipo !== assunto.tipo) {
      const ja = antesDeste.findIndex((a) => a.tipo === novo.tipo);
      if (ja >= 0) antesDeste = antesDeste.slice(0, ja);
      else antesDeste.push(assunto);
    }
    if (novo?.tipo === 'ajudante') ultimaPessoa = novo.ajudante;
    assunto = novo;
    mostrarPainel();
    mostrarEscolhas();
  }

  function voltar(): void {
    tocarSom('botao');
    assunto = antesDeste.pop() ?? null;
    mostrarPainel();
    mostrarEscolhas();
  }

  /** O jeito de a tela mandar uma ação do jogador: cada uma é um gesto, que se desfaz sozinho. */
  function fazer(acao: Acao): readonly Evento[] {
    jogo.comecarGesto();
    return jogo.executar(acao);
  }

  const renomeio = criarRenomeio({ onde: renomear, jogo, aoSalvar: (ajudante, nome) => void fazer({ tipo: 'renomear', em: hora(), ajudante, nome }) });
  const emPausa = () => jogo.estado.relogio.pausadoEm !== undefined;

  function mostrarPausa(): void {
    const parado = emPausa();
    faixaDaPausa.hidden = !parado || desenhando();
    camada.classList.toggle('organizando', parado);
    camada.classList.toggle('desenhando', desenhando());
    organizar.areas.hidden = organizar.estrada.hidden = !mandaNoCampo(jogo.estado);
    organizar.gente.hidden = !regras.situacaoDaGente(jogo.estado);
    organizar.casa.hidden = !regras.situacaoDaSede(jogo.estado);
    organizar.longe.hidden = !jogo.estado.campo?.setores.length;
    barraDeOrganizar.hidden = !parado || desenhando() || Object.values(organizar).every((b) => b.hidden);
    ferramentas.hidden = parado;
    const nome = parado ? 'Continuar' : 'Pausar';
    if (botaoDePausa.getAttribute('aria-label') === nome) return;
    botaoDePausa.setAttribute('aria-label', nome);
    botaoDePausa.title = `${nome} (P)`;
    botaoDePausa.replaceChildren(icone(parado ? 'continuar' : 'pausa'));
  }

  function alternarPausa(): void {
    largarDesenho();
    parouParaDesenhar = false;
    abrirPainel(null);
    if (!emPausa()) {
      // A mão não trabalha com o tempo parado: guarda a ferramenta.
      sementesAbertas = regasAbertas = false;
      usar('livre');
      mostrarEscolhas();
    }
    jogo.executar({ tipo: emPausa() ? 'continuar' : 'pausar', em: hora() });
  }

  /** Tentou trabalhar na horta em pausa: a faixa pisca, com o botão de continuar. */
  function lembrarDaPausa(): void {
    faixaDaPausa.classList.remove('chama');
    void faixaDaPausa.offsetWidth; // recomeça a animação
    faixaDaPausa.classList.add('chama');
  }

  function desfazer(): void {
    jogo.desfazer(hora());
  }

  function comprar(acao: Extract<Acao, { tipo: 'comprarLote' | 'comprarMelhoria' | 'comprarQuarto' | 'melhorarCasa' | 'comprarGalinha' | 'melhorarPaiol' | 'entregarPedido' | 'trocarPedido' | 'comprarLicenca' | 'contratar' | 'melhorarAjudante' | 'melhorarAlojamento' | 'comprarLicencaDeBicho' | 'comprarBicho' }>): void {
    const eventos = fazer(acao);
    if (eventos.some((e) => e.tipo === 'recusou')) return;
    if (acao.tipo === 'comprarLote' || acao.tipo === 'comprarQuarto') {
      abrirPainel(null);
      responder(acao.tipo === 'comprarLote' ? 'O lote é seu! Pode começar a limpar.' : 'É seu! Pode começar a limpar.');
    }
    if (acao.tipo === 'melhorarCasa') {
      abrirPainel(null);
      responder('A casa cresceu!');
    }
    if (acao.tipo === 'contratar') {
      abrirPainel(null);
      responder(`${nomeDoAjudante(jogo.estado, jogo.estado.gente!.ajudantes.length - 1)} vem chegando pela estrada.`);
    }
    if (acao.tipo === 'melhorarAlojamento') {
      abrirPainel(null);
      responder('O alojamento está pronto!');
    }
    if (acao.tipo === 'comprarGalinha') responder('Chegou mais uma galinha.');
    if (acao.tipo === 'comprarBicho') responder(acao.bicho === 'vaca' ? 'Chegou mais uma vaca.' : 'Chegou mais um porco.');
    if (acao.tipo === 'comprarLicencaDeBicho') {
      // Já abre onde se põe o bicho.
      abrirLoja('bichos');
      responder('Licença sua! Agora escolha o lugar.');
    }
    if (acao.tipo === 'melhorarPaiol') responder('O paiol cresceu!');
    if (acao.tipo === 'entregarPedido') {
      abrirPainel(null);
      responder('A caminhonete foi entregar o pedido.');
    }
    if (acao.tipo === 'comprarLicenca') {
      abrirPainel(null);
      responder(`Licença sua! Agora dá para plantar ${NOME_DA_CULTURA[acao.cultura].toLowerCase()}.`);
    }
  }

  /** A caminhonete está em viagem, e a carreta pode vir buscar. */
  function carretaNoLugarDela(): boolean {
    const { viagem, campo } = jogo.estado;
    return viagem !== null && !!campo && campo.carreta !== null && !campo.viagemDaCarreta && !!regras.situacaoDoCampo(jogo.estado)?.temEstrada;
  }

  function vender(): void {
    if (mundo.caminhonete.naEstrada && !carretaNoLugarDela()) {
      const volta = regras.viagemVoltaEm(jogo.estado);
      const falta = volta === null ? 0 : volta - tempoDeJogo(jogo.estado.relogio, hora());
      return avisar(falta > 0 ? `A caminhonete foi vender e volta em ${duracao(falta)}.` : 'A caminhonete foi vender e já volta.');
    }
    fazer({ tipo: 'vender', em: hora() });
  }

  /** Um toque no cesto leva o que há nele para o paiol. */
  function guardarCesto(): void {
    if (!jogo.estado.negocio || quantosNoCesto(jogo.estado.cesto) === 0) return;
    const eventos = fazer({ tipo: 'guardar', em: hora() });
    if (eventos.some((e) => e.tipo === 'recusou')) return;
    const situacao = regras.situacaoDoPaiol(jogo.estado)!;
    responder(situacao.quaseCheio ? `Guardado. O paiol está quase cheio: ${situacao.usado} de ${situacao.cabe}.` : 'Guardado no paiol.');
  }

  // ---------------------------------------------------------------- toque no mapa
  let fechouAgora = false;

  function aoEncostarNoMapa(e: PointerEvent): void {
    if (e.target instanceof Node && camada.contains(e.target)) return;
    // A lista das áreas fica: é com ela aberta que se vê a cor de cada uma, e dá para andar com o mapa.
    if (assunto?.tipo === 'areas') return void (fechouAgora = false);
    fechouAgora = assunto !== null;
    if (!assunto && !sementesAbertas) return;
    assunto = null;
    sementesAbertas = false;
    mostrarPainel();
    mostrarEscolhas();
  }

  function aoTocarNoMapa({ quadrado, lote, coisa, ajudante, bicho, setor, fabrica, trator, obra, pior }: Toque): void {
    if (pintura.ativa || desenho.ativo) return;
    // O sinal do mapa colorido faz o mesmo que o botão do painel.
    if (pior && !colocacao.ativa) {
      const conselho = assunto?.tipo === 'areas' && assunto.mapa && assunto.mapa !== 'setores' ? regras.mapaColorido(jogo.estado, assunto.mapa).pior?.conselho : undefined;
      if (conselho) return acoesDaNatureza.resolver(conselho);
    }
    if (setor != null && !colocacao.ativa) return abrirPainel({ tipo: 'setor', setor });
    if (colocacao.ativa) return colocacao.tocar(quadrado);
    // O balão "Escolha o adubo" já abre o Regador com a escolha.
    if (bicho?.o === 'esterqueira') return escolherAdubo();
    if (bicho && jogo.estado.bichos) {
      const { pronto } = jogo.estado.bichos;
      const tem = bicho.o === 'colmeia' ? pronto.mel : bicho.o === 'curral' ? pronto.leite : pronto.trufa;
      return tem ? recolherDosBichos() : cuidar(bicho.o, bicho.quadrado);
    }
    if (ajudante !== null) return abrirPainel({ tipo: 'ajudante', ajudante });
    if (fabrica) return abrirPainel({ tipo: 'fabrica', fabrica });
    if (obra != null) return abrirPainel({ tipo: 'obra', obra });
    if (trator != null) return abrirPainel({ tipo: 'trator', trator });
    if (coisa) return void tocarNaSede(coisa);
    if (ferramenta !== 'livre') return;
    if (jogo.estado.campo?.arvores.some((a) => quadrado.x >= a.x && quadrado.x < a.x + 2 && quadrado.y >= a.y && quadrado.y < a.y + 2)) return abrirPainel({ tipo: 'arvore', quadrado });
    if (mesmoLugar(lote, LOTE_DA_SEDE)) {
      if (quantosNoCesto(jogo.estado.cesto) > 0) vender();
      else if (!fechouAgora) avisar('Aqui é a sua casa. A caminhonete leva o que você colher.');
      return;
    }
    const quarto = quartoDoQuadrado(quadrado);
    if (quarto !== null && !jogo.estado.quartos[quarto]) {
      if (regras.precoDoQuarto(jogo.estado, quarto) === null) avisar(RECUSAS.quartoNaoVizinho);
      else abrirPainel({ tipo: 'quarto', quarto });
      return;
    }
    if (!regras.lote(jogo.estado, lote).dono) {
      const impedimento = impedimentoDoLote(regras, jogo.estado, lote);
      if (impedimento) avisar(impedimento);
      else abrirPainel({ tipo: 'lote', lote });
      return;
    }
    const { chave } = quartoDe(quadrado);
    if (jogo.estado.sede?.quintal.includes(chave)) {
      if (!fechouAgora) avisar('Aqui é o quintal. Cabe prédio, fábrica, árvore e caixa de abelha.');
      return;
    }
    if (emPausa()) {
      const area = jogo.estado.campo?.setores.find((s) => s.quartos.includes(chave));
      if (area) return abrirPainel({ tipo: 'setor', setor: area.id });
      if (!fechouAgora) avisar(mandaNoCampo(jogo.estado) ? 'Esta terra não está em nenhuma área. Toque em Áreas para criar uma.' : RECUSAS.pausado);
      return;
    }
    // Tocou fora só para fechar o painel: não precisa de recado.
    if (!fechouAgora) dizerOQueE(quadrado, lote);
  }

  function tocarNaSede(coisa: CoisaDaSede): void {
    const { estado } = jogo;
    const { arrumado } = estado.galinheiro;
    if (coisa === 'casa') {
      // Com um convite para a casa na tela, abre direto no assunto dele.
      return abrirLoja(apresentacoes.qual === 'licenca' ? 'fabricas' : apresentacoes.qual === 'contratar' ? 'gente' : apresentacoes.qual?.startsWith('bicho') ? 'bichos' : 'casa');
    }
    if (coisa === 'caminhonete') return vender();
    if (coisa === 'quadro') return abrirPainel({ tipo: 'pedidos' });
    if (coisa === 'paiol') return abrirPainel({ tipo: 'paiol' });
    if (coisa === 'esterqueira') {
      const s = regras.situacaoDosBichos(estado, tempoDeJogo(estado.relogio, hora()));
      return avisar(s?.adubo ? `Adubo pronto: ${numero(s.adubo)}. Use no Regador.` : s?.esterco ? 'O esterco está virando adubo.' : 'Esterqueira vazia: a vaca e o porco é que enchem.');
    }
    if (!arrumado) return abrirPainel({ tipo: 'galinheiro' });
    const agora = tempoDeJogo(estado.relogio, hora());
    if (coisa === 'ninho') {
      if (regras.ovosNoNinho(estado, agora) === 0 && proximoOvo(agora)) return avisar(`Ninho vazio.${proximoOvo(agora)}`);
      return void fazer({ tipo: 'recolherOvos', em: hora() });
    }
    if (coisa === 'galinheiro' && regras.ovosNoNinho(estado, agora) > 0) return void fazer({ tipo: 'recolherOvos', em: hora() });
    darComida();
  }

  function proximoOvo(agora: TempoDeJogo): string {
    const vem = jogo.estado.galinheiro.galinhas.flatMap((g) => {
      const bota = regras.botaEm(g);
      return bota !== null && bota > agora ? [bota] : [];
    });
    return vem.length ? ` O próximo ovo sai em ${duracao(Math.min(...vem) - agora)}.` : '';
  }

  /** Um toque dá de comer a todas as que estão esperando. O milho rende mais, então vai primeiro. */
  function darComida(): void {
    const em = hora();
    const agora = tempoDeJogo(jogo.estado.relogio, em);
    const esperando = jogo.estado.galinheiro.galinhas.flatMap((g, i) => (regras.situacaoDaGalinha(g, agora) === 'chocando' ? [] : [i]));
    if (esperando.length === 0) return avisar(`As galinhas já comeram.${proximoOvo(agora)}`);
    const tem = (r: IdRacao) => (jogo.estado.cesto[r] ?? 0) + (jogo.estado.negocio?.paiol[r] ?? 0) > 0;
    const comida = (): IdRacao | null => (tem('milho') ? 'milho' : tem('alface') ? 'alface' : null);
    if (!comida()) return avisar('Galinha come alface ou milho do cesto. Colha primeiro.');
    jogo.comecarGesto();
    for (const galinha of esperando) {
      const racao = comida();
      if (!racao) break;
      jogo.executar({ tipo: 'alimentar', em, galinha, racao });
    }
  }

  /** A mão não trabalha na terra: ela diz o que é aquilo e, se há o que fazer, com que ferramenta. */
  function dizerOQueE(alvo: EnderecoQuadrado, lote: EnderecoLote): void {
    const { chao, tralha, planta } = quadradoNoLote(regras.lote(jogo.estado, lote), alvo);
    if (chao === 'mato' || tralha) return avisar('Para limpar, pegue a Foice.');
    if (chao === 'limpo') return avisar('Terra limpa. Para preparar, pegue a Enxada.');
    if (!planta) return avisar('Terra pronta. Para plantar, pegue a Semente.');
    const agora = tempoDeJogo(jogo.estado.relogio, hora());
    const nome = NOME_DA_CULTURA[planta.cultura];
    avisar(regras.faseDaPlanta(planta, agora) === 3 ? `${nome} no ponto. Para colher, pegue o Cesto.` : `${nome}: pronta em ${duracao(regras.prontaEm(planta) - agora)}`);
  }

  // ---------------------------------------------------------------- o que o jogo conta
  function aoMudar({ acao, estado, antes, eventos }: Mudanca): void {
    if (estado.campo !== antes.campo || estado.gente !== antes.gente) {
      if (desenho.ativo) desenho.conferir();
      mostrarParados();
    }
    aprender(aprendidas(eventos, ferramenta));
    let vendeu = 0;
    let achou = 0;
    for (const evento of eventos) {
      if (evento.tipo === 'limpou') {
        jaLimpou++;
        achou += evento.moedas;
      }
      if (evento.tipo === 'caminhoneteVoltou') vendeu += evento.moedas;
      if (evento.tipo === 'recolheuOvos') voarOvos(evento.quantidade);
      if (evento.tipo === 'arrumouGalinheiro') responder('Galinheiro arrumado. Chegou uma galinha, com fome.');
      if (evento.tipo === 'vizinhaAjudou' && !recado.classList.contains('toca')) avisar(`A vizinha trouxe ${numero(evento.quantidade)} ${evento.quantidade === 1 ? 'semente' : 'sementes'} de ${NOME_DA_CULTURA[evento.cultura].toLowerCase()}`);
      if (evento.tipo === 'comprouMelhoria') {
        responder('Melhoria comprada!');
        pulsar(evento.melhoria);
      }
      if (evento.tipo === 'recusou') responder(textoDaRecusa(evento, acao));
      if (evento.tipo === 'abriuEstrada') {
        const { setores, soltos } = regras.previaDaEstrada(antes, evento.quadrados);
        const ganhou = setores.filter((s) => s.depois > s.antes).map((s) => `${nomeDoSetor(estado.campo!.setores.find((c) => c.id === s.id)!)} +${s.depois}%`);
        responder(ganhou.length ? `Rua aberta! ${ganhou.slice(0, 3).join(', ')}${ganhou.length > 3 ? ` e mais ${ganhou.length - 3}` : ''}.${soltos ? ' Mas ela está cortada por alguma coisa no caminho: a parte apagada não chega na casa.' : ''}` : soltos ? 'Esta rua ainda não chega na casa. Continue até a estrada da caminhonete.' : 'Rua aberta. Ela ainda não encosta em nenhuma área.');
      }
      if (evento.tipo === 'pedidoPago') avisar(`Pedido entregue! +${numero(evento.experiencia)} de experiência.`);
      if (evento.tipo === 'subiuDeNivel') avisar(`Nível ${evento.nivel}!`);
      // A câmera não anda para mostrar o varal: o recado conta.
      if (evento.tipo === 'recebeuMeta') responder(`Mais uma bandeirinha no quintal. +${moedas(evento.moedas)}.`);
    }
    if (eventos.some((e) => e.tipo === 'metaPronta') && assunto?.tipo !== 'totais') avisar('Meta cumprida! Toque aqui para receber.', () => abrirFazenda('totais'));
    if (acao.tipo === 'desfazer') {
      esconderBolha(); // o "+15" de uma venda que não houve
      if (recadoDoGesto && recadoAte > 0) {
        recadoAte = 0;
        recado.hidden = true;
      }
    }
    if (estado.moedas !== antes.moedas) mostrarMoedas(vendeu > 0);
    if (eventos.some((e) => e.tipo === 'caminhoneteSaiu') && recado.textContent === RECUSAS.cestoCheio) {
      recadoAte = 0; // já vendeu: o aviso ficou velho
      recado.hidden = true;
    }
    if (vendeu + achou > 0) flutuar(vendeu + achou);
    if (acao.tipo === 'passarTempo') resumo.mostrar(resumoDaVolta(antes, estado, eventos, tempoDeJogo(estado.relogio, hora())));
    pintura.conferir();
    mostrarNumeros();
    mostrarDesfazer();
    tutorial.conferir(eventos);
    apresentacoes.conferir(eventos);
    licoes.conferir(eventos);
    sinalizarMetas();
    const daEtapa7 = estado.natureza?.obras !== antes.natureza?.obras || estado.metas !== antes.metas || (assunto?.tipo === 'totais' && estado.totais !== antes.totais);
    const obra = estado.gente?.alojamento !== antes.gente?.alojamento || estado.gente?.ajudantes.length !== antes.gente?.ajudantes.length || estado.negocio !== antes.negocio || estado.casa !== antes.casa || estado.quartos !== antes.quartos || estado.galinheiro !== antes.galinheiro || estado.bichos !== antes.bichos || estado.industria !== antes.industria || estado.sede !== antes.sede || estado.campo !== antes.campo;
    if (obra) mostrarEscolhas();
    // Com o tempo só passando, o painel vivo espera o relógio de um segundo.
    if (painelVivo() && acao.tipo === 'passarTempo') return;
    if (assunto && (obra || daEtapa7 || (['ajudante', 'gente', 'areas', 'setor', 'trator'].includes(assunto.tipo) && estado.gente !== antes.gente) || estado.moedas !== antes.moedas || estado.melhorias !== antes.melhorias || estado.cesto !== antes.cesto)) {
      mostrarPainel();
      mostrarEscolhas();
    }
  }

  /** Cada ovo sai do ninho e cai no cesto lá de cima; um texto diz quantos e quanto valem. */
  function voarOvos(quantos: number): void {
    const de = mundo.sedeNaTela('ninho');
    const texto = el('div', { class: 'ganhou-ovo papel' }, `${numero(quantos)} ${quantos === 1 ? 'ovo' : 'ovos'} no cesto: ${quantos === 1 ? 'vale' : 'valem'} ${moedas(quantos * regras.precoDeVenda('ovo'))}`);
    texto.style.left = `${Math.max(110, Math.min(innerWidth - 110, de.x))}px`;
    texto.style.top = `${Math.max(90, de.y - 70)}px`;
    camada.append(texto);
    setTimeout(() => texto.remove(), 2600);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cesto = cestoNaTela.getBoundingClientRect();
    const [ax, ay] = [cesto.x + 26, cesto.y + cesto.height / 2];
    for (let i = 0; i < Math.min(6, quantos); i++) {
      const ovo = el('i', { class: 'ovo-voando', 'aria-hidden': 'true' });
      camada.append(ovo);
      const em = (x: number, y: number, tamanho: number) => ({ transform: `translate(${x - 11}px, ${y - 14}px) scale(${tamanho})` });
      const voo = ovo.animate([em(de.x, de.y, 1), em((de.x + ax) / 2, Math.min(de.y, ay) - 40, 1.5), em(ax, ay, 0.7)], { duration: 800, delay: i * 180, easing: 'ease-in-out', fill: 'both' });
      voo.onfinish = () => {
        ovo.remove();
        cestoNaTela.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 160 });
      };
    }
  }

  /** O botão da ferramenta que ficou melhor pulsa. A mão maior vale para a foice e a enxada. */
  function pulsar(melhoria: IdMelhoria): void {
    for (const id of melhoria === 'mao' ? (['foice', 'enxada'] as const) : [melhoria]) {
      const botao = botoes[id];
      botao.classList.remove('pulsa');
      void botao.offsetWidth; // comprando duas seguidas, a animação recomeça
      botao.classList.add('pulsa');
    }
  }

  function textoDaRecusa({ motivo }: Extract<Evento, { tipo: 'recusou' }>, acao: Mudanca['acao']): string {
    if (motivo !== 'faltaDinheiro') return RECUSAS[motivo];
    const { estado } = jogo;
    const preco =
      acao.tipo === 'plantar' ? regras.precoDaSemente(acao.cultura)
      : acao.tipo === 'comprarLote' ? regras.precoDoLote(estado, acao.lote)
      : acao.tipo === 'comprarMelhoria' ? regras.precoDaMelhoria(estado, acao.melhoria)
      : acao.tipo === 'comprarQuarto' ? regras.precoDoQuarto(estado, acao.quarto)
      : acao.tipo === 'melhorarCasa' ? (regras.proximaCasa(estado)?.preco ?? null)
      : acao.tipo === 'comprarGalinha' ? regras.precoDaGalinha(estado)
      : acao.tipo === 'melhorarPaiol' ? (regras.situacaoDoPaiol(estado)?.precoDaMelhoria ?? null)
      : acao.tipo === 'comprarLicenca' ? (regras.ofertaDeLicenca(estado)?.preco ?? null)
      : acao.tipo === 'comprarLicencaDeBicho' ? (regras.ofertaDeLicenca(estado)?.precoDoBicho ?? null)
      : acao.tipo === 'porObra' ? (situacao(regras, estado, hora)?.ofertas.find((x) => x.tipo === acao.obra)?.preco ?? null)
      : acao.tipo === 'melhorarObra' ? (situacao(regras, estado, hora)?.obras.find((x) => x.obra.id === acao.obra)?.precoDoNivel ?? null)
      : null;
    const guardado = regras.reservado(estado);
    const falta = preco === null ? 0 : preco - (estado.moedas - guardado);
    return falta > 0 ? faltaParaComprar(falta, guardado) : RECUSAS.faltaDinheiro;
  }

  // ---------------------------------------------------------------- salvamento e versão
  const guarda = vigiarVersao(() => {
    versaoNova.hidden = false;
    menu.haVersaoNova();
  });

  async function atualizar(): Promise<void> {
    await salvamento.salvarAgora();
    guarda.atualizar();
  }

  function aoTrocarFazenda(nova: boolean): void {
    trocando = true;
    // O que este aparelho já tinha visto era de outra fazenda: a que chega é olhada de novo ao abrir.
    guardar('dicas', null);
    guardar('novidades', null);
    guardar('licoes', null);
    if (nova) guardar('tutorial', null);
    location.reload();
  }

  // ---------------------------------------------------------------- teclado
  function aoApertarTecla(e: KeyboardEvent): void {
    if (e.altKey || e.repeat || menu.aberto) return;
    // Escrevendo o nome, nenhuma tecla é atalho.
    if (e.target instanceof HTMLElement && e.target.matches('input, textarea, #renomear *')) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.shiftKey || e.key.toLowerCase() !== 'z') return;
      e.preventDefault();
      return desfazer();
    }
    const daVez = FERRAMENTAS[Number(e.key) - 1];
    if (daVez && emPausa()) {
      avisar(RECUSAS.pausado);
      return lembrarDaPausa();
    }
    if (daVez === 'semente' && ferramenta === 'semente') {
      // De novo no 4: passa para a próxima cultura.
      const liberadas = regras.culturasLiberadas(jogo.estado);
      escolherCultura(liberadas[(liberadas.indexOf(cultura) + 1) % liberadas.length]!);
      sementesAbertas = true;
      mostrarEscolhas();
    } else if (daVez) {
      if (daVez !== ferramenta) aoTocarFerramenta(daVez);
    } else if (e.key === 'v' || e.key === 'V') vender();
    else if (e.key === 'p' || e.key === 'P') alternarPausa();
    else if (e.key === 'm' || e.key === 'M') botaoMelhorar.click();
    else if ((e.key === 'f' || e.key === 'F') && !botaoFazenda.hidden) botaoFazenda.click();
    else if (e.key === 'Escape') {
      e.preventDefault(); // senão o mesmo Esc que abre o menu já o fecha
      if (desenho.ativo) desenho.parar();
      else if (pintura.ativa) pintura.parar();
      else if (colocacao.ativa) colocacao.parar();
      else if (assunto) abrirPainel(null);
      else if (ferramenta !== 'livre') aoTocarFerramenta('livre');
      else menu.abrir();
    }
  }

  mostrarPausa();
  raiz.addEventListener('pointerdown', aoEncostarNoMapa, true);
  window.addEventListener('keydown', aoApertarTecla);
  window.addEventListener('resize', aoMudarTamanho);
  const relogio = setInterval(() => {
    apresentacoes.conferir([]);
    licoes.conferir([]);
    cuidarDosRecados();
    tutorial.conferir(); // a planta fica pronta sem ação nenhuma
    mostrarParados();
    mostrarCaminhonete();
    arrumar();
    if (painelVivo() && performance.now() - desenhadoEm >= 1000) mostrarPainel();
    if (assunto && (assunto.tipo === 'pedidos' || assunto.tipo === 'paiol') && marcaDoRelogio({ regras, estado: jogo.estado, hora }) !== marca) {
      mostrarPainel();
      mostrarNumeros();
    }
  }, 500);
  const cancelar = [
    jogo.aoMudar(aoMudar),
    jogo.aoMudar(({ eventos }) => {
      mostrarPausa();
      if (eventos.some((e) => e.tipo === 'recusou' && e.motivo === 'pausado')) lembrarDaPausa();
    }),
    mundo.aoTocar(aoTocarNoMapa),
    salvamento.aoMudarSituacao((situacao) => {
      if (trocando || situacao === 'emDia' || situacao === 'pendente') return;
      avisar(SITUACOES[situacao]);
    }),
  ];

  usar('livre');
  sinalizarMetas();
  mostrarMoedas(false);
  mostrarNumeros();
  mostrarEscolhas();
  tutorial.abrir();
  apresentacoes.conferir([]);
  licoes.conferir([]);
  mostrarParados();
  cuidarDosRecados();

  return {
    avisar,
    esperar,
    destruir() {
      for (const parar of cancelar) parar();
      guarda.parar();
      clearInterval(relogio);
      cancelAnimationFrame(contagem);
      clearTimeout(bolha?.some);
      clearTimeout(despedida);
      clearTimeout(depoisDaObra);
      raiz.removeEventListener('pointerdown', aoEncostarNoMapa, true);
      window.removeEventListener('keydown', aoApertarTecla);
      window.removeEventListener('resize', aoMudarTamanho);
      menu.destruir();
      tutorial.destruir();
      apresentacoes.destruir();
      licoes.destruir();
      camada.remove();
    },
  };
};
