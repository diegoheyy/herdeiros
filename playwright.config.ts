import { defineConfig } from '@playwright/test';

/** Cada chat usa a sua, para dois testes ao mesmo tempo não brigarem: `PORTA_TELA=8813 npm run teste:tela`. */
const PORTA = Number(process.env['PORTA_TELA'] ?? 8811);
const ENDERECO = `http://localhost:${PORTA}/herdeiros/`;

const celular = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

/** Testa o pacote montado, servido na mesma pasta que o GitHub Pages usa. */
export default defineConfig({
  testDir: 'testes/tela',
  fullyParallel: true,
  // A placa de vídeo é simulada, e a máquina do GitHub varia: o mesmo teste já levou de 7 a 60 s em 2026-12-27.
  timeout: process.env['CI'] ? 180_000 : 60_000,
  expect: { timeout: process.env['CI'] ? 15_000 : 5_000 },
  forbidOnly: Boolean(process.env['CI']),
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: ENDERECO,
    browserName: 'chromium',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'celular-pequeno-360x640', use: { ...celular, viewport: { width: 360, height: 640 } } },
    { name: 'celular-em-pe-390x844', use: { ...celular, viewport: { width: 390, height: 844 } } },
    { name: 'celular-deitado-844x390', use: { ...celular, viewport: { width: 844, height: 390 } } },
    { name: 'computador-1920x1080', use: { viewport: { width: 1920, height: 1080 } } },
  ],
  webServer: {
    command: `vite build && vite preview --base /herdeiros/ --port ${PORTA} --strictPort`,
    url: ENDERECO,
    reuseExistingServer: false,
  },
});
