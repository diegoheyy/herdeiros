import {
  CULTURAS,
  LOTE_DA_SEDE,
  PRODUTOS,
  chaveDoLote,
  comLote,
  eEstrada,
  loteDoQuadrado,
  loteGuardado,
  mesmoLugar,
  quartoDoQuadrado,
  tempoDeJogo,
  type Acao,
  type CriarRegras,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type Galinha,
  type Galinheiro,
  type IdProduto,
  type MotivoDaRecusa,
  type Quadrado,
  type QuartosDoJogador,
  type Regras,
  type TempoDeJogo,
} from '../contratos';
import {
  AJUSTES_DE_ANTES,
  AJUSTES_DO_COMECO_NOVO,
  CASA_LIBERA,
  DADOS_DAS_CULTURAS,
  MOEDAS_NO_COMECO,
  RENDE_RACAO,
  SUCATA,
  VENDA_DO_OVO,
  VIZINHA_DA,
} from '../dados';
import { criarCrescimento } from './crescimento';
import { COM_FOME, botaEm, ovosDa, ovosNoNinho, situacaoDaGalinha } from './galinhas';
import {
  alcance,
  eDoJogador,
  precoDaGalinha,
  precoDaMelhoria,
  precoDoLote,
  precoDoQuarto,
  proximaCasa,
  tamanhoDoCesto,
  temOLote,
  temTodosOsQuartos,
} from './precos';
import { Rascunho } from './rascunho';
import { levarRelogio } from './relogio';
import { comCaminhoneteDeVolta, voltaEm } from './viagem';

/**
 * REGRAS E ECONOMIA. O contrato está em `src/contratos/regras.ts` e os números em `src/dados/`.
 *
 * | Arquivo | O que decide |
 * |---|---|
 * | `index.ts` | o que cada ação faz, e quando a vizinha ajuda |
 * | `crescimento.ts` | fase da planta e efeito da rega |
 * | `galinhas.ts` | quando o ovo sai e quantos há no ninho |
 * | `precos.ts` | preços, o que é do jogador, alcance da mão e tamanho do cesto |
 * | `viagem.ts` | quando a caminhonete volta com a moeda |
 * | `relogio.ts` | jogo fechado e relógio do aparelho mudado |
 */
