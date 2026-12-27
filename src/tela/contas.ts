import {
  FERRAMENTAS,
  comoTempoDeJogo,
  type Estado,
  type IdCultura,
  type IdFerramenta,
  type IdMelhoria,
  type Quantidades,
  type Regras,
} from '../contratos';

/**
 * O que a tela precisa dizer e os contratos não respondem direto. Nenhuma conta de economia é feita
 * aqui: tudo é pergunta às regras, às vezes sobre uma fazenda de mentira ("e se eu tivesse esta melhoria?").
 */

export function quantosNoCesto(cesto: Quantidades): number {
  return Object.values(cesto).reduce((soma, n) => soma + n, 0);
}

/** Quanto entra se vender agora. É a própria venda, feita numa cópia que se joga fora. */
export function valorDoCesto(regras: Regras, estado: Estado): number {
  if (quantosNoCesto(estado.cesto) === 0) return 0;
  const { eventos } = regras.aplicar(estado, { tipo: 'vender', em: estado.relogio.ultimaHora });
  for (const evento of eventos) if (evento.tipo === 'vendeu') return evento.moedas;
  return 0;
}

/** Quanto a cultura demora, sem regar. */
export function tempoDaCultura(regras: Regras, cultura: IdCultura): number {
  return regras.prontaEm({ cultura, plantadaEm: comoTempoDeJogo(0), regadaEm: null });
}

const SEM_NUMERO: Record<IdMelhoria, string> = {
  mao: 'O trabalho rende mais',
  cesto: 'O cesto rende mais',
  regador: 'A água rende mais',
};

/**
 * O que se ganha no próximo nível. Se esse nível não muda nada que se veja, procura o primeiro que
 * muda e diz quantos faltam: comprar sem saber para quê é o que não pode acontecer.
 */
export function ganhoDaMelhoria(regras: Regras, estado: Estado, melhoria: IdMelhoria): string {
  let futuro = estado;
  for (let niveis = 1; niveis <= 20 && regras.precoDaMelhoria(futuro, melhoria) !== null; niveis++) {
    futuro = { ...futuro, melhorias: { ...futuro.melhorias, [melhoria]: futuro.melhorias[melhoria] + 1 } };
    const ganho = diferenca(regras, estado, futuro);
    if (ganho) return niveis === 1 ? ganho : `${ganho}, em ${niveis} níveis`;
  }
  return SEM_NUMERO[melhoria];
}

const VERBO: Record<IdFerramenta, string> = {
  livre: '',
  pano: 'limpa',
  enxada: 'prepara',
  semente: 'planta',
  regador: 'rega',
  cesto: 'colhe',
};

function diferenca(regras: Regras, antes: Estado, depois: Estado): string | null {
  const cabem = regras.tamanhoDoCesto(depois);
  if (cabem > regras.tamanhoDoCesto(antes)) return `Cabem ${cabem}, em vez de ${regras.tamanhoDoCesto(antes)}`;
  const cresceram = FERRAMENTAS.filter((f) => regras.alcance(depois, f) > regras.alcance(antes, f));
  const primeira = cresceram[0];
  if (!primeira) return null;
  const lado = regras.alcance(depois, primeira);
  const verbos = cresceram.map((f) => VERBO[f]).filter(Boolean);
  const oQue = verbos.length > 2 ? 'Pega' : verbos.join(' e ');
  return `${oQue.charAt(0).toUpperCase()}${oQue.slice(1)} ${lado} x ${lado} de uma vez`;
}
