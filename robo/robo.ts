import {
  CULTURAS,
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  MELHORIAS,
  PRODUTOS,
  QUARTOS,
  RACOES,
  TODAS_AS_CULTURAS,
  casasDaFabrica,
  chaveDoLote,
  criarJogo,
  indiceNoLote,
  loteDoQuadrado,
  quadradosAoAlcance,
  sortear,
  tempoDeJogo,
  vizinhosDoLote,
  type Acao,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdCultura,
  type IdFerramenta,
  type IdProduto,
  type IdMelhoria,
  type IdQuarto,
  type IdRacao,
  type Lote,
  type Regras,
  type ChaveQuarto,
  quadradoDoQuarto,
  quadradoDoIndice,
  NIVEL_DO_CAMINHAO,
  NIVEL_DO_SOBRADO,
} from '../src/contratos';
import { lotesDoJogador } from '../src/contratos';
import { LOTES_PARA_A_ESTRADA } from '../src/dados';
import { faltaPlantar, reservado, noEstoque, sobraParaVender } from './negocio';
import { ate, criarOlhar, serve, type Tarefa } from './olhar';
import type { Perfil } from './perfis';

/**
 * ROBÔ
 *
 * Joga pelas mesmas ações do jogador, uma por quadrado tocado, e cada coisa que faz gasta o tempo
 * que uma pessoa gastaria (`perfis.ts`). Não lê os números de `src/dados/`: só pergunta às regras.
 * Os erros e as pausas saem de um sorteio com semente, então a mesma partida se repete igual.
 */
export interface OpcoesDaPartida {
  readonly regras: Regras;
  readonly perfil: Perfil;
  readonly semente: number;
  /** Para quando passar deste tempo de jogo... */
  readonly minutos: number;
  /** ...ou quando chegar a este número de lotes. */
  readonly ateLotes?: number;
  readonly inicio?: Estado;
  /** Planta sempre a mesma, para comparar culturas. */
  readonly soCultura?: IdCultura;
  /** Joga `joga` segundos, fecha o jogo por `fora` segundos, e assim por diante. */
  readonly sessoes?: { readonly joga: number; readonly fora: number };
  readonly semCompras?: boolean;
  /** Arruma o galinheiro, compra galinha, dá comida e recolhe ovo. */
  readonly comGalinhas?: boolean;
  /** Contrata ajudantes e dá função a eles (Etapa 3). */
  readonly comGente?: boolean;
  /** Licenças de bicho, caixas, curral, chiqueiro e adubo (Etapa 4). */
  readonly comBichos?: boolean;
  /** Etapa 5: abre a estrada e compra o trator assim que o dinheiro dá. */
  readonly comCampo?: boolean;
  /** Etapa 6: compra as fábricas, a mais barata primeiro, assim que o dinheiro dá. */
  readonly comFabricas?: boolean;
  /** Etapa 7: põe o primeiro poço assim que o dinheiro dá. */
  readonly comObras?: boolean;
}

/** Tempos em segundos desde que o jogo abriu; `null` se não aconteceu. */
export interface Partida {
  /** Quando abriu a estrada e comprou o trator, em segundos. */
  readonly campo: { readonly estrada?: number; readonly trator?: number };
  /** Quando pôs a primeira fábrica e quando fechou a primeira cadeia de três passos. */
  readonly fabricas: { readonly primeira?: number; readonly cadeia?: number };
  /** Quando pôs o primeiro poço. */
  readonly obras: { readonly poco?: number };
  readonly estado: Estado;
  readonly segundos: number;
  readonly primeiraLimpeza: number | null;
  readonly primeiraColheita: number | null;
  /** Quando a primeira moeda de venda entrou, e não quando o cesto saiu. */
  readonly primeiraVenda: number | null;
  readonly primeiraMelhoria: number | null;
  /** `lotes[4]` é quando chegou ao 5º lote. O primeiro é 0. */
  readonly lotes: readonly number[];
  /** `quartos[1]` é quando comprou o segundo pedaço do lote (0, 0). O primeiro é 0. */
  readonly quartos: readonly number[];
  /** Quando chegou à casinha e à casa com varanda. */
  readonly casas: readonly number[];
  readonly primeiroOvo: number | null;
  /** Quando comprou cada galinha, sem contar a que veio de graça. */
  readonly galinhas: readonly number[];
  readonly refeicoes: number;
  /** Ovos recolhidos, pelo preço de venda, menos o que a comida renderia vendida. */
  readonly lucroDasGalinhas: number;
  /** Entrou por venda e sucata, menos o que gastou em semente, somado minuto a minuto. */
  readonly lucroPorMinuto: readonly number[];
  readonly esperas: readonly { readonly de: number; readonly dura: number }[];
  /** Moedas, cesto e o que está na terra, no fim. */
  readonly fortuna: number;
  readonly plantou: Readonly<Record<IdCultura, number>>;
  readonly melhorias: readonly { readonly em: number; readonly qual: IdMelhoria }[];
  readonly vizinha: number;
  /** Etapa 2: quando entregou o primeiro pedido e quando comprou cada licença. */
  readonly primeiroPedido: number | null;
  readonly licencas: readonly number[];
  readonly pedidos: number;
  /** Em cada compra com os pedidos abertos: quantas vezes mais a 2ª opção demora a se pagar que a 1ª. */
  readonly escolhas: readonly number[];
  /** O mesmo, contando também o que o dinheiro ainda não compra. Só para informação. */
  readonly escolhasNaLoja: readonly number[];
  /** Etapa 3: quando contratou cada ajudante. Com os três primeiros, um lote roda sozinho. */
  readonly ajudantes: readonly number[];
  /** Etapa 4: quando pôs a primeira caixa, o curral, o chiqueiro e adubou o primeiro quadrado. */
  readonly bichos: Readonly<Partial<Record<'colmeia' | 'curral' | 'chiqueiro' | 'adubo', number>>>;
}

interface Plano {
  readonly cultura: IdCultura;
  readonly rega: boolean;
  readonly porMinuto: number;
}

const FERRAMENTA_DA: Readonly<Record<Tarefa, IdFerramenta>> = {
  limpar: 'foice',
  preparar: 'enxada',
  plantar: 'semente',
  regar: 'regador',
  colher: 'cesto',
  adubar: 'regador',
};
/** Onde o dedo vai para cuidar das galinhas: o galinheiro, na sede. */
const GALINHEIRO: EnderecoQuadrado = { x: 8, y: -8 };
const ERRO = 1;
/** Para a estimativa de renda: pedidos entregues por minuto e quanto do paiol cada um leva. */
const PEDIDOS_POR_MINUTO = 0.7;
/** Unidades de um pedido médio com o paiol no nível 0, e quanto cada nível soma. Os mesmos de `src/dados/`. */
const UNIDADES_NO_PEDIDO = 26;
const CRESCE_COM_O_PAIOL = 0.1;

interface Opcao {
  readonly custo: number;
  /** Minutos para se pagar. */
  readonly paga: number;
  readonly acao: () => Acao;
}
const COMECO = Date.UTC(2026, 0, 1);

