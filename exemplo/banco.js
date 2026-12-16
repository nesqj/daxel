// Modo de exemplo: as mesmas funções de src/infra/banco.js, gravando no navegador.
import { LOJA_EXEMPLO, esperar, fotoDoArmazem, gravar, ler } from './armazem.js'
import { proximoSku } from '../src/dominio/sku.js'
import * as Cob from './cobranca.js'

let eu = null // quem está logado (definido em entrar)
const id = () => Math.random().toString(36).slice(2, 10)
const sessao = () => { try { return JSON.parse(localStorage.getItem('exemplo-sessao')) } catch { return null } }

// partes guardadas que versões antigas do exemplo não tinham
function completar(d) {
  d.auditoria ||= []; d.contas ||= {}; d.convites ||= []; d.pedidos ||= []; d.cadastros ||= {}; d.adminsDesde ||= {}
  d.config ||= { somente_convite: false, aprovacao: false, marca: {} }
  Cob.completarCobranca(d)
  return d
}
const lerTudo = () => completar(ler())
// registra na auditoria (como a função auditar do banco)
function auditar(d, lojaId, acao, detalhe = null) {
  completar(d)
  d.auditoria.unshift({ id: (d.auditoria[0]?.id || 0) + 1, criado_em: new Date().toISOString(), loja_id: lojaId, loja_nome: d.lojas.find((l) => l.id === lojaId)?.nome || null,
    user_id: eu?.id || null, email: eu?.email || null, acao, detalhe })
  d.auditoria = d.auditoria.slice(0, 2000)
}
const novaLoja = (d, nome) => {
  const lojaId = 'loja-' + id()
  d.lojas.push({ id: lojaId, nome, slug: 'loja-' + id().slice(0, 4), descricao: '', cor: '#000000', whatsapp: '', instagram: '', idioma: 'pt-BR', logo: null, suspensa: false, criada_em: new Date().toISOString() })
  Cob.assinaturaNova(d, lojaId)
  return lojaId
}

export async function entrar() {
  await esperar()
  const s = sessao()
  eu = s.usuario
  const d = lerTudo()
  const agora = new Date().toISOString()
  d.contas[eu.id] = { criado_em: agora, ...d.contas[eu.id], id: eu.id, email: eu.email, ultimo_acesso: agora }
  if (!d.perfis[eu.id]) d.perfis[eu.id] = { nome: eu.nome || eu.email.split('@')[0], tema: 'escuro', idioma: 'pt-BR' }
  if (!d.admins.length) { d.admins.push(eu.id); d.adminsDesde[eu.id] = agora; auditar(d, null, 'admin.primeiro', eu.email) }
  // convites para este e-mail viram lojas desta pessoa
  for (const c of d.convites.filter((x) => x.email === eu.email)) {
    d.membros.push({ loja_id: c.loja_id, user_id: eu.id, email: eu.email })
    auditar(d, c.loja_id, 'convite.aceito', eu.email)
  }
  d.convites = d.convites.filter((x) => x.email !== eu.email)
  let pedido = null
  if (d.membros.some((m) => m.user_id === eu.id)) d.pedidos = d.pedidos.filter((p) => p.user_id !== eu.id)
  else if (d.config.somente_convite) pedido = 'convite'
  else if (d.config.aprovacao) {
    if (!d.pedidos.some((p) => p.user_id === eu.id)) { d.pedidos.push({ user_id: eu.id, criado_em: agora, situacao: 'pendente', decidido_em: null }); auditar(d, null, 'pedido.criado', eu.email) }
    pedido = d.pedidos.find((p) => p.user_id === eu.id).situacao
  } else {
    // a primeira pessoa fica com a loja de exemplo; as outras ganham uma loja nova
    const livre = !d.membros.some((m) => m.loja_id === LOJA_EXEMPLO) && d.lojas.some((l) => l.id === LOJA_EXEMPLO)
    const lojaId = livre ? LOJA_EXEMPLO : novaLoja(d, 'Loja de ' + d.perfis[eu.id].nome)
    d.membros.push({ loja_id: lojaId, user_id: eu.id, email: eu.email })
    if (!livre) auditar(d, lojaId, 'loja.criada', 'cadastro')
  }
  gravar(d)
  return { admin: d.admins.includes(eu.id), pedido }
}

