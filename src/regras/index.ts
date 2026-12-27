import {
  CULTURAS,
  LOTE_DA_SEDE,
  chaveDoLote,
  comLote,
  loteDoQuadrado,
  loteGuardado,
  mesmoLugar,
  tempoDeJogo,
  type Acao,
  type CriarRegras,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type MotivoDaRecusa,
  type Quadrado,
  type Quantidades,
  type Regras,
  type TempoDeJogo,
} from '../contratos';
import { DADOS_DAS_CULTURAS, MOEDAS_NO_COMECO, SUCATA, VIZINHA_DA } from '../dados';
import { estaMolhada, faseDaPlanta, prontaEm } from './crescimento';
import { alcance, eDoJogador, precoDaMelhoria, precoDoLote, tamanhoDoCesto } from './precos';
import { Rascunho } from './rascunho';
import { levarRelogio } from './relogio';

/**
 * REGRAS E ECONOMIA. O contrato está em `src/contratos/regras.ts` e os números em `src/dados/`.
 *
 * | Arquivo | O que decide |
 * |---|---|
 * | `index.ts` | o que cada ação faz, e quando a vizinha ajuda |
 * | `crescimento.ts` | fase da planta e efeito da rega |
 * | `precos.ts` | preços, alcance da mão e tamanho do cesto |
 * | `relogio.ts` | jogo fechado e relógio do aparelho mudado |
 */
export const criarRegras: CriarRegras = ({ gerarLote }) => {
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
        if (somar(estado.cesto) === 0) return recusar('cestoVazio');
        const moedas = valorDoCesto(estado);
        eventos.push({ tipo: 'vendeu', itens: estado.cesto, moedas });
        return { ...estado, moedas: estado.moedas + moedas, cesto: {} };
      }

      case 'comprarLote': {
        const custo = precoDoLote(estado, acao.lote);
        if (custo === null) {
          const jaTem = eDoJogador(estado, acao.lote) || mesmoLugar(acao.lote, LOTE_DA_SEDE);
          return recusar(jaTem ? 'loteJaComprado' : 'loteNaoVizinho');
        }
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouLote', lote: acao.lote, custo });
        return comLote({ ...estado, moedas: estado.moedas - custo }, { ...lote(estado, acao.lote), dono: true });
      }

      case 'comprarMelhoria': {
        const { melhoria } = acao;
        const custo = precoDaMelhoria(estado, melhoria);
        if (custo === null) return recusar('melhoriaNoMaximo');
        if (estado.moedas < custo) return recusar('faltaDinheiro');
        const nivel = estado.melhorias[melhoria] + 1;
        eventos.push({ tipo: 'comprouMelhoria', melhoria, nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, melhorias: { ...estado.melhorias, [melhoria]: nivel } };
      }

      default:
        return trabalhar(estado, acao, eventos);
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
        lotes: { [chaveDoLote(primeiro)]: primeiro },
      };
    },

    aplicar(estado, acao) {
      const eventos: Evento[] = [];
      const noHorario = { ...estado, relogio: levarRelogio(estado.relogio, acao.em) };
      return { estado: comAjudaDaVizinha(executar(noHorario, acao, eventos), eventos), eventos };
    },

    lote,
    faseDaPlanta,
    prontaEm,
    estaMolhada,
    precoDaSemente: (cultura) => DADOS_DAS_CULTURAS[cultura].semente,
    precoDeVenda: (cultura) => DADOS_DAS_CULTURAS[cultura].venda,
    valorDoCesto,
    precoDoLote,
    precoDaMelhoria,
    alcance,
    tamanhoDoCesto,
  };
};

type AcaoNosQuadrados = Extract<Acao, { alvos: unknown }>;

/** Limpar, preparar, plantar, regar e colher: um quadrado de cada vez, pulando os que não servem. */
function trabalhar(estado: Estado, acao: AcaoNosQuadrados, eventos: Evento[]): Estado {
  const agora = tempoDeJogo(estado.relogio, acao.em);
  const rascunho = new Rascunho(estado);
  const cabe = tamanhoDoCesto(estado);
  let recusa: MotivoDaRecusa | null = null;
  let emTerraDoJogador = false;

  for (const alvo of acao.alvos) {
    const quadrado = rascunho.ler(alvo);
    if (!quadrado) continue;
    emTerraDoJogador = true;
    const motivo = noQuadrado(rascunho, quadrado, alvo, acao, agora, cabe, eventos);
    recusa ??= motivo;
  }

  // Mão grande na beirada pega um pedaço do vizinho: só reclama se NADA do que tocou é do jogador.
  // Na sede não há o que comprar, então também não reclama.
  if (!emTerraDoJogador && acao.alvos.some((a) => !mesmoLugar(loteDoQuadrado(a), LOTE_DA_SEDE))) {
    recusa = 'loteDeOutro';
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

/** Ninguém fica preso: sem moeda, semente, cesto e planta, a vizinha dá alface. */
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
    !Object.values(estado.lotes).some((l) => l.quadrados.some((q) => q.planta))
  );
}

function valorDoCesto({ cesto }: Estado): number {
  return CULTURAS.reduce((soma, c) => soma + DADOS_DAS_CULTURAS[c].venda * (cesto[c] ?? 0), 0);
}

function somar(quantidades: Quantidades): number {
  let soma = 0;
  for (const n of Object.values(quantidades)) soma += n;
  return soma;
}
