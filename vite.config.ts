import { execSync } from 'node:child_process';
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

export default defineConfig({
  // Relativo: o mesmo pacote abre na raiz (desenvolvimento) e em /herdeiros/ (GitHub Pages),
  // e continua valendo se o nome do repositório mudar.
  base: './',
  define: { __VERSAO__: JSON.stringify(versao) },
  plugins: [gravarVersao()],
  test: {
    include: ['testes/unitarios/**/*.test.ts'],
  },
});