export const criarRegras: CriarRegras = ({ gerarLote, comecoNovo = false }) => {
  const ajustes = comecoNovo ? AJUSTES_DO_COMECO_NOVO : AJUSTES_DE_ANTES;
  const crescimento = criarCrescimento(ajustes.culturas);
  const duracaoDaViagem = ajustes.segundosDaViagem * 1000;
  const lote: Regras['lote'] = (estado, endereco) =>
    loteGuardado(estado, endereco) ?? gerarLote(estado.semente, endereco);

  function executar(estado: Estado, acao: Acao, eventos: Evento[]): Estado {
    const recusar = (motivo: MotivoDaRecusa): Estado => {
      eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo });
      return estado;
    };

    switch (acao.tipo) {
      case 'passarTempo':
        return estado;

      case 'vender': {
        if (estado.viagem) return recusar('caminhoneteFora');
        if (somar(estado.cesto) === 0) return recusar('cestoVazio');
        const moedas = valorDoCesto(estado);
        if (duracaoDaViagem > 0) {
          eventos.push({ tipo: 'caminhoneteSaiu', itens: estado.cesto, moedas });
          const saiuEm = tempoDeJogo(estado.relogio, acao.em);
          return { ...estado, cesto: {}, viagem: { saiuEm, itens: estado.cesto, moedas } };
        }
        eventos.push({ tipo: 'vendeu', itens: estado.cesto, moedas });
        return { ...estado, moedas: estado.moedas + moedas, cesto: {} };
      }

      case 'comprarLote': {
        const custo = precoDoLote(estado, acao.lote);
        if (custo === null) {
          if (temOLote(estado, acao.lote) || mesmoLugar(acao.lote, LOTE_DA_SEDE)) return recusar('loteJaComprado');
          return recusar(temTodosOsQuartos(estado) ? 'loteNaoVizinho' : 'faltaQuarto');
        }
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouLote', lote: acao.lote, custo });
        return comLote({ ...estado, moedas: estado.moedas - custo }, { ...lote(estado, acao.lote), dono: true });
      }

      case 'comprarMelhoria': {
        const { melhoria } = acao;
        const custo = precoDaMelhoria(ajustes, estado, melhoria);
        if (custo === null) return recusar('melhoriaNoMaximo');
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        const nivel = estado.melhorias[melhoria] + 1;
        eventos.push({ tipo: 'comprouMelhoria', melhoria, nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, melhorias: { ...estado.melhorias, [melhoria]: nivel } };
      }

      case 'comprarQuarto': {
        const { quarto } = acao;
        const custo = precoDoQuarto(estado, quarto);
        if (custo === null) return recusar(estado.quartos[quarto] ? 'quartoJaComprado' : 'quartoNaoVizinho');
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouQuarto', quarto, custo });
        const quartos = estado.quartos.map((tem, q) => tem || q === quarto) as unknown as QuartosDoJogador;
        return { ...estado, moedas: estado.moedas - custo, quartos };
      }

      case 'melhorarCasa': {
        const proxima = proximaCasa(estado);
        if (!proxima) return recusar('casaNoMaximo');
        const { nivel, preco: custo } = proxima;
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'melhorouCasa', nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, casa: nivel };
      }

      case 'arrumarGalinheiro':
        if (estado.galinheiro.arrumado) return recusar('galinheiroJaArrumado');
        eventos.push({ tipo: 'arrumouGalinheiro' });
        return comGalinheiro(estado, { arrumado: true, galinhas: [COM_FOME] });

      case 'comprarGalinha': {
        const custo = precoDaGalinha(estado);
        if (custo === null) return recusar(estado.galinheiro.arrumado ? 'semVagaNaCasa' : 'galinheiroBaguncado');
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        const { galinhas } = estado.galinheiro;
        eventos.push({ tipo: 'comprouGalinha', galinha: galinhas.length, custo });
        return comGalinheiro({ ...estado, moedas: estado.moedas - custo }, { galinhas: [...galinhas, COM_FOME] });
      }

      case 'alimentar': {
        const { galinha: numero, racao } = acao;
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const { arrumado, galinhas, ovosGuardados } = estado.galinheiro;
        if (!arrumado) return recusar('galinheiroBaguncado');
        const galinha = galinhas[numero];
        if (!galinha) return estado;
        if (situacaoDaGalinha(galinha, agora) === 'chocando') return recusar('galinhaCheia');
        const tem = estado.cesto[racao] ?? 0;
        if (tem === 0) return recusar('semComidaNoCesto');
        eventos.push({ tipo: 'alimentou', galinha: numero, racao });
        return comGalinheiro(
          { ...estado, cesto: { ...estado.cesto, [racao]: tem - 1 } },
          {
            galinhas: galinhas.with(numero, { comeu: { racao, quando: agora } }),
            ovosGuardados: ovosGuardados + ovosDa(galinha, agora),
          },
        );
      }

      case 'recolherOvos': {
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const noNinho = ovosNoNinho(estado, agora);
        if (noNinho === 0) return recusar('semOvos');
        const quantidade = Math.min(noNinho, tamanhoDoCesto(estado) - somar(estado.cesto));
        if (quantidade <= 0) return recusar('cestoCheio');
        eventos.push({ tipo: 'recolheuOvos', quantidade });
        const jaBotou = (g: Galinha) => situacaoDaGalinha(g, agora) === 'comOvo';
        return comGalinheiro(
          { ...estado, cesto: { ...estado.cesto, ovo: (estado.cesto.ovo ?? 0) + quantidade } },
          {
            galinhas: estado.galinheiro.galinhas.map((g) => (jaBotou(g) ? COM_FOME : g)),
            ovosGuardados: noNinho - quantidade,
          },
        );
      }

      default:
        return trabalhar(estado, acao, crescimento.faseDaPlanta, eventos);
    }
  }

  return {
    estadoInicial(semente, em) {
      const primeiro = { ...gerarLote(semente, { x: 0, y: 0 }), dono: true };
      return {
        semente,
        relogio: { ultimaHora: em, ajuste: 0 },
        moedas: MOEDAS_NO_COMECO,
        cesto: {},
        sementes: {},
        melhorias: { mao: 0, cesto: 0, regador: 0 },
        quartos: comecoNovo ? [true, false, false, false] : [true, true, true, true],
        casa: comecoNovo ? 1 : 3,
        galinheiro: { arrumado: false, galinhas: [], ovosGuardados: 0 },
        viagem: null,
        lotes: { [chaveDoLote(primeiro)]: primeiro },
      };
    },

    aplicar(estado, acao) {
      const eventos: Evento[] = [];
      const noHorario = { ...estado, relogio: levarRelogio(estado.relogio, acao.em) };
      const comMoeda = comCaminhoneteDeVolta(noHorario, tempoDeJogo(noHorario.relogio, acao.em), duracaoDaViagem, eventos);
      return { estado: comAjudaDaVizinha(executar(comMoeda, acao, eventos), eventos), eventos };
    },

    lote,
    ...crescimento,
    precoDaSemente: (cultura) => DADOS_DAS_CULTURAS[cultura].semente,
    precoDeVenda,
    valorDoCesto,
    viagemVoltaEm: ({ viagem }) => viagem && voltaEm(viagem, duracaoDaViagem),
    precoDoLote,
    precoDaMelhoria: (estado, melhoria) => precoDaMelhoria(ajustes, estado, melhoria),
    alcance: (estado, ferramenta) => alcance(ajustes, estado, ferramenta),
    tamanhoDoCesto,
    eDoJogador,
    precoDoQuarto,
    casaLibera: (nivel) => CASA_LIBERA[nivel],
    proximaCasa,
    precoDaGalinha,
    situacaoDaGalinha,
    botaEm,
    ovosNoNinho,
    rendeRacao: (racao) => RENDE_RACAO[racao],
  };
};

