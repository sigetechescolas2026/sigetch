self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Opcional: atualiza o cache com a resposta válida
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open('sigetech-cache-v1').then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      })
      .catch(() => {
        // Se a rede falhar, tenta devolver do cache
        return caches.match(event.request).then((cached) => {
          return cached || caches.match('./index.html');
        });
      })
  );
});