// Modo de exemplo: a cobrança (planos, assinatura de cada loja, indicação) gravando no navegador,
// com as mesmas regras de supabase/daxel.sql. Nada é cobrado de verdade.
const DIA = 86400000
const agora = () => new Date().toISOString()
const daquiA = (dias) => new Date(Date.now() + dias * DIA).toISOString()
const id = () => Math.random().toString(36).slice(2, 10)

// partes que versões antigas do exemplo não tinham
export function completarCobranca(d) {
  d.cob ||= { ligada: false, provedor: null, tolerancia_dias: 7, segredo_servidor: 'exemplo' + id() + id() + id(), modo_teste: null, conectado_em: null, webhook_url: null }
  d.planos ||= []
  d.assinaturas ||= {}
  d.pagamentos ||= []
  d.ind ||= { ligada: false, desconto_pct: 50, limite: null }
  d.creditos ||= []
  return d
}

// isenta | teste | em_dia | aguardando | atrasada | suspensa (igual à função situacao_cobranca)
export function situacao(d, lojaId) {
  const c = d.cob, a = d.assinaturas[lojaId]
  if (!c.ligada || !a || a.isenta || !a.plano_id) return 'isenta'
  const agoraMs = Date.now()
  if (a.pago_ate && new Date(a.pago_ate) > agoraMs) return 'em_dia'
  if (a.teste_ate && new Date(a.teste_ate) > agoraMs) return 'teste'
  if (!a.pago_ate && !a.teste_ate) return 'aguardando'
  const fim = Math.max(a.teste_ate ? +new Date(a.teste_ate) : -Infinity, a.pago_ate ? +new Date(a.pago_ate) : -Infinity)
  return fim + c.tolerancia_dias * DIA >= agoraMs ? 'atrasada' : 'suspensa'
}
export const bloqueada = (d, lojaId) => ['suspensa', 'aguardando'].includes(situacao(d, lojaId))

// loja nova nasce com o plano padrão (com a cobrança ligada)
export function assinaturaNova(d, lojaId) {
  completarCobranca(d)
  const p = d.planos.find((x) => x.padrao && !x.arquivado_em)
  if (!d.cob.ligada || !p) return
  d.assinaturas[lojaId] = { plano_id: p.id, isenta: false, teste_ate: p.dias_teste > 0 ? daquiA(p.dias_teste) : null, pago_ate: null, provedor: null, assinatura_ref: null, link_pagamento: null, cancelada_em: null }
}

// limite de produtos do plano (ao criar um produto)
export function conferirLimite(d, lojaId) {
  completarCobranca(d)
  if (situacao(d, lojaId) === 'isenta') return
  const p = d.planos.find((x) => x.id === d.assinaturas[lojaId]?.plano_id)
  if (p?.max_produtos && d.produtos.filter((x) => x.loja_id === lojaId).length >= p.max_produtos) {
    throw new Error('O plano desta loja chegou ao máximo de produtos. Troque de plano para cadastrar mais.')
  }
}

const umPeriodo = (p, base) => { const x = new Date(base); if (p?.intervalo === 'anual') x.setFullYear(x.getFullYear() + 1); else x.setMonth(x.getMonth() + 1); return x.toISOString() }

// registra um pagamento (à mão ou "pelo provedor") e passa pela regra da indicação, como o gatilho do banco
export function registrarPagamento(d, lojaId, { valor, provedor, obs, quem, auditar }) {
  const a = d.assinaturas[lojaId]
  const p = d.planos.find((x) => x.id === a.plano_id)
  const base = new Date(Math.max(Date.now(), a.pago_ate ? +new Date(a.pago_ate) : 0, a.teste_ate ? +new Date(a.teste_ate) : 0))
  const ate = umPeriodo(p, base)
  a.pago_ate = ate
  a.provedor ||= provedor
  const loja = d.lojas.find((l) => l.id === lojaId)
  d.pagamentos.unshift({ id: (d.pagamentos[0]?.id || 0) + 1, loja_id: lojaId, loja_nome: loja?.nome, valor_centavos: valor ?? p.preco_centavos,
    pago_em: agora(), cobre_ate: ate, provedor, observacao: obs || null, registrado_por: quem || null })
  // desconto de indicação aplicado: foi usado nesta mensalidade
  const usado = d.creditos.filter((c) => c.loja_id === lojaId && c.aplicado_em && !c.usado_em).sort((x, y) => x.aplicado_em.localeCompare(y.aplicado_em))[0]
  if (usado) usado.usado_em = agora()
  // 1º pagamento de uma loja indicada: quem indicou ganha um crédito
  if (d.pagamentos.filter((x) => x.loja_id === lojaId).length === 1 && d.ind.ligada && loja?.indicada_por && loja.indicada_por !== lojaId) {
    const ja = d.creditos.filter((c) => c.loja_id === loja.indicada_por).length
    if ((!d.ind.limite || ja < d.ind.limite) && !d.creditos.some((c) => c.indicada_loja_id === lojaId)) {
      d.creditos.push({ id: 'cr-' + id(), loja_id: loja.indicada_por, indicada_loja_id: lojaId, indicada_nome: loja.nome, pct: d.ind.desconto_pct, criado_em: agora(), aplicado_em: null, valor_centavos: null, usado_em: null })
      auditar(d, loja.indicada_por, 'indicacao.credito', d.ind.desconto_pct + '% · ' + loja.nome)
    }
  }
  return ate
}

export function cobrancaDaLoja(d, lojaId) {
  const c = d.cob, a = d.assinaturas[lojaId]
  const p = a && d.planos.find((x) => x.id === a.plano_id)
  return {
    ligada: c.ligada, provedor_config: c.provedor, tolerancia_dias: c.tolerancia_dias, situacao: situacao(d, lojaId),
    isenta: a ? a.isenta : true,
    plano: p ? { id: p.id, nome: p.nome, preco_centavos: p.preco_centavos, intervalo: p.intervalo, dias_teste: p.dias_teste, max_produtos: p.max_produtos } : null,
    teste_ate: a?.teste_ate || null, pago_ate: a?.pago_ate || null, provedor: a?.provedor || null,
    tem_assinatura: !!a?.assinatura_ref, link_pagamento: a?.link_pagamento || null, cancelada_em: a?.cancelada_em || null,
    produtos: d.produtos.filter((x) => x.loja_id === lojaId).length,
    pagamentos: d.pagamentos.filter((x) => x.loja_id === lojaId).slice(0, 24),
  }
}

export const novoPlano = (campos) => ({ id: 'pl-' + id(), padrao: false, arquivado_em: null, criado_em: agora(), ...campos })
export { agora, daquiA, umPeriodo }