export function jogar(opcoes: OpcoesDaPartida): Partida {
  const { regras, perfil, semente } = opcoes;
  const jogo = criarJogo(regras, opcoes.inicio ?? regras.estadoInicial(semente, COMECO));
  const inicio = jogo.estado.relogio.ultimaHora;
  const olhar = criarOlhar(regras);

  let agora = inicio;
  let proximaPausa = perfil.pausaACada;
  let fimDaSessao = opcoes.sessoes?.joga ?? Infinity;
  let mao: string = 'livre';
  let dedo: EnderecoQuadrado = { x: 0, y: 0 };
  let sorteios = 0;
  /** Já plantou desde a última arrumação: é a vez de abrir um pedaço de terra nova. */
  let vezDeArrumar = false;
  /** Quantas vezes o cesto encheu desde a última compra de cesto. */
  let cestoEncheu = 0;

  const primeira: Partial<Record<Evento['tipo'], number>> = {};
  const lotes = [0];
  const quartos = [0];
  const casas: number[] = [];
  const galinhas: number[] = [];
  let refeicoes = 0;
  let lucroDasGalinhas = 0;
  const lucroPorMinuto: number[] = [];
  const esperas: { de: number; dura: number }[] = [];
  const melhorias: { em: number; qual: IdMelhoria }[] = [];
  const plantou = Object.fromEntries(TODAS_AS_CULTURAS.map((c) => [c, 0])) as Record<IdCultura, number>;
  let vizinha = 0;
  const licencas: number[] = [];
  let pedidos = 0;
  const ajudantes: number[] = [];
  const doBicho: Partial<Record<'colmeia' | 'curral' | 'chiqueiro' | 'adubo', number>> = {};
  const doCampo: { estrada?: number; trator?: number } = {};
  const dasFabricas: { primeira?: number; cadeia?: number } = {};
  const dasObras: { poco?: number } = {};
  /** O quarto que o robô deixou de plantar para pôr o lugar de um bicho. */
  let esvaziando: ChaveQuarto | null = null;
  let fora: ReadonlySet<string> = new Set();
  let chaveFora = '';
  const escolhas: number[] = [];
  const escolhasNaLoja: number[] = [];

  const segundos = () => (agora - inicio) / 1000;
  const tempo = () => tempoDeJogo(jogo.estado.relogio, agora);
  const verLote = (lote: Lote) => olhar(jogo.estado, lote, foraDaHorta());
  /** Onde não se planta. O mesmo conjunto enquanto nada muda de lugar. */
  function foraDaHorta(): ReadonlySet<string> {
    const b = jogo.estado.bichos;
    const chave = (b ? `${Object.values(b.lugares).join()}|${b.colmeias.length}|${esvaziando}` : `${esvaziando}`) + (jogo.estado.industria?.fabricas.length ?? '');
    if (chave === chaveFora) return fora;
    chaveFora = chave;
    const novo = new Set<string>();
    for (const quarto of [...Object.values(b?.lugares ?? {}), ...(esvaziando ? [esvaziando] : [])]) {
      for (let i = 0; i < 36; i++) {
        const { x, y } = quadradoDoQuarto(quarto, i);
        novo.add(`${x},${y}`);
      }
    }
    for (const { x, y } of b?.colmeias ?? []) novo.add(`${x},${y}`);
    for (const f of jogo.estado.industria?.fabricas ?? []) for (const { x, y } of casasDaFabrica(f)) novo.add(`${x},${y}`);
    return (fora = novo);
  }
  const meus = (): Lote[] => Object.values(jogo.estado.lotes).filter((l) => l.dono);
  const acabou = () => segundos() >= opcoes.minutos * 60 || lotes.length >= (opcoes.ateLotes ?? Infinity);

  function gastar(s: number): void {
    agora += Math.round(s * 1000);
    if (segundos() >= proximaPausa) {
      agora += perfil.pausaDura * 1000;
      proximaPausa = segundos() + perfil.pausaACada;
    }
    if (opcoes.sessoes && segundos() >= fimDaSessao) {
      agora += opcoes.sessoes.fora * 1000;
      fimDaSessao = segundos() + opcoes.sessoes.joga;
    }
  }

  /** O que dá para gastar em compra: o salário guardado não conta. */
  const livre = (): number => jogo.estado.moedas - regras.reservado(jogo.estado);

  function lucrar(moedas: number): void {
    const minuto = Math.floor(segundos() / 60);
    while (lucroPorMinuto.length <= minuto) lucroPorMinuto.push(0);
    lucroPorMinuto[minuto]! += moedas;
  }

  function executar(acao: Acao): readonly Evento[] {
    const eventos = jogo.executar(acao);
    for (const e of eventos) {
      primeira[e.tipo] ??= segundos();
      if (e.tipo === 'comprouLote') lotes.push(segundos());
      else if (e.tipo === 'comprouQuarto') quartos.push(segundos());
      else if (e.tipo === 'melhorouCasa') casas.push(segundos());
      else if (e.tipo === 'comprouGalinha') galinhas.push(segundos());
      else if (e.tipo === 'recolheuOvos') lucroDasGalinhas += e.quantidade * regras.precoDeVenda('ovo');
      else if (e.tipo === 'alimentou') {
        refeicoes++;
        lucroDasGalinhas -= regras.precoDeVenda(e.racao);
      } else if (e.tipo === 'comprouMelhoria') {
        melhorias.push({ em: segundos(), qual: e.melhoria });
        if (e.melhoria === 'cesto') cestoEncheu = 0;
      } else if (e.tipo === 'recusou' && e.motivo === 'cestoCheio') cestoEncheu++;
      else if (e.tipo === 'vizinhaAjudou') vizinha++;
      else if (e.tipo === 'entregouPedido') pedidos++;
      else if (e.tipo === 'contratou') ajudantes.push(segundos());
      else if (e.tipo === 'pos') doBicho[e.lugar] ??= segundos();
      else if (e.tipo === 'adubou') doBicho.adubo ??= segundos();
      else if (e.tipo === 'comprouLicenca') licencas.push(segundos());
      else if (e.tipo === 'caminhoneteVoltou' || e.tipo === 'limpou') lucrar(e.moedas);
      else if (e.tipo === 'plantou') {
        lucrar(-e.custo);
        plantou[e.cultura]++;
      }
    }
    return eventos;
  }

  function irPara(lote: EnderecoLote): void {
    const aqui = loteDoQuadrado(dedo);
    const longe = Math.max(Math.abs(aqui.x - lote.x), Math.abs(aqui.y - lote.y));
    if (longe > 0) gastar(perfil.moverMapa * Math.min(longe, 3));
  }

  /** Um trabalho: escolhe o lote com mais serviço, passa o dedo em faixas e para no limite. */
  function passar(tarefa: Tarefa, quantos: number, cultura: IdCultura = 'alface'): void {
    const lado = regras.alcance(jogo.estado, FERRAMENTA_DA[tarefa]);
    const lote = loteComMais(tarefa);
    if (!lote) return;

    const naMao = tarefa === 'plantar' ? cultura : tarefa;
    if (mao !== naMao) gastar(perfil.trocarFerramenta);
    mao = naMao;
    irPara(lote);
    gastar(perfil.mirar);

    let feitos = 0;
    let caminho = 0;
    let anterior: EnderecoQuadrado | null = null;
    for (const centro of faixas(lote, lado)) {
      const alvos = quadradosAoAlcance(centro, lado);
      const uteis = alvos.filter((a) => precisa(a, lote, tarefa)).length;
      if (uteis === 0) continue;

      const passo: number = anterior ? distancia(anterior, centro) : 0;
      caminho += passo;
      gastar(passo / perfil.quadradosPorSegundo);
      if (caminho > perfil.caminhoNaTela) {
        gastar(perfil.moverMapa + perfil.mirar);
        caminho = 0;
      }
      anterior = dedo = centro;
      if (acabou()) return;
      if (sortear(semente, ERRO, sorteios++) < perfil.errar) continue;

      const acao = { em: agora, alvos };
      const eventos = executar(tarefa === 'plantar' ? { tipo: tarefa, cultura, ...acao } : { tipo: tarefa, ...acao });
      if (eventos.some((e) => e.tipo === 'recusou')) return;
      feitos += uteis;
      if (feitos >= quantos) return;
    }
  }

  function precisa(alvo: EnderecoQuadrado, lote: EnderecoLote, tarefa: Tarefa): boolean {
    const dele = loteDoQuadrado(alvo);
    if (dele.x !== lote.x || dele.y !== lote.y || !regras.eDoJogador(jogo.estado, alvo) || foraDaHorta().has(`${alvo.x},${alvo.y}`)) return false;
    const quadrado = jogo.estado.lotes[chaveDoLote(lote)]!.quadrados[indiceNoLote(alvo)]!;
    return serve(regras, quadrado, tarefa, tempo());
  }

  function quantosPedem(lote: Lote, tarefa: Tarefa): number {
    const resumo = verLote(lote);
    if (tarefa === 'colher') return ate(resumo.prontas, tempo());
    if (tarefa === 'adubar') return lote.dono ? lote.quadrados.filter((_, i) => precisa(quadradoDoIndice(lote, i), lote, 'adubar')).length : 0;
    if (tarefa === 'regar') return resumo.semRega.length - ate(resumo.semRega, tempo() + 8000);
    return resumo[tarefa];
  }

  function total(tarefa: Tarefa): number {
    let soma = 0;
    for (const lote of meus()) soma += quantosPedem(lote, tarefa);
    return soma;
  }

  function loteComMais(tarefa: Tarefa): Lote | null {
    let melhor: Lote | null = null;
    let mais = 0;
    const aqui = loteDoQuadrado(dedo);
    for (const lote of meus()) {
      // Continua no lote em que está, a não ser que outro tenha bem mais serviço.
      const quantos = quantosPedem(lote, tarefa) * (lote.x === aqui.x && lote.y === aqui.y ? 1.5 : 1);
      if (quantos > mais) [melhor, mais] = [lote, quantos];
    }
    return melhor;
  }

  /** Quanto tempo de dedo custa uma planta, do plantio à venda. */
  function dedoPorPlanta(e: Estado, rega: boolean): number {
    const v = perfil.quadradosPorSegundo;
    const passada = (f: IdFerramenta) => 1 / (v * regras.alcance(e, f));
    const arrumar = ((rega ? 3 : 2) * (perfil.trocarFerramenta + perfil.mirar + perfil.decidir)) / regras.tamanhoDoCesto(e);
    const vender = (perfil.vender + perfil.decidir) / regras.tamanhoDoCesto(e);
    return passada('semente') + passada('cesto') + (rega ? passada('regador') : 0) + arrumar + vender;
  }

  const liberadas = (e: Estado): readonly IdCultura[] => regras.culturasLiberadas(e);

  /** Enquanto há terra para abrir, o dedo rende mais nela que no regador. */
  const valeRegar = () => perfil.rega && total('limpar') + total('preparar') === 0;

  /** A cultura que mais rende com esta terra, esta mão e este dinheiro, e se vale a pena regar. */
  function melhorCultura(e: Estado, moedas: number, maisTerra = 0): Plano {
    const terra = maisTerra + Object.values(e.lotes).reduce((soma, l) => soma + (l.dono ? olhar(e, l, foraDaHorta()).canteiro : 0), 0);
    const vazios = Math.max(1, total('plantar'));
    let melhor: Plano = { cultura: 'alface', rega: false, porMinuto: 0 };
    for (const rega of valeRegar() ? [false, true] : [false]) {
      const dedoPor = dedoPorPlanta(e, rega);
      for (const cultura of liberadas(e)) {
        // Se dá para encher toda a terra vazia com ela, o dinheiro não limita: o resto já está plantado.
        const paga = Math.floor(moedas / regras.precoDaSemente(cultura));
        const quantas = paga >= vazios ? terra : Math.min(terra, paga);
        const volta = Math.max(tempoDeCrescer(regras, cultura, rega), quantas * dedoPor);
        const porMinuto = (60 * quantas * (regras.precoDeVenda(cultura) - regras.precoDaSemente(cultura))) / volta;
        if (porMinuto > melhor.porMinuto) melhor = { cultura, rega, porMinuto };
      }
    }
    return melhor;
  }

  function escolherCultura(): IdCultura {
    if (opcoes.soCultura) return opcoes.soCultura;
    const { moedas, sementes } = jogo.estado;
    const comSemente = CULTURAS.find((c) => (sementes[c] ?? 0) > 0);
    if (comSemente) return comSemente;
    if (perfil.escolhe === 'calcula') return melhorCultura(jogo.estado, moedas).cultura;
    // Não arrisca mais que metade do que tem numa planta cara.
    const canteiro = Math.min(total('plantar'), perfil.porVez);
    // Quem está jogando não enche a terra com planta de meia hora.
    const curtas = liberadas(jogo.estado).filter((c) => tempoDeCrescer(regras, c, false) <= 300);
    return curtas.reverse().find((c) => regras.precoDaSemente(c) * canteiro <= moedas / 2) ?? 'alface';
  }

  /** Compra uma coisa, se quiser e puder. Guarda sempre um pouco para a semente. */
  /** Moedas por minuto que a fazenda `e` rende: horta, galinhas e o que os pedidos pagam a mais. Estimativa. */
  function renda(e: Estado, maisTerra = 0): number {
    const horta = melhorCultura(e, Infinity, maisTerra).porMinuto;
    // Cada refeição custa o milho e o toque do dedo, que na horta renderia.
    const { ovos, segundos: s } = regras.rendeRacao('milho');
    const porRefeicao = ovos * regras.precoDeVenda('ovo') - regras.precoDeVenda('milho') - (perfil.mirar * horta) / 60;
    const galinhas = e.galinheiro.galinhas.length * Math.max(0, (60 * porRefeicao) / s);
    const paiol = regras.situacaoDoPaiol(e);
    if (!paiol) return horta + galinhas;
    const culturas = liberadas(e);
    const media = culturas.reduce((soma, c) => soma + regras.precoDeVenda(c), 0) / culturas.length;
    const pedidos = Math.min(0.6 * horta, PEDIDOS_POR_MINUTO * UNIDADES_NO_PEDIDO * (1 + CRESCE_COM_O_PAIOL * e.negocio!.nivelDoPaiol) * media * 0.6);
    return horta + galinhas + pedidos;
  }

  /** Tudo em que dá para gastar agora, e em quantos minutos cada coisa se paga. */
  function ondeGastar(): Opcao[] {
    const e = jogo.estado;
    const hoje = renda(e);
    const lista: Opcao[] = [];
    const juntar = (custo: number | null | undefined, a: number, acao: () => Acao) => {
      if (custo) lista.push({ custo, paga: a > 1e-9 ? custo / a : Infinity, acao });
    };
    const lote = proximoLote();
    if (lote) {
      juntar(regras.precoDoLote(e, lote), renda(e, LADO_DO_LOTE * LADO_DO_LOTE) - hoje, () => ({ tipo: 'comprarLote', em: agora, lote }));
    }
    for (const melhoria of MELHORIAS) {
      // Olha até três níveis: um sozinho pode não render e abrir caminho para o seguinte.
      let com: Estado = e;
      let custo = 0;
      let melhor = Infinity;
      for (let niveis = 0; niveis < 3; niveis++) {
        const preco = regras.precoDaMelhoria(com, melhoria);
        if (preco === null) break;
        custo += preco;
        com = { ...com, melhorias: { ...com.melhorias, [melhoria]: com.melhorias[melhoria] + 1 } };
        const ganho = renda(com) - hoje;
        if (ganho > 1e-9) melhor = Math.min(melhor, custo / ganho);
      }
      const preco = regras.precoDaMelhoria(e, melhoria);
      if (preco !== null) lista.push({ custo: preco, paga: melhor, acao: () => ({ tipo: 'comprarMelhoria', em: agora, melhoria }) });
    }
    const galinha = opcoes.comGalinhas ? regras.precoDaGalinha(e) : null;
    if (galinha !== null) {
      const com = { ...e, galinheiro: { ...e.galinheiro, galinhas: [...e.galinheiro.galinhas, { comeu: null }] } };
      juntar(galinha, renda(com) - hoje, () => ({ tipo: 'comprarGalinha', em: agora }));
    }
    const doAjudante = opcoes.comGente ? regras.situacaoDaGente(e)?.precoDoAjudante : null;
    // Um ajudante dá conta de uns 36 quadrados por minuto.
    if (doAjudante) juntar(doAjudante, 36 * lucroPorQuadrado(e), () => ({ tipo: 'contratar', em: agora }));
    const { negocio } = e;
    if (!negocio) return lista;
    const paiol = regras.situacaoDoPaiol(e)!;
    juntar(paiol.precoDaMelhoria, renda({ ...e, negocio: { ...negocio, nivelDoPaiol: negocio.nivelDoPaiol + 1 } }) - hoje, () => ({
      tipo: 'melhorarPaiol',
      em: agora,
    }));
    const oferta = regras.ofertaDeLicenca(e)!;
    for (const cultura of oferta.culturas) {
      const com = { ...e, negocio: { ...negocio, licencas: [...negocio.licencas, cultura] } };
      juntar(oferta.preco, renda(com) - hoje, () => ({ tipo: 'comprarLicenca', em: agora, cultura }));
    }
    return lista;
  }

  /** Há duas boas opções se a segunda que o dinheiro compra se paga em até o dobro do tempo da primeira. */
  function compararEscolhas(lista = ondeGastar()): void {
    if (!jogo.estado.negocio) return;
    const vezes = (opcoes: readonly Opcao[]) => {
      const [a, b] = opcoes.map((o) => o.paga).sort((x, y) => x - y);
      return b !== undefined && Number.isFinite(a!) ? b / a! : Infinity;
    };
    escolhas.push(vezes(lista.filter((o) => o.custo <= livre())));
    escolhasNaLoja.push(vezes(lista));
  }

  function gastarNa(lista: readonly Opcao[], opcao: Opcao): true {
    compararEscolhas(lista as Opcao[]);
    gastar(perfil.decidir + perfil.comprar);
    executar(opcao.acao());
    return true;
  }

  function comprar(): boolean {
    if (opcoes.semCompras) return false;
    const { estado } = jogo;
    // O sobrado e o casarão (e o caminhão) quem joga quer assim que o dinheiro dá, mesmo sem fazer conta.
    const casaNova = regras.proximaCasa(estado);
    if (casaNova && (casaNova.nivel === NIVEL_DO_SOBRADO || casaNova.nivel === NIVEL_DO_CAMINHAO) && casaNova.preco <= livre()) {
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'melhorarCasa', em: agora });
      return true;
    }
    if (estado.negocio && perfil.seEmMinutos !== null) {
      const lista = ondeGastar();
      const licenca = lista.find((o) => o.custo <= livre() && o.acao().tipo === 'comprarLicenca');
      if (licenca) return gastarNa(lista, licenca);
      const serve = lista.filter((o) => o.custo <= livre() && o.paga < Infinity);
      const melhor = serve.sort((x, y) => x.paga - y.paga)[0];
      return melhor ? gastarNa(lista, melhor) : false;
    }
    if (estado.negocio) {
      const lista = ondeGastar();
      const doDistraido = lista.find((o) => o.custo <= livre() && o.acao().tipo === 'comprarLicenca')
        ?? (regras.situacaoDoPaiol(estado)!.quaseCheio
          ? lista.find((o) => o.custo <= livre() / 2 && o.acao().tipo === 'melhorarPaiol')
          : undefined);
      if (doDistraido) return gastarNa(lista, doDistraido);
    }
    const objetivo = proximoObjetivo();
    const doLote = objetivo?.preco ?? Infinity;
    const melhoria = melhoriaDesejada(doLote);
    const daMelhoria = melhoria ? regras.precoDaMelhoria(estado, melhoria)! : Infinity;
    // Guarda no máximo o que custa plantar a terra vazia com a semente mais cara.
    const paraSemente = total('plantar') * Math.max(...liberadas(estado).map((c) => regras.precoDaSemente(c)));
    const sobra = livre() - Math.min(perfil.guarda * doLote, Math.max(10, paraSemente));

    const daGalinha = galinhaDesejada();
    if (daGalinha !== null && daGalinha <= perfil.gostaDeMelhoria * doLote && daGalinha <= sobra) {
      compararEscolhas();
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'comprarGalinha', em: agora });
      return true;
    }
    if (melhoria && daMelhoria <= perfil.gostaDeMelhoria * doLote && daMelhoria <= sobra) {
      compararEscolhas();
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'comprarMelhoria', em: agora, melhoria });
      return true;
    }
    if (objetivo && doLote <= sobra) {
      compararEscolhas();
      gastar(perfil.decidir + perfil.comprar);
      executar(objetivo.comprar());
      return true;
    }
    return false;
  }

  /** O mais barato entre um quarto, a próxima casa e um lote: é o que a tela sugere. */
  function proximoObjetivo(): { preco: number; comprar: () => Acao } | null {
    const { estado } = jogo;
    const lista: { preco: number; comprar: () => Acao }[] = [];
    const quarto = QUARTOS.find((q: IdQuarto) => regras.precoDoQuarto(estado, q) !== null);
    if (quarto !== undefined) {
      lista.push({ preco: regras.precoDoQuarto(estado, quarto)!, comprar: () => ({ tipo: 'comprarQuarto', em: agora, quarto }) });
    }
    const casa = regras.proximaCasa(estado);
    if (casa) lista.push({ preco: casa.preco, comprar: () => ({ tipo: 'melhorarCasa', em: agora }) });
    const lote = proximoLote();
    const doLote = lote && regras.precoDoLote(estado, lote);
    if (lote && doLote !== null) lista.push({ preco: doLote, comprar: () => ({ tipo: 'comprarLote', em: agora, lote }) });
    const ajudante = opcoes.comGente ? regras.situacaoDaGente(estado)?.precoDoAjudante : null;
    if (ajudante) lista.push({ preco: ajudante, comprar: () => ({ tipo: 'contratar', em: agora }) });
    return lista.sort((a, b) => a.preco - b.preco)[0] ?? null;
  }

  const lucroPorQuadrado = (e: Estado) =>
    Math.max(...regras.culturasLiberadas(e).map((c) => regras.precoDeVenda(c) - regras.precoDaSemente(c)));

  /** Dá função a quem chegou: colher, plantar e vender primeiro, que é o lote rodando sozinho. */
  function darServico(): boolean {
    const lista = jogo.estado.gente?.ajudantes ?? [];
    const novo = lista.findIndex((a) => a.funcao === null);
    if (novo < 0) return false;
    const funcao = (['colher', 'plantar', 'vender', 'galinhas', 'limpar'] as const)[novo % 5]!;
    gastar(perfil.decidir + perfil.comprar);
    executar({ tipo: 'darFuncao', em: agora, ajudante: novo, funcao, ...(funcao === 'plantar' && { cultura: escolherCultura() }) });
    return true;
  }

  /** O preço da próxima galinha, se quer mais uma. Quem faz conta quer que ela se pague depressa. */
  function galinhaDesejada(): number | null {
    const preco = opcoes.comGalinhas ? regras.precoDaGalinha(jogo.estado) : null;
    // Quem não faz conta não enche o galinheiro: dar comida a quarenta cansa.
    const muitas = jogo.estado.galinheiro.galinhas.length >= regras.casaLibera(jogo.estado.casa).galinhas + 4;
    if (perfil.seEmMinutos === null) return muitas ? null : preco;
    if (preco === null) return preco;
    const porMinuto = Math.max(...RACOES.filter((r) => liberadas(jogo.estado).includes(r)).map(lucroPorMinutoDaRacao));
    return preco / porMinuto <= perfil.seEmMinutos ? preco : null;
  }

  function lucroPorMinutoDaRacao(racao: IdRacao): number {
    const { ovos, segundos: s } = regras.rendeRacao(racao);
    return (60 * (ovos * regras.precoDeVenda('ovo') - regras.precoDeVenda(racao))) / s;
  }

  /** Galinhas que aceitam comida agora. */
  function famintas(): number[] {
    if (!opcoes.comGalinhas) return [];
    return jogo.estado.galinheiro.galinhas.flatMap((g, i) => (regras.situacaoDaGalinha(g, tempo()) === 'chocando' ? [] : [i]));
  }

  const comida = (racao: IdRacao) => jogo.estado.cesto[racao] ?? 0;
  const noNinho = () => (opcoes.comGalinhas ? regras.ovosNoNinho(jogo.estado, tempo()) : 0);
  const cabeNoCesto = () =>
    regras.tamanhoDoCesto(jogo.estado) - Object.values(jogo.estado.cesto).reduce((a, b) => a + b, 0);

  /** Vai ao galinheiro quando metade delas pede algo, ou por qualquer coisa se não há mais o que fazer. */
  function cuidarDasGalinhas(porQualquerCoisa = false): boolean {
    if (!opcoes.comGalinhas) return false;
    const { galinheiro } = jogo.estado;
    if (!galinheiro.arrumado) {
      if ((primeira.caminhoneteSaiu) === undefined) return false;
      gastar(perfil.decidir);
      irPara(LOTE_DA_SEDE);
      dedo = GALINHEIRO;
      gastar(perfil.mirar + perfil.comprar);
      executar({ tipo: 'arrumarGalinheiro', em: agora });
      return true;
    }
    const metade = porQualquerCoisa ? 1 : Math.ceil(galinheiro.galinhas.length / 2);
    const temComida = RACOES.some((r) => comida(r) > 0);
    const daParaRecolher = noNinho() > 0 && cabeNoCesto() > 0;
    // Recolhe quando vai levar comida, numa viagem só. O primeiro ovo da vida ninguém deixa esperando.
    const levar = temComida && famintas().length >= metade;
    const buscar = daParaRecolher && (porQualquerCoisa || primeira.recolheuOvos === undefined);
    if (!levar && !buscar) return false;

    gastar(perfil.decidir);
    irPara(LOTE_DA_SEDE);
    dedo = GALINHEIRO;
    if (temComida && famintas().length > 0) {
      if (mao !== 'racao') gastar(perfil.trocarFerramenta);
      mao = 'racao';
      for (const galinha of famintas()) {
        const racao = [...RACOES]
          .sort((a, b) => lucroPorMinutoDaRacao(b) - lucroPorMinutoDaRacao(a))
          .find((r) => comida(r) > 0);
        if (!racao) break;
        gastar(perfil.mirar);
        executar({ tipo: 'alimentar', em: agora, galinha, racao });
      }
    }
    if (noNinho() > 0 && cabeNoCesto() > 0) {
      gastar(perfil.mirar);
      executar({ tipo: 'recolherOvos', em: agora });
    }
    return true;
  }

  /** Quantas alfaces plantar para nenhuma galinha ficar sem comida na próxima volta. */
  /** Quadrado vazio para uma caixa de abelha, perto do meio do lote da sede. */
  function cantoDaCaixa(): EnderecoQuadrado | null {
    const meio = [{ x: 3, y: 3 }, { x: 8, y: 3 }, { x: 3, y: 8 }, { x: 8, y: 8 }];
    for (let raio = 0; raio < 6; raio++) {
      for (const c of meio) {
        for (let dx = -raio; dx <= raio; dx++) {
          for (let dy = -raio; dy <= raio; dy++) {
            const q = { x: c.x + dx, y: c.y + dy };
            if (!regras.eDoJogador(jogo.estado, q) || foraDaHorta().has(`${q.x},${q.y}`)) continue;
            const quadrado = jogo.estado.lotes[chaveDoLote(loteDoQuadrado(q))]!.quadrados[indiceNoLote(q)]!;
            if (quadrado.chao !== 'mato' && !quadrado.planta && !quadrado.tralha) return q;
          }
        }
      }
    }
    return null;
  }

  /** O quarto com menos planta: é nele que vai o lugar do bicho. */
  function quartoParaOLugar(): ChaveQuarto {
    let melhor: ChaveQuarto = '0,0:3';
    let menos = Infinity;
    for (const lote of meus()) {
      for (const q of QUARTOS) {
        const chave: ChaveQuarto = `${lote.x},${lote.y}:${q}`;
        const casas = Array.from({ length: 36 }, (_, i) => quadradoDoQuarto(chave, i));
        if (!casas.every((c) => regras.eDoJogador(jogo.estado, c) && !foraDaHorta().has(`${c.x},${c.y}`))) continue;
        const plantas = casas.filter((c) => lote.quadrados[indiceNoLote(c)]!.planta).length;
        // De preferência longe da sede, para a caixa de abelha ficar no meio da horta.
        const peso = plantas + (lote.x === 0 && lote.y === 0 ? 0.5 : 0);
        if (peso < menos) [melhor, menos] = [chave, peso];
      }
    }
    return melhor;
  }

  function cuidarDosBichos(): boolean {
    const e = jogo.estado;
    if (!e.negocio) return false;
    const comprar = (acao: Acao) => {
      gastar(perfil.decidir + perfil.comprar);
      return executar(acao).every((x) => x.tipo !== 'recusou');
    };
    const oferta = regras.ofertaDeLicenca(e)!;
    if (oferta.bicho && e.moedas >= oferta.precoDoBicho!) return comprar({ tipo: 'comprarLicencaDeBicho', em: agora, bicho: oferta.bicho });
    const b = e.bichos;
    if (!b) return false;
    const situacao = regras.situacaoDosBichos(e, tempo())!;
    const caixa = situacao.precoDaColmeia;
    if (caixa !== null && b.colmeias.length < 4 && e.moedas >= caixa * (b.colmeias.length ? 3 : 1)) {
      const quadrado = cantoDaCaixa();
      if (quadrado) return comprar({ tipo: 'porColmeia', em: agora, quadrado });
    }
    for (const [lugar, qual] of [['curral', 'vaca'], ['chiqueiro', 'porco']] as const) {
      if (b.lugares[lugar]) {
        if (b.reserva[qual] === null) {
          gastar(perfil.mirar + perfil.decidir);
          executar({ tipo: 'reservarRacao', em: agora, bicho: qual, reserva: 0 });
          return true;
        }
        const preco = situacao.precoDoBicho[qual];
        if (preco !== null && preco <= e.moedas / 4) return comprar({ tipo: 'comprarBicho', em: agora, bicho: qual });
        continue;
      }
      const preco = situacao.precoDoLugar[lugar];
      if (preco === null || e.moedas < preco) continue;
      // Para de plantar ali e põe o lugar quando o quarto esvaziar.
      esvaziando ??= quartoParaOLugar();
      const lote = e.lotes[esvaziando.split(':')[0] as `${number},${number}`]!;
      if (Array.from({ length: 36 }, (_, i) => quadradoDoQuarto(esvaziando!, i)).some((c) => lote.quadrados[indiceNoLote(c)]!.planta)) continue;
      const quarto = esvaziando;
      esvaziando = null;
      return comprar({ tipo: 'porLugar', em: agora, lugar, quarto });
    }
    // O que está no quarto que vai virar curral se colhe como sempre.
    if (esvaziando && cabeNoCesto() > 0) {
      const alvos = Array.from({ length: 36 }, (_, i) => quadradoDoQuarto(esvaziando!, i));
      const lote = e.lotes[esvaziando.split(':')[0] as `${number},${number}`]!;
      if (alvos.some((c) => { const p = lote.quadrados[indiceNoLote(c)]!.planta; return p && regras.prontaEm(p) <= tempo(); })) {
        gastar(perfil.decidir + perfil.mirar + 36 / perfil.quadradosPorSegundo / 2);
        executar({ tipo: 'colher', em: agora, alvos });
        return true;
      }
    }
    const esperando = b.pronto.leite + b.pronto.trufa + b.pronto.mel;
    if (esperando >= 4 && cabeNoCesto() >= 4) {
      gastar(perfil.decidir + perfil.mirar);
      executar({ tipo: 'recolherDosBichos', em: agora });
      return true;
    }
    if (situacao.adubo >= 2 && total('adubar') > 0) {
      passar('adubar', situacao.adubo);
      return true;
    }
    return false;
  }

  function alfacesParaAsGalinhas(): number {
    if (!opcoes.comGalinhas) return 0;
    const naTerra = meus().reduce((soma, l) => soma + verLote(l).alfaces, 0);
    return jogo.estado.galinheiro.galinhas.length - naTerra - comida('alface');
  }

  /** O mais perto do começo, para a fazenda crescer redonda. */
  function proximoLote(): EnderecoLote | null {
    let melhor: EnderecoLote | null = null;
    let menor = Infinity;
    for (const meu of meus()) {
      for (const v of vizinhosDoLote(meu)) {
        const longe = v.x * v.x + v.y * v.y + (v.y < 0 ? 0.5 : 0);
        if (longe >= menor || jogo.estado.lotes[chaveDoLote(v)]?.dono) continue;
        if (v.x === LOTE_DA_SEDE.x && v.y === LOTE_DA_SEDE.y) continue;
        [melhor, menor] = [v, longe];
      }
    }
    return melhor;
  }

  function melhoriaDesejada(doLote: number): IdMelhoria | null {
    const e = jogo.estado;
    const preco = (m: IdMelhoria) => regras.precoDaMelhoria(e, m) ?? Infinity;
    const opcoesDeCompra = MELHORIAS.filter((m) => preco(m) < Infinity);

    if (perfil.seEmMinutos === null) {
      if (melhorias.length >= perfil.melhoriasPorLote * lotes.length) return null;
      // Cesto quando já se irritou de ele encher; senão a mão.
      const quer = cestoEncheu >= 4 ? 'cesto' : 'mao';
      return opcoesDeCompra.find((m) => m === quer) ?? null;
    }

    // A que se paga mais depressa, imaginando a fazenda com ela. Olha até três níveis à frente: um
    // nível sozinho pode não render nada e abrir caminho para o seguinte.
    const hoje = melhorCultura(e, Infinity).porMinuto;
    let melhor: IdMelhoria | null = null;
    let menor = Math.max(perfil.seEmMinutos, Math.min(doLote / hoje, 60));
    for (const m of opcoesDeCompra) {
      let com: Estado = e;
      let custo = 0;
      for (let niveis = 1; niveis <= 3; niveis++) {
        custo += regras.precoDaMelhoria(com, m) ?? Infinity;
        com = { ...com, melhorias: { ...com.melhorias, [m]: com.melhorias[m] + 1 } };
        const minutos = custo / Math.max(1e-9, melhorCultura(com, Infinity).porMinuto - hoje);
        if (minutos < menor) [melhor, menor] = [m, minutos];
      }
    }
    return melhor;
  }

  /** A primeira estrada (uma coluna do lote da casa) e o primeiro trator. */
  function cuidarDoCampo(): boolean {
    const { campo, gente } = jogo.estado;
    if (!campo) return false;
    if (!campo.estradas.length) {
      const alvos = Array.from({ length: 12 }, (_, y) => ({ x: 6, y }));
      const previa = regras.previaDaEstrada(jogo.estado, alvos);
      if (lotesDoJogador(jogo.estado).length < LOTES_PARA_A_ESTRADA || !previa.quadrados.length || previa.custo > livre()) return false;
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'abrirEstrada', em: agora, alvos });
      if (!jogo.estado.campo!.estradas.length) return false;
      doCampo.estrada = segundos();
      return true;
    }
    const s = regras.situacaoDoCampo(jogo.estado)!;
    if (campo.tratores.length || !s.temEstrada || s.precoDoTrator > livre() || !gente) return false;
    gastar(perfil.decidir + perfil.comprar);
    executar({ tipo: 'comprarTrator', em: agora });
    doCampo.trator = segundos();
    return true;
  }

  function cuidarDasFabricas(): boolean {
    const e = jogo.estado;
    const s = regras.situacaoDaIndustria(e);
    if (!s || !e.campo?.tratores.length) return false;
    const pede = (acao: Acao) => {
      gastar(perfil.decidir + perfil.comprar);
      return executar(acao).every((x) => x.tipo !== 'recusou');
    };
    const nova = s.fabricas.find((f) => f.fabrica.reserva === null);
    if (nova) return pede({ tipo: 'reservarFabrica', em: agora, fabrica: nova.fabrica.tipo, reserva: 0 });
    // Só o que fecha uma cadeia de três: moinho e forno, ou engenho e cozinha.
    const oferta = s.ofertas.find((o) => !o.falta && o.preco <= livre());
    if (oferta) {
      const canto = meus().filter((l) => l.x !== 0 || l.y !== 0).flatMap((l) => [0, 3, 6, 9].flatMap((y) => [0, 3, 6, 9].map((x) => ({ x: l.x * 12 + x, y: l.y * 12 + y })))).find((c) => regras.podeFabrica(e, oferta.tipo, c));
      if (canto && pede({ tipo: 'porFabrica', em: agora, fabrica: oferta.tipo, canto })) {
        dasFabricas.primeira ??= segundos();
        if (regras.cadeias(jogo.estado).some((c) => c.passos.length > 2 && c.passos.slice(1).every((p) => p.motivo !== 'semFabrica'))) dasFabricas.cadeia ??= segundos();
        return true;
      }
    }
    for (const f of s.fabricas) {
      if (f.motivo !== 'semFila') continue;
      const receita = regras.receitasDe(f.fabrica.tipo).find((r) => regras.fichaDaReceita(e, r).daPara > 0);
      if (receita) return pede({ tipo: 'fazerNaFabrica', em: agora, receita, vezes: f.porVez });
    }
    return false;
  }

  /** O primeiro poço, assim que o dinheiro dá. */
  function cuidarDasObras(): boolean {
    if (dasObras.poco !== undefined) return false;
    const e = jogo.estado;
    const oferta = regras.situacaoDaNatureza(e, tempo())?.ofertas.find((o) => o.tipo === 'poco');
    if (!oferta || oferta.preco > livre()) return false;
    const canto = meus()
      .flatMap((l) => Array.from({ length: LADO_DO_LOTE ** 2 }, (_, i) => quadradoDoIndice(l, i)))
      .find((c) => regras.previaDaObra(e, 'poco', c).pode);
    if (!canto) return false;
    gastar(perfil.decidir + perfil.comprar);
    executar({ tipo: 'porObra', em: agora, obra: 'poco', canto });
    dasObras.poco = segundos();
    return true;
  }

  /** Uma decisão. Devolve `false` se não havia nada para fazer. */
  function trabalhar(): boolean {
    // A tela mostra a moeda assim que a caminhonete volta: o robô tem de saber dela antes de decidir.
    const volta = regras.viagemVoltaEm(jogo.estado);
    if (volta !== null && volta <= tempo()) executar({ tipo: 'passarTempo', em: agora });
    const { estado } = jogo;
    const naPorteira = estado.viagem === null;
    const noCesto = Object.values(estado.cesto).reduce((a, b) => a + b, 0);
    const cheio = noCesto >= regras.tamanhoDoCesto(estado);
    const paraPedidos = reservado(regras, estado);
    const aVender = estado.negocio ? sobraParaVender(estado, paraPedidos) : estado.cesto;
    const vendavel = Object.values(aVender).reduce((a, b) => a + b, 0);
    const paiol = regras.situacaoDoPaiol(estado);
    const guardar = () => {
      gastar(perfil.decidir + perfil.mirar);
      executar({ tipo: 'guardar', em: agora });
      return true;
    };
    const cabeNoPaiol = paiol !== null && paiol.usado < paiol.cabe && noCesto > 0;
    const prontas = total('colher');
    const vazios = total('plantar');
    const cultura = escolherCultura();
    const temSemente = estado.moedas >= regras.precoDaSemente(cultura) || (estado.sementes[cultura] ?? 0) > 0;
    const vender = () => {
      gastar(perfil.decidir + perfil.vender);
      executar({ tipo: 'vender', em: agora, ...(estado.negocio && { itens: aVender }) });
      return true;
    };
    const fazer = (tarefa: Tarefa, vezes = Infinity) => {
      gastar(perfil.decidir);
      const pedido = tarefa === 'plantar' && estado.negocio ? faltaPlantar(estado, paraPedidos) : null;
      if (pedido && estado.moedas >= regras.precoDaSemente(pedido.cultura)) passar('plantar', pedido.quantas, pedido.cultura);
      const racao = tarefa === 'plantar' && cultura !== 'alface' ? alfacesParaAsGalinhas() : 0;
      if (racao > 0) passar('plantar', racao, 'alface');
      passar(tarefa, vezes * perfil.porVez * regras.alcance(estado, FERRAMENTA_DA[tarefa]), cultura);
      if (tarefa === 'plantar') vezDeArrumar = true;
      if (tarefa === 'limpar' || tarefa === 'preparar') vezDeArrumar = false;
      return true;
    };
    const arrumar = () => {
      const limpos = total('preparar');
      const sujos = total('limpar');
      if (limpos === 0 && sujos === 0) return false;
      return fazer(sujos === 0 || limpos >= perfil.porVez ? 'preparar' : 'limpar', 1);
    };

    if (estado.negocio && naPorteira) {
      const quadro = regras.pedidos(estado, tempo());
      const pronto = quadro.findIndex((p) => p.jaChegou && Object.keys(p.falta).length === 0);
      if (pronto >= 0) {
        gastar(perfil.decidir + perfil.vender);
        executar({ tipo: 'entregarPedido', em: agora, vaga: pronto });
        return true;
      }
    }
    if (estado.negocio) {
      // Pedido que só sai com planta demorada é trocado.
      const chato = regras.pedidos(estado, tempo()).findIndex(
        (p) => p.jaChegou && (Object.keys(p.falta) as IdProduto[]).some((f) => (TODAS_AS_CULTURAS as readonly string[]).includes(f) && tempoDeCrescer(regras, f as IdCultura, false) > 600),
      );
      if (chato >= 0) {
        gastar(perfil.decidir + perfil.comprar);
        executar({ tipo: 'trocarPedido', em: agora, vaga: chato });
        return true;
      }
    }
    if (opcoes.comGente && darServico()) return true;
    if (opcoes.comBichos && cuidarDosBichos()) return true;
    if (opcoes.comCampo && cuidarDoCampo()) return true;
    if (opcoes.comObras && cuidarDasObras()) return true;
    if (opcoes.comFabricas && cuidarDasFabricas()) return true;
    if (cuidarDasGalinhas()) return true;
    // O que sobrou no paiol só se vende voltando ao cesto.
    if (estado.negocio && naPorteira && !cheio) {
      const preso = (Object.keys(estado.negocio.paiol) as IdProduto[]).find((p) => noEstoque(estado, p) - (paraPedidos[p] ?? 0) > (estado.cesto[p] ?? 0));
      if (preso) {
        gastar(perfil.decidir + perfil.mirar);
        executar({ tipo: 'pegar', produto: preso, em: agora });
        return true;
      }
    }
    if (cheio && naPorteira && vendavel > 0) return vender();
    if (cheio && cabeNoPaiol) return guardar();
    if (comprar()) return true;
    if (vezDeArrumar && arrumar()) return true;
    if (prontas >= 5 && !cheio) return fazer('colher');
    if (vendavel > 0 && !temSemente && naPorteira) return vender();
    if (vazios >= 5 && temSemente) return fazer('plantar', 3);
    if (total('regar') >= 5 && melhorCultura(estado, Infinity).rega) return fazer('regar', 3);
    if (prontas > 0 && !cheio) return fazer('colher');
    if (vendavel >= 5 && naPorteira) return vender();
    if (arrumar()) return true;
    if (vazios > 0 && temSemente) return fazer('plantar');
    if (cuidarDasGalinhas(true)) return true;
    if (vendavel > 0 && naPorteira) return vender();
    return false;
  }

  /** Nada para fazer: espera a primeira planta ficar pronta, o primeiro ovo ou a caminhonete. */
  function esperar(): void {
    const volta = regras.viagemVoltaEm(jogo.estado);
    // De cesto cheio, planta pronta não adianta: só a caminhonete resolve.
    const cheio = cabeNoCesto() <= 0;
    const prontas = cheio && volta !== null ? [] : meus().flatMap((l) => verLote(l).prontas.slice(0, 1));
    if (volta !== null) prontas.push(volta);
    for (const vaga of jogo.estado.negocio?.quadro ?? []) if (vaga.chegaEm > tempo()) prontas.push(vaga.chegaEm);
    if (opcoes.comGalinhas) {
      for (const g of jogo.estado.galinheiro.galinhas) prontas.push(regras.botaEm(g) ?? Infinity);
    }
    const falta = Math.max(0, Math.min(...prontas) - tempo());
    if (!Number.isFinite(falta)) throw new Error(`O robô ficou preso aos ${segundos().toFixed(0)} s`);
    const de = segundos();
    gastar(falta / 1000);
    const ultima = esperas.at(-1);
    const dura = falta / 1000;
    if (ultima && de - (ultima.de + ultima.dura) < 0.01) ultima.dura += dura;
    else esperas.push({ de, dura });
  }

  /** Moedas, na mão e na estrada, mais o cesto pelo preço de venda, mais o que está na terra pelo preço da semente. */
  function fortuna(): number {
    const { moedas, cesto } = jogo.estado;
    const plantas = meus().flatMap((l) => l.quadrados.flatMap((q) => (q.planta ? [q.planta.cultura] : [])));
    return (
      moedas +
      (jogo.estado.viagem?.moedas ?? 0) +
      PRODUTOS.reduce((soma, p) => soma + ((cesto[p] ?? 0) + (jogo.estado.negocio?.paiol[p] ?? 0)) * regras.precoDeVenda(p), 0) +
      noNinho() * regras.precoDeVenda('ovo') +
      plantas.reduce((soma, c) => soma + regras.precoDaSemente(c), 0)
    );
  }

  gastar(opcoes.inicio ? 0 : perfil.abrirOJogo);
  while (!acabou()) if (!trabalhar()) esperar();

  return {
    estado: jogo.estado,
    segundos: segundos(),
    primeiraLimpeza: primeira.limpou ?? null,
    primeiraColheita: primeira.colheu ?? null,
    primeiraVenda: primeira.caminhoneteVoltou ?? null,
    primeiraMelhoria: primeira.comprouMelhoria ?? null,
    lotes,
    quartos,
    casas,
    primeiroOvo: primeira.recolheuOvos ?? null,
    galinhas,
    refeicoes,
    lucroDasGalinhas,
    lucroPorMinuto,
    esperas,
    fortuna: fortuna(),
    plantou,
    melhorias,
    vizinha,
    primeiroPedido: primeira.entregouPedido ?? null,
    licencas,
    pedidos,
    escolhas,
    escolhasNaLoja,
    ajudantes,
    bichos: doBicho,
    campo: doCampo,
    fabricas: dasFabricas,
    obras: dasObras,
  };
}

/** Segundos até ficar pronta, regando logo depois de plantar ou não. Pergunta às regras. */
export function tempoDeCrescer(regras: Regras, cultura: IdCultura, rega: boolean): number {
  const zero = tempoDeJogo({ ultimaHora: 0, ajuste: 0 }, 0);
  return regras.prontaEm({ cultura, plantadaEm: zero, regadaEm: rega ? zero : null }) / 1000;
}

const distancia = (a: EnderecoQuadrado, b: EnderecoQuadrado) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Centros por onde o dedo passa para cobrir o lote com um bloco de `lado`, indo e voltando. */
function faixas(lote: EnderecoLote, lado: number): EnderecoQuadrado[] {
  const recuo = Math.floor((lado - 1) / 2);
  const inicios = Array.from({ length: Math.ceil(LADO_DO_LOTE / lado) }, (_, i) => i * lado + recuo);
  return inicios.flatMap((y, i) =>
    (i % 2 ? [...inicios].reverse() : inicios).map((x) => ({
      x: lote.x * LADO_DO_LOTE + Math.min(x, LADO_DO_LOTE - 1),
      y: lote.y * LADO_DO_LOTE + Math.min(y, LADO_DO_LOTE - 1),
    })),
  );
}
