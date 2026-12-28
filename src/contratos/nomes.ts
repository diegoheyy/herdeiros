import { sortear } from './sorteio';

/**
 * NOMES DA GENTE
 *
 * Sem fim e sem sorte: sai da semente da fazenda e do número do ajudante, então é o mesmo ao reabrir.
 * Primeiro os oito de sempre, depois a lista embaralhada, depois "Zé da Horta" e companhia, para sempre.
 * Nada disso é guardado: só o nome que o jogador trocar.
 */
export const NOMES_DOS_AJUDANTES = ['Zé', 'Bia', 'Tonho', 'Nena', 'Chico', 'Rosa', 'Duda', 'Lico'] as const;

/** Curtos, de gente e de apelido, homens e mulheres misturados. */
export const MAIS_NOMES: readonly string[] = [
  'Juca', 'Lia', 'Bené', 'Dita', 'Tião', 'Cida', 'Nico', 'Zefa', 'Beto', 'Tina', 'Dito', 'Lurdes', 'Quim', 'Nair', 'Vado', 'Zilá',
  'Cacau', 'Mila', 'Tadeu', 'Ivone', 'Nando', 'Dora', 'Lelé', 'Neide', 'Pedro', 'Luzia', 'Jonas', 'Celi', 'Biu', 'Nice', 'Ciço', 'Teca',
  'Dudu', 'Jura', 'Adão', 'Sônia', 'Toim', 'Lica', 'Mané', 'Fia', 'Caio', 'Dalva', 'Jair', 'Nina', 'Osmar', 'Rita', 'Vitor', 'Bel',
  'Edu', 'Cema', 'Gil', 'Lola', 'Renan', 'Zuza', 'Naldo', 'Tereza', 'Davi', 'Aninha', 'Peu', 'Graça', 'Joca', 'Iara', 'Lauro', 'Marli',
  'Deco', 'Vilma', 'Saulo', 'Nega', 'Agnaldo', 'Preta', 'Bira', 'Flor',
];

/** Curtos o bastante para o nome composto caber em 14 letras. */
export const SOBRENOMES_DA_ROCA: readonly string[] = [
  'da Horta', 'do Milho', 'Neto', 'Filho', 'da Roça', 'do Sítio', 'da Serra', 'do Poço', 'da Mata', 'do Brejo',
  'da Vaca', 'do Mel', 'da Cana', 'do Rio', 'da Grota', 'do Ipê', 'da Lua', 'do Sol', 'da Cerca', 'do Trigo',
];

/** O que o jogador pode escrever. */
export const LETRAS_DO_NOME = 14;

/** Sem espaço sobrando nem caractere de controle, e no máximo `LETRAS_DO_NOME` letras. Vazio é "o original". */
export function limparNome(texto: string): string {
  const limpo = texto.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(limpo).slice(0, LETRAS_DO_NOME).join('').trim();
}

const EMBARALHO = 59;
let guardado: { semente: number; nomes: string[] } | null = null;
function embaralhados(semente: number): string[] {
  if (guardado?.semente !== semente) {
    const ordem = MAIS_NOMES.map((nome, i) => ({ nome, nota: sortear(semente, EMBARALHO, i) }));
    guardado = { semente, nomes: ordem.sort((a, b) => a.nota - b.nota).map((o) => o.nome) };
  }
  return guardado.nomes;
}

const comuns = (a: number, b: number): number => (b ? comuns(b, a % b) : a);

/** O nome de quem nunca foi renomeado. */
export function nomeOriginal(semente: number, i: number): string {
  const fixo = NOMES_DOS_AJUDANTES[i];
  if (fixo) return fixo;
  const lista = embaralhados(semente);
  const k = i - NOMES_DOS_AJUDANTES.length;
  if (k < lista.length) return lista[k]!;
  // Cada par de nome e sobrenome uma vez, em ordem embaralhada; acabando, recomeça numerado.
  // Só os de até 5 letras: com o sobrenome, o nome inteiro cabe em 14.
  const bases = [...NOMES_DOS_AJUDANTES, ...MAIS_NOMES].filter((n) => n.length <= 5);
  const pares = bases.length * SOBRENOMES_DA_ROCA.length;
  const n = k - lista.length;
  let passo = 1 + Math.floor(sortear(semente, EMBARALHO, -1) * (pares - 1));
  while (comuns(passo, pares) !== 1) passo++;
  const par = ((n % pares) * passo + Math.floor(sortear(semente, EMBARALHO, -2) * pares)) % pares;
  const volta = Math.floor(n / pares);
  return `${bases[par % bases.length]} ${SOBRENOMES_DA_ROCA[Math.floor(par / bases.length)]}${volta ? ` ${volta + 1}` : ''}`;
}

export const nomeDoAjudante = (estado: { readonly semente: number; readonly gente?: { readonly ajudantes: readonly { readonly nome?: string }[] } }, i: number): string =>
  estado.gente?.ajudantes[i]?.nome ?? nomeOriginal(estado.semente, i);
