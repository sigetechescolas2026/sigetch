// =====================================================================
// SIGE-Tech - Service Worker Atualizado (Limpeza de Cache + Network-First)
// =====================================================================

const CACHE_NAME = 'sigetech-cache-v4';

// Apenas os arquivos essenciais que existem no seu repositório atual
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-app.svg',
  './brasao-sp.jpg',
  './sala-do-futuro.png'
];

// 1. INSTALAÇÃO: Baixa os novos arquivos e força a ativação imediata
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Usa addAll individualizado para não travar a instalação se algum arquivo opcional falhar
      return Promise.allSettled(
        CORE_ASSETS.map(url => cache.add(url))
      );
    })
  );
});

// 2. ATIVAÇÃO: Apaga TODOS os caches antigos (v1, v2, v3, etc.)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Removendo cache antigo:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim()) // Assume o controle de todas as abas abertas
  );
});

// 3. INTERCEPTAÇÃO DE REQUISIÇÕES: Estratégia Network-First
self.addEventListener('fetch', event => {
  // Ignora requisições que não sejam GET (ex: POST para o Supabase) ou extensões do navegador
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        // Se a rede responder com sucesso, atualiza o cache com a versão mais nova
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Fallback offline: retorna do cache se estiver sem internet
        return caches.match(event.request).then(cachedResponse => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});