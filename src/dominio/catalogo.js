// Regras do catálogo, sem tela e sem banco: preço, endereço da loja, WhatsApp, busca e mensagens.
// Usado pelo painel do lojista e pela página pública do catálogo.
import { combinaSku } from './sku.js'

// texto sem acento e em minúsculas, para buscar e comparar ("Pão" acha "pao")
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// ---------- preço (guardado em centavos, para não ter erro de arredondamento)
// "1.234,50", "1234,5", "1234.50" e "R$ 12" funcionam; vazio = sem preço (null); inválido = NaN
export function lerPreco(texto) {
  const s = String(texto ?? '').replace(/\s/g, '').replace(/R\$/i, '')
  if (!s) return null
  const limpo = s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return NaN
  return Math.round(Number(limpo) * 100)
}
// centavos -> texto para o campo de digitar ("1234,50")
export const precoParaCampo = (c) => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','))
// centavos -> "R$ 1.234,50" (formato do idioma)
export const moeda = (c, idioma = 'pt-BR') =>
  (c / 100).toLocaleString(idioma, { style: 'currency', currency: 'BRL' })

// ---------- endereço do catálogo (daxel.vercel.app/<endereço>)
export const RESERVADOS = ['api', 'assets', 'admin', 'app', 'login', 'entrar', 'conta', 'logos', 'daxel', 'catalogo', 'www', 'suporte', 'ajuda', 'termos']
export function limparEndereco(s) {
  return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 40)
}
export function enderecoValido(s) {
  return /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s) && !RESERVADOS.includes(s)
}

