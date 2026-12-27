// Guarda o jogo no aparelho. É um modelo: o vite.config.ts preenche MARCA e ARQUIVOS na montagem.
const MARCA = '__MARCA__';
const ARQUIVOS = ['__ARQUIVOS__'];

// Outros jogos moram no mesmo endereço (github.io) e dividem este armário: só se mexe no que é nosso.
const NOSSO = 'herdeiros-';
const GAVETA = NOSSO + MARCA;

self.addEventListener('install', (evento) => {
  // "reload" passa por cima do cache comum do navegador, que era o que segurava versão velha.
  evento.waitUntil(caches.open(GAVETA).then((g) => g.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome.startsWith(NOSSO) && nome !== GAVETA) await caches.delete(nome);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (evento) => {
  if (evento.data === 'trocar') self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || !pedido.url.startsWith(self.registration.scope)) return;
  evento.respondWith(
    (async () => {
      const gaveta = await caches.open(GAVETA);
      const guardado = await gaveta.match(pedido.mode === 'navigate' ? './' : pedido, { ignoreSearch: true, ignoreVary: true });
      return guardado ?? fetch(pedido);
    })(),
  );
});
