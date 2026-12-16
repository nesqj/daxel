// Ações do painel do lojista. Cada função confere os dados e devolve { erro } ou aplicar(R),
// que grava pelo repositório R (banco + preparo de imagens), recebido do app (src/app/useConta.js).
// As telas nunca falam com o banco direto: sempre passam por aqui.
import { t } from '../i18n.js'
import {
  aparencia, informacoes, condicoesPreco, lerTaxa, pixValido, MAX_TAXA, MAX_PIX, condicoesDaLoja, iconeValido, MODELOS_CATEGORIAS, LIMITES_INFO, porOrdem, MAX_FOTOS, MAX_BANNERS, LUGARES_BANNER, bannersDe, bannersCompletos, linkBannerValido, MAX_OPCOES, MAX_TEXTO_VARIACAO, MAX_VARIACOES, limparVariacoes, juntarFotosDasCores, coresDasFotos, corValida, enderecoValido, fotoPequena, instagramValido, lerInstagram, lerPreco, lerWhatsapp, whatsappValido,
} from '../dominio/catalogo.js'
import { POLITICAS, MAX_POLITICA, textoPadraoPolitica } from '../dominio/politicas.js'

const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))

// ---------- produtos

// fotos: lista na ordem da tela; cada item é { caminho } (já salva) ou { arquivo } (nova, escolhida agora)
export function salvarProduto(dados, produto, form) {
  const nome = form.nome.trim()
  if (!nome) return { erro: t('Dê um nome ao produto.') }
  if (nome.length > 80) return { erro: t('O nome do produto pode ter até 80 caracteres.') }
  const preco = lerPreco(form.preco)
  if (Number.isNaN(preco)) return { erro: t('Preço inválido. Exemplo: 49,90') }
  if (form.descricao.length > 1000) return { erro: t('A descrição pode ter até 1000 caracteres.') }
  if (form.fotos.length > MAX_FOTOS) return { erro: t('Cada produto pode ter até {n} fotos.', { n: MAX_FOTOS }) }
  if (form.pix != null && (!/^\d{0,2}$/.test(String(form.pix).trim()) || Number(form.pix) > MAX_PIX)) return { erro: t('Desconto no Pix inválido. Use um número de 0 a {max}, ou deixe vazio para usar o da categoria.', { max: MAX_PIX }) }
  const { variacoes, erro: erroVar, nome: nomeVar } = limparVariacoes(form.variacoes)
  if (erroVar) {
    return { erro: {
      'sem-nome': t('Dê um nome a cada variação. Ex: Cor, Tamanho.'),
      'sem-opcoes': t('A variação "{nome}" precisa de pelo menos uma opção.', { nome: nomeVar }),
      longo: t('Nome de variação e opção podem ter até {n} letras.', { n: MAX_TEXTO_VARIACAO }),
      'muitas-opcoes': t('A variação "{nome}" pode ter até {n} opções.', { nome: nomeVar, n: MAX_OPCOES }),
      repetida: t('A variação "{nome}" está repetida.', { nome: nomeVar }),
      muitas: t('Cada produto pode ter até {n} variações.', { n: MAX_VARIACOES }),
      'preco-opcao': t('Preço inválido na opção "{nome}". Exemplo: 20,00', { nome: nomeVar }),
    }[erroVar] }
  }
  // promoção: preço menor que o normal; o normal aparece riscado no catálogo
  let promo = null
  if (form.emPromocao) {
    if (preco == null) return { erro: t('Para colocar em promoção, digite primeiro o preço normal.') }
    promo = lerPreco(form.promo)
    if (promo == null || Number.isNaN(promo)) return { erro: t('Digite o preço promocional. Exemplo: 39,90') }
    if (promo >= preco) return { erro: t('O preço promocional precisa ser menor que o preço normal.') }
  }
  const lojaId = dados.loja.id
  // produto novo entra no fim da lista (a ordem pode ser mudada depois em "Organizar")
  const ordem = produto ? undefined : dados.produtos.reduce((m, p) => Math.max(m, p.ordem || 0), 0) + 1

  return {
    aplicar: async (R) => {
      // 1. envia as fotos novas (grande + pequena)
      const caminhos = []
      for (const f of form.fotos) {
        if (f.caminho) { caminhos.push(f.caminho); continue }
        const { grande, pequena } = await R.prepararFoto(f.arquivo).catch(() => { throw new Error(t('Não foi possível ler uma das fotos. Tente outra imagem.')) })
        const caminho = `${lojaId}/p/${novoId()}.${R.extensao(grande)}`
        await R.enviarArquivo(caminho, grande)
        await R.enviarArquivo(fotoPequena(caminho), pequena)
        caminhos.push(caminho)
      }
      // 2. grava o produto
      await R.salvarProduto(lojaId, produto?.id, {
        nome,
        descricao: form.descricao.trim(),
        preco_centavos: preco,
        mostrar_preco: !!form.mostrarPreco,
        categoria_id: form.categoria || null,
        fotos: caminhos,
        // cada foto com a cor dela (no formulário, "cor" de cada foto; aqui, o caminho já enviado)
        variacoes: juntarFotosDasCores(variacoes, form.fotos.map((f, i) => ({ caminho: caminhos[i], cor: f.cor || '' }))),
        promo_centavos: promo,
        destaque: !!form.destaque,
        oculto: !!form.oculto,
        // vazio = segue o desconto da categoria
        pix_desconto: form.pix === '' || form.pix == null ? null : pixValido(form.pix),
        ...(ordem != null && { ordem }),
      })
      // 3. destaque: um por categoria (é o produto do quadro dela na página inicial); ligar este desliga o outro
      if (form.destaque) {
        const outros = dados.produtos.filter((p) => p.destaque && p.id !== produto?.id && (p.categoria_id || null) === (form.categoria || null))
        for (const p of outros) await R.salvarProduto(lojaId, p.id, { destaque: false })
      }
      // 4. apaga as fotos que saíram
      const sairam = (produto?.fotos || []).filter((c) => !caminhos.includes(c))
      await R.apagarArquivos(sairam.flatMap((c) => [c, fotoPequena(c)]))
    },
  }
}

