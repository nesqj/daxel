// Depois de trocar o plano de uma loja que já assina: atualiza o valor no provedor
// (a próxima cobrança já sai com o preço novo; sem cobrar diferença agora).
import { ErroHttp, asaas, corpoJson, endereco, rpc, srv, stripe, tokenDe } from '../_lib/comum.js'
import { descontoAsaas, pctNaDescricao, textoDesconto } from '../_lib/indicacao.js'

export default endereco('POST', async (req) => {
  const { loja } = await corpoJson(req)
  if (!loja) throw new ErroHttp(400, 'sem-loja')
  if (!(await rpc('pode_pagar', { o: loja }, tokenDe(req)))) throw new ErroHttp(403, 'sem-permissao')
  const d = await srv('srv_dados_loja', { o: loja })
  if (!d.assinatura_ref || d.cancelada_em || !d.plano) return { ok: true, nada: true }

  if (d.provedor === 'stripe') {
    const s = await stripe('GET', `/subscriptions/${encodeURIComponent(d.assinatura_ref)}`)
    const item = s.items?.data?.[0]
    if (!item) throw new ErroHttp(400, 'erro-stripe')
    await stripe('POST', `/subscriptions/${encodeURIComponent(d.assinatura_ref)}`, {
      proration_behavior: 'none',
      items: [{ id: item.id, price_data: {
        currency: 'brl', unit_amount: d.plano.preco_centavos, product: item.price.product,
        recurring: { interval: d.plano.intervalo === 'anual' ? 'year' : 'month' },
      } }],
    })
    return { ok: true }
  }
  if (d.provedor === 'asaas') {
    const descricao = `Daxel — ${d.plano.nome} (${d.nome})`
    // a assinatura muda sem mexer nas cobranças já geradas: o Asaas apagaria o desconto de indicação delas
    await asaas('POST', `/subscriptions/${encodeURIComponent(d.assinatura_ref)}`, {
      value: d.plano.preco_centavos / 100, updatePendingPayments: false, description: descricao,
    })
    // cobranças pendentes: preço novo, mantendo o desconto de indicação de quem já tinha
    const pend = await asaas('GET', `/payments?subscription=${encodeURIComponent(d.assinatura_ref)}&status=PENDING&limit=20`)
    for (const p of pend.data || []) {
      const pct = pctNaDescricao(p.description)
      const valor = d.plano.preco_centavos - (pct ? descontoAsaas(d.plano.preco_centavos, pct) : 0)
      await asaas('POST', `/payments/${encodeURIComponent(p.id)}`, {
        billingType: p.billingType, dueDate: p.dueDate, value: valor / 100,
        description: pct ? `${descricao} · ${textoDesconto(pct)}` : descricao,
      })
    }
    return { ok: true }
  }
  return { ok: true, nada: true }
})
