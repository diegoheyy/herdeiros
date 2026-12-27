import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Código curto do commit. Aparece no medidor e em `versao.json`, para o aviso "tem versão nova". */
function versaoAtual(): string {
  const doGitHub = process.env['GITHUB_SHA'];
  if (doGitHub) return doGitHub.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

const versao = versaoAtual();

function gravarVersao(): Plugin {
  return {
    name: 'herdeiros-versao',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify({ versao }) });
    },
  };
}

/**
 * Escreve `sem-internet.js` com a lista de tudo que foi montado, inclusive `public/`. A marca sai do
 * conteúdo: mudou qualquer arquivo, o navegador percebe que há versão nova.
 */
function semInternet(): Plugin {
  return {
    name: 'herdeiros-sem-internet',
    apply: 'build',
    writeBundle({ dir }) {
      const pasta = dir!;
      const arquivos = globSync('**/*.*', { cwd: pasta })
        .map((a) => a.replaceAll('\\', '/'))
        .filter((a) => !['index.html', 'versao.json', 'sem-internet.js'].includes(a) && !a.endsWith('.map'))
        .sort();
      const marca = createHash('sha256');
      for (const a of ['index.html', ...arquivos]) marca.update(a).update(readFileSync(join(pasta, a)));
      const modelo = readFileSync('src/tela/sem-internet.js', 'utf8');
      writeFileSync(
        join(pasta, 'sem-internet.js'),
        modelo
          .replace('__MARCA__', marca.digest('hex').slice(0, 12))
          .replace("['__ARQUIVOS__']", JSON.stringify(['./', ...arquivos])),
      );
    },
  };
}

export default defineConfig({
  // Relativo: o mesmo pacote abre na raiz (desenvolvimento) e em /herdeiros/ (GitHub Pages),
  // e continua valendo se o nome do repositório mudar.
  base: './',
  define: { __VERSAO__: JSON.stringify(versao) },
  plugins: [gravarVersao(), semInternet()],
  test: {
    include: ['testes/unitarios/**/*.test.ts'],
  },
});
