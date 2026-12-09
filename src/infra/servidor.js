// Chamadas às funções de servidor da Vercel (pasta api/), levando o login de quem está usando.
// Camada de infraestrutura: as telas não falam com o Supabase nem com a internet direto, passam por aqui.
import { supabase } from './supabase.js'

// POST (ou GET) em /api/<caminho>. Devolve { ok, dados } com a resposta em JSON (dados = null se não veio JSON).
// Sem internet, o fetch lança erro: quem chama decide a mensagem.
export async function chamarServidor(caminho, corpo, metodo = 'POST') {
  const { data } = await supabase.auth.getSession()
  const r = await fetch('/api/' + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token || ''}` },
    body: metodo === 'GET' ? undefined : JSON.stringify(corpo || {}),
  })
  const dados = await r.json().catch(() => null)
  return { ok: r.ok, dados }
}
