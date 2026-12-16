// Tudo o que o painel do lojista lê e grava no Supabase: lojas, perfil, categorias, produtos e fotos.
// Quem pode o quê é conferido no próprio banco (ver supabase/daxel.sql); aqui só fazemos os pedidos.
import { t } from '../i18n.js'
import { supabase } from './supabase.js'

const DEPOSITO = 'catalogo'
const URL_BASE = import.meta.env.VITE_SUPABASE_URL

// erros conhecidos do banco viram mensagens simples; o resto vira uma mensagem genérica
const MENSAGENS = {
  'sem-permissao': 'Você não tem permissão para fazer isso.',
  'email-invalido': 'E-mail inválido.',
  lojas_slug_key: 'Esse endereço já está sendo usado por outra loja.',
  lojas_slug_check: 'Endereço inválido. Use de 3 a 40 letras minúsculas, números e hífen.',
  lojas_nome_check: 'O nome precisa ter de 1 a 60 caracteres.',
  lojas_whatsapp_check: 'WhatsApp inválido. Use só números, com DDD.',
  lojas_instagram_check: 'Instagram inválido.',
  categorias_nome_check: 'O nome da categoria precisa ter de 1 a 40 caracteres.',
  produtos_nome_check: 'O nome do produto precisa ter de 1 a 80 caracteres.',
  produtos_fotos_check: 'Cada produto pode ter até 5 fotos.',
  produtos_promo_check: 'O preço promocional precisa ser menor que o preço normal.',
  'foto-invalida': 'Não foi possível salvar a foto. Tente de novo.',
  'admin-principal': 'O administrador principal não pode ser removido.',
  'ultimo-admin-plataforma': 'A plataforma precisa de pelo menos um administrador.',
  'sem-conta': 'Não existe conta com este e-mail. A pessoa precisa criar a conta primeiro.',
  'sem-pedido': 'Este pedido já foi resolvido.',
  'suspenda-antes': 'Suspenda a loja antes de excluir.',
  'nome-diferente': 'O nome digitado não confere com o nome da loja.',
  'valor-invalido': 'Valor inválido.',
  // cobrança
  'limite-plano': 'O plano desta loja chegou ao máximo de produtos. Troque de plano para cadastrar mais.',
  'plano-invalido': 'Plano inválido.',
  'troca-fale-com-admin': 'Depois do teste grátis, a troca de plano é feita pelo administrador da plataforma.',
  'regularize-antes': 'Regularize o pagamento antes de trocar de plano.',
  'intervalo-diferente': 'Só dá para trocar entre planos com o mesmo intervalo (mensal ou anual).',
  'acima-do-plano': 'A loja tem mais produtos do que o plano escolhido permite.',
  'provedor-em-uso': 'Há lojas pagando pelo provedor atual. Não dá para trocar agora.',
  'plano-travado': 'Preço e intervalo travam depois que alguém assina. Arquive e crie outro plano.',
  'escolha-um-plano': 'Escolha um plano para a loja primeiro.',
  planos_preco_centavos_check: 'O preço mínimo é R$ 5,00.',
  planos_nome_check: 'O nome precisa ter de 1 a 60 caracteres.',
}
const GENERICA = 'Não foi possível concluir. Verifique a internet e tente de novo.'

function falha(error, onde) {
  const texto = `${error?.message || ''} ${error?.details || ''}`
  const codigo = Object.keys(MENSAGENS).find((c) => texto.includes(c))
  if (codigo) return new Error(t(MENSAGENS[codigo]))
  console.error('banco:', onde, error?.message) // o motivo técnico fica só no console
  return new Error(t(GENERICA))
}

async function rpc(funcao, args) {
  const { data, error } = await supabase.rpc(funcao, args)
  if (error) throw falha(error, funcao)
  return data
}

async function pedido(q, onde) {
  const { data, error } = await q
  if (error) throw falha(error, onde)
  return data
}

// ---------- conta
export const entrar = () => rpc('entrar_na_plataforma')     // { admin }
export const minhasLojas = () => rpc('minhas_lojas')         // [{ id, nome, slug, suspensa }]

