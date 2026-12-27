import {
  CULTURAS,
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  MELHORIAS,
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
  type IdMelhoria,
  type Lote,
  type Regras,
} from '../src/contratos';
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
}

/** Tempos em segundos desde que o jogo abriu; `null` se não aconteceu. */
export interface Partida {
  readonly estado: Estado;
  readonly segundos: number;
  readonly primeiraLimpeza: number | null;
  readonly primeiraColheita: number | null;
  readonly primeiraVenda: number | null;
  readonly primeiraMelhoria: number | null;
  /** `lotes[4]` é quando chegou ao 5º lote. O primeiro é 0. */
  readonly lotes: readonly number[];
  /** Entrou por venda e sucata, menos o que gastou em semente, somado minuto a minuto. */
  readonly lucroPorMinuto: readonly number[];
  readonly esperas: readonly { readonly de: number; readonly dura: number }[];
  /** Moedas, cesto e o que está na terra, no fim. */
  readonly fortuna: number;
  readonly plantou: Readonly<Record<IdCultura, number>>;
  readonly melhorias: readonly { readonly em: number; readonly qual: IdMelhoria }[];
  readonly vizinha: number;
}

interface Plano {
  readonly cultura: IdCultura;
  readonly rega: boolean;
  readonly porMinuto: number;
}