// ---------- contatos
export const soNumeros = (s) => String(s ?? '').replace(/\D/g, '')
// WhatsApp guardado só com números e com o código do país (55 quando faltar)
export function lerWhatsapp(s) {
  let n = soNumeros(s)
  if (!n) return ''
  if (n.length <= 11) n = '55' + n
  return n
}
export const whatsappValido = (n) => n === '' || /^\d{12,15}$/.test(n)
// "5511988887777" -> "(11) 98888-7777"
export function mostrarWhatsapp(n) {
  const m = String(n || '').match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : n ? '+' + n : ''
}
export const lerInstagram = (s) => String(s ?? '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/.*$/, '')
export const instagramValido = (s) => /^[A-Za-z0-9._]{0,30}$/.test(s)

export function linkWhatsapp(numero, texto) {
  if (!numero) return null
  return `https://wa.me/${numero}` + (texto ? `?text=${encodeURIComponent(texto)}` : '')
}

// ---------- cores
// bolinhas de cor no cartão: as opções da variação "Cor" que têm um nome de cor conhecido (ex.: "Azul", "Preto fosco")
const NOMES_DE_COR = {
  preto: '#1d1d1f', preta: '#1d1d1f', black: '#1d1d1f', grafite: '#3b3b3d', chumbo: '#4a4a4d', cinza: '#9a9a9f', gray: '#9a9a9f', grey: '#9a9a9f',
  prata: '#d4d4d8', prateado: '#d4d4d8', prateada: '#d4d4d8', silver: '#d4d4d8', branco: '#f5f5f7', branca: '#f5f5f7', white: '#f5f5f7', 'off-white': '#f1ede4', creme: '#f1e6cf', gelo: '#eef1f3',
  bege: '#d9c6a5', nude: '#e3bfa6', caramelo: '#b5763a', marrom: '#7a4b2a', cafe: '#5b3a24', dourado: '#d4b26a', dourada: '#d4b26a', gold: '#d4b26a', titanio: '#b9b4ab',
  vermelho: '#d6312b', vermelha: '#d6312b', red: '#d6312b', vinho: '#7b1f2c', bordo: '#7b1f2c', rosa: '#f2a7bd', pink: '#f2a7bd', 'rosa-claro': '#f7c9d6', pessego: '#f6b99a',
  laranja: '#f0782a', orange: '#f0782a', coral: '#f27c66', amarelo: '#f5cf3b', amarela: '#f5cf3b', yellow: '#f5cf3b', mostarda: '#c99a1c',
  verde: '#3a9a5b', green: '#3a9a5b', 'verde-agua': '#8fd3c1', menta: '#a8dcc4', oliva: '#6b6f3a', 'verde-militar': '#4b5320',
  azul: '#2f6fd6', blue: '#2f6fd6', 'azul-claro': '#a9c9ef', 'azul-marinho': '#1f2a4a', marinho: '#1f2a4a', navy: '#1f2a4a', celeste: '#a9c9ef', turquesa: '#2bb3b1',
  roxo: '#7a4fc9', roxa: '#7a4fc9', purple: '#7a4fc9', lilas: '#c3a8e6', lavanda: '#c9b8ea', violeta: '#8b5cf6',
}
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function corDoNome(nome) {
  const n = semAcento(nome || '').replace(/\s+/g, '-')
  if (NOMES_DE_COR[n]) return NOMES_DE_COR[n]
  const [primeira, segunda] = n.split('-') // "Azul Marinho", "Preto fosco": tenta as duas primeiras palavras, depois a primeira
  return NOMES_DE_COR[primeira + '-' + segunda] || NOMES_DE_COR[primeira] || null
}
export const ehGrupoDeCor = (g) => /^(cor|cores|colou?r)$/.test(semAcento(g?.nome || ''))
// fotos de cada cor: escolhida a cor, a galeria mostra só as fotos dela (sem fotos marcadas, mostra todas)
export function fotosDaEscolha(p, escolhas = []) {
  const todas = Array.isArray(p?.fotos) ? p.fotos : []
  const vs = variacoesDe(p)
  const i = vs.findIndex(ehGrupoDeCor)
  const cor = i >= 0 ? escolhas[i] : null
  const mapa = i >= 0 && vs[i].fotos && typeof vs[i].fotos === 'object' ? vs[i].fotos : {}
  const daCor = cor ? (mapa[cor] || []).filter((c) => todas.includes(c)) : []
  if (!daCor.length) return todas
  // as fotos da cor e, depois delas, as que valem para todas as cores (ex.: caixa, itens inclusos)
  const comCor = new Set(Object.values(mapa).flat())
  return [...daCor, ...todas.filter((c) => !comCor.has(c))]
}
// cor que já vem escolhida ao abrir o produto: a da foto de capa (ou a primeira cor que tem fotos)
export function corDaCapa(p) {
  const g = variacoesDe(p).find(ehGrupoDeCor)
  const mapa = g?.fotos && typeof g.fotos === 'object' ? g.fotos : null
  if (!mapa) return null
  const capa = Array.isArray(p.fotos) ? p.fotos[0] : null
  const daCapa = g.opcoes.find((o) => (mapa[o] || []).includes(capa))
  return daCapa || g.opcoes.find((o) => (mapa[o] || []).some((c) => p.fotos.includes(c))) || null
}
// de que cor é cada foto (para o formulário): { caminho: 'Azul' }
export function coresDasFotos(variacoes = []) {
  const g = variacoes.find((v) => v && ehGrupoDeCor(v) && v.fotos && typeof v.fotos === 'object')
  if (!g) return {}
  return Object.fromEntries(Object.entries(g.fotos).flatMap(([cor, lista]) => (Array.isArray(lista) ? lista.map((c) => [c, cor]) : [])))
}
// grava na variação "Cor" as fotos de cada cor (só cores que existem e fotos que estão no produto)
export function juntarFotosDasCores(variacoes, fotos) {
  return variacoes.map((g) => {
    if (!ehGrupoDeCor(g)) return g
    const mapa = {}
    for (const { caminho, cor } of fotos) if (cor && g.opcoes.includes(cor)) (mapa[cor] ||= []).push(caminho)
    return Object.keys(mapa).length ? { ...g, fotos: mapa } : g
  })
}
export function coresDoProduto(p) {
  const g = (Array.isArray(p?.variacoes) ? p.variacoes : []).find((v) => v && ehGrupoDeCor(v) && Array.isArray(v.opcoes))
  return g ? g.opcoes.map((o) => ({ nome: o, cor: corDoNome(o) })).filter((c) => c.cor) : []
}
export const corValida = (s) => /^#[0-9a-f]{6}$/i.test(s || '')
// cor de texto legível sobre uma cor de fundo
export function textoSobre(hex) {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return L > 0.4 ? '#10131a' : '#ffffff'
}
// ---------- aparência do catálogo (o que a loja escolhe em Minha loja)
export const TEMAS = ['auto', 'escuro', 'claro']
export const FORMATOS_FOTO = ['quadrada', 'retrato', 'paisagem']
export const VITRINES = ['grade', 'lista']
// valores guardados que não existem mais (ou vazios) viram o padrão
export const aparencia = (l = {}) => ({
  tema: TEMAS.includes(l.tema) ? l.tema : 'auto',
  formato_foto: FORMATOS_FOTO.includes(l.formato_foto) ? l.formato_foto : 'quadrada',
  vitrine: VITRINES.includes(l.vitrine) ? l.vitrine : 'grade',
})

// cor automática: branca no tema escuro e preta no tema claro (fica sempre visível).
// Guardada como preto; escolher branco ou preto puro também conta como automática (branco some no tema claro e preto no escuro).
export const COR_AUTOMATICA = '#000000'
export const corAutomatica = (c) => /^#(000000|ffffff)$/i.test(c || '')
export const CORES_SUGERIDAS = ['#1e63ff', '#7c3aed', '#db2777', '#e11d48', '#ea580c', '#ca8a04', '#16a34a', '#0d9488', '#0f172a', '#78350f']

// ---------- fotos: cada foto tem a versão grande e a pequena ("-p"), usada nas listas
export const fotoPequena = (caminho) => (caminho ? caminho.replace(/(\.[a-z]+)$/i, '-p$1') : '')
export const MAX_FOTOS = 15
// banners da loja: até 3 no topo do catálogo (passam em sequência) e até 3 no meio da página (entre as fileiras de produtos).
// Aceita o formato antigo (um banner só) para catálogos guardados no celular antes da mudança.
export const MAX_BANNERS = 3 // em cada lugar
export const MAX_BANNERS_TOTAL = MAX_BANNERS * 2
export const LUGARES_BANNER = ['topo', 'meio']
export const bannersDe = (l = {}) => (Array.isArray(l.banners) ? l.banners : l.banner ? [l.banner] : []).filter(Boolean).slice(0, MAX_BANNERS_TOTAL)
// para onde o banner leva ao ser tocado: '' (nada), 'todos' (todos os produtos), 'c:<categoria>' ou 'p:<produto>'
export const linkBannerValido = (v) => v === '' || v === 'todos' || /^[cp]:[a-z0-9-]{1,40}$/.test(v)
// cada banner completo: a foto do computador (deitada), a do celular (em pé, opcional) e o destino do toque.
// banners_celular e banners_links andam na mesma ordem dos banners ('' = não tem).
export function bannersCompletos(l = {}) {
  const cel = Array.isArray(l.banners_celular) ? l.banners_celular : []
  const links = Array.isArray(l.banners_links) ? l.banners_links : []
  const lugares = Array.isArray(l.banners_lugar) ? l.banners_lugar : []
  return bannersDe(l).map((foto, i) => ({ foto, celular: typeof cel[i] === 'string' ? cel[i] : '', link: linkBannerValido(links[i] || '') ? links[i] || '' : '',
    lugar: lugares[i] === 'meio' ? 'meio' : 'topo' }))
}

// ---------- busca de produtos
export function filtrarProdutos(produtos, { busca = '', categoria = null } = {}) {
  const b = norm(busca)
  return produtos.filter((p) =>
    (!categoria || (categoria === 'sem' ? !p.categoria : p.categoria === categoria))
    && (!b || norm(p.nome).includes(b) || norm(p.descricao).includes(b) || combinaSku(p, busca)))
}

// ---------- resumo do catálogo (Início)
// dados: { loja, categorias, produtos } do painel
export function resumoDoCatalogo({ loja, categorias, produtos }) {
  const semFoto = produtos.filter((p) => !p.fotos.length)
  const semCategoria = produtos.filter((p) => !p.categoria_id)
  const semPreco = produtos.filter((p) => p.mostrar_preco && p.preco_centavos == null)
  const semDescricao = produtos.filter((p) => !p.descricao.trim())
  // quantos produtos em cada categoria (na ordem do catálogo), e os sem categoria no fim
  const porCategoria = [
    ...categorias.map((c) => ({ id: c.id, nome: c.nome, total: produtos.filter((p) => p.categoria_id === c.id).length })),
    ...(semCategoria.length ? [{ id: 'sem', nome: null, total: semCategoria.length }] : []),
  ]
  // passos para o catálogo ficar completo (cada um vale o mesmo na porcentagem)
  const passos = [
    { id: 'logo', ok: !!loja.logo },
    { id: 'whatsapp', ok: !!loja.whatsapp },
    { id: 'descricao', ok: !!loja.descricao.trim() },
    { id: 'categorias', ok: categorias.length > 0 },
    { id: 'produtos', ok: produtos.length > 0 },
    { id: 'fotos', ok: produtos.length > 0 && semFoto.length === 0 },
  ]
  const completo = Math.round((passos.filter((p) => p.ok).length / passos.length) * 100)
  // alterados por último primeiro
  return { semFoto, semCategoria, semPreco, semDescricao, porCategoria, passos, completo }
}

// ---------- variações do produto (ex.: Cor: Azul, Preto / Tamanho: P, M, G)
export const MAX_VARIACOES = 3
export const MAX_OPCOES = 20
export const MAX_TEXTO_VARIACAO = 30
export const SUGESTOES_VARIACAO = ['Cor', 'Armazenamento', 'Condição', 'Tamanho', 'Modelo']

// "P, M, G" vira ['P', 'M', 'G'] (dá para colar várias opções de uma vez, separadas por vírgula)
export const separarOpcoes = (texto) => String(texto ?? '').split(/[,;\n]/).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean)