export async function perfil(userId) {
  const [p, f] = await Promise.all([
    pedido(supabase.from('perfis').select('nome, tema, idioma').eq('user_id', userId).maybeSingle(), 'perfil'),
    // a foto de perfil fica numa tabela à parte (pequena, 128 px): se falhar, segue sem ela
    supabase.from('fotos_perfil').select('foto').eq('user_id', userId).maybeSingle().then((r) => r.data?.foto || '', () => ''),
  ])
  return { ...(p || { nome: '', tema: 'escuro', idioma: 'pt-BR' }), avatar: f }
}
// foto de perfil: '' apaga
export const salvarFoto = (userId, foto) => (foto
  ? pedido(supabase.from('fotos_perfil').upsert({ user_id: userId, foto, atualizado_em: new Date().toISOString() }), 'salvar foto')
  : pedido(supabase.from('fotos_perfil').delete().eq('user_id', userId), 'apagar foto'))
export const salvarPerfil = (userId, campos) =>
  pedido(supabase.from('perfis').upsert({ user_id: userId, ...campos }), 'salvar perfil')

// ---------- loja aberta: tudo o que o painel precisa (sem as fotos, que só baixam quando aparecem)
export async function carregarLoja(lojaId) {
  const [loja, categorias, produtos] = await Promise.all([
    pedido(supabase.from('lojas').select('id, nome, slug, descricao, cor, whatsapp, instagram, idioma, logo, banners, banners_celular, banners_links, banners_lugar, tema, formato_foto, vitrine, aviso, horario, endereco_loja, entrega, retirada, entrega_info, pagamento, parcelas, taxas_cartao, aceita_troca, politicas, suspensa').eq('id', lojaId).single(), 'loja'),
    pedido(supabase.from('categorias').select('id, nome, ordem, icone, oculta, pix_desconto').eq('loja_id', lojaId).order('ordem').order('nome'), 'categorias'),
    pedido(supabase.from('produtos').select('id, categoria_id, nome, descricao, preco_centavos, mostrar_preco, promo_centavos, destaque, oculto, pix_desconto, ordem, fotos, variacoes, sku, atualizado_em').eq('loja_id', lojaId).order('ordem').order('nome'), 'produtos'),
  ])
  return { loja, categorias, produtos }
}

export const salvarLoja = (lojaId, campos) =>
  pedido(supabase.from('lojas').update(campos).eq('id', lojaId), 'salvar loja')

// ---------- categorias
export const criarCategoria = (lojaId, nome, ordem, icone = null) =>
  pedido(supabase.from('categorias').insert({ loja_id: lojaId, nome, ordem, icone }), 'criar categoria')
export const mudarCategoria = (id, campos) =>
  pedido(supabase.from('categorias').update(campos).eq('id', id), 'mudar categoria')
export const excluirCategoria = (id) =>
  pedido(supabase.from('categorias').delete().eq('id', id), 'excluir categoria')

// ---------- produtos
export async function salvarProduto(lojaId, id, campos) {
  if (id) return pedido(supabase.from('produtos').update(campos).eq('id', id), 'salvar produto')
  return pedido(supabase.from('produtos').insert({ loja_id: lojaId, ...campos }), 'criar produto')
}
export const excluirProduto = (id) =>
  pedido(supabase.from('produtos').delete().eq('id', id), 'excluir produto')

// ---------- fotos (depósito público "catalogo", pasta da loja)
export async function enviarArquivo(caminho, blob) {
  const { error } = await supabase.storage.from(DEPOSITO).upload(caminho, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false })
  if (error) throw falha(error, 'enviar foto')
  return caminho
}
// copia a foto para outro nome (produto duplicado: cada produto com as suas fotos, para apagar uma não sumir com a outra)
export async function copiarArquivo(de, para) {
  const { error } = await supabase.storage.from(DEPOSITO).copy(de, para)
  if (error) throw falha(error, 'copiar foto')
  return para
}
// apagar arquivos que não são mais usados (se falhar, não atrapalha: o arquivo só fica sobrando)
export async function apagarArquivos(caminhos) {
  const lista = caminhos.filter(Boolean)
  if (!lista.length) return
  try { await supabase.storage.from(DEPOSITO).remove(lista) } catch { /* fica sobrando */ }
}
// endereço público da foto
export const urlArquivo = (caminho) => (caminho ? `${URL_BASE}/storage/v1/object/public/${DEPOSITO}/${caminho}` : '')

// ---------- estatísticas (somadas no banco)
export const estatisticasDaLoja = (lojaId, dias) => rpc('estatisticas_da_loja', { l: lojaId, dias })