export function excluirProduto(produto) {
  return {
    aplicar: async (R) => {
      await R.excluirProduto(produto.id)
      await R.apagarArquivos((produto.fotos || []).flatMap((c) => [c, fotoPequena(c)]))
    },
  }
}

// cópia do produto (com cópias das fotos: cada produto com as suas, para excluir um não apagar as fotos do outro)
export function duplicarProduto(dados, produto) {
  const lojaId = dados.loja.id
  const nome = t('{nome} (cópia)', { nome: produto.nome }).slice(0, 80)
  return {
    aplicar: async (R) => {
      const fotos = []
      const cores = coresDasFotos(produto.variacoes || [])
      const novasCores = []
      for (const c of produto.fotos || []) {
        const novo = `${lojaId}/p/${novoId()}.${c.split('.').pop()}`
        await R.copiarArquivo(c, novo)
        await R.copiarArquivo(fotoPequena(c), fotoPequena(novo))
        fotos.push(novo)
        novasCores.push({ caminho: novo, cor: cores[c] || '' })
      }
      const variacoes = juntarFotosDasCores((produto.variacoes || []).map(({ fotos: _f, ...g }) => g), novasCores)
      await R.salvarProduto(lojaId, null, {
        nome, descricao: produto.descricao, preco_centavos: produto.preco_centavos, mostrar_preco: produto.mostrar_preco,
        promo_centavos: produto.promo_centavos ?? null, destaque: false, oculto: !!produto.oculto, categoria_id: produto.categoria_id || null,
        fotos, variacoes, ordem: produto.ordem || 0, pix_desconto: produto.pix_desconto ?? null,
      })
    },
  }
}

