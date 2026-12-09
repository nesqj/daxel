// Link de indicação (?indicacao=CODIGO): guarda o código até a loja da pessoa existir e tira do endereço
import { aviso } from '../componentes/avisos-tela.jsx'
import { usarIndicacao } from '../casos-de-uso/cobranca.js'
import { t } from '../i18n.js'

const INDICACAO = 'daxel-indicacao'
try {
  const u = new URL(window.location.href)
  const c = u.searchParams.get('indicacao')
  if (c) {
    localStorage.setItem(INDICACAO, c.trim().toUpperCase().slice(0, 20))
    u.searchParams.delete('indicacao')
    window.history.replaceState(null, '', u.pathname + u.search + u.hash)
  }
} catch { /* sem acesso */ }

// a loja já existe: registra quem indicou (o banco recusa indicação inválida)
export function usarIndicacaoGuardada(loja) {
  let codigo = null
  try { codigo = localStorage.getItem(INDICACAO) } catch { /* sem acesso */ }
  if (!codigo || !loja?.id) return
  usarIndicacao(loja.id, codigo).then((r) => {
    try { localStorage.removeItem(INDICACAO) } catch { /* sem acesso */ }
    if (r === 'ok') aviso.ok(t('Indicação registrada.'), t('Quem indicou você vai ganhar um desconto quando você assinar.'))
  }, () => { /* sem internet ou banco sem o programa: tenta de novo na próxima vez */ })
}