// limpa o que veio do formulário: tira espaços, grupos sem nome e opções repetidas.
// condição do aparelho (Novo, Swap, Open Box, CPO): é uma variação chamada "Condição", cada opção com o seu preço
export const CONDICOES = ['Novo', 'Swap', 'Open Box', 'CPO']
export const ehGrupoDeCondicao = (g) => /^(condicao|estado|condition)$/.test(semAcento(g?.nome || ''))
// condições em que o produto é vendido; sem a variação, conta como "Novo" (ex.: acessórios lacrados)
export function condicoesDoProduto(p) {
  const g = variacoesDe(p).find(ehGrupoDeCondicao)
  return g ? g.opcoes : ['Novo']
}
// condições que aparecem na loja, na ordem de CONDICOES e depois as outras
export function condicoesDaLoja(produtos = []) {
  if (!produtos.some((p) => variacoesDe(p).some(ehGrupoDeCondicao))) return []
  const vistas = new Map()
  for (const p of produtos) for (const c of condicoesDoProduto(p)) if (!vistas.has(norm(c))) vistas.set(norm(c), c)
  const ordem = (c) => { const i = CONDICOES.findIndex((x) => norm(x) === norm(c)); return i < 0 ? 99 : i }
  return [...vistas.values()].sort((a, b) => ordem(a) - ordem(b))
}
// o produto visto numa condição só (filtro do catálogo): a variação fica só com aquela opção e o preço já soma o acréscimo dela.
// Devolve null se o produto não é vendido nessa condição
export function soNaCondicao(p, condicao) {
  const vs = variacoesDe(p)
  const i = vs.findIndex(ehGrupoDeCondicao)
  if (i < 0) return norm(condicao) === norm('Novo') ? p : null
  const g = vs[i]
  const op = g.opcoes.find((o) => norm(o) === norm(condicao))
  if (!op) return null
  const extra = extraDe(g, op)
  return { ...p, preco: p.preco == null ? null : p.preco + extra, preco_antigo: extra ? null : p.preco_antigo,
    variacoes: vs.map((v, k) => (k === i ? { nome: v.nome, opcoes: [op] } : v)) }
}

