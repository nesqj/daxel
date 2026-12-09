// Modo de exemplo: qualquer e-mail e senha entram (nada sai do navegador)
export const SENHA_MINIMA = 8
const CHAVE = 'exemplo-sessao'
const ouvintes = new Set()
const sessaoDe = (email, nome) => ({ usuario: { id: 'u-' + email.toLowerCase().replace(/[^a-z0-9]/g, ''), email: email.toLowerCase(), nome: nome || '' } })

export async function obterSessao() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) } catch { return null }
}
export function aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f) }
export async function entrar({ email }) {
  const s = sessaoDe(email.trim() || 'lojista@exemplo.com')
  localStorage.setItem(CHAVE, JSON.stringify(s))
  return s
}
export async function cadastrar({ nome, email }) {
  const s = sessaoDe(email.trim(), nome)
  localStorage.setItem(CHAVE, JSON.stringify(s))
  return s
}
export async function sair() {
  localStorage.removeItem(CHAVE)
  ouvintes.forEach((f) => f('SIGNED_OUT', null))
}
export async function enviarRecuperacao() {}
export async function trocarSenha() {}
