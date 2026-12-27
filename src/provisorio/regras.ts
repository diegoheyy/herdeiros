import {
  LOTE_DA_SEDE,
  acertarRelogio,
  chaveDoLote,
  comLote,
  comQuadrado,
  comoTempoDeJogo,
  loteDoQuadrado,
  loteGuardado,
  mesmoLugar,
  quadradoNoLote,
  tempoDeJogo,
  vizinhosDoLote,
  type Acao,
  type CriarRegras,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type FaseDaPlanta,
  type IdCultura,
  type MotivoDaRecusa,
  type Quadrado,
  type Quantidades,
  type Regras,
} from '../contratos';

/**
 * PROVISÓRIO, até `src/regras/` e `src/dados/`. Cumpre o contrato inteiro com os valores de partida
 * do plano, para o mundo e a tela poderem ser feitos sem esperar a economia. Não está equilibrado,
 * e a rega aqui só molha a terra.
 */
const DADOS: Record<IdCultura, { semente: number; venda: number; ms: number }> = {
  alface: { semente: 2, venda: 5, ms: 20_000 },
  cenoura: { semente: 5, venda: 13, ms: 60_000 },
  milho: { semente: 12, venda: 34, ms: 180_000 },
};
const MOEDAS_NO_COMECO = 10;
const NIVEL_MAXIMO = 5;
const MOLHADA_MS = 30_000;

