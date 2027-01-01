import type { Estado, Evento, IdProduto, Produtos } from '../contratos';

/** O que os ajudantes, os bichos e as fábricas produziram num pedaço de tempo. Vai enchendo enquanto a conta anda. */
export type Producao = Partial<Record<IdProduto, number>>;

export function produziu(producao: Producao, produto: IdProduto, quanto: number): void {
  if (quanto > 0) producao[produto] = (producao[produto] ?? 0) + quanto;
}

/** O que o gesto do jogador pôs no cesto, e o que as fábricas fizeram logo depois dele. */
function doGesto(eventos: readonly Evento[], producao: Producao): void {
  for (const e of eventos) {
    if (e.tipo === 'colheu') produziu(producao, e.cultura, e.quantidade);
    else if (e.tipo === 'colheuFruta') produziu(producao, e.arvore, e.quantidade);
    else if (e.tipo === 'recolheuOvos') produziu(producao, 'ovo', e.quantidade);
    else if (e.tipo === 'recolheuDosBichos') for (const [p, n] of Object.entries(e.itens)) produziu(producao, p as IdProduto, n);
    else if (e.tipo === 'fabricou') produziu(producao, e.receita, e.quantidade);
  }
}

function somados(antes: Produtos, mais: Produtos): Produtos {
  const novo: Producao = { ...antes };
  for (const [p, n] of Object.entries(mais)) produziu(novo, p as IdProduto, n);
  return novo;
}

/**
 * Soma aos totais. `producao` já traz o que se fez sozinho até aqui; os eventos a partir de `doGestoEmDiante` são do
 * gesto de agora. Os de antes não contam como produção: dos ajudantes só vira evento o que terminou há pouco.
 */
export function comTotais(estado: Estado, producao: Producao, eventos: readonly Evento[], doGestoEmDiante: number): Estado {
  doGesto(eventos.slice(doGestoEmDiante), producao);
  let vendido: Produtos = {};
  let recebido = 0;
  for (const e of eventos) {
    if (e.tipo !== 'caminhoneteVoltou') continue;
    vendido = somados(vendido, e.itens);
    recebido += e.moedas;
  }
  const antes = estado.totais;
  if (!antes || (!recebido && !Object.keys(producao).length)) return estado;
  return { ...estado, totais: { desde: antes.desde, produzido: somados(antes.produzido, producao), vendido: somados(antes.vendido, vendido), recebido: antes.recebido + recebido } };
}
