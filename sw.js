// Keep only this installation's static app files. Never intercept Supabase,
// shared links, confirmation links with parameters, or user uploads.
const scope = self.registration.scope
const cacheName = 'photocard-shell-v1'
const home = new URL('./', scope).href
const assetBase = new URL('./assets/', scope).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const page = await fetch(home, {cache:'reload'})
    if (!page.ok) throw Error('Unable to fetch app')
    const html = await page.clone().text()
    const assets = [...html.matchAll(/(?:href|src)="(\.\/assets\/[^"]+)"/g)]
      .map(match => new URL(match[1], home).href)
    const cache = await caches.open(cacheName)
    await cache.addAll([...assets, new URL('./binder-192.png',home).href])
    await cache.put(home, page)
  })())
})

self.addEventListener('fetch', event => {
  const {request} = event
  if (request.method !== 'GET') return
  if (request.url === home && request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(home, response.clone())
        return response
      } catch {
        return await cache.match(home, {ignoreVary:true}) || Response.error()
      }
    })())
  } else if ((request.url.startsWith(assetBase) && ['style','script'].includes(request.destination)) || request.url === new URL('./binder-192.png', home).href) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      const cached = await cache.match(request, {ignoreVary:true})
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    })())
  }
})

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
