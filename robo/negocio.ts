import { PRODUTOS, TODAS_AS_CULTURAS, lotesDoJogador, type Estado, type IdCultura, type IdProduto, type Regras } from '../src/contratos';

/** O que o robô faz com os pedidos: quanto guarda para eles e o que ainda precisa plantar. */

export type Quantias = Partial<Record<IdProduto, number>>;

export function noEstoque({ cesto, negocio }: Estado, produto: IdProduto): number {
  return (cesto[produto] ?? 0) + (negocio?.paiol[produto] ?? 0);
}

/** O que os pedidos à vista vão levar, um de cada vez, enquanto couber no paiol. */
export function reservado(regras: Regras, estado: Estado): Quantias {
  const paiol = regras.situacaoDoPaiol(estado);
  const soma: Quantias = {};
  let total = 0;
  for (const { pedido } of estado.negocio?.quadro ?? []) {
    const unidades = Object.values(pedido.itens).reduce((a, b) => a + b, 0);
    if (total + unidades > (paiol?.cabe ?? 0)) continue;
    total += unidades;
    for (const [p, n] of Object.entries(pedido.itens) as [IdProduto, number][]) soma[p] = (soma[p] ?? 0) + n;
  }
  // Comida dos bichos: três refeições de cada um guardadas no paiol.
  const b = estado.bichos;
  if (b?.vacas.length) soma.milho = (soma.milho ?? 0) + b.vacas.length * 9;
  if (b?.porcos.length) soma[b.porcos.length && estado.negocio?.licencas.includes('batata') ? 'batata' : 'milho'] = (soma[estado.negocio?.licencas.includes('batata') ? 'batata' : 'milho'] ?? 0) + b.porcos.length * 9;
  return soma;
}

export function sobraParaVender(estado: Estado, guardar: Quantias): Quantias {
  return Object.fromEntries(
    PRODUTOS.flatMap((p) => {
      // Só o cesto vai na caminhonete; o que os pedidos levam sai primeiro do paiol.
      const n = Math.min(estado.cesto[p] ?? 0, noEstoque(estado, p) - (guardar[p] ?? 0));
      return n > 0 ? [[p, n]] : [];
    }),
  );
}

/** A planta que um pedido pede e que nem no estoque nem na terra há que chegue. */
export function faltaPlantar(estado: Estado, guardar: Quantias): { cultura: IdCultura; quantas: number } | null {
  const naTerra: Quantias = {};
  for (const lote of lotesDoJogador(estado)) {
    for (const { planta } of lote.quadrados) if (planta) naTerra[planta.cultura] = (naTerra[planta.cultura] ?? 0) + 1;
  }
  for (const cultura of TODAS_AS_CULTURAS) {
    const quantas = (guardar[cultura] ?? 0) - noEstoque(estado, cultura) - (naTerra[cultura] ?? 0);
    if (quantas > 0) return { cultura, quantas };
  }
  return null;
}
