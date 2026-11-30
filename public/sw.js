const CACHE = 'chadivi-pilot-v2'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['/', '/manifest.webmanifest', '/icons/book.svg'])))
  self.skipWaiting()
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))))
  self.clients.claim()
})
self.addEventListener('message', event => {
  if (event.data === 'CLEAR_PRIVATE') event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => caches.delete(key)))))
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  // Never cache API, authenticated dashboard, admin, RSC, photos, or audio input.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.search || event.request.headers.has('rsc')) return
  const shell = url.pathname === '/' || url.pathname === '/dashboard' || url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/audio/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest'
  if (!shell) return
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && !response.headers.get('cache-control')?.includes('private')) {
      const copy = response.clone()
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)))
    }
    return response
  }).catch(async () => (await caches.match(event.request)) || Response.error()))
})