// sobe (-1) ou desce (+1) o produto dentro da categoria dele (o catálogo mostra por categoria); regrava a ordem que mudou
export function moverProduto(dados, produto, direcao) {
  const lista = dados.produtos.filter((p) => (p.categoria_id || null) === (produto.categoria_id || null)).sort(porOrdem)
  const i = lista.findIndex((p) => p.id === produto.id)
  const j = i + direcao
  if (i < 0 || j < 0 || j >= lista.length) return { erro: null }
  ;[lista[i], lista[j]] = [lista[j], lista[i]]
  const mudaram = lista.map((p, k) => ({ p, ordem: k + 1 })).filter(({ p, ordem }) => (p.ordem || 0) !== ordem)
  return { aplicar: async (R) => { for (const { p, ordem } of mudaram) await R.salvarProduto(null, p.id, { ordem }) } }
}

// ---------- categorias

function conferirNomeCategoria(dados, nome, menos) {
  const n = nome.trim()
  if (!n) return t('Dê um nome à categoria.')
  if (n.length > 40) return t('O nome da categoria pode ter até 40 caracteres.')
  if (dados.categorias.some((c) => c.id !== menos && c.nome.trim().toLowerCase() === n.toLowerCase())) return t('Já existe uma categoria com esse nome.')
  return null
}

export function criarCategoria(dados, nome, icone = null) {
  const erro = conferirNomeCategoria(dados, nome)
  if (erro) return { erro }
  const ordem = dados.categorias.reduce((m, c) => Math.max(m, c.ordem), 0) + 1
  return { aplicar: (R) => R.criarCategoria(dados.loja.id, nome.trim(), ordem, iconeValido(icone) ? icone : null) }
}

export function renomearCategoria(dados, categoria, nome) {
  const erro = conferirNomeCategoria(dados, nome, categoria.id)
  if (erro) return { erro }
  return { aplicar: (R) => R.mudarCategoria(categoria.id, { nome: nome.trim() }) }
}

// ícone da categoria na faixa do catálogo (null = escolher pelo nome)
export const mudarIconeCategoria = (categoria, icone) => ({ aplicar: (R) => R.mudarCategoria(categoria.id, { icone: iconeValido(icone) ? icone : null }) })

// categorias prontas (loja de celular ou de roupas): cria as que faltam, no fim da lista; as que já existem com o mesmo nome ganham o ícone
export function usarCategoriasProntas(dados, tipo) {
  const modelo = MODELOS_CATEGORIAS[tipo]
  if (!modelo) return { erro: null }
  const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const novas = modelo.filter((m) => !dados.categorias.some((c) => igual(c.nome, t(m.nome))))
  const semIcone = dados.categorias.filter((c) => !c.icone).map((c) => ({ c, m: modelo.find((m) => igual(c.nome, t(m.nome))) })).filter((x) => x.m)
  let ordem = dados.categorias.reduce((m, c) => Math.max(m, c.ordem), 0)
  return {
    novas: novas.length,
    aplicar: async (R) => {
      for (const m of novas) await R.criarCategoria(dados.loja.id, t(m.nome), ++ordem, m.icone)
      for (const { c, m } of semIcone) await R.mudarCategoria(c.id, { icone: m.icone })
    },
  }
}

// olho: esconde (ou volta a mostrar) a categoria no catálogo
export const mudarVisibilidadeCategoria = (categoria, oculta) => ({ aplicar: (R) => R.mudarCategoria(categoria.id, { oculta: !!oculta }) })

export const excluirCategoria = (categoria) => ({ aplicar: (R) => R.excluirCategoria(categoria.id) })

// sobe (-1) ou desce (+1) a categoria na ordem do catálogo; regrava a ordem de todas que mudaram
export function moverCategoria(dados, categoria, direcao) {
  const lista = [...dados.categorias]
  const i = lista.findIndex((c) => c.id === categoria.id)
  const j = i + direcao
  if (i < 0 || j < 0 || j >= lista.length) return { erro: null }
  ;[lista[i], lista[j]] = [lista[j], lista[i]]
  const mudaram = lista.map((c, k) => ({ c, ordem: k + 1 })).filter(({ c, ordem }) => c.ordem !== ordem)
  return { aplicar: async (R) => { for (const { c, ordem } of mudaram) await R.mudarCategoria(c.id, { ordem }) } }
}

// ---------- loja (só o dono)

