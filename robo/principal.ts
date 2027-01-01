import { medirVolta } from './volta';
import { readFileSync } from 'node:fs';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';
import { CULTURAS } from '../src/contratos';
import { CRIACOES, SITUACOES, comparar, compararCriacao } from './momentos';
import { PERFIS } from './perfis';
import { medirCampo } from './campo';
import { medirADele } from './dele';
import { medirFabricas } from './fabricas';
import { medirNatureza } from './natureza';
import {
  LINHAS_BICHOS,
  PARTIDAS_BICHOS,
  vinteComESem,
  partidasBichos,
  LINHAS_ETAPA2,
  LINHAS_CASA,
  LINHAS_GENTE,
  MINUTOS_DA_CASA,
  PARTIDAS_GENTE,
  partidasGente,
  loteSozinho,
  LINHAS_NOVAS,
  PARTIDAS_ETAPA2,
  PARTIDAS_NOVAS,
  partidasEtapa2,
  escreverLinha,
  noMaximo,
  parteBoa,
  partidasNovas,
  projecao,
  lucro,
} from './tabela';

/**
 * `npm run robo` escreve quatro tabelas: os tempos do começo, quanto valem as galinhas,
 * o momento de cada cultura e a projeção até o 50º lote.
 * Rode sempre que mudar algo em `src/dados/`.
 */
const linha = (nome: string, ...colunas: string[]) =>
  console.log(nome.padEnd(34) + colunas.map((c) => c.padStart(22)).join(''));

if (process.argv.includes('volta')) {
  medirVolta();
  process.exit();
}
if (process.argv.includes('campo')) {
  medirCampo();
  process.exit(0);
}
if (process.argv.includes('dele')) {
  for (const repartir of [false, true]) medirADele(120, repartir);
  process.exit(0);
}
if (process.argv.includes('fabricas')) {
  medirFabricas(process.argv.at(-1)!);
  process.exit(0);
}
if (process.argv.includes('natureza')) {
  medirNatureza(process.argv.at(-1)!);
  process.exit(0);
}
const soBichos = process.argv.includes('bichos');
if (soBichos) {
  console.log(`\nETAPA 4, bichos: valor do meio de ${PARTIDAS_BICHOS} partidas\n`);
  console.log(''.padEnd(34) + PERFIS.map((p) => p.nome.padStart(22)).join('') + 'alvo'.padStart(22));
  const b = PERFIS.map((p) => partidasBichos(p));
  for (const l of LINHAS_BICHOS) console.log(l.nome.padEnd(34) + b.map((ps) => escreverLinha(l, ps).padStart(22)).join('') + (l.alvo ?? '').padStart(22));
  console.log('compras com 2 boas opções, %'.padEnd(34) + b.map((ps) => escreverLinha({ nome: '', unidade: 'moedas', medir: (p) => parteBoa(p) }, ps).padStart(22)).join(''));
  for (const p of PERFIS) {
    const { com, sem } = vinteComESem(p);
    console.log(`${p.nome}: moedas/min na mesma terra, com bichos ${com.toFixed(0)}, sem ${sem.toFixed(0)} (${((com / sem - 1) * 100).toFixed(0)}%)`);
  }
  process.exit(0);
}