// extras (opcional): acréscimo de preço de cada opção, na mesma ordem das opções (texto do campo ou centavos).
// Devolve { variacoes } ou { erro: código } (o painel traduz o código para a mensagem)
export function limparVariacoes(lista = []) {
  const variacoes = []
  for (const g of lista) {
    const nome = String(g.nome ?? '').trim().replace(/\s+/g, ' ')
    const vistas = new Set()
    const opcoes = []
    const extras = []
    for (const [k, o] of (g.opcoes || []).entries()) {
      const op = String(o ?? '').trim().replace(/\s+/g, ' ')
      if (!op || vistas.has(norm(op))) continue
      const bruto = g.extras?.[k]
      const extra = typeof bruto === 'number' ? bruto : lerPreco(bruto)
      if (Number.isNaN(extra) || (extra != null && (extra < 0 || extra > 100000000))) return { erro: 'preco-opcao', nome: op }
      vistas.add(norm(op)); opcoes.push(op); extras.push(extra || 0)
    }
    if (!nome && !opcoes.length) continue // grupo vazio: ignora
    if (!nome) return { erro: 'sem-nome' }
    if (!opcoes.length) return { erro: 'sem-opcoes', nome }
    if (nome.length > MAX_TEXTO_VARIACAO || opcoes.some((o) => o.length > MAX_TEXTO_VARIACAO)) return { erro: 'longo' }
    if (opcoes.length > MAX_OPCOES) return { erro: 'muitas-opcoes', nome }
    if (variacoes.some((v) => norm(v.nome) === norm(nome))) return { erro: 'repetida', nome }
    variacoes.push(extras.some(Boolean) ? { nome, opcoes, extras } : { nome, opcoes })
  }
  if (variacoes.length > MAX_VARIACOES) return { erro: 'muitas' }
  return { variacoes: ordenarVariacoes(variacoes) }
}