export async function minhasLojas() {
  const d = lerTudo()
  return d.membros.filter((m) => m.user_id === eu.id).map((m) => {
    const o = d.lojas.find((l) => l.id === m.loja_id)
    return { id: o.id, nome: o.nome, slug: o.slug, suspensa: o.suspensa, cobranca: Cob.situacao(Cob.completarCobranca(d), o.id) }
  })
}

export async function perfil(userId) { const d = ler(); return { nome: '', tema: 'escuro', idioma: 'pt-BR', ...d.perfis[userId], avatar: (d.fotosPerfil || {})[userId] || '' } }
export async function salvarFoto(userId, foto) { await esperar(); const d = ler(); d.fotosPerfil = { ...d.fotosPerfil }; if (foto) d.fotosPerfil[userId] = foto; else delete d.fotosPerfil[userId]; gravar(d) }
export async function salvarPerfil(userId, campos) {
  await esperar()
  const d = ler(); d.perfis[userId] = { ...d.perfis[userId], ...campos }
  gravar(d)
}

export async function carregarLoja(lojaId) {
  await esperar()
  const d = ler()
  const loja = d.lojas.find((l) => l.id === lojaId)
  return {
    loja: { ...loja },
    categorias: d.categorias.filter((c) => c.loja_id === lojaId).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)),
    produtos: d.produtos.filter((p) => p.loja_id === lojaId).map((p) => ({ ordem: 0, destaque: false, promo_centavos: null, ...p }))
      .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)),
  }
}

export async function salvarLoja(lojaId, campos) {
  await esperar()
  const d = ler()
  if (campos.slug && d.lojas.some((l) => l.slug === campos.slug && l.id !== lojaId)) throw new Error('Esse endereço já está sendo usado por outra loja.')
  const antes = d.lojas.find((l) => l.id === lojaId)
  d.lojas = d.lojas.map((l) => (l.id === lojaId ? { ...l, ...campos } : l))
  if (Object.keys(campos).some((k) => k !== 'suspensa' && JSON.stringify(campos[k]) !== JSON.stringify(antes?.[k]))) {
    auditar(d, lojaId, 'loja.salva', campos.nome && campos.nome !== antes?.nome ? antes?.nome + ' → ' + campos.nome : campos.slug && campos.slug !== antes?.slug ? '/' + antes?.slug + ' → /' + campos.slug : null)
  }
  gravar(d)
}

export async function criarCategoria(lojaId, nome, ordem, icone = null) { await esperar(); const d = ler(); d.categorias.push({ id: 'cat-' + id(), loja_id: lojaId, nome, ordem, icone }); auditar(d, lojaId, 'categoria.criada', nome); gravar(d) }
export async function mudarCategoria(cid, campos) {
  const d = ler(); const c0 = d.categorias.find((c) => c.id === cid)
  d.categorias = d.categorias.map((c) => (c.id === cid ? { ...c, ...campos } : c))
  if (c0 && Object.keys(campos).some((k) => k !== 'ordem')) auditar(d, c0.loja_id, 'categoria.alterada', campos.nome || c0.nome)
  gravar(d)
}
export async function excluirCategoria(cid) {
  await esperar()
  const d = ler()
  const c0 = d.categorias.find((c) => c.id === cid)
  if (c0) auditar(d, c0.loja_id, 'categoria.excluida', c0.nome)
  d.categorias = d.categorias.filter((c) => c.id !== cid)
  d.produtos = d.produtos.map((p) => (p.categoria_id === cid ? { ...p, categoria_id: null } : p))
  gravar(d)
}

