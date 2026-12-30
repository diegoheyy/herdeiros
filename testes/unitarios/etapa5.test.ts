import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chaveDoLote, comoTempoDeJogo, lotesDoJogador, type Acao, type ChaveQuarto, type EnderecoQuadrado, type Estado } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { ligacao } from '../../src/regras/campo';
import { somar } from '../../src/regras/paiol';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar, type ProgressoBruto } from '../../src/salvar/formato';
import { congelar } from './apoio';

const hoje = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true });
const bruto = JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')) as ProgressoBruto;
const fazenda = () => congelar(desempacotar(bruto, FORMATO_ATUAL));
const inicio = () => {
  const e = fazenda();
  return { estado: e, em: e.relogio.ultimaHora - e.relogio.ajuste };
};

/** Moedas mais o que está guardado, a caminho e no cesto, pelo preço comum. */
function riqueza(e: Estado): number {
  const valor = (itens: Partial<Record<string, number>> = {}) => Object.entries(itens).reduce((s, [p, n]) => s + regras.precoDeVenda(p as never) * n!, 0);
  return e.moedas + valor(e.cesto) + valor(e.negocio?.paiol) + (e.viagem?.moedas ?? 0) + (e.campo?.viagemDaCarreta?.moedas ?? 0);
}

function passar(r: typeof regras, estado: Estado, de: number, segundos: number, passo = 10): Estado {
  let e = estado;
  for (let s = passo; s <= segundos; s += passo) e = r.aplicar(e, { tipo: 'passarTempo', em: de + s * 1000 }).estado;
  return e;
}

/** Uma estrada que desce pelas colunas do meio de cada lote do jogador. */
function tracado(e: Estado): EnderecoQuadrado[] {
  const alvos: EnderecoQuadrado[] = [];
  const lotes = lotesDoJogador(e);
  const minX = Math.min(...lotes.map((l) => l.x));
  const maxX = Math.max(...lotes.map((l) => l.x));
  const minY = Math.min(...lotes.map((l) => l.y));
  const maxY = Math.max(...lotes.map((l) => l.y));
  for (let x = minX * 12; x < (maxX + 1) * 12; x++) alvos.push({ x, y: 0 });
  for (let lx = minX; lx <= maxX; lx++) for (let y = minY * 12; y < (maxY + 1) * 12; y++) alvos.push({ x: lx * 12 + 6, y });
  return alvos;
}

