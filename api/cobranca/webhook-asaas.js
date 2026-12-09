// Aviso de pagamento do Asaas. Cadastrado em "Testar e conectar" (ou à mão, com o token mostrado na tela).
// O token confere que o aviso veio do Asaas; mesmo assim, antes de mudar qualquer coisa, o servidor pergunta
// ao próprio Asaas se o pagamento (ou o cancelamento) existe mesmo. Assim um aviso falso não marca loja como paga.
import crypto from 'node:crypto'
import { asaasBuscar, corpoBruto, responder, srv } from '../_lib/comum.js'
import { aplicarDescontos } from '../_lib/indicacao.js'

export const config = { api: { bodyParser: false } }

// token vazio nunca confere (sem conexão feita, o segredo pode estar vazio)
const igual = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length > 0 && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))

const PAGO = ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH']
const uuid = (s) => (/^[0-9a-f-]{36}$/i.test(s || '') ? s : null)

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'metodo' })
  try {
    const cfg = await srv('srv_config')
    if (!igual(req.headers['asaas-access-token'], cfg.webhook_segredo)) return responder(res, 401, { erro: 'token' })
    const ev = JSON.parse(await corpoBruto(req))
    const base = { prov: 'asaas', evento: ev.id || null, o: null, pago_ate_exato: null, vencimento: null, valor: null, referencia: null, cliente: null }
    let r = 'ignorado'

    if (ev.event === 'PAYMENT_CONFIRMED' || ev.event === 'PAYMENT_RECEIVED') {
      const id = ev.payment?.id
      // os dados usados são os do Asaas, não os do aviso
      const p = id ? await asaasBuscar(`/payments/${encodeURIComponent(id)}`) : null
      if (p && !p.deleted && PAGO.includes(p.status) && p.subscription) {
        r = await srv('srv_evento', {
          ...base, tipo: 'pago', assinatura: p.subscription, cliente: p.customer || null, o: uuid(p.externalReference),
          vencimento: p.dueDate, valor: Math.round(Number(p.value || 0) * 100), referencia: p.id,
        })
      } else if (id) r = 'nao-confere'
    } else if (ev.event === 'SUBSCRIPTION_DELETED' || ev.event === 'SUBSCRIPTION_INACTIVATED') {
      const id = ev.subscription?.id
      const s = id ? await asaasBuscar(`/subscriptions/${encodeURIComponent(id)}`) : null
      // só cancela se o Asaas disser que a assinatura não está mais ativa (apagada, inativa ou não existe)
      if (id && (!s || s.deleted || s.status !== 'ACTIVE')) {
        r = await srv('srv_evento', { ...base, tipo: 'cancelado', assinatura: id, cliente: s?.customer || null })
      } else if (id) r = 'nao-confere'
    }
    // pagamento confirmado: lança os descontos de indicação que estiverem pendentes (nunca falha o aviso)
    if (r === 'ok') await aplicarDescontos()
    responder(res, 200, { ok: true, resultado: r })
  } catch (e) {
    console.error(e)
    responder(res, 500, { erro: 'erro-interno' }) // o Asaas tenta de novo mais tarde
  }
}