export async function salvarProduto(lojaId, pid, campos) {
  await esperar()
  const d = ler()
  // como no banco de verdade: só mudar a ordem não conta como alteração
  const soOrdem = Object.keys(campos).every((k) => k === 'ordem')
  if (pid && !soOrdem) { const p0 = d.produtos.find((p) => p.id === pid); if (p0) auditar(d, lojaId, 'produto.alterado', campos.nome || p0.nome) }
  if (!pid) Cob.conferirLimite(d, lojaId)
  if (!pid) auditar(d, lojaId, 'produto.criado', campos.nome)
  delete campos.sku // o SKU é dado pelo sistema e não muda
  // "novo_em": ao criar e ao voltar de oculto para ativo (como no banco de verdade)
  if (pid) d.produtos = d.produtos.map((p) => (p.id === pid ? { ...p, ...campos, atualizado_em: soOrdem ? p.atualizado_em : new Date().toISOString(), novo_em: p.oculto && campos.oculto === false ? new Date().toISOString() : p.novo_em } : p))
  else d.produtos.push({ id: 'p-' + id(), loja_id: lojaId, descricao: '', preco_centavos: null, mostrar_preco: true, fotos: [], variacoes: [], categoria_id: null, ordem: 0, destaque: false, promo_centavos: null, ...campos, sku: proximoSku(d.produtos.filter((p) => p.loja_id === lojaId).map((p) => p.sku)), atualizado_em: new Date().toISOString(), novo_em: new Date().toISOString() })
  gravar(d)
}
export async function excluirProduto(pid) {
  await esperar(); const d = ler(); const p0 = d.produtos.find((p) => p.id === pid)
  if (p0) auditar(d, p0.loja_id, 'produto.excluido', p0.nome)
  d.produtos = d.produtos.filter((p) => p.id !== pid); gravar(d)
}

const paraDataUrl = (blob) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob) })
export async function enviarArquivo(caminho, blob) {
  const d = ler()
  d.arquivos[caminho] = await paraDataUrl(blob)
  gravar(d)
  return caminho
}
export async function copiarArquivo(de, para) { const d = ler(); d.arquivos[para] = d.arquivos[de]; gravar(d); return para }
export async function apagarArquivos(caminhos) { const d = ler(); caminhos.forEach((c) => delete d.arquivos[c]); gravar(d) }
export const urlArquivo = (caminho) => fotoDoArmazem(ler(), caminho)