const comGalinheiro = (estado: Estado, mudou: Partial<Galinheiro>): Estado => ({
  ...estado,
  galinheiro: { ...estado.galinheiro, ...mudou },
});

type AcaoNosQuadrados = Extract<Acao, { alvos: unknown }>;

/** Limpar, preparar, plantar, regar e colher: um quadrado de cada vez, pulando os que não servem. */
function trabalhar(
  estado: Estado,
  acao: AcaoNosQuadrados,
  faseDaPlanta: Regras['faseDaPlanta'],
  eventos: Evento[],
): Estado {
  if (acao.tipo === 'plantar' && !CASA_LIBERA[estado.casa].culturas.includes(acao.cultura)) {
    eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: 'culturaNaoLiberada' });
    return estado;
  }
  const agora = tempoDeJogo(estado.relogio, acao.em);
  const rascunho = new Rascunho(estado);
  const cabe = tamanhoDoCesto(estado);
  let recusa: MotivoDaRecusa | null = null;
  let emTerraDoJogador = false;

  for (const alvo of acao.alvos) {
    const quadrado = rascunho.ler(alvo);
    if (!quadrado) continue;
    emTerraDoJogador = true;
    const motivo = noQuadrado(rascunho, quadrado, alvo, acao, faseDaPlanta, agora, cabe, eventos);
    recusa ??= motivo;
  }

  // Mão grande na beirada pega um pedaço do vizinho: só reclama se NADA do que tocou é do jogador.
  // Na sede não há o que comprar, então também não reclama.
  // Na estrada também não: ela não é de ninguém.
  if (!emTerraDoJogador && acao.alvos.some((a) => !eEstrada(a) && !mesmoLugar(loteDoQuadrado(a), LOTE_DA_SEDE))) {
    recusa = acao.alvos.some((a) => quartoDoQuadrado(a) !== null) ? 'quartoDeOutro' : 'loteDeOutro';
  }
  if (recusa) eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: recusa });
  return rascunho.pronto();
}

