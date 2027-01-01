import {
  ARVORES,
  FEITOS,
  PRODUTOS,
  comoTempoDeJogo,
  lotesDoJogador,
  sortear,
  type Estado,
  type IdProduto,
  type Negocio,
  type Pedido,
  type ItemDoPedido,
  type PedidoNoQuadro,
  type Produtos,
  type TempoDeJogo,
  type VagaDoQuadro,
} from '../contratos';
import {
  PARTE_DO_OVO_NO_PEDIDO,
  PEDIDO_COM_FAMA,
  PREMIO_DO_PEDIDO,
  PRODUTOS_POR_PEDIDO,
  RECEITAS,
  SEGUNDOS_ATE_OS_PRIMEIROS,
  TAMANHO_DO_PEDIDO,
  UNIDADES_QUE_DAO_XP,
  vagasNoQuadro,
  XP_DO_PEDIDO,
  XP_JA_CONQUISTADA,
  XP_POR_UNIDADE_DO_PEDIDO,
} from '../dados';
import { bonusDaFama, eFeito, faltaNaReceita, fatorDaFama } from './industria';
import { comBonus, precoComum } from './mercado';
import { culturasLiberadas } from './niveis';
import { guardadoAgora, produzindo } from './guardado';
import { cabeNoPaiol, estoque } from './paiol';

/** Cada pedido nasce da semente e do seu número: repetindo as mesmas ações, sai o mesmo quadro. */
const PEDIDO = 40;

export function produtosDoJogador(estado: Estado): IdProduto[] {
  const b = estado.bichos;
  const produz: IdProduto[] = [
    ...culturasLiberadas(estado),
    ...(estado.galinheiro.galinhas.length ? (['ovo'] as const) : []),
    ...(b?.vacas.length ? (['leite'] as const) : []),
    ...(b?.porcos.length ? (['trufa'] as const) : []),
    ...(b?.colmeias.length ? (['mel'] as const) : []),
    ...ARVORES.filter((t) => estado.campo?.arvores.some((a) => a.tipo === t)),
  ];
  // O que as fábricas dele sabem fazer com o que ele produz; um feito pode servir a outro.
  const tem = estado.industria?.fabricas ?? [];
  if (tem.length) {
    for (let antes = -1; antes !== produz.length; ) {
      antes = produz.length;
      for (const f of FEITOS) if (!produz.includes(f) && tem.some((x) => x.tipo === RECEITAS[f].fabrica) && !faltaNaReceita(f, produz)) produz.push(f);
    }
  }
  return produz;
}

function gerarPedido(estado: Estado, negocio: Negocio, numero: number): Pedido {
  const sorte = (...chaves: number[]) => sortear(estado.semente, PEDIDO, numero, ...chaves);
  const restam = produtosDoJogador({ ...estado, negocio });
  const quantos = 1 + Math.floor(sorte(0) * Math.min(PRODUTOS_POR_PEDIDO, restam.length));
  // Tudo tem de caber no paiol de uma vez, com folga.
  const teto = Math.floor(cabeNoPaiol(negocio) / PRODUTOS_POR_PEDIDO);
  const itens: Partial<Record<IdProduto, number>> = {};
  let unidades = 0;
  let valor = 0;
  for (let i = 0; i < quantos; i++) {
    const [produto] = restam.splice(Math.floor(sorte(1, i) * restam.length), 1) as [IdProduto];
    const cheio =
      (TAMANHO_DO_PEDIDO.menor + sorte(2, i) * TAMANHO_DO_PEDIDO.varia) *
      (1 + TAMANHO_DO_PEDIDO.porNivelDoPaiol * Math.min(negocio.nivelDoPaiol, TAMANHO_DO_PEDIDO.ateONivel)) *
      (1 + PEDIDO_COM_FAMA * bonusDaFama(estado.industria));
    const n = Math.max(1, Math.min(teto, Math.round(cheio * (produto === 'ovo' || produto === 'leite' || produto === 'trufa' || produto === 'mel' || eFeito(produto) ? PARTE_DO_OVO_NO_PEDIDO : 1))));
    itens[produto] = n;
    unidades += n;
    valor += n * precoComum(produto) * fatorDaFama(estado.industria, produto);
  }
  return {
    itens,
    moedas: Math.round(valor * PREMIO_DO_PEDIDO),
    experiencia: XP_DO_PEDIDO + XP_POR_UNIDADE_DO_PEDIDO * Math.min(unidades, UNIDADES_QUE_DAO_XP),
  };
}

