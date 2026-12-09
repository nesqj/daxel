import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Duas páginas: o painel do lojista (index.html, em "/") e o catálogo público (catalogo.html, em "/<endereço da loja>").
// No computador (npm run dev), qualquer endereço que não seja arquivo abre o catálogo, igual à Vercel (vercel.json).
export const paginaDoCatalogo = {
  name: 'pagina-do-catalogo',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const caminho = (req.url || '').split('?')[0]
      if (/^\/[a-z0-9-]{3,40}\/?$/.test(caminho) && req.headers.accept?.includes('text/html')) req.url = '/catalogo.html' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '')
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), paginaDoCatalogo],
  build: {
    rollupOptions: {
      input: { painel: resolve(import.meta.dirname, 'index.html'), catalogo: resolve(import.meta.dirname, 'catalogo.html') },
    },
  },
})