const NOMES_INFO = { aviso: 'Aviso no topo do catálogo', horario: 'Horário de atendimento', endereco_loja: 'Endereço', entrega_info: 'Sobre a entrega', pagamento: 'Formas de pagamento' }

// logo: undefined = não mexe; null = tirar; File = foto nova
// banners: undefined = não mexe; ou a lista nova, na ordem: { foto, celular, link, lugar ('topo' | 'meio') }
//   foto: caminho (já existia) ou File (nova); celular: '' (sem), caminho ou File; link: '' | 'todos' | 'c:<id>' | 'p:<id>'
// ---------- pagamentos: parcelas com a taxa da maquininha e desconto no Pix de cada categoria
export function salvarPagamentos(dados, form) {
  const { parcelas } = condicoesPreco({ parcelas: form.parcelas })
  const taxas = []
  for (let n = 1; n <= parcelas; n++) {
    const texto = String(form.taxas[n - 1] ?? '').trim()
    const numero = Number(texto.replace(',', '.') || 0)
    if (!Number.isFinite(numero) || numero < 0 || numero > MAX_TAXA) return { erro: t('Taxa inválida em {n}x. Use um número de 0 a {max}. Exemplo: 4,99', { n, max: MAX_TAXA }) }
    taxas.push(lerTaxa(texto))
  }
  const ruim = dados.categorias.find((c) => !/^\d{0,2}$/.test(String(form.pix[c.id] ?? '').trim()) || Number(form.pix[c.id]) > MAX_PIX)
  if (ruim) return { erro: t('Desconto no Pix inválido em "{nome}". Use um número de 0 a {max}.', { nome: ruim.nome, max: MAX_PIX }) }
  const mudaram = dados.categorias.filter((c) => pixValido(form.pix[c.id]) !== pixValido(c.pix_desconto))
  return {
    aplicar: async (R) => {
      await R.salvarLoja(dados.loja.id, { parcelas, taxas_cartao: parcelas > 1 ? taxas : [] })
      for (const c of mudaram) await R.mudarCategoria(c.id, { pix_desconto: pixValido(form.pix[c.id]) })
    },
  }
}