// variações que vieram do banco/catálogo: só o que tem o formato certo
// ordem das variações no jeito da Apple: Cor, depois Armazenamento, depois Condição; as outras vêm depois, na ordem em que foram criadas
const posicaoVariacao = (nome) => {
  const n = norm(nome)
  if (/^(cor|cores|color|colour)$/.test(n)) return 0
  if (/^(armazenamento|capacidade|memoria|storage|capacity)$/.test(n)) return 1
  if (ehGrupoDeCondicao({ nome })) return 2
  return 3
}
export const ehGrupoDeArmazenamento = (g) => posicaoVariacao(g?.nome || '') === 1
// opção que já vem escolhida (ex.: armazenamento, como na iPlace): a mais barata; empatando, a primeira
export const opcaoMaisBarata = (g) => g.opcoes.reduce((m, o) => (extraDe(g, o) < extraDe(g, m) ? o : m), g.opcoes[0])
export const ordenarVariacoes = (lista) => lista.map((g, i) => [g, i]).sort((a, b) => posicaoVariacao(a[0].nome) - posicaoVariacao(b[0].nome) || a[1] - b[1]).map(([g]) => g)
export const variacoesDe = (p) => (Array.isArray(p?.variacoes) ? ordenarVariacoes(p.variacoes.filter((g) => g && typeof g.nome === 'string' && Array.isArray(g.opcoes) && g.opcoes.length)) : [])

// a escolha do cliente ainda vale? (a loja pode ter mudado as opções depois que ele pôs na sacolinha)
export function escolhaValida(p, escolhas = []) {
  const vs = variacoesDe(p)
  if (vs.length !== escolhas.length) return false
  return vs.every((g, i) => g.opcoes.includes(escolhas[i]))
}

// "Tamanho: M · Cor: Azul"
export const textoEscolhas = (p, escolhas = []) => variacoesDe(p).map((g, i) => `${g.nome}: ${escolhas[i]}`).join(' · ')

// acréscimo de uma opção (0 se não tiver)
export const extraDe = (g, opcao) => (Array.isArray(g.extras) ? Number(g.extras[g.opcoes.indexOf(opcao)]) || 0 : 0)
// alguma opção muda o preço?
export const temExtras = (p) => variacoesDe(p).some((g) => Array.isArray(g.extras) && g.extras.some((x) => Number(x) > 0))
// preço com as opções escolhidas (null = sob consulta). Escolha incompleta conta as que já foram escolhidas
export function precoComEscolhas(p, escolhas = []) {
  if (p?.preco == null) return null
  return variacoesDe(p).reduce((soma, g, i) => soma + (escolhas[i] ? extraDe(g, escolhas[i]) : 0), p.preco)
}
// menor preço possível (para o "a partir de" do cartão)
export function precoMinimo(p) {
  if (p?.preco == null) return null
  return variacoesDe(p).reduce((soma, g) => soma + Math.min(...g.opcoes.map((o) => extraDe(g, o))), p.preco)
}