const FERRAMENTA_DA: Readonly<Record<Tarefa, IdFerramenta>> = {
  limpar: 'pano',
  preparar: 'enxada',
  plantar: 'semente',
  regar: 'regador',
  colher: 'cesto',
};
const ERRO = 1;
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
  const lucroPorMinuto: number[] = [];
  const esperas: { de: number; dura: number }[] = [];
  const melhorias: { em: number; qual: IdMelhoria }[] = [];
  const plantou: Record<IdCultura, number> = { alface: 0, cenoura: 0, milho: 0 };
  let vizinha = 0;

  const segundos = () => (agora - inicio) / 1000;
  const tempo = () => tempoDeJogo(jogo.estado.relogio, agora);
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
      else if (e.tipo === 'comprouMelhoria') {
        melhorias.push({ em: segundos(), qual: e.melhoria });
        if (e.melhoria === 'cesto') cestoEncheu = 0;
      } else if (e.tipo === 'recusou' && e.motivo === 'cestoCheio') cestoEncheu++;
      else if (e.tipo === 'vizinhaAjudou') vizinha++;
      else if (e.tipo === 'vendeu' || e.tipo === 'limpou') lucrar(e.moedas);
      else if (e.tipo === 'plantou') {
        lucrar(-e.custo);
        plantou[e.cultura]++;
      }
    }
    return eventos;
  }

  /** Um trabalho: escolhe o lote com mais serviço, passa o dedo em faixas e para no limite. */
  function passar(tarefa: Tarefa, quantos: number, cultura: IdCultura = 'alface'): void {
    const lado = regras.alcance(jogo.estado, FERRAMENTA_DA[tarefa]);
    const lote = loteComMais(tarefa);
    if (!lote) return;

    const naMao = tarefa === 'plantar' ? cultura : tarefa;
    if (mao !== naMao) gastar(perfil.trocarFerramenta);
    mao = naMao;
    const longe = Math.max(Math.abs(loteDoQuadrado(dedo).x - lote.x), Math.abs(loteDoQuadrado(dedo).y - lote.y));
    if (longe > 0) gastar(perfil.moverMapa * Math.min(longe, 3));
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
    if (dele.x !== lote.x || dele.y !== lote.y) return false;
    const quadrado = jogo.estado.lotes[chaveDoLote(lote)]!.quadrados[indiceNoLote(alvo)]!;
    return serve(regras, quadrado, tarefa, tempo());
  }

  function quantosPedem(lote: Lote, tarefa: Tarefa): number {
    const resumo = olhar(lote);
    if (tarefa === 'colher') return ate(resumo.prontas, tempo());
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

  /** Enquanto há terra para abrir, o dedo rende mais nela que no regador. */
  const valeRegar = () => perfil.rega && total('limpar') + total('preparar') === 0;

  /** A cultura que mais rende com esta terra, esta mão e este dinheiro, e se vale a pena regar. */
  function melhorCultura(e: Estado, moedas: number): Plano {
    const terra = Object.values(e.lotes).reduce((soma, l) => soma + (l.dono ? olhar(l).canteiro : 0), 0);
    const vazios = Math.max(1, total('plantar'));
    let melhor: Plano = { cultura: 'alface', rega: false, porMinuto: 0 };
    for (const rega of valeRegar() ? [false, true] : [false]) {
      const dedoPor = dedoPorPlanta(e, rega);
      for (const cultura of CULTURAS) {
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
    return [...CULTURAS].reverse().find((c) => regras.precoDaSemente(c) * canteiro <= moedas / 2) ?? 'alface';
  }

  /** Compra uma coisa, se quiser e puder. Guarda sempre um pouco para a semente. */
  function comprar(): boolean {
    if (opcoes.semCompras) return false;
    const { estado } = jogo;
    const lote = proximoLote();
    const doLote = lote ? regras.precoDoLote(estado, lote)! : Infinity;
    const melhoria = melhoriaDesejada(doLote);
    const daMelhoria = melhoria ? regras.precoDaMelhoria(estado, melhoria)! : Infinity;
    // Guarda no máximo o que custa plantar a terra vazia com a semente mais cara.
    const paraSemente = total('plantar') * Math.max(...CULTURAS.map((c) => regras.precoDaSemente(c)));
    const sobra = estado.moedas - Math.min(perfil.guarda * doLote, Math.max(10, paraSemente));

    if (melhoria && daMelhoria <= perfil.gostaDeMelhoria * doLote && daMelhoria <= sobra) {
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'comprarMelhoria', em: agora, melhoria });
      return true;
    }
    if (lote && doLote <= sobra) {
      gastar(perfil.decidir + perfil.comprar);
      executar({ tipo: 'comprarLote', em: agora, lote });
      return true;
    }
    return false;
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

  /** Uma decisão. Devolve `false` se não havia nada para fazer. */
  function trabalhar(): boolean {
    const { estado } = jogo;
    const noCesto = Object.values(estado.cesto).reduce((a, b) => a + b, 0);
    const cheio = noCesto >= regras.tamanhoDoCesto(estado);
    const prontas = total('colher');
    const vazios = total('plantar');
    const cultura = escolherCultura();
    const temSemente = estado.moedas >= regras.precoDaSemente(cultura) || (estado.sementes[cultura] ?? 0) > 0;
    const vender = () => {
      gastar(perfil.decidir + perfil.vender);
      executar({ tipo: 'vender', em: agora });
      return true;
    };
    const fazer = (tarefa: Tarefa, vezes = Infinity) => {
      gastar(perfil.decidir);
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

    if (cheio) return vender();
    if (comprar()) return true;
    if (vezDeArrumar && arrumar()) return true;
    if (prontas >= 5) return fazer('colher');
    if (noCesto > 0 && !temSemente) return vender();
    if (vazios >= 5 && temSemente) return fazer('plantar', 3);
    if (total('regar') >= 5 && melhorCultura(estado, Infinity).rega) return fazer('regar', 3);
    if (prontas > 0) return fazer('colher');
    if (noCesto >= 5) return vender();
    if (arrumar()) return true;
    if (vazios > 0 && temSemente) return fazer('plantar');
    if (noCesto > 0) return vender();
    return false;
  }

  /** Nada para fazer: espera a primeira planta ficar pronta. */
  function esperar(): void {
    const prontas = meus().flatMap((l) => olhar(l).prontas.slice(0, 1));
    const falta = Math.max(0, Math.min(...prontas) - tempo());
    if (!Number.isFinite(falta)) throw new Error(`O robô ficou preso aos ${segundos().toFixed(0)} s`);
    const de = segundos();
    gastar(falta / 1000);
    const ultima = esperas.at(-1);
    const dura = falta / 1000;
    if (ultima && de - (ultima.de + ultima.dura) < 0.01) ultima.dura += dura;
    else esperas.push({ de, dura });
  }

  /** Moedas, mais o cesto pelo preço de venda, mais o que está na terra pelo preço da semente. */
  function fortuna(): number {
    const { moedas, cesto } = jogo.estado;
    const plantas = meus().flatMap((l) => l.quadrados.flatMap((q) => (q.planta ? [q.planta.cultura] : [])));
    return (
      moedas +
      CULTURAS.reduce((soma, c) => soma + (cesto[c] ?? 0) * regras.precoDeVenda(c), 0) +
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
    primeiraVenda: primeira.vendeu ?? null,
    primeiraMelhoria: primeira.comprouMelhoria ?? null,
    lotes,
    lucroPorMinuto,
    esperas,
    fortuna: fortuna(),
    plantou,
    melhorias,
    vizinha,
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
