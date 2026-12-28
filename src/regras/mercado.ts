import {
  PRODUTOS,
  sortear,
  type Estado,
  type IdProduto,
  type PrecoDeHoje,
  type Produtos,
  type TempoDeJogo,
  type VendaRecente,
} from '../contratos';
import {
  DADOS_DAS_ARVORES,
  DADOS_DAS_CULTURAS,
  MINUTOS_PARA_O_PRECO_VOLTAR,
  PRECO_MINIMO,
  PRECO_NA_PROCURA,
  RECEITAS,
  UNIDADES_ATE_O_MINIMO,
  VENDA_DO_OVO,
  VENDA_DOS_BICHOS,
  bonusDaCasa,
} from '../dados';
import { eFeito, fatorDaFama } from './industria';
import { produtosDoJogador } from './pedidos';

/**
 * Cada produto carrega um "peso": sobe uma unidade por unidade vendida e desce sozinho com o tempo.
 * O preço cai em linha reta com o peso, até o mínimo. A procura do dia sai da semente e do dia.
 */
const PROCURA = 41;
const DIA = 86_400_000;
const VOLTA_POR_MS = UNIDADES_ATE_O_MINIMO / (MINUTOS_PARA_O_PRECO_VOLTAR * 60_000);

export const precoComum = (produto: IdProduto): number =>
  produto === 'ovo'
    ? VENDA_DO_OVO
    : produto === 'leite' || produto === 'trufa' || produto === 'mel'
      ? VENDA_DOS_BICHOS[produto]
      : produto === 'laranja' || produto === 'banana'
        ? DADOS_DAS_ARVORES[produto].venda
        : eFeito(produto)
          ? RECEITAS[produto].venda
          : DADOS_DAS_CULTURAS[produto].venda;

export function pesoAgora(venda: VendaRecente | undefined, agora: TempoDeJogo): number {
  return venda ? Math.max(0, venda.peso - Math.max(0, agora - venda.em) * VOLTA_POR_MS) : 0;
}

/** O produto procurado hoje, entre os que o jogador sabe produzir. Licença nova não troca o do dia, salvo se ganhar. */
export function procuraDoDia(estado: Estado, agora: TempoDeJogo): IdProduto | null {
  const dia = Math.floor(agora / DIA);
  const nota = (p: IdProduto) => sortear(estado.semente, PROCURA, dia, PRODUTOS.indexOf(p));
  const todos = produtosDoJogador(estado);
  return todos.length ? todos.reduce((a, b) => (nota(b) > nota(a) ? b : a)) : null;
}

export function precoDeHoje(estado: Estado, produto: IdProduto, agora: TempoDeJogo): PrecoDeHoje {
  if (!estado.negocio) return { preco: precoComum(produto), parte: 1, procura: false };
  const peso = pesoAgora(estado.negocio.vendas[produto], agora);
  const procura = procuraDoDia(estado, agora) === produto;
  const parte = (1 - (1 - PRECO_MINIMO) * Math.min(1, peso / UNIDADES_ATE_O_MINIMO)) * (procura ? PRECO_NA_PROCURA : 1);
  return { preco: Math.round(precoComum(produto) * parte * fatorDaFama(estado.industria, produto)), parte, procura };
}

/** Área sob a curva do preço de 0 até `peso`: vender tudo de uma vez ou aos poucos dá no mesmo. */
function area(peso: number): number {
  const ate = Math.min(peso, UNIDADES_ATE_O_MINIMO);
  return peso - (1 - PRECO_MINIMO) * ((ate * ate) / (2 * UNIDADES_ATE_O_MINIMO) + (peso - ate));
}

export function valorDaVenda(estado: Estado, itens: Produtos, agora: TempoDeJogo): number {
  const procurado = procuraDoDia(estado, agora);
  let soma = 0;
  for (const produto of PRODUTOS) {
    const n = itens[produto] ?? 0;
    if (!n) continue;
    const antes = pesoAgora(estado.negocio?.vendas[produto], agora);
    const parte = (area(antes + n) - area(antes)) * (produto === procurado ? PRECO_NA_PROCURA : 1);
    soma += precoComum(produto) * parte * fatorDaFama(estado.industria, produto);
  }
  return comBonus(estado, soma);
}

/** O que a casa grande soma a cada venda. */
export const comBonus = ({ casa }: Estado, moedas: number): number => Math.round(moedas * (1 + bonusDaCasa(casa)));

export function vendasDepois(
  vendas: Readonly<Partial<Record<IdProduto, VendaRecente>>>,
  itens: Produtos,
  agora: TempoDeJogo,
): Partial<Record<IdProduto, VendaRecente>> {
  const novas = { ...vendas };
  for (const produto of PRODUTOS) {
    const n = itens[produto] ?? 0;
    if (n) novas[produto] = { peso: Math.min(UNIDADES_ATE_O_MINIMO, Math.round(pesoAgora(vendas[produto], agora)) + n), em: agora };
  }
  return novas;
}