/** Os pedidos se abrem: paiol vazio, quadro cheio, e a experiência de quem já fez bastante. */
export function negocioNovo(estado: Estado, agora: TempoDeJogo): Negocio {
  const lotes = lotesDoJogador(estado).length;
  const melhorias = Object.values(estado.melhorias).reduce((a, b) => a + b, 0);
  const base: Negocio = {
    paiol: {},
    nivelDoPaiol: 0,
    experiencia: XP_JA_CONQUISTADA.porLote * Math.max(0, lotes - 1) + XP_JA_CONQUISTADA.porMelhoria * melhorias,
    licencas: [],
    quadro: [],
    vendas: {},
  };
  const quadro = Array.from({ length: vagasNoQuadro(estado.casa) }, (_, numero) => ({
    numero,
    chegaEm: comoTempoDeJogo(agora + (SEGUNDOS_ATE_OS_PRIMEIROS[numero] ?? SEGUNDOS_ATE_OS_PRIMEIROS.at(-1)!) * 1000),
    pedido: gerarPedido(estado, base, numero),
  }));
  return { ...base, quadro };
}

/** O quadro com mais uma vaga, que chega em `segundos`. */
export function comVagaNova(estado: Estado, agora: TempoDeJogo, segundos: number): Negocio {
  const negocio = estado.negocio!;
  const numero = Math.max(...negocio.quadro.map((v) => v.numero)) + 1;
  const nova: VagaDoQuadro = { numero, chegaEm: comoTempoDeJogo(agora + segundos * 1000), pedido: gerarPedido(estado, negocio, numero) };
  return { ...negocio, quadro: [...negocio.quadro, nova] };
}

/** O quadro com outro pedido nesta vaga, que chega em `segundos`. */
export function comPedidoNovo(estado: Estado, vaga: number, agora: TempoDeJogo, segundos: number): Negocio {
  const negocio = estado.negocio!;
  const numero = Math.max(...negocio.quadro.map((v) => v.numero)) + 1;
  const nova: VagaDoQuadro = {
    numero,
    chegaEm: comoTempoDeJogo(agora + segundos * 1000),
    pedido: gerarPedido(estado, negocio, numero),
  };
  return { ...negocio, quadro: negocio.quadro.with(vaga, nova) };
}

export function faltaPara(estado: Estado, itens: Produtos): Produtos {
  const tem = estoque(estado);
  return Object.fromEntries(
    PRODUTOS.flatMap((p) => {
      const falta = (itens[p] ?? 0) - (tem[p] ?? 0);
      return falta > 0 ? [[p, falta]] : [];
    }),
  );
}

export function pedidosNoQuadro(estado: Estado, agora: TempoDeJogo): readonly PedidoNoQuadro[] {
  const { vagas } = guardadoAgora(estado, agora);
  const faz = produzindo(estado);
  const tem = estoque(estado);
  const itensDe = (itens: Produtos): ItemDoPedido[] =>
    PRODUTOS.flatMap((produto) => {
      const pede = itens[produto] ?? 0;
      if (!pede) return [];
      const ha = Math.min(pede, tem[produto] ?? 0);
      const setor = estado.campo?.setores.find((s) => s.tipo === 'horta' && s.cultura === produto)?.id ?? null;
      return [{ produto, pede, tem: ha, situacao: ha >= pede ? 'tem' : faz.has(produto) ? 'vem' : 'ninguem', setor } as const];
    });
  return (estado.negocio?.quadro ?? []).map((v, vaga) => ({ ...v, itens: itensDe(v.pedido.itens), naFila: vagas.includes(vaga) ? vagas.indexOf(vaga) : null, pedido: { ...v.pedido, moedas: comBonus(estado, v.pedido.moedas) }, jaChegou: agora >= v.chegaEm, falta: faltaPara(estado, v.pedido.itens) }));
}