// ---------- ordem, destaque e promoção
// ordem do catálogo: a que o lojista escolheu; empate (ou produto ainda sem ordem) vai pelo nome
export const porOrdem = (a, b) => (a.ordem || 0) - (b.ordem || 0) || a.nome.localeCompare(b.nome)
// quanto o preço caiu, em % arredondado (ex.: de 150,00 por 129,90 = 13%)
export const desconto = (antes, agora) => (antes > 0 && agora != null && agora < antes ? Math.round((1 - agora / antes) * 100) : 0)

// ---------- informações para o cliente (aviso no topo, horário, endereço, entrega/retirada, pagamento)
export const LIMITES_INFO = { aviso: 140, horario: 300, endereco_loja: 200, entrega_info: 200, pagamento: 200 }
export const informacoes = (l = {}) => ({
  aviso: l.aviso || '', horario: l.horario || '', endereco_loja: l.endereco_loja || '',
  entrega: !!l.entrega, retirada: !!l.retirada, entrega_info: l.entrega_info || '', pagamento: l.pagamento || '',
  aceita_troca: !!l.aceita_troca,
})
// troca de aparelho (como o Buyback da iPlace): aparece só nos aparelhos (pela categoria; sem categoria, pelo nome)
const APARELHO = /iphone|ipad|mac|imac|apple ?watch|rel[oó]gio|celular|smartphone|notebook|tablet|galaxy|xiaomi|redmi|motorola|\bmoto\b/i
export const ehAparelho = (p, nomeCategoria = '') => APARELHO.test(nomeCategoria || p?.nome || '')
export const MAX_TEXTO_TROCA = 100
// ---------- pagamento
// desconto no Pix: cada categoria tem o seu, e o produto pode ter um próprio (vazio = segue a categoria)
export const PIX_DESCONTOS = [0, 3, 5, 7, 8, 10, 12, 15, 20]
export const MAX_PIX = 50
// cartão: em até quantas vezes, e a taxa da maquininha de cada número de parcelas (em %, a 1ª é a do crédito à vista)
export const PARCELAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24]
export const MAX_TAXA = 50
const inteiro = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min }
export const pixValido = (v) => inteiro(v, 0, MAX_PIX)
// taxa com até 2 casas (ex.: 3,49); texto vazio ou inválido = 0
export const lerTaxa = (v) => { const n = Number(String(v ?? '').replace(',', '.').trim() || 0); return Number.isFinite(n) ? Math.min(MAX_TAXA, Math.max(0, Math.round(n * 100) / 100)) : 0 }
export const taxaParaCampo = (n) => (n ? String(n).replace('.', ',') : '')
export const condicoesPreco = (l = {}) => {
  const parcelas = inteiro(l.parcelas, 1, 24)
  const taxas = Array.isArray(l.taxas_cartao) ? l.taxas_cartao : []
  return { parcelas, taxas_cartao: Array.from({ length: parcelas }, (_, i) => lerTaxa(taxas[i])) }
}
// desconto no Pix de um produto no painel: o dele ou, se vazio, o da categoria
export const pixDoProduto = (p, categorias = []) => (p?.pix_desconto != null ? pixValido(p.pix_desconto) : pixValido(categorias.find((c) => c.id === p?.categoria_id)?.pix_desconto))
// em centavos: preço com o desconto do Pix (arredondado)
// o preço cadastrado já é o do Pix (o mais barato): o "x% de desconto no Pix" é só escrito, não muda o valor.
// O cartão fica mais caro pela taxa da maquininha (totalNoCartao)
export const precoNoPix = (centavos) => centavos
// no cartão, a taxa da maquininha entra no preço para a loja receber o valor cheio:
// total = preço ÷ (1 − taxa). Ex.: R$ 1.000,00 com taxa de 10% = R$ 1.111,12
export const totalNoCartao = (centavos, taxa = 0) => (taxa > 0 ? Math.ceil(centavos / (1 - taxa / 100)) : centavos)
// valor de cada parcela (arredondado para cima, para a soma não ficar abaixo do total)
export const valorDaParcela = (centavos, n, taxa = 0) => Math.ceil(totalNoCartao(centavos, taxa) / n)
// tem alguma informação para mostrar no "Informações da loja" do catálogo?
export const temInformacoes = (l = {}) => !!(l.horario || l.endereco_loja || l.entrega || l.retirada || l.pagamento)
// link do mapa para o endereço (abre no Google Maps do cliente)
export const linkMapa = (endereco) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`

// endereço para o mapa: quando a loja escreveu só a rua (sem cidade nem estado), o mapa não acha e mostra o mundo todo;
// então completa com o estado do DDD do WhatsApp (ex.: 85 → CE) e "Brasil"
const UF_DO_DDD = { 1: 'SP', 21: 'RJ', 22: 'RJ', 24: 'RJ', 27: 'ES', 28: 'ES', 3: 'MG', 41: 'PR', 42: 'PR', 43: 'PR', 44: 'PR', 45: 'PR', 46: 'PR',
  47: 'SC', 48: 'SC', 49: 'SC', 51: 'RS', 53: 'RS', 54: 'RS', 55: 'RS', 61: 'DF', 62: 'GO', 64: 'GO', 63: 'TO', 65: 'MT', 66: 'MT', 67: 'MS',
  68: 'AC', 69: 'RO', 71: 'BA', 73: 'BA', 74: 'BA', 75: 'BA', 77: 'BA', 79: 'SE', 81: 'PE', 87: 'PE', 82: 'AL', 83: 'PB', 84: 'RN', 85: 'CE', 88: 'CE',
  86: 'PI', 89: 'PI', 91: 'PA', 93: 'PA', 94: 'PA', 92: 'AM', 97: 'AM', 95: 'RR', 96: 'AP', 98: 'MA', 99: 'MA' }
const UFS = /\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b|brasil|brazil/i
export function enderecoNoMapa(endereco, whatsapp) {
  const e = String(endereco || '').trim()
  if (!e || UFS.test(e)) return e
  const ddd = String(whatsapp || '').match(/^55(\d{2})/)?.[1]
  const uf = ddd && (UF_DO_DDD[ddd] || UF_DO_DDD[ddd[0]])
  return uf ? `${e}, ${uf}, Brasil` : `${e}, Brasil`
}

// ---------- estatísticas
// dados: { hoje: 'AAAA-MM-DD', dias: [{ dia, tipo, total }], produtos: [{ id, total }] } (vem do banco, já somado)
// devolve os totais do período, os do período anterior (para comparar), as visitas dia a dia e os produtos mais vistos
const TIPOS_ESTATISTICA = ['visita', 'produto', 'pedido', 'whats']
const diaMenos = (dia, n) => { const d = new Date(dia + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
export function resumirEstatisticas(dados, produtos, dias) {
  const hoje = dados?.hoje || new Date().toLocaleDateString('sv')
  const lista = Array.from({ length: dias }, (_, i) => diaMenos(hoje, dias - 1 - i)) // do mais antigo até hoje
  const inicio = lista[0], inicioAnterior = diaMenos(hoje, 2 * dias - 1)
  const zerado = () => Object.fromEntries(TIPOS_ESTATISTICA.map((k) => [k, 0]))
  const totais = zerado(), anteriores = zerado(), visitas = Object.fromEntries(lista.map((d) => [d, 0]))
  // dia a dia de cada número, no período e no anterior (para o gráfico comparar as duas linhas)
  const listaAnterior = Array.from({ length: dias }, (_, i) => diaMenos(hoje, 2 * dias - 1 - i))
  const porDia = Object.fromEntries(TIPOS_ESTATISTICA.map((k) => [k, {}]))
  for (const e of dados?.dias || []) {
    if (!TIPOS_ESTATISTICA.includes(e.tipo)) continue
    const n = Number(e.total) || 0
    if (e.dia >= inicioAnterior && e.dia <= hoje) porDia[e.tipo][e.dia] = (porDia[e.tipo][e.dia] || 0) + n
    if (e.dia >= inicio && e.dia <= hoje) { totais[e.tipo] += n; if (e.tipo === 'visita') visitas[e.dia] += n }
    else if (e.dia >= inicioAnterior && e.dia < inicio) anteriores[e.tipo] += n
  }
  const porId = new Map(produtos.map((p) => [p.id, p]))
  const maisVistos = (dados?.produtos || []).filter((x) => porId.has(x.id)).slice(0, 5).map((x) => ({ produto: porId.get(x.id), total: Number(x.total) || 0 }))
  const serie = (dias_, k) => dias_.map((dia) => ({ dia, total: porDia[k][dia] || 0 }))
  const series = Object.fromEntries(TIPOS_ESTATISTICA.map((k) => [k, serie(lista, k)]))
  const seriesAnteriores = Object.fromEntries(TIPOS_ESTATISTICA.map((k) => [k, serie(listaAnterior, k)]))
  return { totais, anteriores, series, seriesAnteriores, visitas: lista.map((dia) => ({ dia, total: visitas[dia] })), maisVistos, vazio: TIPOS_ESTATISTICA.every((k) => !totais[k] && !anteriores[k]) }
}
// variação em % contra o período anterior (null quando não dá para comparar)
export const variacao = (agora, antes) => (antes > 0 ? Math.round(((agora - antes) / antes) * 100) : null)

// ---------- ícones das categorias e categorias prontas por tipo de loja
export const ICONES_CATEGORIA = ['celular', 'android', 'tablet', 'notebook', 'relogio', 'fone', 'carregador',
  'camiseta', 'camisa', 'calca', 'short', 'vestido', 'saia', 'jaqueta', 'tenis', 'bolsa', 'bone', 'oculos', 'etiqueta']
export const iconeValido = (id) => ICONES_CATEGORIA.includes(id)
export const MODELOS_CATEGORIAS = {
  celular: [
    { nome: 'iPhone', icone: 'celular' }, { nome: 'iPad', icone: 'tablet' }, { nome: 'Mac', icone: 'notebook' }, { nome: 'Apple Watch', icone: 'relogio' },
    { nome: 'AirPods', icone: 'fone' }, { nome: 'Xiaomi', icone: 'android' }, { nome: 'Acessórios', icone: 'carregador' },
  ],
  roupas: [
    { nome: 'Camisetas', icone: 'camiseta' }, { nome: 'Camisas', icone: 'camisa' }, { nome: 'Calças', icone: 'calca' }, { nome: 'Shorts e bermudas', icone: 'short' },
    { nome: 'Vestidos', icone: 'vestido' }, { nome: 'Saias', icone: 'saia' }, { nome: 'Jaquetas e casacos', icone: 'jaqueta' }, { nome: 'Calçados', icone: 'tenis' },
    { nome: 'Bolsas', icone: 'bolsa' }, { nome: 'Acessórios', icone: 'bone' },
  ],
}
// categoria sem ícone escolhido: tenta adivinhar pelo nome ("iPhones" → celular, "Calças jeans" → calça). "Acessórios" fica sem (serve para os dois tipos).
const PELO_NOME = [
  [/^(iphone|celular|smartphone)/, 'celular'], [/^(xiaomi|redmi|poco|samsung|galaxy|motorola|moto|android|realme)/, 'android'], [/^(ipad|tablet)/, 'tablet'],
  [/^(mac|macbook|notebook|laptop|computador)/, 'notebook'], [/(watch|relogio|smartwatch)/, 'relogio'], [/^(airpods?|fones?|headphone|earbud)/, 'fone'],
  [/^(carregador|cabo|capinha|capa|pelicula)/, 'carregador'],
  [/^(camiseta|blusa|t-?shirt|regata|cropped)/, 'camiseta'], [/^(camisa|polo)/, 'camisa'], [/^(calca|jeans|legging)/, 'calca'], [/^(short|bermuda)/, 'short'],
  [/^(vestido|macacao)/, 'vestido'], [/^saia/, 'saia'], [/^(jaqueta|casaco|moletom|blazer|agasalho)/, 'jaqueta'],
  [/^(calcado|tenis|sapato|sandalia|chinelo|bota)/, 'tenis'], [/^(bolsa|mochila|carteira)/, 'bolsa'], [/^(bone|chapeu|touca)/, 'bone'], [/^oculos/, 'oculos'],
]
export function iconeDaCategoria(c) {
  if (iconeValido(c?.icone)) return c.icone
  const n = (c?.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  return PELO_NOME.find(([r]) => r.test(n))?.[1] || null
}
