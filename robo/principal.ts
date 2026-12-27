import { CULTURAS } from '../src/contratos';
import { CRIACOES, SITUACOES, comparar, compararCriacao } from './momentos';
import { PERFIS } from './perfis';
import {
  LINHAS_ETAPA2,
  LINHAS_NOVAS,
  PARTIDAS_ETAPA2,
  PARTIDAS_NOVAS,
  partidasEtapa2,
  escreverLinha,
  partidasNovas,
  projecao,
} from './tabela';

/**
 * `npm run robo` escreve quatro tabelas: os tempos do começo, quanto valem as galinhas,
 * o momento de cada cultura e a projeção até o 50º lote.
 * Rode sempre que mudar algo em `src/dados/`.
 */
const linha = (nome: string, ...colunas: string[]) =>
  console.log(nome.padEnd(34) + colunas.map((c) => c.padStart(22)).join(''));

console.log(`\nTEMPOS DO COMEÇO: valor do meio de ${PARTIDAS_NOVAS} partidas (tirando um décimo de cada ponta)\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const novas = PERFIS.map((p) => partidasNovas(p));
for (const l of LINHAS_NOVAS) linha(l.nome, ...novas.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

console.log(`\nETAPA 2, contando da casa com varanda: valor do meio de ${PARTIDAS_ETAPA2} partidas\n`);
linha('', ...PERFIS.map((p) => p.nome), 'alvo');
const pedidos = PERFIS.map((p) => partidasEtapa2(p));
for (const l of LINHAS_ETAPA2) linha(l.nome, ...pedidos.map((ps) => escreverLinha(l, ps)), l.alvo ?? '');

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