describe('etapa 5 na fazenda de verdade', () => {
  it('converte sem mudar o que cada ajudante faz', () => {
    const { estado, em } = inicio();
    const novo = regras.aplicar(estado, { tipo: 'passarTempo', em }).estado;
    expect(novo.campo!.setores).toEqual([]); // quem cria área é o jogador
    estado.gente!.ajudantes.forEach((a, i) => {
      const b = novo.gente!.ajudantes[i]!;
      expect([b.funcao, b.cultura]).toEqual([a.funcao, a.cultura]);
      expect(b.area.length ? b.area : ['0,0:0', '0,0:1', '0,0:2', '0,0:3']).toEqual(a.area.length ? a.area : ['0,0:0', '0,0:1', '0,0:2', '0,0:3']);
    });
    const salvo = empacotar(novo, 1, FORMATO_ATUAL);
    expect(salvo.versao).toBe(12);
    expect(desempacotar(JSON.parse(JSON.stringify(salvo)), FORMATO_ATUAL)).toEqual(novo);
  });

  it('na fazenda do Diego a carreta divide as vendas com a caminhonete, sem render menos', () => {
    const dele = JSON.parse(readFileSync('testes/progressos/v10-exemplo.json', 'utf8')) as ProgressoBruto & { salvoEm: number };
    const comFabrica = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
    const comCarreta = desempacotar(dele, FORMATO_ATUAL);
    const semCarreta: Estado = { ...comCarreta, campo: { ...comCarreta.campo!, carreta: null } };
    const viagens = (inicio: Estado) => {
      let [e, caminhonete, carreta] = [inicio, 0, 0];
      for (let s = 1; s <= 600; s++) {
        const r = comFabrica.aplicar(e, { tipo: 'passarTempo', em: dele.salvoEm + s * 1000 });
        e = r.estado;
        for (const x of r.eventos) if (x.tipo === 'caminhoneteSaiu') x.carreta ? carreta++ : caminhonete++;
      }
      return { caminhonete, carreta, fim: riqueza(e) };
    };
    const [com, sem] = [viagens(comCarreta), viagens(semCarreta)];
    expect(com.carreta).toBeGreaterThan(10);
    expect(Math.abs(com.carreta - com.caminhonete)).toBeLessThanOrEqual(2);
    expect(sem.carreta).toBe(0);
    expect(com.fim / sem.fim).toBeGreaterThan(0.99);
  }, 60_000);

  it('uma hora sem tocar rende pelo menos o mesmo que hoje', () => {
    const { estado, em } = inicio();
    const antes = passar(hoje, estado, em, 3600);
    const depois = passar(regras, estado, em, 3600);
    expect(riqueza(depois)).toBeGreaterThanOrEqual(riqueza(antes));
  });

  it('volta de 12 horas continua rápida', () => {
    const { estado, em } = inicio();
    // Tempo de processador, e a melhor de três: o que se mede é a conta, e não a fila de testes ao lado.
    const gasto = () => { const { user, system } = process.threadCpuUsage(); return (user + system) / 1000; };
    let ms = Infinity;
    for (let n = 0; n < 3; n++) {
      const t = gasto();
      regras.aplicar(estado, { tipo: 'passarTempo', em: em + 12 * 3600_000 });
      ms = Math.min(ms, gasto() - t);
    }
    // Sozinha leva uns 600 ms, e com a suíte toda ao lado, até 1550. O mesmo limite de `bichos.test.ts`, que mede a mesma volta.
    expect(ms).toBeLessThan(2500);
  }, 60_000);

  it('estrada, pomar, trator e carreta, com a mesma conta aberto e fechado', () => {
    const { estado, em } = inicio();
    let e = regras.aplicar(estado, { tipo: 'arrumarSetores', em }).estado;
    const fazer = (acao: object) => {
      const r = regras.aplicar(e, { em, ...acao } as Acao);
      e = r.estado;
      return r.eventos;
    };
    fazer({ tipo: 'abrirEstrada', alvos: tracado(e) });
    expect(e.campo!.estradas.length).toBeGreaterThan(50);
    expect(ligacao(e.campo!.estradas).bonus.size).toBeGreaterThan(20);
    fazer({ tipo: 'comprarTrator' });
    fazer({ tipo: 'comprarCarreta' });
    expect(e.campo!.tratores).toEqual([0]);
    expect(e.campo!.carreta).toBe(0);

    // Todos ocupados: o motorista sai de alguma equipe, com um pedido só.
    const setor = e.campo!.setores.find((s) => regras.painelDoSetor(e, s.id, comoTempoDeJogo(em))!.bonus > 0)!;
    expect(e.gente!.ajudantes.some((a) => a.funcao === null)).toBe(false);
    fazer({ tipo: 'ajudanteNoSetor', setor: setor.id, quem: 'trator', muda: 1 });
    expect(e.gente!.ajudantes.find((a) => a.funcao === 'trator')).toMatchObject({ setor: setor.id, trator: 0 });

    // Pomar num quarto, com uma laranjeira.
    const lote = lotesDoJogador(e).find((l) => l.x !== 0 || l.y !== 0)!;
    const quarto = `${chaveDoLote(lote)}:0` as ChaveQuarto;
    fazer({ tipo: 'criarSetor', setor: 'pomar', quartos: [quarto] });
    const canto = { x: lote.x * 12 + 1, y: lote.y * 12 + 1 };
    e = { ...e, lotes: { ...e.lotes, [chaveDoLote(lote)]: { ...e.lotes[chaveDoLote(lote)]!, quadrados: e.lotes[chaveDoLote(lote)]!.quadrados.map((q) => ({ ...q, planta: null })) } } };
    fazer({ tipo: 'plantarArvore', arvore: 'laranja', quadrado: canto });
    expect(e.campo!.arvores).toHaveLength(1);
    fazer({ tipo: 'repartirPessoas' });
    expect(e.gente!.ajudantes.some((a) => a.setor === e.campo!.setores.at(-1)!.id)).toBe(true);

    const aoVivo = passar(regras, e, em, 3600);
    const deUmaVez = regras.aplicar(e, { tipo: 'passarTempo', em: em + 3600_000 }).estado;
    expect(deUmaVez.moedas).toBe(aoVivo.moedas);
    expect(somar(deUmaVez.negocio!.paiol)).toBe(somar(aoVivo.negocio!.paiol));
    expect(deUmaVez.campo).toEqual(aoVivo.campo);
    expect(deUmaVez.lotes).toEqual(aoVivo.lotes);
    expect(empacotar(desempacotar(JSON.parse(JSON.stringify(empacotar(aoVivo, 1, FORMATO_ATUAL))), FORMATO_ATUAL), 1, FORMATO_ATUAL)).toEqual(empacotar(aoVivo, 1, FORMATO_ATUAL));
  });
});
