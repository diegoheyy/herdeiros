import { describe, expect, it } from 'vitest';
import { limparNome, nomeDoAjudante, nomeOriginal, NOMES_DOS_AJUDANTES, type Ajudante, type Estado, type TempoDeJogo } from '../../src/contratos';
import { gerarLote } from '../../src/mundo/gerador';
import { criarRegras } from '../../src/regras';
import { FORMATO_ATUAL } from '../../src/salvar';
import { desempacotar, empacotar } from '../../src/salvar/formato';

const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
const COMECO = 1_800_000_000_000;

const um: Ajudante = { funcao: null, cultura: 'alface', area: [], nivel: 0, vendeAcimaDe: 80, tarefa: null, terminaEm: COMECO as TempoDeJogo, cursor: 0, feito: 0, contratadoEm: COMECO as TempoDeJogo };
const fazenda = (quantos: number): Estado => ({ ...regras.estadoInicial(7, COMECO), gente: { alojamento: 0, ajudantes: Array.from({ length: quantos }, () => um) } });
const renomear = (e: Estado, ajudante: number, nome: string) => regras.aplicar(e, { tipo: 'renomear', em: COMECO, ajudante, nome }).estado;

describe('nomes', () => {
  it('não repetem, são os mesmos ao reabrir e os oito primeiros não mudaram', () => {
    for (const semente of [1, 7, 123_456]) {
      const nomes = Array.from({ length: 2500 }, (_, i) => nomeOriginal(semente, i));
      expect(new Set(nomes).size).toBe(nomes.length);
      expect(nomes.slice(0, 8)).toEqual(NOMES_DOS_AJUDANTES);
      expect(nomes.slice(0, 200).every((n) => Array.from(n).length <= 14 && limparNome(n) === n)).toBe(true);
      expect(nomeOriginal(semente, 150)).toBe(nomes[150]);
    }
    expect(nomeOriginal(1, 20)).not.toBe(nomeOriginal(2, 20));
  });

  it('o nome trocado é guardado só quando trocado, e vazio volta ao de nascença', () => {
    const e = renomear(fazenda(10), 9, '  Maria   das  Dores Aparecida  ');
    expect(nomeDoAjudante(e, 9)).toBe('Maria das Dore');
    expect(e.gente!.ajudantes.filter((a) => a.nome !== undefined)).toHaveLength(1);
    const reaberto = desempacotar(JSON.parse(JSON.stringify(empacotar(e, COMECO, FORMATO_ATUAL))), FORMATO_ATUAL);
    expect(nomeDoAjudante(reaberto, 9)).toBe('Maria das Dore');
    const volta = renomear(reaberto, 9, '   ');
    expect(volta.gente!.ajudantes[9]).not.toHaveProperty('nome');
    expect(nomeDoAjudante(volta, 9)).toBe(nomeOriginal(7, 9));
    expect(renomear(volta, 0, 'Zé').gente!.ajudantes[0]).not.toHaveProperty('nome'); // o de nascença não se guarda
  });

  it('quem vem da versão publicada continua com o nome que tinha', () => {
    const salvo = empacotar(fazenda(10), COMECO, FORMATO_ATUAL);
    const e = desempacotar({ ...JSON.parse(JSON.stringify(salvo)), versao: 5 }, FORMATO_ATUAL);
    expect([0, 7, 8, 9].map((i) => nomeDoAjudante(e, i))).toEqual(['Zé', 'Lico', 'Ajudante 9', 'Ajudante 10']);
  });
});