// ---------- painel da plataforma (cada função do banco confere se quem chama é administrador)
export const adminUso = () => rpc('admin_uso')
export const adminUsuarios = () => rpc('admin_usuarios')
export const adminCriarLoja = (nome, email) => rpc('admin_criar_loja', { nome_loja: nome, email_dono: email || null })
export const adminSuspender = (lojaId, suspender) => rpc('admin_suspender', { l: lojaId, suspender })
export const adminCadastroLoja = (lojaId) => rpc('admin_cadastro_loja', { l: lojaId })
export const adminSalvarCadastroLoja = (lojaId, dados) => rpc('admin_salvar_cadastro_loja', { l: lojaId, dados })
export const adminAdmins = () => rpc('admin_admins')
export const adminAdicionarAdmin = (email) => rpc('admin_adicionar_admin', { email_pessoa: email })
export const adminRemoverAdmin = (pessoa) => rpc('admin_remover_admin', { pessoa })
export const adminConfig = () => rpc('admin_config')
export const adminDefinirCadastro = (soConvite, comAprovacao) => rpc('admin_definir_cadastro', { so_convite: soConvite, com_aprovacao: comAprovacao })
export const adminPedidos = () => rpc('admin_pedidos')
export const adminAprovarPedido = (pessoa, nomeLoja) => rpc('admin_aprovar_pedido', { pessoa, nome_loja: nomeLoja })
export const adminRecusarPedido = (pessoa) => rpc('admin_recusar_pedido', { pessoa })
export const adminAuditoria = ({ loja, pessoa, limite = 200 } = {}) => rpc('admin_auditoria', { l: loja || null, pessoa: pessoa || null, limite })
export const adminSalvarMarca = (m) => rpc('admin_salvar_marca', { m })
// marca da plataforma: lida até sem login (a tela de entrada usa). Se falhar, fica a marca padrão.
export async function marcaPlataforma() {
  try { const { data, error } = await supabase.rpc('marca_plataforma'); return error ? {} : data || {} } catch { return {} }
}

// excluir uma loja: o banco apaga os dados; depois saem as fotos da pasta dela (se falhar, só ficam sobrando)
export async function adminExcluirLoja(lojaId, nomeDigitado) {
  await rpc('admin_excluir_loja', { l: lojaId, nome_digitado: nomeDigitado })
  try {
    const caminhos = []
    for (const pasta of [lojaId, lojaId + '/p']) {
      const { data } = await supabase.storage.from(DEPOSITO).list(pasta, { limit: 1000 })
      for (const a of data || []) if (a.id) caminhos.push(pasta + '/' + a.name) // a.id vazio = subpasta
    }
    for (let i = 0; i < caminhos.length; i += 100) await supabase.storage.from(DEPOSITO).remove(caminhos.slice(i, i + 100))
  } catch { /* as fotos ficam sobrando, mas a loja já saiu */ }
}

// ---------- cobrança (planos, assinatura de cada loja) e programa de indicação
export const cobrancaDaLoja = (l) => rpc('cobranca_da_loja', { l })
export const trocarPlano = (l, plano) => rpc('trocar_plano', { l, novo: plano })
export const listarPlanos = ({ todos } = {}) => rpc('listar_planos', { todos: !!todos })
export const cobrancaConfig = () => rpc('cobranca_config_admin')
export const definirCobranca = (ligar, tolerancia) => rpc('definir_cobranca', { ligar, tolerancia })
export const definirProvedor = (p) => rpc('definir_provedor', { novo: p })
export const trocarSegredoServidor = () => rpc('trocar_segredo_servidor')
export const salvarPlano = (p) => rpc('salvar_plano', {
  pid: p.id || null, nome_plano: p.nome, preco: p.preco_centavos, intervalo_plano: p.intervalo, dias: p.dias_teste,
  max_p: p.max_produtos || null, visivel_plano: p.visivel,
})
export const planoPadrao = (id) => rpc('plano_padrao', { pid: id })
export const arquivarPlano = (id) => rpc('arquivar_plano', { pid: id })
export const cobrancaResumo = () => rpc('cobranca_resumo')
export const isentarLoja = (l, isentar) => rpc('isentar_loja', { l, isentar })
export const marcarPago = (l, valor, obs) => rpc('marcar_pago', { l, valor, obs })
export const estenderTeste = (l, dias) => rpc('estender_teste', { l, dias })
export const meuProgramaIndicacao = (l) => rpc('meu_programa_indicacao', { l })
export const usarIndicacao = (l, codigo) => rpc('usar_indicacao', { l, codigo })
export const indicacaoAdmin = () => rpc('indicacao_admin')
export const salvarIndicacaoConfig = (ligar, pct, limite) => rpc('salvar_indicacao_config', { ligar, pct, limite_creditos: limite })
export const marcarCreditoUsado = (credito) => rpc('marcar_credito_usado', { credito })
