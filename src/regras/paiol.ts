import { PRODUTOS, type Estado, type IdProduto, type Negocio, type Produtos, type SituacaoDoPaiol } from '../contratos';
import {
  PAIOL_NO_COMECO,
  PAIOL_POR_NIVEL,
  PAIOL_QUASE_CHEIO,
  PASSO_DO_PAIOL,
  POTENCIA_DO_PAIOL,
  PRECO_DO_PAIOL,
} from '../dados';
import { precoQueCresce } from './precos';

/** Contas do paiol e de quantidades. Nada aqui joga produto fora. */
export function somar(quantidades: Readonly<Record<string, number>>): number {
  let soma = 0;
  for (const n of Object.values(quantidades)) soma += n;
  return soma;
}

export const cabeNoPaiol = ({ nivelDoPaiol }: Negocio): number => PAIOL_NO_COMECO + PAIOL_POR_NIVEL * nivelDoPaiol;

export const precoDoPaiol = ({ nivelDoPaiol }: Negocio): number =>
  precoQueCresce(PRECO_DO_PAIOL, PASSO_DO_PAIOL, POTENCIA_DO_PAIOL, nivelDoPaiol);

export function situacaoDoPaiol({ negocio }: Estado): SituacaoDoPaiol | null {
  if (!negocio) return null;
  const usado = somar(negocio.paiol);
  const cabe = cabeNoPaiol(negocio);
  return { usado, cabe, quaseCheio: usado >= cabe * PAIOL_QUASE_CHEIO, precoDaMelhoria: precoDoPaiol(negocio) };
}

/** Cesto e paiol juntos. */
export function estoque({ cesto, negocio }: Estado): Produtos {
  if (!negocio) return cesto;
  return Object.fromEntries(
    PRODUTOS.flatMap((p) => {
      const n = (cesto[p] ?? 0) + (negocio.paiol[p] ?? 0);
      return n ? [[p, n]] : [];
    }),
  );
}

/** Tira `itens`, primeiro do paiol e o resto do cesto. Quem chama já conferiu que há. */
export function semOsItens(estado: Estado, itens: Produtos): Estado {
  const cesto = { ...estado.cesto };
  const paiol = { ...estado.negocio?.paiol };
  for (const produto of PRODUTOS) {
    let falta = itens[produto] ?? 0;
    if (!falta) continue;
    const doPaiol = Math.min(falta, paiol[produto] ?? 0);
    falta -= doPaiol;
    tirar(paiol, produto, doPaiol);
    tirar(cesto, produto, falta);
  }
  return { ...estado, cesto, ...(estado.negocio && { negocio: { ...estado.negocio, paiol } }) };
}

function tirar(onde: Record<string, number>, produto: string, n: number): void {
  const fica = (onde[produto] ?? 0) - n;
  if (fica > 0) onde[produto] = fica;
  else delete onde[produto];
}

/** O que couber do cesto passa para o paiol. `null`: nada coube. */
export function guardarNoPaiol(estado: Estado): { estado: Estado; itens: Produtos } | null {
  const { negocio } = estado;
  if (!negocio) return null;
  let vaga = cabeNoPaiol(negocio) - somar(negocio.paiol);
  const itens: Record<string, number> = {};
  const paiol: Record<string, number> = { ...negocio.paiol };
  const cesto: Record<string, number> = { ...estado.cesto };
  for (const produto of PRODUTOS) {
    const n = Math.min(vaga, cesto[produto] ?? 0);
    if (n <= 0) continue;
    itens[produto] = n;
    paiol[produto] = (paiol[produto] ?? 0) + n;
    tirar(cesto, produto, n);
    vaga -= n;
  }
  return somar(itens) ? { estado: { ...estado, cesto, negocio: { ...negocio, paiol } }, itens } : null;
}

/** Traz do paiol o que couber nas `vagas` do cesto. `null`: não há o produto, ou não há vaga. */
export function pegarDoPaiol(estado: Estado, produto: IdProduto, vagas: number): { estado: Estado; itens: Produtos } | null {
  const { negocio } = estado;
  const n = Math.min(vagas, negocio?.paiol[produto] ?? 0);
  if (!negocio || n <= 0) return null;
  const paiol: Record<string, number> = { ...negocio.paiol };
  tirar(paiol, produto, n);
  const cesto = { ...estado.cesto, [produto]: (estado.cesto[produto] ?? 0) + n };
  return { estado: { ...estado, cesto, negocio: { ...negocio, paiol } }, itens: { [produto]: n } };
}