// estatísticas: mesmo formato da função estatisticas_da_loja do banco
export async function estatisticasDaLoja(lojaId, dias) {
  await esperar()
  const linhas = (ler().estatisticas || []).filter((e) => e.loja_id === lojaId)
  const hoje = new Date().toLocaleDateString('sv')
  const desde = (n) => { const d = new Date(hoje + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
  const somar = (lista, chave) => Object.values(lista.reduce((m, e) => { const k = chave(e); (m[k] ||= { ...e, total: 0 }).total += e.total; return m }, {}))
  return {
    hoje,
    dias: somar(linhas.filter((e) => e.dia > desde(2 * dias)), (e) => e.dia + e.tipo).map(({ dia, tipo, total }) => ({ dia, tipo, total })),
    produtos: somar(linhas.filter((e) => e.tipo === 'produto' && e.dia > desde(dias)), (e) => e.chave).map((e) => ({ id: e.chave, total: e.total })).sort((a, b) => b.total - a.total).slice(0, 10),
  }
}

// ---------- painel da plataforma (mesmos formatos das funções admin_* do banco)
const exigirAdmin = (d) => { if (!d.admins.includes(eu?.id)) throw new Error('Você não tem permissão para fazer isso.') }
const nomeDe = (d, uid) => d.perfis[uid]?.nome || ''
const emailDe = (d, uid) => d.contas[uid]?.email || d.membros.find((m) => m.user_id === uid)?.email || ''

export async function adminUso() {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  const hoje = new Date().toLocaleDateString('sv')
  const limite = (() => { const x = new Date(hoje + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 30); return x.toISOString().slice(0, 10) })()
  const soma = (lojaId, tipo, desde) => (d.estatisticas || []).filter((e) => e.loja_id === lojaId && e.tipo === tipo && (!desde || e.dia > desde)).reduce((s, e) => s + e.total, 0)
  return [...d.lojas].sort((a, b) => String(b.criada_em).localeCompare(String(a.criada_em))).map((o) => {
    const prods = d.produtos.filter((p) => p.loja_id === o.id)
    return {
      id: o.id, nome: o.nome, slug: o.slug, suspensa: o.suspensa, criada_em: o.criada_em,
      dono: d.membros.find((m) => m.loja_id === o.id)?.user_id || null, convite: d.convites.find((c) => c.loja_id === o.id)?.email || null,
      produtos: prods.length, categorias: d.categorias.filter((c) => c.loja_id === o.id).length,
      atualizado_em: prods.map((p) => p.atualizado_em).filter(Boolean).sort().at(-1) || null,
      visitas: soma(o.id, 'visita'), visitas_30d: soma(o.id, 'visita', limite), pedidos: soma(o.id, 'pedido'), pedidos_30d: soma(o.id, 'pedido', limite), whats_30d: soma(o.id, 'whats', limite),
    }
  })
}
export async function adminUsuarios() {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  return Object.values(d.contas).sort((a, b) => a.criado_em.localeCompare(b.criado_em)).map((u) => ({
    id: u.id, email: u.email, nome: nomeDe(d, u.id), criado_em: u.criado_em, ultimo_acesso: u.ultimo_acesso, confirmado: true,
    admin_plataforma: d.admins.includes(u.id), pedido: d.pedidos.find((p) => p.user_id === u.id)?.situacao || null,
    lojas: d.membros.filter((m) => m.user_id === u.id).map((m) => ({ id: m.loja_id, nome: d.lojas.find((l) => l.id === m.loja_id)?.nome })).filter((l) => l.nome),
  }))
}
export async function adminCriarLoja(nome, email) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  const e = String(email || '').trim().toLowerCase()
  if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('E-mail inválido.')
  if (!nome.trim() || nome.trim().length > 60) throw new Error('O nome precisa ter de 1 a 60 caracteres.')
  const lojaId = novaLoja(d, nome.trim())
  auditar(d, lojaId, 'loja.criada', nome.trim())
  if (e) {
    const conta = Object.values(d.contas).find((u) => u.email === e)
    if (conta) { d.membros.push({ loja_id: lojaId, user_id: conta.id, email: e }); d.pedidos = d.pedidos.filter((p) => p.user_id !== conta.id); auditar(d, lojaId, 'dono.definido', e) }
    else { d.convites.push({ loja_id: lojaId, email: e }); auditar(d, lojaId, 'convite.criado', e) }
  }
  gravar(d)
  return lojaId
}
export async function adminSuspender(lojaId, suspender) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  d.lojas = d.lojas.map((l) => (l.id === lojaId ? { ...l, suspensa: suspender } : l))
  auditar(d, lojaId, suspender ? 'loja.suspensa' : 'loja.reativada')
  gravar(d)
}
export async function adminExcluirLoja(lojaId, nomeDigitado) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  const o = d.lojas.find((l) => l.id === lojaId)
  if (!o) return
  if (!o.suspensa) throw new Error('Suspenda a loja antes de excluir.')
  if (String(nomeDigitado).trim() !== o.nome) throw new Error('O nome digitado não confere com o nome da loja.')
  auditar(d, lojaId, 'loja.excluida', o.nome + ' (/' + o.slug + ')')
  d.lojas = d.lojas.filter((l) => l.id !== lojaId)
  d.membros = d.membros.filter((m) => m.loja_id !== lojaId)
  d.convites = d.convites.filter((c) => c.loja_id !== lojaId)
  d.categorias = d.categorias.filter((c) => c.loja_id !== lojaId)
  d.produtos = d.produtos.filter((p) => p.loja_id !== lojaId)
  d.estatisticas = (d.estatisticas || []).filter((e) => e.loja_id !== lojaId)
  delete d.cadastros[lojaId]
  for (const c of Object.keys(d.arquivos)) if (c.startsWith(lojaId + '/')) delete d.arquivos[c]
  gravar(d)
}
export async function adminCadastroLoja(lojaId) { await esperar(); const d = lerTudo(); exigirAdmin(d); return d.cadastros[lojaId] || {} }
export async function adminSalvarCadastroLoja(lojaId, dados) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  d.cadastros[lojaId] = dados
  auditar(d, lojaId, 'loja.cadastro', dados.contato_nome || null)
  gravar(d)
}
export async function adminAdmins() {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  return d.admins.map((uid, i) => ({ user_id: uid, email: emailDe(d, uid), nome: nomeDe(d, uid), criado_em: d.adminsDesde[uid] || d.contas[uid]?.criado_em || null, principal: i === 0 }))
}
export async function adminAdicionarAdmin(email) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  const e = String(email || '').trim().toLowerCase()
  const conta = Object.values(d.contas).find((u) => u.email === e)
  if (!conta) throw new Error('Não existe conta com este e-mail. A pessoa precisa criar a conta primeiro.')
  if (!d.admins.includes(conta.id)) { d.admins.push(conta.id); d.adminsDesde[conta.id] = new Date().toISOString() }
  auditar(d, null, 'admin.adicionado', e)
  gravar(d)
}
export async function adminRemoverAdmin(pessoa) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  if (d.admins[0] === pessoa) throw new Error('O administrador principal não pode ser removido.')
  if (!d.admins.some((a) => a !== pessoa)) throw new Error('A plataforma precisa de pelo menos um administrador.')
  d.admins = d.admins.filter((a) => a !== pessoa)
  auditar(d, null, 'admin.removido', emailDe(d, pessoa))
  gravar(d)
}
export async function adminConfig() { await esperar(); const d = lerTudo(); exigirAdmin(d); return { somente_convite: d.config.somente_convite, aprovacao: d.config.aprovacao } }
export async function adminDefinirCadastro(soConvite, comAprovacao) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  d.config = { ...d.config, somente_convite: soConvite, aprovacao: comAprovacao }
  auditar(d, null, 'cadastro.modo', soConvite ? 'só convite' : comAprovacao ? 'com aprovação' : 'aberto')
  gravar(d)
}
export async function adminPedidos() {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  return d.pedidos.map((p) => ({ ...p, email: emailDe(d, p.user_id), nome: nomeDe(d, p.user_id) }))
}
export async function adminAprovarPedido(pessoa, nomeLoja) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  if (!d.pedidos.some((p) => p.user_id === pessoa)) throw new Error('Este pedido já foi resolvido.')
  const lojaId = novaLoja(d, nomeLoja.trim())
  d.membros.push({ loja_id: lojaId, user_id: pessoa, email: emailDe(d, pessoa) })
  d.pedidos = d.pedidos.filter((p) => p.user_id !== pessoa)
  auditar(d, lojaId, 'pedido.aprovado', emailDe(d, pessoa))
  gravar(d)
  return lojaId
}
export async function adminRecusarPedido(pessoa) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  d.pedidos = d.pedidos.map((p) => (p.user_id === pessoa ? { ...p, situacao: 'recusado', decidido_em: new Date().toISOString() } : p))
  auditar(d, null, 'pedido.recusado', emailDe(d, pessoa))
  gravar(d)
}
export async function adminAuditoria({ loja, pessoa, limite = 200 } = {}) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  return d.auditoria.filter((a) => (!loja || a.loja_id === loja) && (!pessoa || a.user_id === pessoa)).slice(0, limite)
}
export async function marcaPlataforma() { return lerTudo().config.marca || {} }
export async function adminSalvarMarca(m) {
  await esperar()
  const d = lerTudo(); exigirAdmin(d)
  d.config = { ...d.config, marca: m }
  auditar(d, null, 'plataforma.marca', m.nome || null)
  try { gravar(d) } catch { throw new Error('Valor inválido.') }
}

