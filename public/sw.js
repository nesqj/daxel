// Service worker do painel do lojista: permite instalar na tela de início e abrir mesmo sem internet
// (busca sempre a versão nova; se estiver sem conexão, usa a última cópia guardada).
// As páginas dos catálogos (daxel.../<loja>) não passam por aqui: sempre vêm da internet.
const CACHE = 'daxel-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
))

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  // página de catálogo (qualquer endereço que não seja o painel nem um arquivo): deixa o navegador cuidar
  if (req.mode === 'navigate' && url.pathname !== '/' && url.pathname !== '/index.html') return
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copia = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copia))
        }
        return res
      })
      .catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('/') : undefined))),
  )
})
