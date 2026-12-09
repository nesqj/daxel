// O app publicado mudou desde que esta tela abriu? Compara o arquivo principal do app que está rodando
// com o que o servidor entrega agora (cada versão publicada tem um nome de arquivo diferente).
export async function temVersaoNova() {
  const atual = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src')
  if (!atual) return false // modo de desenvolvimento: não há versão publicada para comparar
  try {
    const html = await (await fetch('/', { cache: 'no-store' })).text()
    const nova = html.match(/<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+)"/)?.[1]
    return !!nova && nova !== atual
  } catch {
    return false
  }
}

// ao recarregar para pegar a versão nova, volta para a mesma tela
const CHAVE = 'aba-ao-recarregar'
export function guardarTela(aba) { try { sessionStorage.setItem(CHAVE, aba) } catch { /* sem acesso */ } }
export function telaGuardada() {
  try { const a = sessionStorage.getItem(CHAVE); sessionStorage.removeItem(CHAVE); return a } catch { return null }
}