// ---------- cobrança e indicação (as mesmas regras do banco; ver exemplo/cobranca.js)
const podePagar = (d, l) => d.admins.includes(eu?.id) || d.membros.some((m) => m.loja_id === l && m.user_id === eu?.id)
const sem = () => { throw new Error('Você não tem permissão para fazer isso.') }
const erro = (m) => { throw new Error(m) }
export async function cobrancaDaLoja(l) { await esperar(); const d = lerTudo(); if (!podePagar(d, l)) sem(); return Cob.cobrancaDaLoja(d, l) }
export async function listarPlanos({ todos } = {}) {
  await esperar(); const d = lerTudo(); const admin = d.admins.includes(eu?.id)
  return d.planos.filter((p) => (admin ? todos || !p.arquivado_em : p.visivel && !p.arquivado_em))
    .map((p) => ({ ...p, lojas: Object.values(d.assinaturas).filter((a) => a.plano_id === p.id && !a.isenta).length }))
    .sort((a, b) => (a.arquivado_em ? 1 : 0) - (b.arquivado_em ? 1 : 0) || a.preco_centavos - b.preco_centavos)
}
export async function trocarPlano(l, novo) {
  await esperar(); const d = lerTudo(); if (!podePagar(d, l)) sem()
  const admin = d.admins.includes(eu?.id), s = Cob.situacao(d, l)
  const p = d.planos.find((x) => x.id === novo && !x.arquivado_em)
  if (!p || (!admin && !p.visivel)) erro('Plano inválido.')
  const a = d.assinaturas[l]
  if (!admin && a?.assinatura_ref && !['teste', 'aguardando'].includes(s)) erro('Depois do teste grátis, a troca de plano é feita pelo administrador da plataforma.')
  if (!admin && ['atrasada', 'suspensa'].includes(s)) erro('Regularize o pagamento antes de trocar de plano.')
  const antigo = a && d.planos.find((x) => x.id === a.plano_id)
  if (a?.assinatura_ref && antigo && antigo.intervalo !== p.intervalo) erro('Só dá para trocar entre planos com o mesmo intervalo (mensal ou anual).')
  if (p.max_produtos && d.produtos.filter((x) => x.loja_id === l).length > p.max_produtos) erro('A loja tem mais produtos do que o plano escolhido permite.')
  if (!a) d.assinaturas[l] = { plano_id: p.id, isenta: false, teste_ate: p.dias_teste > 0 ? Cob.daquiA(p.dias_teste) : null, pago_ate: null, provedor: null, assinatura_ref: null, link_pagamento: null, cancelada_em: null }
  else Object.assign(a, { plano_id: p.id, isenta: false })
  auditar(d, l, 'cobranca.plano', p.nome); gravar(d)
  return { sincronizar: !!a?.assinatura_ref, provedor: a?.provedor || null }
}
export async function cobrancaConfig() {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  return { ...d.cob, webhook_ok: !!d.cob.conectado_em, assinaturas_no_provedor: Object.values(d.assinaturas).filter((a) => a.assinatura_ref && !a.cancelada_em).length }
}
export async function definirCobranca(ligar, tolerancia) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (!(tolerancia >= 5 && tolerancia <= 30)) erro('Valor inválido.')
  Object.assign(d.cob, { ligada: !!ligar, tolerancia_dias: tolerancia })
  auditar(d, null, 'cobranca.config', (ligar ? 'ligada' : 'desligada') + ', tolerância ' + tolerancia + ' dias'); gravar(d)
}
export async function definirProvedor(novo) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (d.cob.provedor && d.cob.provedor !== novo && Object.values(d.assinaturas).some((a) => a.provedor === d.cob.provedor && a.assinatura_ref && !a.cancelada_em)) erro('Há lojas pagando pelo provedor atual. Não dá para trocar agora.')
  if (d.cob.provedor !== novo) { Object.assign(d.cob, { provedor: novo, modo_teste: null, conectado_em: null, webhook_url: null }); auditar(d, null, 'cobranca.provedor', novo) }
  gravar(d)
}
export async function trocarSegredoServidor() {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  d.cob.segredo_servidor = 'exemplo' + id() + id() + id(); auditar(d, null, 'cobranca.segredo'); gravar(d); return d.cob.segredo_servidor
}
export async function salvarPlano(p) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (!(p.preco_centavos >= 500)) erro('O preço mínimo é R$ 5,00.')
  const campos = { nome: p.nome.trim(), preco_centavos: p.preco_centavos, intervalo: p.intervalo, dias_teste: p.dias_teste, max_produtos: p.max_produtos || null, visivel: p.visivel }
  if (!p.id) { const n = Cob.novoPlano(campos); d.planos.push(n); auditar(d, null, 'plano.criado', campos.nome); gravar(d); return n.id }
  const atual = d.planos.find((x) => x.id === p.id); if (!atual) erro('Plano inválido.')
  if ((atual.preco_centavos !== p.preco_centavos || atual.intervalo !== p.intervalo) && Object.values(d.assinaturas).some((a) => a.plano_id === p.id && a.assinatura_ref)) erro('Preço e intervalo travam depois que alguém assina. Arquive e crie outro plano.')
  Object.assign(atual, campos); auditar(d, null, 'plano.alterado', campos.nome); gravar(d); return p.id
}
export async function planoPadrao(pid) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  d.planos.forEach((x) => { x.padrao = x.id === pid && !x.arquivado_em })
  auditar(d, null, 'plano.padrao', d.planos.find((x) => x.id === pid)?.nome); gravar(d)
}
export async function arquivarPlano(pid) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  const p = d.planos.find((x) => x.id === pid); if (p) Object.assign(p, { arquivado_em: Cob.agora(), padrao: false })
  auditar(d, null, 'plano.arquivado', p?.nome); gravar(d)
}
export async function cobrancaResumo() {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  return d.lojas.map((o) => {
    const a = d.assinaturas[o.id], p = a && d.planos.find((x) => x.id === a.plano_id)
    return { loja_id: o.id, nome: o.nome, suspensa: o.suspensa, plano_id: p?.id || null, plano: p?.nome || null, preco_centavos: p?.preco_centavos || null,
      intervalo: p?.intervalo || null, situacao: Cob.situacao(d, o.id), isenta: a ? a.isenta : true, teste_ate: a?.teste_ate || null,
      pago_ate: a?.pago_ate || null, provedor: a?.provedor || null, tem_assinatura: !!a?.assinatura_ref }
  }).sort((a, b) => a.nome.localeCompare(b.nome))
}
export async function isentarLoja(l, isentar) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (!d.assinaturas[l]) { if (isentar) return; erro('Escolha um plano para a loja primeiro.') }
  d.assinaturas[l].isenta = !!isentar
  auditar(d, l, isentar ? 'cobranca.isenta' : 'cobranca.cobrar'); gravar(d)
}
export async function marcarPago(l, valor, obs) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (!d.assinaturas[l]?.plano_id) erro('Escolha um plano para a loja primeiro.')
  const ate = Cob.registrarPagamento(d, l, { valor, provedor: 'manual', obs, quem: eu?.id, auditar })
  auditar(d, l, 'cobranca.pago-manual', new Date(ate).toLocaleDateString('pt-BR')); gravar(d); return ate
}
export async function estenderTeste(l, dias) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  const a = d.assinaturas[l]; if (!a) erro('Escolha um plano para a loja primeiro.')
  a.teste_ate = new Date(Math.max(Date.now(), a.teste_ate ? +new Date(a.teste_ate) : 0) + dias * 86400000).toISOString()
  auditar(d, l, 'cobranca.teste', '+' + dias + ' dias'); gravar(d)
}
export async function meuProgramaIndicacao(l) {
  await esperar(); const d = lerTudo(); if (!podePagar(d, l)) sem()
  if (!d.ind.ligada) return { ligada: false }
  const o = d.lojas.find((x) => x.id === l)
  if (!o.codigo_indicacao) { o.codigo_indicacao = id().slice(0, 6).toUpperCase(); gravar(d) }
  return { ligada: true, desconto_pct: d.ind.desconto_pct, limite: d.ind.limite, codigo: o.codigo_indicacao,
    indicadas: d.lojas.filter((g) => g.indicada_por === l).map((g) => ({ nome: g.nome, desde: g.indicada_em, pagou: d.pagamentos.some((p) => p.loja_id === g.id) })),
    creditos: d.creditos.filter((c) => c.loja_id === l).map((c) => ({ loja: c.indicada_nome, pct: c.pct, criado_em: c.criado_em, aplicado_em: c.aplicado_em, valor_centavos: c.valor_centavos, usado_em: c.usado_em })) }
}
export async function usarIndicacao(l, codigo) {
  await esperar(); const d = lerTudo(); if (!podePagar(d, l)) sem()
  if (!d.ind.ligada) return 'desligado'
  const quem = d.lojas.find((x) => x.codigo_indicacao === String(codigo).trim().toUpperCase())
  if (!quem) return 'codigo-invalido'
  if (quem.id === l || d.membros.some((m) => m.loja_id === quem.id && m.user_id === eu?.id)) return 'propria-loja'
  const o = d.lojas.find((x) => x.id === l)
  if (o.indicada_por) return 'ja-indicada'
  if (d.pagamentos.some((p) => p.loja_id === l)) return 'ja-assinante'
  Object.assign(o, { indicada_por: quem.id, indicada_em: Cob.agora() }); auditar(d, l, 'indicacao.usada', quem.nome); gravar(d); return 'ok'
}
export async function indicacaoAdmin() {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  return { ...d.ind, indicacoes: d.lojas.filter((g) => g.indicada_por).map((g) => {
    const c = d.creditos.find((x) => x.indicada_loja_id === g.id)
    return { indicada_id: g.id, indicada: g.nome, desde: g.indicada_em, quem_id: g.indicada_por, quem: d.lojas.find((q) => q.id === g.indicada_por)?.nome || '-',
      pagou: d.pagamentos.some((p) => p.loja_id === g.id), credito: c ? { id: c.id, pct: c.pct, criado_em: c.criado_em, aplicado_em: c.aplicado_em, valor_centavos: c.valor_centavos, usado_em: c.usado_em } : null }
  }) }
}
export async function salvarIndicacaoConfig(ligar, pct, limite) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  if (!(pct >= 1 && pct <= 90) || (limite != null && !(limite >= 1))) erro('Valor inválido.')
  d.ind = { ligada: !!ligar, desconto_pct: pct, limite: limite || null }
  auditar(d, null, 'indicacao.config', (ligar ? 'ligada' : 'desligada') + ' · ' + pct + '%'); gravar(d)
}
export async function marcarCreditoUsado(credito) {
  await esperar(); const d = lerTudo(); exigirAdmin(d)
  const c = d.creditos.find((x) => x.id === credito); if (!c) return
  c.aplicado_em ||= Cob.agora(); c.usado_em ||= Cob.agora(); auditar(d, c.loja_id, 'indicacao.usado-manual'); gravar(d)
}
// usado pelo servidor de exemplo (exemplo/servidor.js)
export const _exemplo = { lerTudo, gravar, auditar, podePagar: (d, l) => podePagar(d, l), admin: (d) => d.admins.includes(eu?.id) }
