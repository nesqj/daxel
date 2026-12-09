// Modo de exemplo (npm run exemplo): o app funciona sem banco de dados, com uma loja fictícia guardada no navegador.
// Serve só para testar as telas. Troca a ligação com o Supabase pelos arquivos da pasta exemplo/.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { paginaDoCatalogo } from './vite.config.js'

const TROCAS = { 'infra/supabase.js': 'supabase.js', 'infra/auth.js': 'auth.js', 'infra/banco.js': 'banco.js', 'infra/servidor.js': 'servidor.js', 'catalogo/dados.js': 'dados.js' }
const pasta = resolve(import.meta.dirname, 'exemplo')
const BARRA = String.fromCharCode(92) // a barra invertida dos caminhos do Windows

export default defineConfig({
  plugins: [react(), paginaDoCatalogo, {
    name: 'modo-exemplo', enforce: 'pre',
    async resolveId(id, de) {
      if (!de || de.replaceAll(BARRA, '/').includes('/exemplo/')) return null
      const r = await this.resolve(id, de, { skipSelf: true })
      const caminho = r?.id?.replaceAll(BARRA, '/') || ''
      const troca = Object.keys(TROCAS).find((k) => caminho.endsWith('/src/' + k))
      return troca ? resolve(pasta, TROCAS[troca]) : null
    },
  }],
})
