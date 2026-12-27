import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Regras do CLAUDE.md que dá para conferir lendo o código. Vale também para as pastas que ainda vão nascer. */
const PUROS = globSync([
  'src/contratos/**/*.ts',
  'src/regras/**/*.ts',
  'src/dados/**/*.ts',
  'src/mundo/gerador.ts',
  'src/provisorio/{regras,gerador}.ts',
]);

const codigo = (arquivo: string) =>
  readFileSync(arquivo, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

describe('fronteiras', () => {
  it.each(PUROS)('%s não lê relógio, não sorteia e não conhece a tela', (arquivo) => {
    const texto = codigo(arquivo);
    expect(texto).not.toMatch(/Date\.now|new Date\b|performance\.|Math\.random|crypto\.|setTimeout|setInterval/);
    expect(texto).not.toMatch(/\b(document|window|navigator|localStorage|indexedDB)\./);
    expect(texto).not.toMatch(/from '(pixi\.js|.*\/(mundo|mao|tela|som|salvar)(\/.*)?)'/);
  });

  it('achou os arquivos', () => {
    expect(PUROS.length).toBeGreaterThan(15);
  });
});