export function salvarLoja(dados, form, logo, banners) {
  const nome = form.nome.trim()
  if (!nome) return { erro: t('Dê um nome à loja.') }
  if (nome.length > 60) return { erro: t('O nome da loja pode ter até 60 caracteres.') }
  const slug = form.slug.trim().toLowerCase()
  if (!enderecoValido(slug)) return { erro: t('Endereço inválido. Use de 3 a 40 letras minúsculas, números e hífen (sem hífen no começo ou no fim).') }
  const whatsapp = lerWhatsapp(form.whatsapp)
  if (!whatsappValido(whatsapp)) return { erro: t('WhatsApp inválido. Digite o número com DDD.') }
  const instagram = lerInstagram(form.instagram)
  if (!instagramValido(instagram)) return { erro: t('Instagram inválido. Digite só o nome de usuário.') }
  if (!corValida(form.cor)) return { erro: t('Escolha uma cor.') }
  if (form.descricao.length > 300) return { erro: t('A descrição pode ter até 300 caracteres.') }
  const visual = aparencia(form)
  // informações para o cliente: textos limpos e dentro do tamanho
  const info = informacoes(form)
  for (const k of Object.keys(LIMITES_INFO)) {
    info[k] = info[k].trim()
    if (info[k].length > LIMITES_INFO[k]) return { erro: t('Texto muito longo em "{campo}". Use até {n} letras.', { campo: t(NOMES_INFO[k]), n: LIMITES_INFO[k] }) }
  }
  if (!info.entrega) info.entrega_info = ''
  delete info.pagamento // as formas de pagamento são salvas na página Pagamentos
  // termos e políticas: texto igual ao pronto (com os dados novos da loja) é guardado vazio, para seguir o pronto
  const lojaNova = { ...dados.loja, nome, whatsapp, idioma: form.idioma, ...info }
  const seminovos = condicoesDaLoja(dados.produtos || []).some((c) => !/^novo$/i.test(c))
  const politicas = {}
  for (const { id, nome: titulo } of POLITICAS) {
    const texto = String(form['pol_' + id] ?? '').replace(/\r\n/g, '\n').trim()
    if (texto.length > MAX_POLITICA) return { erro: t('O texto de "{campo}" ficou longo demais. Use até {n} letras.', { campo: t(titulo), n: MAX_POLITICA }) }
    politicas[id] = texto === textoPadraoPolitica(id, lojaNova, { seminovos }).trim() ? '' : texto
  }
  const lojaId = dados.loja.id
  const antiga = dados.loja.logo
  const completosAntigos = bannersCompletos(dados.loja)
  const bannersAntigos = [...completosAntigos.map((b) => b.foto), ...completosAntigos.map((b) => b.celular)].filter(Boolean)
  if (banners && LUGARES_BANNER.some((g) => banners.filter((b) => (b.lugar || 'topo') === g).length > MAX_BANNERS)) return { erro: t('Use até {n} banners em cada lugar.', { n: MAX_BANNERS }) }
  if (banners?.some((b) => !b.foto || !linkBannerValido(b.link || ''))) return { erro: t('Confira os banners e tente de novo.') }

  return {
    aplicar: async (R) => {
      let caminhoLogo = antiga
      if (logo === null) caminhoLogo = null
      else if (logo) {
        const blob = await R.prepararLogo(logo).catch(() => { throw new Error(t('Não foi possível ler a imagem. Tente outra.')) })
        // nome novo a cada troca: o celular dos clientes não fica mostrando a logo antiga guardada
        caminhoLogo = await R.enviarArquivo(`${lojaId}/logo-${novoId()}.${R.extensao(blob)}`, blob)
      }
      // envia as fotos novas (do computador e do celular) e devolve o caminho de cada uma
      const enviarBanner = async (f) => {
        if (!f || typeof f === 'string') return f || ''
        const blob = await R.prepararBanner(f).catch(() => { throw new Error(t('Não foi possível ler a imagem. Tente outra.')) })
        return R.enviarArquivo(`${lojaId}/banner-${novoId()}.${R.extensao(blob)}`, blob)
      }
      let lista = completosAntigos
      if (banners) {
        lista = []
        for (const b of banners) lista.push({ foto: await enviarBanner(b.foto), celular: await enviarBanner(b.celular), link: b.link || '', lugar: b.lugar === 'meio' ? 'meio' : 'topo' })
      }
      const caminhosBanners = lista.map((b) => b.foto)
      const camposBanners = { banners: caminhosBanners, banners_celular: lista.map((b) => b.celular), banners_links: lista.map((b) => b.link), banners_lugar: lista.map((b) => b.lugar) }
      const usados = [...caminhosBanners, ...camposBanners.banners_celular]
      await R.salvarLoja(lojaId, {
        nome, slug, descricao: form.descricao.trim(), cor: form.cor, whatsapp, instagram, idioma: form.idioma, logo: caminhoLogo, ...camposBanners, ...visual, ...info, politicas,
      })
      // fotos que saíram (logo trocada, banners tirados ou trocados): apaga do depósito
      const sobras = [antiga !== caminhoLogo && antiga, ...bannersAntigos.filter((c) => !usados.includes(c))].filter(Boolean)
      if (sobras.length) await R.apagarArquivos(sobras)
    },
  }
}

// ---------- perfil de quem está usando

// foto de perfil já reduzida (texto da imagem, até uns 20 KB); '' tira a foto
export function trocarFoto(usuarioId, foto) {
  if (foto && (!/^data:image\/(jpeg|png|webp);base64,/.test(foto) || foto.length > 20000)) return { erro: t('Não foi possível usar esta imagem.') }
  return { aplicar: (R) => R.salvarFoto(usuarioId, foto) }
}

export function salvarPerfil(usuarioId, campos) {
  if (campos.nome != null && !campos.nome.trim()) return { erro: t('Digite seu nome.') }
  return { aplicar: (R) => R.salvarPerfil(usuarioId, campos.nome != null ? { ...campos, nome: campos.nome.trim().slice(0, 60) } : campos) }
}
