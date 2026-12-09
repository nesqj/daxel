// Modo de exemplo: imita as funções de servidor da Vercel (pasta api/) sem Stripe nem Asaas de verdade.
// "Assinar" ou "Pagar agora" já marca a loja como paga (nada é cobrado) e volta para o painel.
import { esperar } from './armazem.js'
import { _exemplo as B } from './banco.js'
import { registrarPagamento } from './cobranca.js'

const ok = (dados) => ({ ok: true, dados })
const falha = (erro, status = 400) => ({ ok: false, status, dados: { erro } })

export async function chamarServidor(caminho, corpo = {}) {
  await esperar()
  const d = B.lerTudo()
  const acao = caminho.replace(/^cobranca\//, '')
  if (acao === 'status') {
    if (!B.admin(d)) return falha('sem-permissao', 403)
    return ok({ servidor: true, segredo: { cadastrado: true, confere: true }, stripe: { chave: true, teste: true }, asaas: { chave: true, teste: true }, origem: window.location.origin })
  }
  if (acao === 'conectar') {
    if (!B.admin(d)) return falha('sem-permissao', 403)
    if (!d.cob.provedor) return falha('sem-provedor')
    const url = window.location.origin + '/api/cobranca/webhook-' + d.cob.provedor
    Object.assign(d.cob, { modo_teste: true, conectado_em: new Date().toISOString(), webhook_url: url })
    B.auditar(d, null, 'cobranca.conectada', d.cob.provedor + ' (teste)'); B.gravar(d)
    return ok({ ok: true, modo_teste: true, webhook_url: url, manual: null })
  }
  if (acao === 'pagar') {
    const l = corpo.loja
    if (!l || !B.podePagar(d, l)) return falha('sem-permissao', 403)
    if (!d.cob.ligada) return falha('cobranca-desligada')
    if (!d.cob.provedor) return falha('sem-provedor')
    const a = d.assinaturas[l]
    if (!a?.plano_id || a.isenta) return falha('loja-isenta')
    const doc = String(corpo.cpfCnpj || d.cadastros?.[l]?.cnpj || '').replace(/\D/g, '')
    if (d.cob.provedor === 'asaas' && !a.assinatura_ref && doc.length !== 11 && doc.length !== 14) return falha('cpf-cnpj')
    // exemplo: o "provedor" confirma na hora
    a.assinatura_ref ||= 'sub_exemplo_' + l
    a.provedor = d.cob.provedor
    a.cancelada_em = null
    const ate = registrarPagamento(d, l, { provedor: d.cob.provedor, auditar: B.auditar })
    B.auditar(d, l, 'cobranca.pago', d.cob.provedor + ' até ' + new Date(ate).toLocaleDateString('pt-BR'))
    B.gravar(d)
    return ok({ url: window.location.origin + window.location.pathname + '?cobranca=ok' })
  }
  if (acao === 'sincronizar') return ok({ ok: true })
  if (acao === 'descontos') {
    if (!B.admin(d)) return falha('sem-permissao', 403)
    let aplicados = 0
    for (const c of d.creditos.filter((x) => !x.aplicado_em)) {
      const a = d.assinaturas[c.loja_id]
      if (!a?.assinatura_ref || d.creditos.some((x) => x.loja_id === c.loja_id && x.aplicado_em && !x.usado_em)) continue
      const p = d.planos.find((x) => x.id === a.plano_id)
      c.aplicado_em = new Date().toISOString(); c.valor_centavos = Math.round((p?.preco_centavos || 0) * c.pct / 100)
      B.auditar(d, c.loja_id, 'indicacao.desconto', c.pct + '%'); aplicados++
    }
    B.gravar(d)
    return ok({ aplicados })
  }
  return falha('metodo', 405)
}
