// Busca o catálogo público de uma loja (sem login) e monta o endereço das fotos.
// Usa só fetch (sem a biblioteca do Supabase): a página do cliente fica bem mais leve.
const URL_BASE = import.meta.env.VITE_SUPABASE_URL
const CHAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const configurado = Boolean(URL_BASE && CHAVE)

// devolve { loja, categorias, produtos } ou null (loja não existe ou está fora do ar)
export async function buscarCatalogo(endereco) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/catalogo_publico?endereco=${encodeURIComponent(endereco)}`, {
    headers: { apikey: CHAVE, Accept: 'application/json' },
  })
  if (!r.ok) throw new Error('rede')
  return r.json()
}

export const urlFoto = (caminho) => (caminho ? `${URL_BASE}/storage/v1/object/public/catalogo/${caminho}` : '')

// conta um acontecimento para as estatísticas da loja (visita, produto visto, pedido, toque no WhatsApp).
// Não manda nada sobre a pessoa; se falhar, ninguém percebe. keepalive: chega mesmo se a página for trocada pelo WhatsApp.
export function registrar(loja, evento, produto = '') {
  try {
    fetch(`${URL_BASE}/rest/v1/rpc/registrar_evento`, {
      method: 'POST', keepalive: true,
      headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ loja, evento, produto }),
    }).catch(() => {})
  } catch { /* sem internet */ }
}
