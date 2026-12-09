// Programa de indicação: transforma os créditos ganhos em desconto na próxima mensalidade de quem indicou.
// O banco diz o que falta aplicar (um crédito por loja de cada vez); aqui o desconto é lançado no provedor:
//  - Stripe: saldo a favor do cliente (a Stripe desconta sozinha da próxima fatura)
//  - Asaas: valor menor na próxima cobrança pendente da assinatura (sem cobrança pendente ainda: tenta de novo depois)
// Quando a mensalidade com desconto é paga, o banco marca o crédito como usado e o próximo entra.
import { asaas, srv, stripe } from './comum.js'

const MINIMO_ASAAS = 500 // o Asaas não aceita cobrança abaixo de R$ 5,00

// desconto de uma cobrança do Asaas: pct do valor, deixando pelo menos R$ 5,00
export const descontoAsaas = (centavos, pct) => Math.max(0, Math.min(Math.round(centavos * pct / 100), centavos - MINIMO_ASAAS))
export const textoDesconto = (pct) => `indicação: ${pct}% de desconto`
// a cobrança do Asaas que já recebeu o desconto leva o texto acima na descrição: daqui sai o pct dela
export const pctNaDescricao = (descricao) => Number(/indicação: (\d+)% de desconto/.exec(descricao || '')?.[1]) || 0

async function aplicarUm(d) {
  if (d.provedor === 'stripe' && d.cliente_ref) {
    const valor = Math.round(d.preco_centavos * d.pct / 100)
    if (!(valor > 0)) return null
    const b = await stripe('POST', `/customers/${encodeURIComponent(d.cliente_ref)}/balance_transactions`, {
      amount: -valor, currency: 'brl', description: `Indicação: ${d.pct}% de desconto (${d.loja || 'loja indicada'})`,
    })
    return { ref: b.id, valor }
  }
  if (d.provedor === 'asaas' && d.assinatura_ref) {
    const pend = await asaas('GET', `/payments?subscription=${encodeURIComponent(d.assinatura_ref)}&status=PENDING&limit=20`)
    const proxima = (pend.data || []).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0]
    if (!proxima) return null // a próxima cobrança ainda não foi gerada: fica para a próxima vez
    const atual = Math.round(Number(proxima.value) * 100)
    const valor = descontoAsaas(atual, d.pct)
    if (!(valor > 0)) return null
    await asaas('POST', `/payments/${encodeURIComponent(proxima.id)}`, {
      billingType: proxima.billingType, dueDate: proxima.dueDate, value: (atual - valor) / 100,
      description: `${proxima.description || 'Mensalidade'} · ${textoDesconto(d.pct)}`,
    })
    return { ref: proxima.id, valor }
  }
  return null
}

// Aplica o que estiver pendente. Nunca derruba quem chamou: erros só vão para o log.
export async function aplicarDescontos() {
  let lista = []
  try { lista = await srv('srv_descontos_para_aplicar') } catch (e) { console.error('indicação: listar', e?.codigo || e?.message); return { aplicados: 0, erro: true } }
  if (!Array.isArray(lista)) lista = []
  let aplicados = 0
  for (const d of lista) {
    try {
      const r = await aplicarUm(d)
      if (!r) continue
      await srv('srv_desconto_aplicado', { credito: d.credito_id, ref: r.ref, valor: r.valor })
      aplicados++
    } catch (e) {
      console.error('indicação: aplicar', d.loja_id, e?.codigo || e?.message, e?.extra?.detalhe || '')
    }
  }
  return { aplicados, pendentes: lista.length - aplicados }
}
