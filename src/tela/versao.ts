/**
 * VERSÃO NOVA E JOGO SEM INTERNET
 *
 * O arquivo `sem-internet.js` (montado pelo `vite.config.ts` a partir do que está nesta pasta) guarda
 * o jogo inteiro no aparelho. Quando há versão nova, ela é baixada por trás e ESPERA: quem está jogando
 * continua na antiga até tocar em "Atualizar" ou fechar o jogo. Nada recarrega sozinho.
 */
export interface GuardaDaVersao {
  /** Troca já, recarregando. Só faz sentido depois do aviso. */
  atualizar(): void;
  parar(): void;
}

const CONFERIR_A_CADA_MS = 30 * 60_000;

export function vigiarVersao(aoChegar: () => void): GuardaDaVersao {
  // No desenvolvimento não há arquivo montado, e guardar cópia só atrapalharia.
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return { atualizar: () => location.reload(), parar() {} };

  let registro: ServiceWorkerRegistration | null = null;
  let relogio: ReturnType<typeof setInterval> | undefined;
  let pediu = false;

  const seEsperando = () => {
    // Sem ninguém no comando é a primeira visita: não é versão nova, é a única.
    if (registro?.waiting && navigator.serviceWorker.controller) aoChegar();
  };
  const conferir = () => {
    if (document.visibilityState === 'visible' && navigator.onLine) registro?.update().catch(() => {}); // sem internet: fica para a próxima
  };
  const aoTrocar = () => {
    if (pediu) location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', aoTrocar);
  // Registrar vai à rede procurar versão nova. Sem internet, basta o que já está no aparelho.
  const guardado = navigator.onLine
    ? navigator.serviceWorker.register('./sem-internet.js', { updateViaCache: 'none' })
    : navigator.serviceWorker.getRegistration();
  guardado
    .then((r) => {
      if (!r) return;
      registro = r;
      seEsperando();
      r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', seEsperando));
      relogio = setInterval(conferir, CONFERIR_A_CADA_MS);
      document.addEventListener('visibilitychange', conferir);
    })
    .catch((erro: unknown) => console.info('O jogo não vai abrir sem internet neste navegador', erro));

  return {
    atualizar() {
      pediu = true;
      if (registro?.waiting) registro.waiting.postMessage('trocar');
      else location.reload();
    },
    parar() {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', conferir);
      navigator.serviceWorker.removeEventListener('controllerchange', aoTrocar);
    },
  };
}