export const criarRegrasProvisorias: CriarRegras = ({ gerarLote }) => {
  const lote: Regras['lote'] = (estado, endereco) =>
    loteGuardado(estado, endereco) ?? gerarLote(estado.semente, endereco);

  const eDoJogador = (estado: Estado, endereco: { x: number; y: number }) =>
    loteGuardado(estado, endereco)?.dono ?? false;

  const quantosLotes = (estado: Estado) => Object.values(estado.lotes).filter((l) => l.dono).length;

  const prontaEm: Regras['prontaEm'] = (planta) => comoTempoDeJogo(planta.plantadaEm + DADOS[planta.cultura].ms);

  const faseDaPlanta: Regras['faseDaPlanta'] = (planta, agora) => {
    const parte = (agora - planta.plantadaEm) / DADOS[planta.cultura].ms;
    return Math.max(0, Math.min(3, Math.floor(parte * 3))) as FaseDaPlanta;
  };

  const tamanhoDoCesto = (estado: Estado) => 12 + 8 * estado.melhorias.cesto;

  const precoDoLote: Regras['precoDoLote'] = (estado, endereco) => {
    if (eDoJogador(estado, endereco) || mesmoLugar(endereco, LOTE_DA_SEDE)) return null;
    if (!vizinhosDoLote(endereco).some((v) => eDoJogador(estado, v))) return null;
    return Math.round(100 * quantosLotes(estado) ** 1.8);
  };

  const precoDaMelhoria: Regras['precoDaMelhoria'] = (estado, melhoria) => {
    const nivel = estado.melhorias[melhoria];
    return nivel >= NIVEL_MAXIMO ? null : Math.round(50 * 1.15 ** nivel);
  };

  /** Passa pelos alvos que são do jogador. `mudar` devolve o quadrado novo, ou `null` para pular. */
  function nosQuadrados(
    inicio: Estado,
    acao: Extract<Acao, { alvos: unknown }>,
    eventos: Evento[],
    mudar: (quadrado: Quadrado, alvo: EnderecoQuadrado, estado: Estado) => { quadrado: Quadrado; estado?: Estado } | MotivoDaRecusa | null,
  ): Estado {
    let estado = inicio;
    let recusa: MotivoDaRecusa | null = null;
    for (const alvo of acao.alvos) {
      const atual = lote(estado, loteDoQuadrado(alvo));
      if (!atual.dono) {
        recusa ??= 'loteDeOutro';
        continue;
      }
      const resposta = mudar(quadradoNoLote(atual, alvo), alvo, estado);
      if (typeof resposta === 'string') recusa ??= resposta;
      else if (resposta) estado = comLote(resposta.estado ?? estado, comQuadrado(atual, alvo, resposta.quadrado));
    }
    if (recusa) eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: recusa });
    return estado;
  }

  function aplicarNoEstado(estado: Estado, acao: Acao, eventos: Evento[]): Estado {
    const agora = tempoDeJogo(estado.relogio, acao.em);
    const recusar = (motivo: MotivoDaRecusa): Estado => {
      eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo });
      return estado;
    };

    switch (acao.tipo) {
      case 'passarTempo':
        return estado;

      case 'limpar':
        return nosQuadrados(estado, acao, eventos, (q, alvo) => {
          if (q.chao !== 'mato' && !q.tralha) return null;
          eventos.push({ tipo: 'limpou', alvo, tralha: q.tralha?.tipo ?? null, moedas: 0 });
          return { quadrado: { chao: 'limpo', tralha: null, planta: null } };
        });

      case 'preparar':
        return nosQuadrados(estado, acao, eventos, (q, alvo) => {
          if (q.chao !== 'limpo' || q.tralha) return null;
          eventos.push({ tipo: 'preparou', alvo });
          return { quadrado: { ...q, chao: 'preparado' } };
        });

      case 'plantar':
        return nosQuadrados(estado, acao, eventos, (q, alvo, atual) => {
          if (q.chao !== 'preparado' || q.planta) return null;
          const { cultura } = acao;
          const ganhas = atual.sementes[cultura] ?? 0;
          const custo = ganhas > 0 ? 0 : DADOS[cultura].semente;
          if (atual.moedas < custo) return 'faltaDinheiro';
          eventos.push({ tipo: 'plantou', alvo, cultura, custo });
          return {
            quadrado: { ...q, planta: { cultura, plantadaEm: agora, regadaEm: null } },
            estado: {
              ...atual,
              moedas: atual.moedas - custo,
              sementes: ganhas > 0 ? { ...atual.sementes, [cultura]: ganhas - 1 } : atual.sementes,
            },
          };
        });

      case 'regar':
        return nosQuadrados(estado, acao, eventos, (q, alvo) => {
          if (!q.planta || estaMolhada(q.planta, agora)) return null;
          eventos.push({ tipo: 'regou', alvo });
          return { quadrado: { ...q, planta: { ...q.planta, regadaEm: agora } } };
        });

      case 'colher':
        return nosQuadrados(estado, acao, eventos, (q, alvo, atual) => {
          if (!q.planta || faseDaPlanta(q.planta, agora) < 3) return null;
          if (somar(atual.cesto) >= tamanhoDoCesto(atual)) return 'cestoCheio';
          const { cultura } = q.planta;
          eventos.push({ tipo: 'colheu', alvo, cultura, quantidade: 1 });
          return {
            quadrado: { ...q, planta: null },
            estado: { ...atual, cesto: { ...atual.cesto, [cultura]: (atual.cesto[cultura] ?? 0) + 1 } },
          };
        });

      case 'vender': {
        if (somar(estado.cesto) === 0) return recusar('cestoVazio');
        let moedas = 0;
        for (const [cultura, n] of Object.entries(estado.cesto)) moedas += DADOS[cultura as IdCultura].venda * n;
        eventos.push({ tipo: 'vendeu', itens: estado.cesto, moedas });
        return { ...estado, moedas: estado.moedas + moedas, cesto: {} };
      }

      case 'comprarLote': {
        const preco = precoDoLote(estado, acao.lote);
        if (preco === null) return recusar(eDoJogador(estado, acao.lote) ? 'loteJaComprado' : 'loteNaoVizinho');
        if (estado.moedas < preco) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouLote', lote: acao.lote, custo: preco });
        return comLote({ ...estado, moedas: estado.moedas - preco }, { ...lote(estado, acao.lote), dono: true });
      }

      case 'comprarMelhoria': {
        const preco = precoDaMelhoria(estado, acao.melhoria);
        if (preco === null) return recusar('melhoriaNoMaximo');
        if (estado.moedas < preco) return recusar('faltaDinheiro');
        const nivel = estado.melhorias[acao.melhoria] + 1;
        eventos.push({ tipo: 'comprouMelhoria', melhoria: acao.melhoria, nivel, custo: preco });
        return { ...estado, moedas: estado.moedas - preco, melhorias: { ...estado.melhorias, [acao.melhoria]: nivel } };
      }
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
      const noHorario = { ...estado, relogio: acertarRelogio(estado.relogio, acao.em) };
      let novo = aplicarNoEstado(noHorario, acao, eventos);
      if (semSaida(novo)) {
        novo = { ...novo, sementes: { ...novo.sementes, alface: 3 } };
        eventos.push({ tipo: 'vizinhaAjudou', cultura: 'alface', quantidade: 3 });
      }
      return { estado: novo, eventos };
    },

    lote,
    faseDaPlanta,
    prontaEm,
    estaMolhada,
    precoDaSemente: (cultura) => DADOS[cultura].semente,
    precoDeVenda: (cultura) => DADOS[cultura].venda,
    precoDoLote,
    precoDaMelhoria,
    alcance(estado, ferramenta) {
      if (ferramenta === 'livre') return 1;
      return 1 + Math.floor((ferramenta === 'regador' ? estado.melhorias.regador : estado.melhorias.mao) / 2);
    },
    tamanhoDoCesto,
  };
};

const estaMolhada: Regras['estaMolhada'] = (planta, agora) =>
  planta.regadaEm !== null && agora - planta.regadaEm < MOLHADA_MS;

function somar(quantidades: Quantidades): number {
  return Object.values(quantidades).reduce((soma, n) => soma + n, 0);
}

/** Sem dinheiro para a semente mais barata, sem semente, sem nada no cesto e sem nada plantado. */
function semSaida(estado: Estado): boolean {
  return (
    estado.moedas < DADOS.alface.semente &&
    somar(estado.sementes) === 0 &&
    somar(estado.cesto) === 0 &&
    !Object.values(estado.lotes).some((l) => l.quadrados.some((q) => q.planta))
  );
}