/** Faz o trabalho num quadrado. Devolve o motivo quando o jogador precisa saber por que não deu. */
function noQuadrado(
  rascunho: Rascunho,
  quadrado: Quadrado,
  alvo: EnderecoQuadrado,
  acao: AcaoNosQuadrados,
  faseDaPlanta: Regras['faseDaPlanta'],
  agora: TempoDeJogo,
  cabeNoCesto: number,
  eventos: Evento[],
): MotivoDaRecusa | null {
  const { chao, tralha, planta } = quadrado;

  switch (acao.tipo) {
    case 'limpar': {
      if (chao !== 'mato' && !tralha) return null;
      const moedas = tralha ? SUCATA[tralha.tipo] : 0;
      rascunho.moedas += moedas;
      rascunho.gravar(alvo, { chao: 'limpo', tralha: null, planta: null });
      eventos.push({ tipo: 'limpou', alvo, tralha: tralha?.tipo ?? null, moedas });
      return null;
    }

    case 'preparar':
      if (chao !== 'limpo' || tralha) return null;
      rascunho.gravar(alvo, { chao: 'preparado', tralha: null, planta: null });
      eventos.push({ tipo: 'preparou', alvo });
      return null;

    case 'plantar': {
      if (chao !== 'preparado' || planta) return null;
      const { cultura } = acao;
      const ganhas = rascunho.sementes[cultura] ?? 0;
      const custo = ganhas > 0 ? 0 : DADOS_DAS_CULTURAS[cultura].semente;
      if (rascunho.moedas < custo) return 'faltaDinheiro';
      rascunho.moedas -= custo;
      if (ganhas > 0) rascunho.sementes[cultura] = ganhas - 1;
      rascunho.gravar(alvo, { chao, tralha: null, planta: { cultura, plantadaEm: agora, regadaEm: null } });
      eventos.push({ tipo: 'plantou', alvo, cultura, custo });
      return null;
    }

    case 'regar':
      if (!planta || planta.regadaEm !== null || faseDaPlanta(planta, agora) === 3) return null;
      rascunho.gravar(alvo, { chao, tralha: null, planta: { ...planta, regadaEm: agora } });
      eventos.push({ tipo: 'regou', alvo });
      return null;

    case 'colher': {
      if (!planta || faseDaPlanta(planta, agora) < 3) return null;
      if (somar(rascunho.cesto) >= cabeNoCesto) return 'cestoCheio';
      const { cultura } = planta;
      rascunho.cesto[cultura] = (rascunho.cesto[cultura] ?? 0) + 1;
      rascunho.gravar(alvo, { chao, tralha: null, planta: null });
      eventos.push({ tipo: 'colheu', alvo, cultura, quantidade: 1 });
      return null;
    }
  }
}

/** Ninguém fica preso: sem semente, cesto e planta, e sem moeda nem ovo na mão ou a caminho, a vizinha dá alface. */
function comAjudaDaVizinha(estado: Estado, eventos: Evento[]): Estado {
  if (!semSaida(estado)) return estado;
  const { cultura, quantidade } = VIZINHA_DA;
  eventos.push({ tipo: 'vizinhaAjudou', cultura, quantidade });
  return { ...estado, sementes: { ...estado.sementes, [cultura]: quantidade } };
}

const SEMENTE_MAIS_BARATA = Math.min(...CULTURAS.map((c) => DADOS_DAS_CULTURAS[c].semente));

function semSaida(estado: Estado): boolean {
  return (
    estado.moedas < SEMENTE_MAIS_BARATA &&
    somar(estado.sementes) === 0 &&
    somar(estado.cesto) === 0 &&
    estado.viagem === null &&
    // Galinha com fome não tira ninguém do aperto. Ovo guardado ou a caminho, sim: ele vende.
    estado.galinheiro.ovosGuardados === 0 &&
    !estado.galinheiro.galinhas.some((g) => g.comeu) &&
    !Object.values(estado.lotes).some((l) => l.quadrados.some((q) => q.planta))
  );
}

function valorDoCesto({ cesto }: Estado): number {
  return PRODUTOS.reduce((soma, p) => soma + precoDeVenda(p) * (cesto[p] ?? 0), 0);
}

function precoDeVenda(produto: IdProduto): number {
  return produto === 'ovo' ? VENDA_DO_OVO : DADOS_DAS_CULTURAS[produto].venda;
}

function somar(quantidades: Readonly<Record<string, number>>): number {
  let soma = 0;
  for (const n of Object.values(quantidades)) soma += n;
  return soma;
}
