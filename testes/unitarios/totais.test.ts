import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { criarJogo, type Acao, type Estado, type IdProduto, type Produtos } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const seed = () => JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')) as { salvoEm: number };
const somar = (q: Produtos | undefined) => Object.values(q ?? {}).reduce((s, n) => s + n, 0);
const faz = (e: Estado, acao: object): Estado => regras.aplicar(e, acao as Acao).estado;

describe('totais', () => {
  it('conta o que o jogador colhe, só soma o vendido quando a caminhonete volta, e o desfazer desfaz a conta', () => {
    let em = 1000;
    const jogo = criarJogo(regras, regras.estadoInicial(1, em));
    const fazer = (acao: object, espera = 10) => jogo.executar({ em: (em += espera), ...acao } as Acao);
    const alvos = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
    for (const acao of [{ tipo: 'limpar', alvos }, { tipo: 'preparar', alvos }, { tipo: 'plantar', alvos, cultura: 'alface' }]) fazer(acao);
    expect(jogo.estado.totais).toEqual({ desde: 1000, produzido: {}, vendido: {}, recebido: 0 });
    jogo.comecarGesto();
    fazer({ tipo: 'colher', alvos }, 600_000);
    const colhido = jogo.estado.cesto.alface!;
    expect(colhido).toBeGreaterThan(0);
    expect(jogo.estado.totais).toEqual({ desde: 1000, produzido: { alface: colhido }, vendido: {}, recebido: 0 });

    jogo.desfazer((em += 10));
    expect(jogo.estado.totais).toEqual({ desde: 1000, produzido: {}, vendido: {}, recebido: 0 });
    fazer({ tipo: 'colher', alvos });
    const antes = jogo.estado.moedas;
    fazer({ tipo: 'vender' });
    expect(somar(jogo.estado.totais!.vendido)).toBe(0);
    fazer({ tipo: 'passarTempo' }, 3_600_000);
    expect(jogo.estado.totais!.vendido).toEqual({ alface: colhido });
    expect(jogo.estado.totais!.recebido).toBe(jogo.estado.moedas - antes);
  });

  it('na fazenda do Diego, uma noite fechada soma o mesmo que aberta, e fecha com o que há no paiol', () => {
    const bruto = seed();
    const antes = desempacotar(bruto as never, FORMATO_ATUAL);
    expect(antes.totais).toMatchObject({ produzido: {}, vendido: {}, recebido: 0 });
    const fim = bruto.salvoEm + 2 * 3_600_000;
    const fechado = faz(antes, { tipo: 'passarTempo', em: fim });
    let aberto = antes;
    for (let em = bruto.salvoEm + 5000; em < fim; em += 5000) aberto = faz(aberto, { tipo: 'passarTempo', em });
    aberto = faz(aberto, { tipo: 'passarTempo', em: fim });
    expect(somar(fechado.totais!.produzido)).toBeGreaterThan(500);
    // De perto e de longe a conta é a mesma, a não ser pelo que o jogo já decide diferente com ele aberto.
    expect(somar(aberto.totais!.produzido) / somar(fechado.totais!.produzido)).toBeCloseTo(1, 1);

    // Nada aparece do nada: o que há guardado, mais o que saiu, veio do que havia ou do que se produziu.
    for (const depois of [fechado, aberto]) {
      const naEstrada = (e: Estado, p: IdProduto) => (e.viagem?.itens[p] ?? 0) + (e.campo?.viagemDaCarreta?.itens[p] ?? 0);
      const guardado = (e: Estado, p: IdProduto) => (e.cesto[p] ?? 0) + (e.negocio?.paiol[p] ?? 0) + naEstrada(e, p);
      const { produzido, vendido, recebido } = depois.totais!;
      expect(recebido).toBeGreaterThan(0);
      for (const p of Object.keys({ ...produzido, ...vendido }) as IdProduto[]) {
        // O que falta para fechar é ração e ingrediente: nunca pode sobrar.
        expect(guardado(depois, p) + (vendido[p] ?? 0), p).toBeLessThanOrEqual(guardado(antes, p) + (produzido[p] ?? 0));
      }
      // Ovo, queijo e fruta ninguém gasta em outra coisa além das fábricas: sem fábrica que use ovo, a conta é exata.
      const receitas = depois.industria?.fabricas.map((f) => f.tipo) ?? [];
      if (receitas.every((f) => f === 'moinho')) for (const p of ['ovo', 'leite', 'laranja'] as const) expect(guardado(depois, p) + (vendido[p] ?? 0), p).toBe(guardado(antes, p) + (produzido[p] ?? 0));
    }
  }, 60_000);

  it('vai e volta no progresso salvo, e fazenda antiga começa a contar do que estava guardado', () => {
    const bruto = seed();
    const depois = faz(desempacotar(bruto as never, FORMATO_ATUAL), { tipo: 'passarTempo', em: bruto.salvoEm + 600_000 });
    expect(depois.totais!.recebido).toBeGreaterThan(0);
    expect(desempacotar(JSON.parse(JSON.stringify(empacotar(depois, bruto.salvoEm + 600_000, FORMATO_ATUAL))), FORMATO_ATUAL).totais).toEqual(depois.totais);
  });
});