console.log(`\nTEMPOS DO COMEÇO: valor do meio de ${PARTIDAS_NOVAS} partidas (tirando um décimo de cada ponta)\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const novas = PERFIS.map((p) => partidasNovas(p));
for (const l of LINHAS_NOVAS) linha(l.nome, ...novas.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

console.log(`\nETAPA 2, contando da casa com varanda: valor do meio de ${PARTIDAS_ETAPA2} partidas\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const pedidos = PERFIS.map((p) => partidasEtapa2(p));
for (const l of LINHAS_ETAPA2) linha(l.nome, ...pedidos.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

console.log(`\nETAPA 3, ajudantes: valor do meio de ${PARTIDAS_GENTE} partidas\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const gente = PERFIS.map((p) => partidasGente(p));
for (const l of LINHAS_GENTE) linha(l.nome, ...gente.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');
const casa = PERFIS.map((p) => partidasGente(p, 10, MINUTOS_DA_CASA));
for (const l of LINHAS_CASA) linha(l.nome, ...casa.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');
linha('compras com 2 boas opções, %', ...gente.map((ps) => escreverLinha({ nome: '', unidade: 'moedas', medir: (p) => parteBoa(p) }, ps)), '80 ou mais');
linha('', 'moedas/min por ajudante', 'mão (10 a 20 min)', 'cada um se paga em');
for (const [cultura, limite] of [['alface', 80], ['alface', 50], ['cenoura', 80], ['cenoura', 50]] as const) {
  const l = loteSozinho(cultura, limite);
  const mao = novas[0]!.map((p) => lucro(p, 10, 20)).sort((a, b) => a - b)[novas[0]!.length >> 1]!;
  linha(`lote sozinho, ${cultura}, guarda ${limite}%`, l.porAjudante.toFixed(0), mao.toFixed(0), `${l.pagaEm.toFixed(1)} min`);
}

const salvo = JSON.parse(readFileSync('testes/progressos/etapa-1.json', 'utf8')) as unknown;
const fazendaCheia = desempacotar(salvo, FORMATO_ATUAL);
console.log('\nFAZENDA NO MÁXIMO (8 lotes, todas as melhorias): 60 minutos\n');
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const cheias = PERFIS.map((p) => noMaximo(p, fazendaCheia));
linha('compras', ...cheias.map((p) => String(p.escolhas.length)));
linha('compras com 2 boas opções, %', ...cheias.map((p) => parteBoa(p).toFixed(0)), '80 ou mais');
linha('idem, sem olhar o dinheiro, %', ...cheias.map((p) => parteBoa(p, p.escolhasNaLoja).toFixed(0)));
linha('lotes no fim', ...cheias.map((p) => String(Object.values(p.estado.lotes).filter((l) => l.dono).length)));
linha('paiol / galinhas no fim', ...cheias.map((p) => `${p.estado.negocio?.nivelDoPaiol} / ${p.estado.galinheiro.galinhas.length}`));

console.log('\nGALINHAS: moedas por minuto da mesma fazenda, com e sem elas, já contando o tempo do dedo\n');
linha('', ...PERFIS.map((p) => p.nome));
for (const c of CRIACOES) {
  linha(
    c.nome,
    ...PERFIS.map((p) => {
      const { com, sem } = compararCriacao(c, p);
      return `${com.toFixed(0)}, sem ${sem.toFixed(0)} (${((com / sem - 1) * 100).toFixed(0)}%)`;
    }),
  );
}

console.log('\nMOMENTO DE CADA CULTURA: lucro por minuto jogado, plantando só ela\n');
linha('', ...CULTURAS, 'melhor', 'regar rende a mais');
for (const s of SITUACOES) {
  const { lucros, melhor, ganhoDaRega } = comparar(s);
  linha(s.nome, ...CULTURAS.map((c) => lucros[c].toFixed(0)), melhor, `${(ganhoDaRega * 100).toFixed(0)}%`);
}

console.log('\nPROJEÇÃO: quando chega a cada lote, em horas de jogo, e quanto esperou pelo último\n');
linha('lote', ...PERFIS.map((p) => p.nome));
const futuro = PERFIS.map((p) => projecao(p, 50));
for (const n of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]) {
  linha(
    String(n),
    ...futuro.map((p) => {
      const quando = p.lotes[n - 1];
      if (quando === undefined) return 'não chegou';
      const dura = (quando - p.lotes[n - 2]!) / 60;
      return `${(quando / 3600).toFixed(1)} h (${dura.toFixed(1)} min)`;
    }),
  );
}
linha('melhorias no fim', ...futuro.map((p) => Object.values(p.estado.melhorias).join(' / ')));
console.log();
