import { readFileSync } from 'node:fs';
import { comoTempoDeJogo, nomeDoAjudante, type Acao, type Estado } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { cabeNoPaiol, somar } from '../src/regras/paiol';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';

/** `npm run robo dele [minutos] [hoje|repartir]`: a fazenda grande do Diego (versão 11), como está e depois de Repartir. */
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const bruto = JSON.parse(readFileSync('testes/progressos/v11-exemplo.json', 'utf8')) as { salvoEm: number };

export function medirADele(minutos: number, repartir: boolean): void {
  let e: Estado = desempacotar(bruto, FORMATO_ATUAL);
  const em = bruto.salvoEm;
  if (repartir) e = regras.aplicar(e, { tipo: 'repartirPessoas', em } as Acao).estado;
  const comeco = e;
  const agora = comoTempoDeJogo(e.relogio.ultimaHora + e.relogio.ajuste);
  if (minutos <= 0 || repartir) {
    for (const s of e.campo!.setores) {
      const p = regras.painelDoSetor(e, s.id, agora)!;
      console.log(`  área ${s.id} ${s.tipo === 'pomar' ? 'pomar' : s.cultura}: precisa ${p.equipe.precisa}, tem ${p.equipe.tem}${p.equipe.tratores.map((t) => `, trator ${t.trator + 1} (nível ${t.nivel + 1}, vale ${t.vale}, ${nomeDoAjudante(e, t.ajudante)})`).join('')}`);
    }
  }
  let [pedidos, vendas, cheio, voltas] = [0, 0, 0, 0];
  const rendeu = comeco.gente!.ajudantes.map(() => 0);
  for (let s = 10; s <= minutos * 60; s += 10) {
    const r = regras.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 });
    for (const x of r.eventos) {
      if (x.tipo === 'pedidoPago') pedidos++;
      if (x.tipo === 'caminhoneteVoltou') vendas += x.moedas;
    }
    r.estado.gente!.ajudantes.forEach((a, i) => (rendeu[i]! += Number(a.feito > e.gente!.ajudantes[i]!.feito)));
    e = r.estado;
    cheio += Number(somar(e.negocio!.paiol) >= cabeNoPaiol(e.negocio!) * 0.98);
    voltas++;
  }
  const media = (100 * rendeu.reduce((a, b) => a + b, 0)) / (voltas * rendeu.length);
  console.log(`${repartir ? 'Depois de Repartir' : 'Como está'}, ${minutos} min: ${((pedidos * 60) / minutos).toFixed(1)} pedidos por hora, ${Math.round(vendas / minutos)} de venda por minuto, ${Math.round((e.moedas - comeco.moedas) / minutos)} de lucro, gente trabalhando ${media.toFixed(0)}%, ${rendeu.filter((n) => n < voltas * 0.2).length} quase paradas, paiol cheio ${Math.round((100 * cheio) / voltas)}% do tempo`);
  console.log('  quadro:', e.negocio!.quadro.map((v) => Object.entries(v.pedido.itens).map(([p, n]) => `${p} ${(e.negocio!.paiol as Record<string, number>)[p] ?? 0}/${n}`).join(' ')).join(' | '));
}
