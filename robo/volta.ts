import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Acao, Estado } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';

/** `npm run robo volta`: quanto custa a conta de voltar depois de 12 horas, na fazenda de verdade. */
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true, etapa7: true });

export function medirVolta(): void {
  for (const versao of [11, 12]) {
    const salvo: Estado = desempacotar(JSON.parse(readFileSync(`testes/progressos/v${versao}-exemplo.json`, 'utf8')), FORMATO_ATUAL);
    for (const horas of [1, 12]) {
      const em = salvo.relogio.ultimaHora + horas * 3_600_000;
      const comeco = process.cpuUsage();
      const { estado } = regras.aplicar(salvo, { tipo: 'passarTempo', em } as Acao);
      const { user, system } = process.cpuUsage(comeco);
      console.log(`v${versao}, ${horas} h fora: ${((user + system) / 1000).toFixed(0)} ms de processador; fazenda ${createHash('md5').update(JSON.stringify(estado)).digest('hex').slice(0, 8)}`);
    }
  }
}
