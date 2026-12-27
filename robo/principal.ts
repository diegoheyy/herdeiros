import { CULTURAS } from '../src/contratos';
import { CRIACOES, SITUACOES, comparar, compararCriacao } from './momentos';
import { PERFIS } from './perfis';
import {
  LINHAS,
  LINHAS_NOVAS,
  PARTIDAS_NOVAS,
  SEMENTES,
  escreverLinha,
  partidas,
  partidasNovas,
  projecao,
  semMelhorias,
} from './tabela';

/**
 * `npm run robo` escreve cinco tabelas: os tempos do começo novo, quanto valem as galinhas, os tempos
 * do jogo sem `comecoNovo`, o momento de cada cultura e a projeção até o 50º lote.
 * Rode sempre que mudar algo em `src/dados/`.
 */
const linha = (nome: string, ...colunas: string[]) =>
  console.log(nome.padEnd(34) + colunas.map((c) => c.padStart(22)).join(''));

console.log(`\nCOMEÇO NOVO: valor do meio de ${PARTIDAS_NOVAS} partidas (tirando um décimo de cada ponta)\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const novas = PERFIS.map((p) => partidasNovas(p));
for (const l of LINHAS_NOVAS) linha(l.nome, ...novas.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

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

console.log(`\nSEM "comecoNovo", COMO NA PRIMEIRA VERSÃO: ${SEMENTES.length} partidas\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const jogadas = PERFIS.map((p) => partidas(p));
for (const l of LINHAS) linha(l.nome, ...jogadas.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

const quinto = LINHAS.find((l) => l.nome === '5º lote')!;
linha('5º lote, sem comprar melhoria', ...PERFIS.map((p) => escreverLinha(quinto, partidas(semMelhorias(p)))), 'depois de quem compra');

console.log('\nMOMENTO DE CADA CULTURA: lucro por minuto jogado, plantando só ela\n');
linha('', ...CULTURAS, 'melhor', 'regar rende a mais');
for (const s of SITUACOES) {
  const { lucros, melhor, ganhoDaRega } = comparar(s);
  linha(s.nome, ...CULTURAS.map((c) => lucros[c].toFixed(0)), melhor, `${(ganhoDaRega * 100).toFixed(0)}%`);
}

console.log('\nPROJEÇÃO (começo novo): quando chega a cada lote, em horas de jogo, e quanto esperou pelo último\n');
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
