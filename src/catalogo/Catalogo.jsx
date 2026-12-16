// Catálogo público, com cara de loja virtual: faixa de aviso, barra fixa (marca, busca, informações e sacolinha),
// categorias em abas, apresentação da loja, destaques, produtos por categoria, página do produto com relacionados,
// sacolinha (gaveta lateral no computador) e rodapé com as informações da loja.
// O pedido vai pelo WhatsApp da loja, com a mensagem já escrita.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { buscarCatalogo, configurado, registrar, urlFoto as urlFotoDaLoja } from './dados.js'
import { ligarPreviaDoEditor, PREVIA_DO_EDITOR } from './previaEditor.js'
import { definirIdioma, idioma, t } from './textos.js'
import { useFolhaMovel } from '../componentes/useFolhaMovel.js'
import IconeCategoria from '../componentes/IconeCategoria.jsx'
import Assistencia from './Assistencia.jsx'
import { skuDaVariacao } from '../dominio/sku.js'
import { POLITICAS, politicaPorId, textoPolitica, blocosPolitica } from '../dominio/politicas.js'
import { aparencia, bannersCompletos, ehAparelho, MAX_TEXTO_TROCA, condicoesDaLoja, ehGrupoDeCondicao, soNaCondicao, iconeDaCategoria, corDoNome, ehGrupoDeCor, condicoesPreco, precoNoPix, totalNoCartao, valorDaParcela, coresDoProduto, corAutomatica, corValida, desconto, escolhaValida, linkMapa, enderecoNoMapa, temInformacoes, extraDe, filtrarProdutos, precoComEscolhas, fotosDaEscolha, corDaCapa, ehGrupoDeArmazenamento, opcaoMaisBarata, precoMinimo, temExtras, textoEscolhas, variacoesDe, fotoPequena, linkWhatsapp, moeda, mostrarWhatsapp, textoSobre } from '../dominio/catalogo.js'

const chaveCache = (e) => 'daxel-cat-' + e
const chaveSacola = (e) => 'daxel-sacola-' + e
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sem espaço */ } }
// no editor da loja (prévia ao vivo), a logo e os banners ainda não salvos chegam como endereço pronto do aparelho (blob:)
const urlFoto = (caminho) => (/^(blob|data):/.test(caminho || '') ? caminho : urlFotoDaLoja(caminho))
// foto pequena (cartões, sacolinha); se ela não existir, usa a grande
const miniatura = (caminho) => urlFoto(fotoPequena(caminho)) || urlFoto(caminho) || undefined
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Catalogo({ endereco }) {
  // última versão guardada aparece na hora; a nova chega logo depois
  const [salvo, setCat] = useState(() => ler(chaveCache(endereco)))
  const [estado, setEstado] = useState('carregando') // 'carregando' | 'ok' | 'naoExiste' | 'erro'

  async function carregar() {
    if (!configurado || !endereco) { setEstado('naoExiste'); return }
    try {
      const novo = await buscarCatalogo(endereco)
      if (!novo) { setCat(null); setEstado('naoExiste'); try { localStorage.removeItem(chaveCache(endereco)) } catch { /* */ } return }
      setCat(novo)
      setEstado('ok')
      gravar(chaveCache(endereco), novo)
    } catch {
      setEstado(() => (salvo ? 'ok' : 'erro'))
    }
  }
  useEffect(() => { carregar() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // dentro do editor de Minha loja: o que o lojista muda (e ainda não salvou) aparece aqui na hora
  const [rascunho, setRascunho] = useState(null)
  useEffect(() => (PREVIA_DO_EDITOR ? ligarPreviaDoEditor(setRascunho) : undefined), [])
  const cat = salvo && rascunho ? { ...salvo, loja: { ...salvo.loja, ...rascunho } } : salvo

  if (cat) { definirIdioma(cat.loja.idioma); COND = condicoesPreco(cat.loja) }
  if (!cat && estado === 'carregando') return <div id="carregando" />
  if (!cat && estado === 'naoExiste') return <Aviso titulo={t('Catálogo não encontrado')} texto={t('Confira se o link está certo ou fale com a loja.')} />
  if (!cat) return <Aviso titulo={t('Não foi possível abrir o catálogo')} texto={t('Confira a internet e tente de novo.')} botao={t('Tentar de novo')} aoTocar={() => { setEstado('carregando'); carregar() }} />
  return <Vitrine cat={cat} endereco={endereco} />
}

function Aviso({ titulo, texto, botao, aoTocar }) {
  return (
    <main className="cat-aviso">
      <h1>{titulo}</h1>
      <p>{texto}</p>
      {botao && <button className="cat-botao" onClick={aoTocar}>{botao}</button>}
      <a className="cat-feito" href="/">{t('Catálogo feito com')} <b>Daxel</b></a>
    </main>
  )
}

// na página inicial, cada categoria mostra só os primeiros; o resto fica no "Ver tudo"
const valor = (c) => moeda(c, idioma())
const preco = (p) => (p.preco == null ? t('Consulte') : valor(p.preco))
let COND = { parcelas: 1, taxas_cartao: [0] } // parcelas e taxas da maquininha da loja aberta
// o preço cadastrado é o do Pix; no cartão, cada parcela sobe só pela taxa da maquininha
const taxa = (n) => COND.taxas_cartao[n - 1] || 0
const comJuros = (n) => taxa(n) > 0 // com taxa: aparece o total
const noCartao = (centavos) => totalNoCartao(centavos, taxa(1)) // preço no cartão à vista
// desconto de verdade do Pix: quanto o Pix sai mais barato que o cartão à vista, arredondado para baixo
// (ex.: R$ 950,00 no Pix e R$ 980,90 no cartão = 3%). Sem taxa no 1x não há desconto
const descontoReal = (centavos) => (centavos > 0 ? Math.floor((1 - centavos / noCartao(centavos)) * 100) : 0)
// desconto do Pix que o produto mostra: o de verdade, em todo produto
const pixReal = (p, centavos) => descontoReal(centavos)
// "ou 12x de R$ 84,00" (com a taxa da maquininha, se houver); vazio se a loja não parcela
const textoParcelas = (centavos) => (COND.parcelas > 1 && centavos > 0 ? t('ou {n}x de {valor}', { n: COND.parcelas, valor: valor(valorDaParcela(centavos, COND.parcelas, taxa(COND.parcelas))) }) : '')
// no cartão: se alguma opção muda o preço, mostra o menor ("A partir de R$ 50,00");
// em promoção, o preço normal aparece riscado ao lado
// com desconto no Pix: "R$ 95,00 no Pix" em destaque; com parcelas: "ou 12x de R$ 8,34" embaixo
function PrecoCartao({ p }) {
  if (p.preco == null) return <span className="cat-preco consulte">{t('Consulte')}</span>
  const base = temExtras(p) ? precoMinimo(p) : p.preco
  const pct = pixReal(p, base), pix = pct > 0
  const parcelas = textoParcelas(base)
  return (
    <span className="cat-preco">
      {temExtras(p) && <small>{t('A partir de')}</small>}
      <b>{valor(pix ? precoNoPix(base, pct) : base)}</b>
      {pix && <small>{t('no Pix')}</small>}
      {!temExtras(p) && p.preco_antigo ? <s className="cat-antigo">{valor(p.preco_antigo)}</s> : null}
      {parcelas && <small className="cat-parcelas">{parcelas}</small>}
    </span>
  )
}

// estatísticas da loja: conta visita, produto visto, pedido e toque no WhatsApp (só números, nada sobre a pessoa).
// Visita e produto contam uma vez por visita. Quem está com o painel aberto neste aparelho (o lojista) não conta.
const ehDono = () => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)) } catch { return false } }
function contar(endereco, evento, produto = '') {
  if (ehDono() || PREVIA_DO_EDITOR) return
  if (evento === 'visita' || evento === 'produto') {
    const k = `daxel-contou-${endereco}-${evento}-${produto}`
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1') } catch { /* sem acesso: conta assim mesmo */ }
  }
  registrar(endereco, evento, produto)
}

// o que a loja informa sobre entrega, retirada, pagamento e horário, em frases curtas (topo, produto e rodapé)
function fatosDaLoja(loja) {
  return [
    loja.entrega && { id: 'entrega', icone: <IconeCaminhao />, titulo: t('Fazemos entrega'), texto: loja.entrega_info },
    loja.retirada && { id: 'retirada', icone: <IconeCaixa />, titulo: t('Retirada no local'), texto: loja.endereco_loja },
    loja.pagamento && { id: 'pagamento', icone: <IconeCartao />, titulo: t('Pagamento'), texto: loja.pagamento },
    loja.horario && { id: 'horario', icone: <IconeRelogio />, titulo: t('Atendimento'), texto: loja.horario.split('\n')[0] },
  ].filter(Boolean)
}

function Vitrine({ cat, endereco }) {
  const { loja, categorias, produtos } = cat
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState(() => new URLSearchParams(window.location.search).get('c'))
  const [aberto, setAberto] = useState(() => new URLSearchParams(window.location.search).get('p'))
  const [sacolaAberta, setSacolaAberta] = useState(false)
  // sacolinha (janelinha no jeito da iPlace): null = fechada; { id, escolhas } = abriu porque um item acabou de entrar
  const [adicionado, setAdicionado] = useState(null)
  const [ordem, setOrdem] = useState('loja') // ordem dos produtos na página de categoria e na busca
  const [condicao, setCondicao] = useState('') // filtro por condição (Novo, Swap, Open Box, CPO); '' = todas
  const [filtrosAbertos, setFiltrosAbertos] = useState(false) // painel do botão Filtrar (ordem e condição)
  const [menuAberto, setMenuAberto] = useState(false) // menu do celular (categorias e contato)
  // cabeçalho some ao rolar para baixo e volta ao rolar para cima (fica sempre à vista no alto da página e enquanto se digita na busca)
  const [cabEscondido, setCabEscondido] = useState(false)
  useEffect(() => {
    let ultimo = window.scrollY
    const rolar = () => {
      if (document.body.classList.contains('sem-rolar')) return
      const y = window.scrollY, d = y - ultimo
      if (Math.abs(d) < 8) return
      ultimo = y
      const digitando = document.activeElement?.closest?.('.cat-fixo')
      setCabEscondido(d > 0 && y > 160 && !digitando)
    }
    window.addEventListener('scroll', rolar, { passive: true })
    return () => window.removeEventListener('scroll', rolar)
  }, [])
  // abriu um produto: o cabeçalho volta e continua à vista ao fechar
  useEffect(() => { if (aberto) setCabEscondido(false) }, [aberto])
  const [sacola, setSacola] = useState(() => (ler(chaveSacola(endereco)) || []))
  // troca de aparelho: vale para o pedido todo; null = sem troca, texto = qual aparelho o cliente tem
  const [troca, setTroca] = useState(null)
  const campoBusca = useRef(null)
  const campoBuscaPc = useRef(null) // busca do topo, no computador
  useEffect(() => gravar(chaveSacola(endereco), sacola), [sacola, endereco])
  useEffect(() => contar(endereco, 'visita'), [endereco])

  // cor da loja vira a cor de destaque da página
  const cor = corValida(loja.cor) ? loja.cor : '#1e63ff'
  useEffect(() => {
    document.title = loja.nome
    const raiz = document.documentElement.style
    // cor automática: usa o azul da Apple nos botões, seleções e links (a loja que escolheu uma cor própria continua com ela)
    const auto = corAutomatica(cor)
    raiz.setProperty('--loja', auto ? 'var(--azul)' : cor)
    raiz.setProperty('--loja-txt', auto ? '#fff' : textoSobre(cor))
    // links (Ver tudo, Saiba mais, formas de pagamento...) também na cor da loja; no tema escuro, um tom mais claro para ler bem
    if (auto) { raiz.removeProperty('--loja-link'); raiz.removeProperty('--loja-link-escuro') } else {
      raiz.setProperty('--loja-link', cor)
      raiz.setProperty('--loja-link-escuro', `color-mix(in srgb, ${cor} 72%, #fff)`)
    }
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', auto ? getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0e0e0f' : cor)
  }, [loja.nome, cor])
  // tema, formato das fotos e jeito de mostrar os produtos (escolhidos em Minha loja)
  const visual = aparencia(loja)
  useEffect(() => {
    const d = document.documentElement.dataset
    d.tema = visual.tema; d.foto = visual.formato_foto; d.vitrine = visual.vitrine
  }, [visual.tema, visual.formato_foto, visual.vitrine])

  // produto aberto fica no endereço (?p=...): dá para mandar o link de um produto, e o "voltar" do celular fecha
  // a categoria escolhida também (?c=...): o "voltar" do celular volta para Todos
  const novoEndereco = (mudar) => {
    const q = new URLSearchParams(window.location.search)
    mudar(q)
    const s = q.toString()
    return window.location.pathname + (s ? '?' + s : '')
  }
  function abrirProduto(id) {
    setAberto(id)
    window.history.pushState({ ...window.history.state, p: id }, '', novoEndereco((q) => q.set('p', id)))
  }
  // de um produto para outro (relacionados): troca no lugar, sem empilhar no "voltar"
  function trocarProduto(id) {
    setAberto(id)
    window.history.replaceState({ ...window.history.state, p: id }, '', novoEndereco((q) => q.set('p', id)))
  }
  function fecharProduto() {
    if (window.history.state?.p) window.history.back()
    else { setAberto(null); window.history.replaceState({ c: categoria }, '', novoEndereco((q) => q.delete('p'))) }
  }
  // computador: com o produto aberto o cabeçalho continua à vista; usar o cabeçalho (menos a sacolinha) fecha o produto
  function largarProduto(e) {
    if (!aberto || !e.target.closest('button, input, a') || e.target.closest('.cat-icone-sacola')) return
    setAberto(null)
    window.history.replaceState({ c: categoria }, '', novoEndereco((q) => q.delete('p')))
  }
  function escolherCategoria(id) {
    const url = novoEndereco((q) => { q.delete('p'); if (id) q.set('c', id); else q.delete('c') })
    if (id && !categoria) window.history.pushState({ c: id }, '', url) // de Todos para uma categoria: entra no histórico
    else if (!id && window.history.state?.c) { window.history.back(); return } // voltar para Todos = voltar
    else window.history.replaceState({ c: id }, '', url)
    setCategoria(id)
    window.scrollTo({ top: 0, behavior: semMovimento() ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    const voltar = () => {
      const q = new URLSearchParams(window.location.search)
      setAberto(q.get('p'))
      setCategoria(q.get('c'))
    }
    window.addEventListener('popstate', voltar)
    return () => window.removeEventListener('popstate', voltar)
  }, [])
  // ao digitar na busca do topo (computador), sobe até o começo dos resultados se a pessoa estava lá embaixo
  function mudarBusca(v) {
    setBusca(v)
    const alvo = document.querySelector('.cat-conteudo')
    if (alvo && alvo.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - 130), behavior: 'auto' })
  }
  function abrirBusca() {
    const c = campoBusca.current
    if (!c) return
    c.focus({ preventScroll: true })
    window.scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + window.scrollY - 90), behavior: semMovimento() ? 'auto' : 'smooth' })
  }
  function fecharBusca() { setBusca('') }
  // ordenar (botão Filtrar): na página inicial, abre a lista com todos os produtos já na ordem escolhida
  function mudarOrdem(o) { setOrdem(o); if (inicio) escolherCategoria('todos') }
  // condição: na página inicial, abre a lista com todos os produtos já filtrada
  function mudarCondicao(c) { setCondicao(c); if (inicio && c) escolherCategoria('todos') }

  const porId = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos])
  // produto aberto (pelo toque ou por link): conta uma vez por visita
  useEffect(() => { if (aberto && porId.get(aberto)) contar(endereco, 'produto', aberto) }, [aberto, endereco, porId])
  // a sacolinha só guarda o que ainda existe (e, com variações, só escolhas que a loja ainda oferece)
  // cada item: { id, qtd, escolhas } — escolhas é a opção de cada variação, na ordem (ex.: ['M', 'Azul'])
  const itens = sacola.map((i) => ({ ...i, escolhas: i.escolhas || [], p: porId.get(i.id) })).filter((i) => i.p && escolhaValida(i.p, i.escolhas))
  const qtdNaSacola = itens.reduce((s, i) => s + i.qtd, 0)
  const mesmo = (i, id, escolhas) => i.id === id && (i.escolhas || []).join('|') === escolhas.join('|')
  const mudarQtd = (id, d, escolhas = []) => {
    if (d > 0) navigator.vibrate?.(8) // toque leve no celular ao pôr na sacolinha (onde o aparelho deixa)
    setSacola((s) => {
      const achou = s.find((i) => mesmo(i, id, escolhas))
      if (!achou) return d > 0 ? [...s, { id, qtd: d, escolhas }] : s
      return s.map((i) => (mesmo(i, id, escolhas) ? { ...i, qtd: i.qtd + d } : i)).filter((i) => i.qtd > 0)
    })
  }
  const qtdDe = (id, escolhas) => itens.find((i) => mesmo(i, id, escolhas))?.qtd || 0
  const qtdDoProduto = (id) => itens.filter((i) => i.id === id).reduce((s, i) => s + i.qtd, 0)
  // "+" do cartão: sem variação, já põe na sacolinha; com variação, abre o produto para escolher
  const adicionarRapido = (p) => { if (variacoesDe(p).length) abrirProduto(p.id); else { mudarQtd(p.id, 1, []); setAdicionado({ id: p.id, escolhas: [] }) } }

  // categoria do endereço que não existe mais (link antigo): mostra tudo
  // ?c=todos: página com todos os produtos (sem separar por categoria)
  const todos = categoria === 'todos'
  const paginaLojas = categoria === 'lojas' // página "Lojas" (como o localizador de lojas da iPlace)
  const abrirLojas = () => escolherCategoria('lojas')
  // página "Assistência Técnica" (pedido de orçamento de reparo, no estilo da Müller Delivery): precisa do WhatsApp da loja
  const paginaAssistencia = categoria === 'assistencia' && !!loja?.whatsapp
  // termos e políticas: páginas próprias (?c=politica-privacidade etc.), com links no rodapé
  const politicaAberta = categoria?.startsWith('politica-') ? politicaPorId(categoria.slice(9)) : null
  const abrirPolitica = (id) => escolherCategoria('politica-' + id)
  const abrirAssistencia = () => escolherCategoria('assistencia')
  const catEscolhida = categoria && !todos && categorias.find((c) => c.id === categoria)
  const inicio = !busca.trim() && !catEscolhida && !todos && !paginaLojas && !paginaAssistencia && !politicaAberta // página inicial da loja (com a apresentação e os destaques)
  // condições vendidas na loja (o filtro só aparece com duas ou mais) e a escolhida, que vale fora da página inicial
  const condicoes = useMemo(() => condicoesDaLoja(produtos), [produtos])
  const seminovos = condicoes.some((c) => !/^novo$/i.test(c)) // vende seminovos: a garantia pronta fala deles
  const condicaoAtiva = !inicio && condicoes.length > 1 ? condicao : ''
  const totalFiltros = (condicaoAtiva ? 1 : 0) + (!inicio && ordem !== 'loja' ? 1 : 0) // aparece no botão Filtrar
  const achados = filtrarProdutos(produtos, { busca, categoria: catEscolhida && !busca.trim() ? categoria : null }) // a busca procura na loja toda
  // com uma condição escolhida: só os produtos vendidos nela, com o preço dela
  const filtrados = condicaoAtiva ? achados.map((p) => soNaCondicao(p, condicaoAtiva)).filter(Boolean) : achados
  const agrupar = inicio && categorias.length > 0
  // Destaques (escolhidos pelo lojista) vêm primeiro, na página inicial; continuam também na categoria deles
  // "Veja o que há de novo.": os produtos com foto que entraram por último no catálogo (criados ou reativados
  // depois de ocultos). O destaque não muda isto: ele escolhe o produto do quadro da categoria
  const comFoto = filtrados.filter((p) => p.fotos[0])
  const novidades = (comFoto.some((p) => p.novo_em) ? [...comFoto].sort((a, b) => String(b.novo_em || '').localeCompare(String(a.novo_em || ''))) : [...comFoto].reverse()).slice(0, 10)
  const grupos = agrupar
    ? categorias.map((c) => ({ id: c.id, nome: c.nome, lista: filtrados.filter((p) => p.categoria === c.id) }))
      .concat({ id: 'sem', nome: t('Outros'), lista: filtrados.filter((p) => !p.categoria) }).filter((g) => g.lista.length)
    : [{ id: 'todos', nome: '', lista: ordenar(filtrados, ordem) }]
  const fatos = fatosDaLoja(loja)
  // quadros grandes da página inicial (como a Apple e a iPlace): um por categoria, com a foto de um produto dela
  // (o destaque, se tiver) e o menor preço desse produto
  const quadros = agrupar ? grupos.filter((g) => g.id !== 'sem').map((g) => {
    const comFoto = g.lista.filter((p) => p.fotos[0])
    const produto = comFoto.find((p) => p.destaque) || comFoto[0]
    return produto && { id: g.id, nome: g.nome, produto, aPartir: produto.preco == null ? null : temExtras(produto) ? precoMinimo(produto) : produto.preco, total: g.lista.length }
  }).filter(Boolean) : []
  // cada banner: a foto do computador, a do celular (se tiver) e para onde leva ao ser tocado
  const todosBanners = bannersCompletos(loja).map((b) => ({ foto: urlFoto(b.foto), celular: b.celular ? urlFoto(b.celular) : '', link: b.link, lugar: b.lugar })).filter((b) => b.foto)
  const banners = todosBanners.filter((b) => b.lugar !== 'meio') // no topo, passam em sequência
  const bannersMeio = todosBanners.filter((b) => b.lugar === 'meio') // no meio da página, entre as fileiras
  function abrirLinkBanner(link) {
    if (link === 'todos') return escolherCategoria('todos')
    const [tipo, id] = [link.slice(0, 1), link.slice(2)]
    if (tipo === 'c' && categorias.some((c) => c.id === id)) return escolherCategoria(id)
    if (tipo === 'p' && porId.has(id)) return abrirProduto(id)
  }
  const produtoAberto = aberto && porId.get(aberto)
  // foto de cada categoria: a do primeiro produto dela que tem foto
  const capas = categorias.map((c) => ({ ...c, foto: produtos.find((p) => p.categoria === c.id && p.fotos[0])?.fotos[0], desenho: iconeDaCategoria(c) }))
  // com ícones (escolhidos ou pelo nome), a faixa mostra só desenhos de linha, como nas lojas da Apple; sem nenhum, mostra as fotos
  const comIcones = capas.some((c) => c.desenho)
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome

  // botão Filtrar: na página inicial fica junto da busca; nas outras, na linha do título, ao lado da contagem
  const botaoFiltrar = (
    <button type="button" className="cat-filtrar" onClick={() => setFiltrosAbertos(true)} aria-haspopup="dialog">
      <IconeFiltro />
      <span>{t('Filtrar')}</span>
      {totalFiltros > 0 && <span className="cat-filtrar-num" aria-label={t('{n} filtro(s) ativo(s)', { n: totalFiltros })}>{totalFiltros}</span>}
    </button>
  )
  // grade (vitrine em grade): cartões iguais aos das fileiras da página inicial, como a loja da Apple
  const emGrade = visual.vitrine !== 'lista'
  const cartao = (p) => emGrade ? <CartaoPrateleira key={p.id} p={p} podeComprar={!!loja.whatsapp} onAbrir={() => abrirProduto(p.id)} /> : (
    <Cartao key={p.id} p={p} naSacola={qtdDoProduto(p.id)} podeComprar={!!loja.whatsapp}
      onAbrir={() => abrirProduto(p.id)} onAdicionar={() => adicionarRapido(p)} />
  )

  return (
    <>
      {/* aviso do lojista (prazos, feriados, promoções): faixa fina no alto */}
      {loja.aviso && <div className="cat-anuncio" role="note" data-secao="aviso"><span>{loja.aviso}</span></div>}

      {/* cabeçalho fixo, no jeito das lojas grandes:
          celular: menu e marca à esquerda, busca e sacolinha à direita;
          computador: marca à esquerda, campo de busca no meio, informações e sacolinha à direita e, embaixo, as categorias */}
      <div className={'cat-fixo' + (cabEscondido ? ' escondido' : '')} onClickCapture={largarProduto}>
        <header className="cat-cab" data-secao="cabecalho">
          <div className="cat-cab-in">
            <div className="cat-cab-esq">
              <button className="cat-icone cat-so-celular" onClick={() => setMenuAberto(true)} aria-label={t('Menu')} aria-expanded={menuAberto}><IconeMenu /></button>
              <button className="cat-marca" onClick={() => { fecharBusca(); escolherCategoria(null) }} aria-label={loja.nome}>
                {/* com logo, aparece só a logo; sem logo, o nome (o nome continua no aria-label para quem usa leitor de tela) */}
                {loja.logo && urlFoto(loja.logo)
                  ? <img className="cat-marca-logo" src={urlFoto(loja.logo)} alt="" />
                  : <span>{loja.nome}</span>}
              </button>
            </div>
            {produtos.length > 0 && (
              <label className="cat-procura cat-cab-busca">
                <IconeLupa />
                <input ref={campoBuscaPc} type="search" enterKeyHint="search" placeholder={t('Busca')} value={busca} aria-label={t('Buscar produtos...')}
                  onChange={(e) => mudarBusca(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') { fecharBusca(); e.currentTarget.blur() } }} />
                {busca && <button type="button" className="cat-procura-limpar" onClick={() => { fecharBusca(); campoBuscaPc.current?.focus() }} aria-label={t('Limpar busca')}><IconeX /></button>}
              </label>
            )}
            <div className="cat-cab-acoes">
              {temInformacoes(loja) && <button className="cat-cab-info" onClick={() => { abrirLojas() }}><IconeLoja /> {t('Informações da loja')}</button>}
              <button className="cat-icone cat-so-celular" onClick={abrirBusca} aria-label={t('Buscar produtos...')}><IconeLupa /></button>
              <button className="cat-icone cat-icone-sacola" onClick={() => setAdicionado({})} aria-label={t('Sua sacolinha') + (qtdNaSacola ? ` (${qtdNaSacola})` : '')}>
                <IconeSacola />{qtdNaSacola > 0 && <span key={qtdNaSacola} className="cat-qtd">{qtdNaSacola}</span>}
              </button>
            </div>
          </div>
          {/* computador: as categorias numa linha embaixo; "Todos os produtos" abre o menu grande com os produtos de cada uma */}
          {(categorias.length > 0 || loja.whatsapp) && (
            <nav className="cat-menu-pc" aria-label={t('Categorias')}>
              <div className="cat-menu-pc-in">
                {categorias.map((c) => (
                  <button key={c.id} className={catEscolhida?.id === c.id && !busca.trim() ? 'on' : ''} aria-current={catEscolhida?.id === c.id && !busca.trim() ? 'page' : undefined}
                    onClick={() => { fecharBusca(); escolherCategoria(c.id) }}>{c.nome}</button>
                ))}
                {loja.whatsapp && <button className={paginaAssistencia && !busca.trim() ? 'on' : ''} aria-current={paginaAssistencia && !busca.trim() ? 'page' : undefined}
                  onClick={() => { fecharBusca(); abrirAssistencia() }}>{t('Assistência Técnica')}</button>}
              </div>
            </nav>
          )}
        </header>
      </div>

      {/* página inicial: banner (foto de capa escolhida pela loja) */}
      {inicio && banners.length > 0 && <Banners banners={banners} nome={loja.nome} onAbrir={abrirLinkBanner} />}

      {paginaAssistencia && !busca.trim() ? <Assistencia loja={loja} endereco={endereco} onWhats={() => contar(endereco, 'whats')} />
        : paginaLojas && !busca.trim() ? <PaginaLojas loja={loja} endereco={endereco} />
        : politicaAberta && !busca.trim() ? <PaginaPolitica politica={politicaAberta} loja={loja} endereco={endereco} seminovos={seminovos} onAbrir={abrirPolitica} /> : (
      <main className="cat-conteudo">
        {/* faixa de categorias com ícones: só na página inicial (dentro de uma categoria, o menu do topo já leva às outras) */}
        {capas.length > 0 && inicio && (
          <nav className="cat-atalhos" aria-label={t('Categorias')}>
            {capas.map((c) => (
              <button key={c.id} className={'cat-atalho' + (comIcones ? ' desenho' : '') + (catEscolhida?.id === c.id && !busca.trim() ? ' on' : '')} aria-current={catEscolhida?.id === c.id && !busca.trim() ? 'page' : undefined}
                onClick={() => { fecharBusca(); escolherCategoria(catEscolhida?.id === c.id ? null : c.id) }}>
                {comIcones
                  ? <span className="cat-atalho-desenho"><IconeCategoria id={c.desenho || 'etiqueta'} tamanho={38} /></span>
                  : <span className="cat-atalho-foto">{c.foto ? <img src={miniatura(c.foto)} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}</span>}
                <span className="cat-atalho-nome">{c.nome}</span>
              </button>
            ))}
          </nav>
        )}
        {produtos.length > 0 && (
          <div className={'cat-ferramentas' + (inicio ? ' no-inicio' : '')}>
            <label className="cat-procura cat-so-celular">
              <IconeLupa />
              <input ref={campoBusca} type="search" enterKeyHint="search" placeholder={t('Buscar')} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={t('Buscar produtos...')}
                onKeyDown={(e) => { if (e.key === 'Escape') { fecharBusca(); e.currentTarget.blur() } }} />
              {busca && <button type="button" className="cat-procura-limpar" onClick={() => { fecharBusca(); campoBusca.current?.focus() }} aria-label={t('Limpar busca')}><IconeX /></button>}
            </label>
            {inicio && botaoFiltrar}
          </div>
        )}

        {condicaoAtiva && achados.length > 0 && filtrados.length === 0 && (
          <Vazio titulo={t('Nenhum produto {condicao} aqui.', { condicao: t(condicaoAtiva) })} texto={t('Veja as outras condições.')}
            botao={t('Ver todas as condições')} aoTocar={() => mudarCondicao('')} />
        )}
        {produtos.length === 0 && <Vazio titulo={t('Este catálogo ainda não tem produtos.')} texto={t('Volte em breve para ver as novidades.')} />}
        {produtos.length > 0 && achados.length === 0 && catEscolhida && !busca.trim() && (
          <Vazio titulo={t('Em breve')} texto={t('Ainda não há produtos em "{categoria}".', { categoria: catEscolhida.nome })}
            botao={t('Ver todos os produtos')} aoTocar={() => escolherCategoria('todos')} />
        )}
        {produtos.length > 0 && achados.length === 0 && !(catEscolhida && !busca.trim()) && (
          <Vazio titulo={t('Nenhum produto encontrado.')} texto={t('Tente outra palavra ou veja todas as categorias.')}
            botao={t('Ver todos os produtos')} aoTocar={() => { fecharBusca(); escolherCategoria(null) }} />
        )}

        {/* página de categoria ou de busca, no jeito da loja da Apple: título grande à esquerda ("Comprar iPhone")
            e, embaixo, quantos produtos há e o botão Filtrar */}
        {!inicio && achados.length > 0 && (
          <div className="cat-pagina-topo">
            <h2>{busca.trim() ? t('Resultados para "{busca}"', { busca: busca.trim() }) : todos ? t('Todos os produtos') : t('Comprar {categoria}', { categoria: catEscolhida.nome })}</h2>
            <div className="cat-pagina-barra">
              <p className="cat-contagem">{t('{n} produto(s)', { n: filtrados.length })}</p>
              {produtos.length > 0 && botaoFiltrar}
            </div>
          </div>
        )}

        {/* página inicial no jeito da Apple e da iPlace: "Veja o que há de novo." com cartões grandes
            e uma fileira por categoria, que desliza para o lado (com setas no computador) */}
        {agrupar && (novidades.length > 0) && (
          <Prateleira titulo={t('Veja o que há de novo.')} grande>
            {novidades.map((p) => <CartaoNovo key={p.id} p={p} categoria={nomeCategoria(p.categoria)} onAbrir={() => abrirProduto(p.id)} />)}
          </Prateleira>
        )}
        {agrupar && quadros.length > 0 && (
          <Quadros quadros={quadros} onComprar={escolherCategoria} onAbrir={abrirProduto} />
        )}
        {agrupar && grupos.map((g, i) => (
          <Fragment key={g.id}>
            <Prateleira titulo={g.nome} acao={g.id !== 'sem' && <button className="cat-prat-link" onClick={() => escolherCategoria(g.id)}>{t('Ver tudo')} <IconeSeta /></button>}>
              {g.lista.slice(0, 12).map((p) => <CartaoPrateleira key={p.id} p={p} podeComprar={!!loja.whatsapp} onAbrir={() => abrirProduto(p.id)} />)}
            </Prateleira>
            {/* banners do meio (cadastrados pela loja): um depois de cada 2 fileiras; os que sobram, no fim */}
            {(i % 2 === 1 || i === grupos.length - 1) && bannersMeio
              .filter((_, k) => (i === grupos.length - 1 ? k >= Math.floor(i / 2) : k === Math.floor(i / 2)))
              .map((b) => <BannerMeio key={b.foto} b={b} nome={loja.nome} onAbrir={abrirLinkBanner} />)}
          </Fragment>
        ))}
        {agrupar && grupos.length === 0 && bannersMeio.map((b) => <BannerMeio key={b.foto} b={b} nome={loja.nome} onAbrir={abrirLinkBanner} />)}

        {!agrupar && grupos.map((g) => (
          <section key={g.id} className="cat-secao">
            {g.nome && <div className="cat-secao-topo"><h2>{g.nome}</h2><span className="cat-traco" aria-hidden="true" /></div>}
            <div className={emGrade ? 'cat-grade-apple' : 'cat-grade'}>{g.lista.map(cartao)}</div>
          </section>
        ))}
      </main>
      )}

      <Rodape loja={loja} endereco={endereco} categorias={categorias} onPolitica={abrirPolitica} onCategoria={escolherCategoria} onInfo={() => abrirLojas()} onAssistencia={abrirAssistencia} />

      {produtoAberto && (
        <DetalheProduto p={produtoAberto} condicao={condicaoAtiva} seminovos={seminovos}
          troca={loja.aceita_troca && ehAparelho(produtoAberto, nomeCategoria(produtoAberto.categoria)) ? troca : undefined} mudarTroca={setTroca} loja={loja} endereco={endereco} fatos={fatos} categoria={nomeCategoria(produtoAberto.categoria)}
          relacionados={relacionadosDe(produtoAberto, produtos)} juntos={juntosDe(produtoAberto, produtos)} qtdNaSacola={(escolhas) => qtdDe(produtoAberto.id, escolhas)}
          onAdicionarJuntos={(lista) => lista.forEach((x) => mudarQtd(x.id, 1, x.escolhas))}
          onAdicionar={(escolhas) => { mudarQtd(produtoAberto.id, 1, escolhas); setAdicionado({ id: produtoAberto.id, escolhas }) }} onTrocar={trocarProduto} onFechar={fecharProduto}
          onVerSacola={() => setAdicionado({})} />
      )}
      {menuAberto && <Menu loja={loja} endereco={endereco} categorias={categorias} atual={todos ? 'todos' : paginaAssistencia ? 'assistencia' : catEscolhida ? categoria : null}
        onEscolher={(id) => { setMenuAberto(false); escolherCategoria(id) }} onInfo={() => { setMenuAberto(false); abrirLojas() }} onAssistencia={() => { setMenuAberto(false); abrirAssistencia() }} onFechar={() => setMenuAberto(false)} />}
      {filtrosAbertos && (
        <Filtros ordem={inicio ? 'loja' : ordem} condicao={condicaoAtiva} condicoes={condicoes.length > 1 ? condicoes : []}
          total={inicio ? produtos.length : filtrados.length}
          mudarOrdem={mudarOrdem} mudarCondicao={mudarCondicao} limpar={() => { setOrdem('loja'); setCondicao('') }} onFechar={() => setFiltrosAbertos(false)} />
      )}
      {adicionado && (
        <MiniSacola itens={itens} novo={adicionado.id ? adicionado : null} qtd={qtdNaSacola}
          juntos={juntosDe(produtos.find((x) => x.id === adicionado.id) || itens[itens.length - 1]?.p || { id: '' }, produtos.filter((x) => !itens.some((i) => i.id === x.id)))}
          onAbrir={(id) => { setAdicionado(null); if (produtoAberto) trocarProduto(id); else abrirProduto(id) }}
          onSacola={(finalizar) => { setAdicionado(null); if (produtoAberto) fecharProduto(); setSacolaAberta(finalizar ? 'finalizar' : true) }}
          onFechar={() => setAdicionado(null)} />
      )}
      {sacolaAberta && <Sacola finalizar={sacolaAberta === 'finalizar'} itens={itens} loja={loja} endereco={endereco} troca={loja.aceita_troca ? troca : null} mudarTroca={setTroca} mudarQtd={mudarQtd} esvaziar={() => setSacola([])} onFechar={() => setSacolaAberta(false)} />}
    </>
  )
}

// Sacolinha no jeito da iPlace: tocar no ícone da sacolinha (ou pôr um produto nela) abre uma janelinha embaixo
// do ícone (no celular, folha de baixo) com o último item, "Ir para a sacolinha", "Finalizar pedido" (que já desce
// até a escolha de entrega), "Continuar comprando" e os produtos que costumam ir junto
function MiniSacola({ itens, novo, qtd, juntos, onAbrir, onSacola, onFechar }) {
  const fechar = useRef(null)
  useLayoutEffect(() => {
    const icone = document.querySelector('.cat-icone-sacola')?.getBoundingClientRect()
    const fundo = document.querySelector('.cat-adicionado')?.parentElement
    if (!icone || !fundo) return
    fundo.style.setProperty('--pop-topo', Math.max(12, icone.bottom + 10) + 'px')
    fundo.style.setProperty('--pop-direita', Math.max(12, window.innerWidth - icone.right - 16) + 'px')
  }, [])
  // o item que acabou de entrar; aberta pelo ícone, o último posto na sacolinha
  const item = (novo && itens.find((i) => i.id === novo.id && i.escolhas.join('|') === (novo.escolhas || []).join('|'))) || itens[itens.length - 1]
  const titulo = !item ? t('A sua sacolinha está vazia') : novo ? t('Item adicionado à sacolinha') : t('Sua sacolinha')
  // todos os itens da sacolinha: o que acabou de entrar em cima, depois os outros do mais novo ao mais antigo
  const lista = item ? [item, ...itens.filter((i) => i !== item).reverse()] : []
  return (
    <Folha rotulo={titulo} onFechar={onFechar} classe="cat-adicionado" fecharRef={fechar}>
      <h2 className="cat-adicionado-titulo">{titulo}</h2>
      {lista.length > 0 && (
        <div className={'cat-adicionado-lista' + (lista.length > 1 ? ' varios' : '')}>
          {lista.map((i) => (
            <div key={i.id + '|' + i.escolhas.join('|')} className="cat-adicionado-item">
              <span className="cat-adicionado-foto">{fotosDaEscolha(i.p, i.escolhas)[0] ? <img src={miniatura(fotosDaEscolha(i.p, i.escolhas)[0])} alt="" /> : <IconeSemFoto />}</span>
              <span className="cat-adicionado-txt">
                <b>{i.p.nome}</b>
                {i.escolhas.length > 0 && textoEscolhas(i.p, i.escolhas).split(' · ').map((x) => <small key={x}>{x}</small>)}
                {i.qtd > 1 && <small>{t('Quantidade: {n}', { n: i.qtd })}</small>}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="cat-adicionado-botoes">
        {item && <>
          <button type="button" className="cat-botao sec" onClick={() => onSacola(false)}>{t('Ir para a sacolinha ({n})', { n: qtd })}</button>
          <button type="button" className="cat-botao" onClick={() => onSacola(true)}>{t('Finalizar pedido')}</button>
        </>}
        <button type="button" className="cat-sacola-continuar" onClick={() => fechar.current?.()}>{t('Continuar comprando')}</button>
      </div>
      {item && juntos.length > 0 && (
        <div className="cat-adicionado-juntos">
          <h3>{t('Frequentemente comprados juntos')}</h3>
          {juntos.map((x) => (
            <button key={x.id} type="button" onClick={() => onAbrir(x.id)}>
              <span className="cat-adicionado-foto pequena">{x.fotos[0] ? <img src={miniatura(x.fotos[0])} alt="" loading="lazy" /> : <IconeSemFoto />}</span>
              <span className="cat-adicionado-txt"><b>{x.nome}</b></span>
            </button>
          ))}
        </div>
      )}
    </Folha>
  )
}

// ordem escolhida pelo cliente: a da loja (destaques primeiro), por preço ou por nome. "Consulte" fica no fim.
function ordenar(lista, ordem) {
  if (ordem === 'loja') return [...lista].sort((a, b) => Number(!!b.destaque) - Number(!!a.destaque))
  if (ordem === 'nome') return [...lista].sort((a, b) => a.nome.localeCompare(b.nome))
  const sinal = ordem === 'menor' ? 1 : -1
  return [...lista].sort((a, b) => (a.preco == null) - (b.preco == null) || (a.preco == null ? 0 : sinal * (precoMinimo(a) - precoMinimo(b))))
}

// produtos parecidos: primeiro os da mesma categoria, depois os destaques e os outros (até 8)
function relacionadosDe(p, produtos) {
  const outros = produtos.filter((x) => x.id !== p.id)
  const mesma = outros.filter((x) => p.categoria && x.categoria === p.categoria)
  const resto = outros.filter((x) => !mesma.includes(x)).sort((a, b) => Number(!!b.destaque) - Number(!!a.destaque))
  return [...mesma, ...resto].slice(0, 8)
}

// "Frequentemente comprados juntos": até 3 produtos que vão bem com este, para pôr na sacolinha de uma vez.
// Só entram produtos com preço e sem nada para escolher (ou com uma opção só), e só de outras
// categorias (ex.: no iPhone, carregador e capinha), os destaques antes.
function juntosDe(p, produtos) {
  const prontos = produtos.filter((x) => x.id !== p.id && x.preco != null && variacoesDe(x).every((g) => g.opcoes.length === 1))
    .sort((a, b) => Number(!!b.destaque) - Number(!!a.destaque))
  // só de outras categorias (com um iPhone: capinha, carregador, AirPods...); nenhum, a parte some
  return prontos.filter((x) => !p.categoria || x.categoria !== p.categoria).slice(0, 3)
}

function Vazio({ titulo, texto, botao, aoTocar }) {
  return (
    <div className="cat-vazio">
      <span className="cat-vazio-icone"><IconeLupa /></span>
      <b>{titulo}</b>
      {texto && <p>{texto}</p>}
      {botao && <button className="cat-botao pequeno sec" onClick={aoTocar}>{botao}</button>}
    </div>
  )
}

// cartão de produto: foto em fundo neutro com o botão de compra rápida no canto, nome e preço embaixo
// fileira que desliza para o lado, com título, link "Ver tudo" e setas no computador (como nas lojas da Apple)
function Prateleira({ titulo, acao, grande, children }) {
  const trilho = useRef(null)
  const [pontas, setPontas] = useState({ ini: true, fim: false })
  const medir = () => {
    const el = trilho.current
    if (el) setPontas({ ini: el.scrollLeft < 8, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }
  useEffect(() => { medir(); window.addEventListener('resize', medir); return () => window.removeEventListener('resize', medir) }, [])
  const andar = (lado) => {
    const el = trilho.current
    if (el) el.scrollBy({ left: lado * el.clientWidth * 0.8, behavior: semMovimento() ? 'auto' : 'smooth' })
  }
  return (
    <section className={'cat-prat' + (grande ? ' grande' : '')}>
      <div className="cat-prat-topo">
        <h2>{titulo}</h2>
        {acao}
      </div>
      <div className="cat-prat-trilho" ref={trilho} onScroll={medir}>{children}</div>
      {!(pontas.ini && pontas.fim) && (
        <div className="cat-prat-setas">
          <button className="cat-prat-seta" onClick={() => andar(-1)} disabled={pontas.ini} aria-label={t('Anteriores')}><IconeSeta /></button>
          <button className="cat-prat-seta" onClick={() => andar(1)} disabled={pontas.fim} aria-label={t('Próximos')}><IconeSeta /></button>
        </div>
      )}
    </section>
  )
}

// quadros grandes por categoria (como os da Apple e da iPlace): nome da categoria, o produto, "a partir de" e Comprar.
// O primeiro ocupa a largura toda; os outros ficam dois a dois (um embaixo do outro no celular)
function Quadros({ quadros, onComprar, onAbrir }) {
  return (
    <section className={'cat-quadros' + (quadros.length % 2 === 0 ? ' par' : '')} aria-label={t('Categorias em destaque')}>
      {quadros.map((q) => (
        <article key={q.id} className="cat-quadro">
          <div className="cat-quadro-txt">
            <h3>{q.nome}</h3>
            <p>{q.produto.nome}{q.total > 1 ? ` ${t('e mais {n}', { n: q.total - 1 })}` : ''}</p>
            {q.aPartir != null && <p className="cat-quadro-preco">{t('A partir de {valor}', { valor: valor(q.aPartir) })}</p>}
            <div className="cat-quadro-botoes">
              <button className="cat-quadro-comprar" onClick={() => onComprar(q.id)}>{t('Comprar')}</button>
              <button className="cat-quadro-ver" onClick={() => onAbrir(q.produto.id)}>{t('Saiba mais')} <IconeSeta /></button>
            </div>
          </div>
          <button className="cat-quadro-foto" onClick={() => onAbrir(q.produto.id)} tabIndex={-1} aria-hidden="true">
            <img src={miniatura(q.produto.fotos[0])} alt="" loading="lazy" decoding="async" />
          </button>
        </article>
      ))}
    </section>
  )
}

// cartão grande de "Veja o que há de novo.": categoria em cima, nome grande, preço e a foto embaixo (como a Apple)
function CartaoNovo({ p, categoria, onAbrir }) {
  const off = desconto(p.preco_antigo, p.preco)
  return (
    <button className="cat-novo" onClick={onAbrir}>
      {/* caixa interna de altura fixa: no iPhone (Safari) o botão não estica a área da foto e ela ficava sem altura */}
      <span className="cat-novo-dentro">
      <span className="cat-novo-txt">
        {off > 0 ? <span className="cat-novo-tag oferta">{t('{n}% off', { n: off })}</span> : categoria && <span className="cat-novo-tag">{categoria}</span>}
        <b>{p.nome}</b>
        {p.descricao && <span className="cat-novo-desc">{p.descricao}</span>}
        <PrecoCartao p={p} />
      </span>
      <span className="cat-novo-foto">{p.fotos[0] ? <img src={miniatura(p.fotos[0])} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}</span>
      </span>
    </button>
  )
}

// cartão das fileiras de categoria: foto, cores, nome, preço e o botão azul "Comprar" (como a iPlace)
function CartaoPrateleira({ p, podeComprar, onAbrir }) {
  const cores = coresDoProduto(p)
  const off = desconto(p.preco_antigo, p.preco)
  return (
    <article className="cat-pcard">
      <button className="cat-pcard-abrir" onClick={onAbrir}>
        <span className="cat-pcard-foto">{p.fotos[0] ? <img src={miniatura(p.fotos[0])} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}</span>
        {off > 0 ? <span className="cat-novo-tag oferta">{t('{n}% off', { n: off })}</span> : p.destaque ? <span className="cat-novo-tag">{t('Destaque')}</span> : <span className="cat-novo-tag" aria-hidden="true" />}
        {cores.length > 0 ? (
          <span className="cat-cores" role="img" aria-label={t('Cores: {cores}', { cores: cores.map((c) => c.nome).join(', ') })}>
            {cores.slice(0, 6).map((c) => <i key={c.nome} style={{ background: c.cor }} title={c.nome} />)}
            {cores.length > 6 && <small>+{cores.length - 6}</small>}
          </span>
        ) : <span className="cat-cores" aria-hidden="true" />}
        <span className="cat-pcard-nome">{p.nome}</span>
        <PrecoCartao p={p} />
      </button>
      {podeComprar && <button className="cat-pcard-comprar" onClick={onAbrir} tabIndex={-1} aria-hidden="true">{t('Comprar')}</button>}
    </article>
  )
}

function Cartao({ p, naSacola, podeComprar, onAbrir, onAdicionar }) {
  const off = desconto(p.preco_antigo, p.preco)
  const comOpcoes = variacoesDe(p).length > 0
  const cores = coresDoProduto(p)
  return (
    <article className="cat-card">
      <div className="cat-card-midia">
        <button className="cat-card-abrir" onClick={onAbrir} tabIndex={-1} aria-hidden="true">
          <span className="cat-foto">
            {p.fotos[0] ? <img src={miniatura(p.fotos[0])} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}
            {p.fotos.length > 1 && <span className="cat-mais-fotos">{p.fotos.slice(0, 4).map((f) => <i key={f} />)}</span>}
          </span>
        </button>
        {podeComprar && (
          <button className={'cat-mais' + (naSacola ? ' tem' : '')} onClick={onAdicionar}
            aria-label={comOpcoes ? t('Escolher opções de {nome}', { nome: p.nome }) : t('Adicionar {nome} à sacolinha', { nome: p.nome })}
            title={comOpcoes ? t('Escolher opções') : t('Adicionar à sacolinha')}>
            {naSacola ? <span key={naSacola} className="cat-mais-n">{naSacola}</span> : <IconeSacolaMais />}
          </button>
        )}
      </div>
      <button className="cat-card-abrir cat-card-txt" onClick={onAbrir}>
        {off > 0 ? <span className="cat-etiqueta oferta">{t('{n}% off', { n: off })}</span> : p.destaque ? <span className="cat-etiqueta">{t('Destaque')}</span> : null}
        <span className="cat-nome">{p.nome}</span>
        {cores.length > 0 && (
          <span className="cat-cores" role="img" aria-label={t('Cores: {cores}', { cores: cores.map((c) => c.nome).join(', ') })}>
            {cores.slice(0, 6).map((c) => <i key={c.nome} style={{ background: c.cor }} title={c.nome} />)}
            {cores.length > 6 && <small>+{cores.length - 6}</small>}
          </span>
        )}
        {p.descricao && <span className="cat-desc">{p.descricao}</span>}
        <PrecoCartao p={p} />
      </button>
    </article>
  )
}

// rodapé em colunas: a loja, navegar pelas categorias e contato
// Rodapé no jeito do rodapé da Apple: a descrição da loja em letras pequenas no alto, as colunas de links
// (no celular viram uma lista que abre ao tocar, com a setinha), outras formas de comprar e, no pé, o copyright
function Rodape({ loja, endereco, categorias, onPolitica, onCategoria, onInfo, onAssistencia }) {
  const ano = new Date().getFullYear()
  const whats = loja.whatsapp && linkWhatsapp(loja.whatsapp)
  const insta = loja.instagram && `https://instagram.com/${loja.instagram}`
  return (
    <footer className="cat-rodape" data-secao="rodape">
      <div className="cat-rodape-in">
        {loja.descricao && <p className="cat-rodape-nota">{loja.descricao}</p>}
        <nav className="cat-rodape-colunas" aria-label={t('Mapa do catálogo')}>
          {categorias.length > 0 && (
            <ColunaRodape titulo={t('Categorias')}>
              {categorias.map((c) => <li key={c.id}><button onClick={() => onCategoria(c.id)}>{c.nome}</button></li>)}
            </ColunaRodape>
          )}
          {(whats || insta || loja.endereco_loja) && (
            <ColunaRodape titulo={t('Contato')}>
              {whats && <li><a href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>}
              {whats && <li><button onClick={onAssistencia}>{t('Assistência Técnica')}</button></li>}
              {insta && <li><a href={insta} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
              {loja.endereco_loja && <li><a href={linkMapa(loja.endereco_loja)} target="_blank" rel="noopener noreferrer">{t('Como chegar')}</a></li>}
            </ColunaRodape>
          )}
          <ColunaRodape titulo={t('Termos e políticas')} secao="politicas">
            {POLITICAS.map((p) => <li key={p.id}><button onClick={() => onPolitica(p.id)}>{t(p.curto)}</button></li>)}
          </ColunaRodape>
        </nav>
        {(whats || loja.endereco_loja) && (
          <p className="cat-rodape-comprar">
            {t('Outras formas de comprar:')}{' '}
            {whats && <><a href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">{t('fale com a loja no WhatsApp')}</a>{loja.endereco_loja ? ' ' + t('ou visite a loja em') + ' ' : '.'}</>}
            {!whats && loja.endereco_loja && t('visite a loja em') + ' '}
            {loja.endereco_loja && <a href={linkMapa(loja.endereco_loja)} target="_blank" rel="noopener noreferrer">{loja.endereco_loja}</a>}
            {loja.endereco_loja && '.'}
          </p>
        )}
        <div className="cat-rodape-fim">
          <p>{t('Copyright © {ano} {loja}. Todos os direitos reservados.', { ano, loja: loja.nome })}</p>
          <ul className="cat-rodape-links">
            <li><button onClick={onInfo}>{t('Informações da loja')}</button></li>
            {whats && <li><a href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>}
            {insta && <li><a href={insta} target="_blank" rel="noopener noreferrer">@{loja.instagram}</a></li>}
          </ul>
          <a className="cat-feito" href="/">{t('Catálogo feito com')} <b>Daxel</b></a>
        </div>
      </div>
    </footer>
  )
}

// coluna do rodapé: no computador fica sempre aberta; no celular, o título abre e fecha a lista (como na Apple)
function ColunaRodape({ titulo, secao, children }) {
  const [aberta, setAberta] = useState(false)
  return (
    <div className={'cat-rodape-col' + (aberta ? ' aberta' : '')} data-secao={secao}>
      <h3><button type="button" aria-expanded={aberta} onClick={() => setAberta((a) => !a)}>{titulo}<IconeSetaBaixo /></button></h3>
      <ul>{children}</ul>
    </div>
  )
}

// menu do celular (no estilo das lojas virtuais): gaveta pela esquerda com o X no canto, itens grandes separados
// por linhas, "Produtos" abre a lista de categorias, links menores, contato e redes no fim
function Menu({ loja, endereco, categorias, atual, onEscolher, onInfo, onAssistencia, onFechar }) {
  const painel = useRef(null)
  const [saindo, setSaindo] = useState(false)
  // ao fechar: sai junto com a animação (e, por garantia, fecha mesmo se a animação não avisar)
  useEffect(() => { if (!saindo) return; const id = setTimeout(onFechar, 300); return () => clearTimeout(id) }, [saindo]) // eslint-disable-line react-hooks/exhaustive-deps
  const fechar = () => { if (semMovimento()) onFechar(); else setSaindo(true) }
  useEffect(() => {
    document.body.classList.add('sem-rolar')
    painel.current?.focus({ preventScroll: true })
    const tecla = (e) => { if (e.key === 'Escape') fechar() }
    window.addEventListener('keydown', tecla)
    return () => { document.body.classList.remove('sem-rolar'); window.removeEventListener('keydown', tecla) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const whats = loja.whatsapp && { href: linkWhatsapp(loja.whatsapp), onClick: () => contar(endereco, 'whats'), target: '_blank', rel: 'noopener noreferrer' }
  return (
    <div className={'cat-menu' + (saindo ? ' saindo' : '')} onClick={fechar} onAnimationEnd={(e) => { if (saindo && e.target === painel.current) onFechar() }}>
      <nav ref={painel} tabIndex={-1} className="cat-menu-painel" aria-label={t('Menu')} onClick={(e) => e.stopPropagation()}>
        <div className="cat-menu-topo">
          <button className="cat-icone" onClick={fechar} aria-label={t('Fechar')}><IconeX /></button>
        </div>

        {/* as categorias ficam direto na frente (sem "Início": tocar no nome da loja já volta para o começo) */}
        <div className="cat-menu-tela">
            <ul className="cat-menu-lista">
              {categorias.map((c) => <li key={c.id}><button className={atual === c.id ? 'on' : ''} onClick={() => onEscolher(c.id)}>{c.nome}<IconeSeta /></button></li>)}
            </ul>
            {/* depois das categorias, como na iPlace: "Lojas" (página da loja) e "Assistência Técnica" (pedido de orçamento de reparo) */}
            {(temInformacoes(loja) || whats) && (
              <ul className="cat-menu-lista cat-menu-mais">
                {temInformacoes(loja) && <li><button onClick={onInfo}>{t('Lojas')}</button></li>}
                {whats && <li><button className={atual === 'assistencia' ? 'on' : ''} onClick={onAssistencia}>{t('Assistência Técnica')}</button></li>}
              </ul>
            )}
        </div>
        <a className="cat-menu-entrar" href="/"><IconePessoa /> {t('Entrar')}</a>
      </nav>
    </div>
  )
}

// Folha por cima da página, no jeito da Apple (mesmo movimento das folhas do painel):
// acompanha o dedo ao arrastar para baixo, segue na velocidade do gesto ao soltar, dá para pegar no meio do caminho
// e sai pelo mesmo caminho por onde entrou (no X, no Esc, tocando fora ou arrastando).
// lado 'direita': no computador vira uma gaveta que entra pela direita (a sacolinha)
function Folha({ rotulo, onFechar, children, classe = '', lado, fecharRef }) {
  const { folha, fundo, fechar } = useFolhaMovel(onFechar, { lado })
  if (fecharRef) fecharRef.current = fechar
  // página do produto (computador): começa logo abaixo do cabeçalho da loja, que continua à vista
  useLayoutEffect(() => {
    if (!classe.includes('cat-detalhe')) return
    const medir = () => fundo.current?.style.setProperty('--topo', Math.max(0, Math.round(document.querySelector('.cat-fixo')?.getBoundingClientRect().bottom || 0)) + 'px')
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    document.body.classList.add('sem-rolar')
    folha.current?.focus({ preventScroll: true })
    return () => { if (!document.querySelector('.cat-fundo')) document.body.classList.remove('sem-rolar') }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={fundo} className={'cat-fundo' + (lado === 'direita' ? ' lado' : '')} onClick={() => fechar()}>
      <div ref={folha} tabIndex={-1} className={'cat-folha ' + classe} role="dialog" aria-modal="true" aria-label={rotulo} onClick={(e) => e.stopPropagation()}>
        <button className="cat-fechar" onClick={() => fechar()} aria-label={t('Fechar')}><IconeX /></button>
        {children}
      </div>
    </div>
  )
}

// painel do botão Filtrar (gaveta do lado no computador, folha de baixo no celular): ordem e condição do aparelho.
// Cada escolha vale na hora; o botão de baixo só fecha, mostrando quantos produtos ficaram
const ORDENS = [['loja', 'Destaques'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['nome', 'Nome (A–Z)']]
function Filtros({ ordem, condicao, condicoes, total, mudarOrdem, mudarCondicao, limpar, onFechar }) {
  const fechar = useRef(null)
  const grupo = (titulo, nome, valor, opcoes, mudar) => (
    <fieldset className="cat-filtros-grupo">
      <legend>{titulo}</legend>
      {opcoes.map(([v, rotulo]) => (
        <label key={v || 'todas'} className={'cat-filtros-op' + (valor === v ? ' on' : '')}>
          <input type="radio" name={nome} value={v} checked={valor === v} onChange={() => mudar(v)} />
          <span>{rotulo}</span>
          <IconeVisto />
        </label>
      ))}
    </fieldset>
  )
  const algum = ordem !== 'loja' || !!condicao
  return (
    <Folha rotulo={t('Filtrar e ordenar')} onFechar={onFechar} classe="cat-filtros" lado="direita" fecharRef={fechar}>
      <div className="cat-sacola-topo"><h2>{t('Filtrar e ordenar')}</h2></div>
      <div className="cat-filtros-corpo">
        {grupo(t('Ordenar por'), 'ordem', ordem, ORDENS.map(([v, r]) => [v, t(r)]), mudarOrdem)}
        {condicoes.length > 0 && grupo(t('Condição'), 'condicao', condicao, [['', t('Todas')], ...condicoes.map((c) => [c, t(c)])], mudarCondicao)}
      </div>
      <div className="cat-filtros-rodape">
        <button type="button" className="cat-filtros-limpar" onClick={limpar} disabled={!algum}>{t('Limpar')}</button>
        <button type="button" className="cat-filtros-ver" onClick={() => fechar.current?.()}>{t('Ver {n} produto(s)', { n: total })}</button>
      </div>
    </Folha>
  )
}

function DetalheProduto({ p, onFechar, ...resto }) {
  return (
    <Folha rotulo={p.nome} onFechar={onFechar} classe="cat-detalhe">
      {/* trocar de produto (relacionados) recomeça fotos e escolhas */}
      <PaginaProduto key={p.id} p={p} {...resto} />
    </Folha>
  )
}

// Preço da página do produto, no jeito das lojas grandes: o preço antigo riscado, o preço principal grande
// (no Pix, quando a loja dá desconto), quanto o cliente economiza em verde e as parcelas. "compacto" = barra de baixo.
function BlocoPreco({ p, precoAgora, faltaPreco, compacto }) {
  if (p.preco == null) return <div className={'cat-bp' + (compacto ? ' compacto' : '')}><b className="cat-bp-valor consulte">{t('Consulte')}</b></div>
  const pct = pixReal(p, precoAgora)
  const pix = pct > 0 ? precoNoPix(precoAgora, pct) : null
  const principal = pix ?? precoAgora
  const riscado = p.preco_antigo > 0 && !faltaPreco ? precoAgora + p.preco_antigo - p.preco : null
  const economia = riscado ? Math.round((1 - principal / riscado) * 100) : 0
  const parcelas = textoParcelas(precoAgora)
  return (
    <div className={'cat-bp' + (compacto ? ' compacto' : '')}>
      {riscado && <s className="cat-bp-antigo">{valor(riscado)}</s>}
      <span className="cat-bp-linha">
        {faltaPreco && <small>{t('A partir de')}</small>}
        <b key={principal} className="cat-bp-valor">{valor(principal)}</b>
        {pix != null && <small>{t('no Pix')}</small>}
      </span>
      {!compacto && (economia > 0 ? <span className="cat-bp-economia">-{economia}%</span>
        : pix != null && <span className="cat-bp-economia">{t('{n}% de desconto no Pix', { n: pct })}</span>)}
      {parcelas ? <span className="cat-bp-parcelas">{t('ou até {n}x de {valor}', { n: COND.parcelas, valor: valor(valorDaParcela(precoAgora, COND.parcelas, taxa(COND.parcelas))) })}</span>
        : pix != null && noCartao(precoAgora) !== pix && <span className="cat-bp-parcelas">{t('ou {valor} no cartão', { valor: valor(noCartao(precoAgora)) })}</span>}
    </div>
  )
}

// "Veja todas as formas de pagamento" (como na iPlace): Pix com o desconto, cada parcela do cartão e o que mais a loja aceita
function FormasDePagamento({ preco, pagamento, aPartir, pct }) {
  const pix = pct > 0 ? precoNoPix(preco, pct) : null
  const vezes = Array.from({ length: COND.parcelas > 1 ? COND.parcelas : 0 }, (_, k) => k + 1)
  return (
    <div className="cat-formas">
      {aPartir && <p className="cat-formas-nota">{t('Valores do modelo mais em conta. Escolha as opções para ver o preço exato.')}</p>}
      {pix != null && (
        <div className="cat-formas-grupo">
          <h4>{t('Pix')}</h4>
          <div className="cat-formas-pix"><b>{valor(pix)}</b><span className="cat-formas-selo">{t('{n}% de desconto', { n: pct })}</span></div>
        </div>
      )}
      {vezes.length > 0 && (
        <div className="cat-formas-grupo">
          <h4>{t('Cartão de crédito')}</h4>
          <ul>
            {vezes.map((n) => <li key={n}><span>{n}x</span><span>{valor(valorDaParcela(preco, n, taxa(n)))}</span><span>{comJuros(n) ? t('Total {valor}', { valor: valor(n === 1 ? totalNoCartao(preco, taxa(n)) : valorDaParcela(preco, n, taxa(n)) * n) }) : n === 1 ? t('à vista') : t('sem juros')}</span></li>)}
          </ul>
        </div>
      )}
      {pagamento && (
        <div className="cat-formas-grupo">
          <h4>{t('Formas de pagamento da loja')}</h4>
          <p>{pagamento}</p>
        </div>
      )}
    </div>
  )
}

// pergunta curta ao lado do nome da variação, como na Apple ("Armazenamento. Quanto espaço você precisa?")
function perguntaDaVariacao(g) {
  if (ehGrupoDeCor(g)) return 'Escolha sua cor favorita.'
  if (ehGrupoDeCondicao(g)) return 'Como você prefere o seu?'
  const n = g.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  if (/armazenamento|memoria|capacidade|storage/.test(n)) return 'Quanto espaço você precisa?'
  if (/tamanho|size|numeracao/.test(n)) return 'Qual é o seu tamanho?'
  if (/modelo|model|versao/.test(n)) return 'Qual é o melhor para você?'
  return 'Escolha uma opção.'
}

function PaginaProduto({ p, condicao = '', troca, mudarTroca, seminovos, loja, endereco, fatos, categoria, relacionados, juntos = [], qtdNaSacola, onAdicionar, onAdicionarJuntos, onTrocar, onVerSacola }) {
  const [foto, setFoto] = useState(0)
  const vs = variacoesDe(p)
  // variação com uma opção só já vem escolhida
  // (e a condição escolhida no filtro do catálogo, se o produto tiver)
  // já vem escolhido: opção única, a condição do filtro, a cor da foto de capa (para as fotos não virem todas misturadas)
  // e o armazenamento mais barato (como na iPlace)
  const [escolhas, setEscolhas] = useState(() => vs.map((g) => (g.opcoes.length === 1 ? g.opcoes[0]
    : condicao && ehGrupoDeCondicao(g) ? g.opcoes.find((o) => o.toLowerCase() === condicao.toLowerCase()) || null
      : ehGrupoDeCor(g) ? corDaCapa(p)
        : ehGrupoDeArmazenamento(g) ? opcaoMaisBarata(g) : null)))
  const [falta, setFalta] = useState(-1) // variação que o cliente esqueceu de escolher (fica destacada)
  const [verFormas, setVerFormas] = useState(false) // "Veja todas as formas de pagamento" aberto
  const [colocou, setColocou] = useState(false) // confirmação rápida no botão
  const completo = escolhas.every(Boolean)
  const naSacola = completo ? qtdNaSacola(escolhas) : 0
  // preço com o que já foi escolhido; faltando escolha numa variação que muda o preço, mostra "A partir de"
  const mudaPreco = p.preco != null && temExtras(p)
  const precoAgora = p.preco == null ? null : vs.reduce((s, g, i) => s + (escolhas[i] ? extraDe(g, escolhas[i]) : Math.min(...g.opcoes.map((o) => extraDe(g, o)))), p.preco)
  const faltaPreco = mudaPreco && vs.some((g, i) => !escolhas[i] && new Set(g.opcoes.map((o) => extraDe(g, o))).size > 1)
  const raiz = useRef(null)
  // ao trocar de produto, volta para o topo da folha
  useEffect(() => { raiz.current?.closest('.cat-folha')?.scrollTo({ top: 0 }) }, [])
  useEffect(() => { if (!colocou) return; const id = setTimeout(() => setColocou(false), 1400); return () => clearTimeout(id) }, [colocou])

  function escolher(i, o) {
    setEscolhas((e) => e.map((x, k) => (k === i ? o : x)))
    if (falta === i) setFalta(-1)
  }
  function adicionar() {
    const i = escolhas.findIndex((x) => !x)
    if (i >= 0) { setFalta(i); navigator.vibrate?.([12, 40, 12]); return }
    onAdicionar(escolhas)
    setColocou(true)
  }
  const trilho = useRef(null)
  // fotos da cor escolhida (sem cor escolhida ou sem fotos marcadas, todas); ao trocar de cor, volta para a primeira
  const fotos = fotosDaEscolha(p, escolhas)
  const chaveFotos = fotos.join('|')
  useEffect(() => { setFoto(0); trilho.current?.scrollTo({ left: 0 }) }, [chaveFotos])
  const link = `${window.location.origin}/${endereco}?p=${p.id}`
  const escolhido = completo && vs.length ? `\n${textoEscolhas(p, escolhas)}` : ''
  // SKU: o do produto e, com tudo escolhido, o da variação (ex.: 100015-128GB-PRETO)
  const sku = skuDaVariacao(p, completo ? escolhas : [])
  const comTroca = troca != null ? `\n${t('Buyback')}: ${troca.trim() || t('vou informar')}` : ''
  const mensagem = `${t('Olá, {loja}! Tenho interesse neste produto:', { loja: loja.nome })}\n*${p.nome}*${p.preco != null ? ` (${valor(precoAgora)})` : ''}${escolhido}${sku ? `\nSKU: ${sku}` : ''}${comTroca}\n${link}`
  const rolar = () => {
    const el = trilho.current
    if (el) setFoto(Math.round(el.scrollLeft / el.clientWidth))
  }
  const irPara = (i) => trilho.current?.scrollTo({ left: i * trilho.current.clientWidth, behavior: semMovimento() ? 'auto' : 'smooth' })
  async function compartilhar() {
    if (navigator.share) { try { await navigator.share({ title: p.nome, url: link }) } catch { /* cancelou */ } return }
    try { await navigator.clipboard.writeText(link); setCopiado(true) } catch { /* sem acesso */ }
  }
  const [copiado, setCopiado] = useState(false)
  useEffect(() => { if (!copiado) return; const id = setTimeout(() => setCopiado(false), 1600); return () => clearTimeout(id) }, [copiado])

  return (
    <div ref={raiz} className="cat-pd">
      <div className="cat-pd-galeria">
        {fotos.length > 0 ? (
          <div className="cat-galeria">
            <div className="cat-trilho" ref={trilho} onScroll={rolar}>
              {fotos.map((f, i) => <img key={f} src={urlFoto(f)} alt={t('Foto {n} de {total}', { n: i + 1, total: fotos.length })} loading={i ? 'lazy' : 'eager'} decoding="async" />)}
            </div>
          </div>
        ) : <div className="cat-galeria vazia"><IconeSemFoto /></div>}
        {/* como na iPlace: setas e bolinhas embaixo da foto, e as miniaturas logo abaixo */}
        {fotos.length > 1 && (
          <div className="cat-fotos-nav">
            <button type="button" className="cat-fotos-seta" onClick={() => irPara(Math.max(0, foto - 1))} disabled={foto === 0} aria-label={t('Foto anterior')}><IconeSeta /></button>
            <div className="cat-pontos">
              {fotos.map((f, i) => <button key={f} className={i === foto ? 'on' : ''} onClick={() => irPara(i)} aria-label={t('Foto {n} de {total}', { n: i + 1, total: fotos.length })} />)}
            </div>
            <button type="button" className="cat-fotos-seta" onClick={() => irPara(Math.min(fotos.length - 1, foto + 1))} disabled={foto === fotos.length - 1} aria-label={t('Próxima foto')}><IconeSeta /></button>
          </div>
        )}
        {fotos.length > 1 && (
          <div className="cat-miniaturas">
            {fotos.map((f, i) => (
              <button key={f} className={i === foto ? 'on' : ''} onClick={() => irPara(i)} aria-label={t('Foto {n} de {total}', { n: i + 1, total: fotos.length })}>
                <img src={miniatura(f)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="cat-pd-info">
        {categoria && <small className="cat-pd-cat">{categoria}</small>}
        <h2>{p.nome}</h2>
        {sku && <p className="cat-pd-sku">SKU: <span>{sku}</span></p>}
        <div className={'cat-pd-preco' + (mudaPreco ? ' muda' : '')} key={precoAgora}><BlocoPreco p={p} precoAgora={precoAgora} faltaPreco={faltaPreco} /></div>
        {p.preco != null && (descontoReal(precoAgora) > 0 || COND.parcelas > 1 || loja.pagamento) && <>
          <button type="button" className="cat-pd-formas" aria-expanded={verFormas} onClick={() => setVerFormas((v) => !v)}>
            {verFormas ? t('Ocultar as formas de pagamento') : t('Veja todas as formas de pagamento')} <IconeSeta />
          </button>
          {verFormas && <FormasDePagamento preco={precoAgora} pagamento={loja.pagamento} aPartir={faltaPreco} pct={pixReal(p, precoAgora)} />}
        </>}

        {vs.map((g, i) => {
          const deCor = ehGrupoDeCor(g)
          return (
            <div key={g.nome} className={'cat-var' + (falta === i ? ' falta' : '')}>
              {/* título no jeito da Apple: "Armazenamento. Quanto espaço você precisa?" */}
              <h3 className="cat-var-nome"><b>{g.nome}.</b> <span>{t(perguntaDaVariacao(g))}</span>{falta === i && <em>{t('Escolha uma opção')}</em>}</h3>
              <div className={'cat-var-ops' + (deCor ? ' cores' : ' caixas')} role="radiogroup" aria-label={g.nome}>
                {g.opcoes.map((o) => {
                  const cor = deCor && corDoNome(o)
                  return cor
                    ? <button key={o} role="radio" aria-checked={escolhas[i] === o} aria-label={o} title={o} className={'cat-var-cor' + (escolhas[i] === o ? ' on' : '')} onClick={() => escolher(i, o)}><i style={{ background: cor }} /></button>
                    : <button key={o} role="radio" aria-checked={escolhas[i] === o} className={escolhas[i] === o ? 'on' : ''} onClick={() => escolher(i, o)}><span>{o}</span></button>
                })}
              </div>
              {deCor && escolhas[i] && <p className="cat-var-escolhida">{g.nome} – {escolhas[i]}</p>}
            </div>
          )
        })}

        {/* troca de aparelho (como o Buyback da iPlace): o cliente diz qual aparelho tem e a loja avalia pelo WhatsApp */}
        {troca !== undefined && <Troca troca={troca} mudar={mudarTroca} />}

        <div className="cat-acoes">
          {loja.whatsapp
            ? <a className="cat-botao sec" href={linkWhatsapp(loja.whatsapp, mensagem)} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer"><IconeWhats /> {t('Perguntar no WhatsApp')}</a>
            : <small className="cat-obs">{t('Esta loja ainda não informou o WhatsApp.')}</small>}
        </div>

        {p.descricao && (
          <div className="cat-pd-bloco">
            <h3>{t('Descrição')}</h3>
            <p className="cat-descricao">{p.descricao}</p>
          </div>
        )}
        {/* entrega, retirada e pagamento no jeito da iPlace: linhas com o título e uma setinha; tocou, abre o texto */}
          <div className="cat-pd-sanfona">
            {loja.entrega && (
              <details>
                <summary>{t('Entrega')}<IconeSetaBaixo /></summary>
                <p>{loja.entrega_info || t('Consulte o prazo e o valor pelo WhatsApp.')}</p>
              </details>
            )}
            {loja.retirada && (
              <details>
                <summary>{t('Retirada')}<IconeSetaBaixo /></summary>
                <p>{loja.endereco_loja ? t('Grátis em {endereco}', { endereco: loja.endereco_loja }) : t('Grátis, na loja.')}</p>
                {loja.horario && <p>{loja.horario}</p>}
                {loja.endereco_loja && <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(enderecoNoMapa(loja.endereco_loja, loja.whatsapp))}`} target="_blank" rel="noopener noreferrer">{t('Como chegar')} <IconeSeta /></a>}
              </details>
            )}
            {loja.pagamento && (
              <details>
                <summary>{t('Pagamento')}<IconeSetaBaixo /></summary>
                <p>{loja.pagamento}</p>
              </details>
            )}
            {['garantia'].map((id) => (
              <details key={id}>
                <summary>{t(politicaPorId(id).nome)}<IconeSetaBaixo /></summary>
                <TextoPolitica texto={textoPolitica(id, loja, { seminovos })} />
              </details>
            ))}
          </div>
        <button className="cat-compartilhar" onClick={compartilhar}><IconeCompartilhar /> {copiado ? t('Link copiado!') : t('Compartilhar')}</button>
      </div>

      {juntos.length > 0 && p.preco != null && loja.whatsapp && (
        <CompradosJuntos p={p} juntos={juntos} precoAgora={precoAgora} completo={completo}
          onFaltaEscolher={() => { const i = escolhas.findIndex((x) => !x); setFalta(i); raiz.current?.querySelectorAll('.cat-var')[i]?.scrollIntoView({ block: 'center', behavior: semMovimento() ? 'auto' : 'smooth' }) }}
          onAdicionar={(comEste, outros) => { onAdicionarJuntos([...(comEste ? [{ id: p.id, escolhas }] : []), ...outros.map((x) => ({ id: x.id, escolhas: variacoesDe(x).map((g) => g.opcoes[0]) }))]) }}
          onAbrir={onTrocar} />
      )}

      {relacionados.length > 0 && (
        <div className="cat-pd-rel">
          <h3>{t('Você também pode gostar')}</h3>
          <div className="cat-rel-trilho">
            {relacionados.map((r) => (
              <button key={r.id} className="cat-rel" onClick={() => onTrocar(r.id)}>
                <span className="cat-foto">{r.fotos[0] ? <img src={miniatura(r.fotos[0])} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}</span>
                <span className="cat-nome">{r.nome}</span>
                <PrecoCartao p={r} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* barra fixa no pé: o preço (com o que já foi escolhido) e o botão de pôr na sacolinha */}
      <div className="cat-pd-barra">
        <BlocoPreco p={p} precoAgora={precoAgora} faltaPreco={faltaPreco} compacto />
        {naSacola && !colocou
          ? <button className="cat-botao" onClick={onVerSacola}><IconeSacola /> {t('Ver sacolinha')} ({naSacola})</button>
          : <button className={'cat-botao' + (completo ? '' : ' incompleto') + (colocou ? ' ok' : '')} onClick={adicionar} disabled={!loja.whatsapp}>
            {colocou ? <><IconeCerto /> {t('Adicionado!')}</> : completo ? <><IconeSacola /> {t('Adicionar')}</> : t('Escolha: {nome}', { nome: vs[escolhas.findIndex((x) => !x)].nome })}
          </button>}
      </div>

    </div>
  )
}

function Troca({ troca, mudar }) {
  const com = troca != null
  return (
    <div className="cat-var cat-troca">
      <h3 className="cat-troca-titulo"><IconeTroca /> {t('Buyback')}</h3>
      <p className="cat-troca-texto">{t('Troque seu aparelho atual e economize no novo.')}</p>
      <div className="cat-var-ops caixas cat-troca-ops" role="radiogroup" aria-label={t('Buyback')}>
        <button type="button" role="radio" aria-checked={!com} className={!com ? 'on' : ''} onClick={() => mudar(null)}><span>{t('Sem Buyback')}</span></button>
        <button type="button" role="radio" aria-checked={com} className={com ? 'on' : ''} onClick={() => mudar(troca ?? '')}><span>{t('Com Buyback')}</span></button>
      </div>
      {com && (
        <label className="cat-troca-campo">
          <span>{t('Qual aparelho você tem?')}</span>
          <input value={troca} onChange={(e) => mudar(e.target.value.slice(0, MAX_TEXTO_TROCA))} placeholder={t('Ex: iPhone 12, 128 GB, bateria 85%')} maxLength={MAX_TEXTO_TROCA} />
          <small>{t('A loja avalia seu aparelho pelo WhatsApp e desconta o valor do novo.')}</small>
        </label>
      )}
    </div>
  )
}

// "Frequentemente comprados juntos" (como na iPlace): este produto e os que combinam, todos marcados;
// o cliente desmarca o que não quer e põe o resto na sacolinha num toque só
function CompradosJuntos({ p, juntos, precoAgora, completo, onFaltaEscolher, onAdicionar, onAbrir }) {
  const itens = [{ ...p, este: true }, ...juntos]
  const [marcados, setMarcados] = useState(() => new Set(itens.map((x) => x.id)))
  const [colocou, setColocou] = useState(false)
  useEffect(() => { if (!colocou) return; const id = setTimeout(() => setColocou(false), 1600); return () => clearTimeout(id) }, [colocou])
  const alternar = (id) => setMarcados((m) => { const n = new Set(m); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const escolhidos = itens.filter((x) => marcados.has(x.id))
  const total = escolhidos.reduce((s, x) => s + (x.este ? precoAgora : x.preco), 0)
  function adicionar() {
    if (!escolhidos.length) return
    if (marcados.has(p.id) && !completo) { onFaltaEscolher(); return }
    onAdicionar(marcados.has(p.id), escolhidos.filter((x) => !x.este))
    navigator.vibrate?.(8)
    setColocou(true)
  }
  return (
    <section className="cat-juntos" aria-labelledby="cat-juntos-titulo">
      <h3 id="cat-juntos-titulo">{t('Frequentemente comprados juntos')}</h3>
      <div className="cat-juntos-caixa">
        <ul className="cat-juntos-lista">
          {itens.map((x) => {
            const marcado = marcados.has(x.id)
            return (
              <li key={x.id} className={'cat-juntos-item' + (marcado ? '' : ' fora')}>
                <button type="button" className="cat-juntos-foto" onClick={() => !x.este && onAbrir(x.id)} disabled={x.este} aria-label={x.este ? undefined : x.nome}>
                  {x.fotos[0] ? <img src={miniatura(x.fotos[0])} alt="" loading="lazy" decoding="async" /> : <IconeSemFoto />}
                </button>
                <span className="cat-juntos-nome">{x.nome}</span>
                <b className="cat-juntos-preco">{valor(x.este ? precoAgora : x.preco)}</b>
                <label className="cat-juntos-marca">
                  <input type="checkbox" checked={marcado} onChange={() => alternar(x.id)} />
                  <span>{marcado ? t('Selecionado') : t('Selecionar')}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </div>
      <button type="button" className={'cat-botao cat-juntos-botao' + (colocou ? ' ok' : '')} onClick={adicionar} disabled={!escolhidos.length}>
        {colocou ? <><IconeCerto /> {t('Adicionado!')}</>
          : <>{t('Adicionar {n} item(ns) à sacolinha', { n: escolhidos.length })}<span className="cat-juntos-total"> · {valor(total)}</span></>}
      </button>
    </section>
  )
}

// Informações da loja: horário, endereço (com mapa), entrega/retirada e pagamento
// Página "Lojas", no jeito do localizador de lojas da iPlace: título grande, o cartão da loja (nome, endereço,
// telefone, horário, entrega e pagamento, com os links) e, do lado (embaixo no celular), o mapa do endereço
// texto de uma política: títulos e parágrafos
function TextoPolitica({ texto }) {
  return (
    <div className="cat-politica-texto">
      {blocosPolitica(texto).map((b, i) => (b.titulo ? <h3 key={i}>{b.titulo}</h3> : <p key={i}>{b.texto}</p>))}
    </div>
  )
}

// página de uma política (como as páginas legais da Apple): título grande, as outras políticas logo acima e o texto
// No jeito das páginas legais da Apple: uma barra própria no alto ("Termos e políticas" à esquerda e as páginas à direita),
// o título grande, a primeira frase maior, as seções bem espaçadas numa coluna estreita e, no fim, um quadro para tirar dúvidas
function PaginaPolitica({ politica, loja, endereco, seminovos, onAbrir }) {
  const blocos = blocosPolitica(textoPolitica(politica.id, loja, { seminovos }))
  const abertura = blocos[0]?.texto ? blocos[0] : null
  const resto = abertura ? blocos.slice(1) : blocos
  const whats = loja.whatsapp && linkWhatsapp(loja.whatsapp)
  return (
    <main className="cat-politica" data-secao="politicas">
      <nav className="cat-politica-barra" aria-label={t('Termos e políticas')}>
        <div className="cat-politica-barra-in">
          <span className="cat-politica-barra-nome">{t('Termos e políticas')}</span>
          <ul>
            {POLITICAS.map((p) => (
              <li key={p.id}>
                <button className={p.id === politica.id ? 'on' : ''} aria-current={p.id === politica.id ? 'page' : undefined} onClick={() => onAbrir(p.id)}>{t(p.curto)}</button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <article className="cat-politica-corpo">
        <p className="cat-politica-loja">{loja.nome}</p>
        <h1 className="cat-politica-titulo">{t(politica.nome)}</h1>
        {abertura && <p className="cat-politica-abertura">{abertura.texto}</p>}
        <div className="cat-politica-texto">
          {resto.map((b, i) => (b.titulo ? <h2 key={i}>{b.titulo}</h2> : <p key={i}>{b.texto}</p>))}
        </div>
        {whats && (
          <aside className="cat-politica-duvida">
            <h2>{t('Ainda tem dúvidas?')}</h2>
            <p>{t('Fale com a {loja} e tire suas dúvidas antes de comprar.', { loja: loja.nome })}</p>
            <a href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">{t('Falar no WhatsApp')} <IconeSeta /></a>
          </aside>
        )}
      </article>
    </main>
  )
}

function PaginaLojas({ loja, endereco }) {
  const whats = loja.whatsapp && linkWhatsapp(loja.whatsapp)
  const receber = [loja.entrega && (loja.entrega_info || t('Fazemos entrega.')), loja.retirada && t('Você também pode retirar o pedido.')].filter(Boolean).join(' ')
  const noMapa = enderecoNoMapa(loja.endereco_loja, loja.whatsapp)
  const rota = noMapa && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(noMapa)}`
  // cada informação numa linha, com ícone, título pequeno e o texto embaixo (como o cartão de loja da Apple)
  const linhas = [
    loja.endereco_loja && { id: 'end', icone: <IconeLocal />, titulo: t('Endereço'), texto: <a href={linkMapa(noMapa)} target="_blank" rel="noopener noreferrer">{loja.endereco_loja}</a> },
    loja.horario && { id: 'hora', icone: <IconeRelogio />, titulo: t('Horário'), texto: loja.horario },
    whats && { id: 'tel', icone: <IconeTelefone />, titulo: t('Telefone'), texto: <a href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">{mostrarWhatsapp(loja.whatsapp)}</a> },
    loja.instagram && { id: 'insta', icone: <IconeInstagram />, titulo: 'Instagram', texto: <a href={`https://instagram.com/${loja.instagram}`} target="_blank" rel="noopener noreferrer">@{loja.instagram}</a> },
    receber && { id: 'receber', icone: <IconeCaminhao />, titulo: loja.entrega && loja.retirada ? t('Entrega e retirada') : loja.entrega ? t('Entrega') : t('Retirada no local'), texto: receber },
    loja.pagamento && { id: 'pag', icone: <IconeCartao />, titulo: t('Pagamento'), texto: loja.pagamento },
  ].filter(Boolean)
  return (
    <main className="cat-conteudo cat-lojas">
      <h1 className="cat-lojas-titulo">{t('Lojas')}</h1>
      <div className={'cat-lojas-corpo' + (loja.endereco_loja ? '' : ' sem-mapa')}>
        <article className="cat-loja-cartao">
          <h2>{loja.nome}</h2>
          <ul className="cat-loja-linhas">
            {linhas.map((l) => (
              <li key={l.id}><span className="cat-loja-ic" aria-hidden="true">{l.icone}</span><div><b>{l.titulo}</b><p>{l.texto}</p></div></li>
            ))}
          </ul>
          {(rota || whats) && (
            <div className="cat-loja-botoes">
              {rota && <a className="cat-loja-botao cheio" href={rota} target="_blank" rel="noopener noreferrer">{t('Como chegar')}</a>}
              {whats && <a className="cat-loja-botao" href={whats} onClick={() => contar(endereco, 'whats')} target="_blank" rel="noopener noreferrer">{t('Falar no WhatsApp')}</a>}
            </div>
          )}
        </article>
        {loja.endereco_loja && (
          <div className="cat-lojas-mapa">
            <iframe title={t('Mapa da loja')} src={`https://www.google.com/maps?q=${encodeURIComponent(noMapa)}&z=16&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        )}
      </div>
    </main>
  )
}

function Sacola({ itens, loja, endereco, troca, mudarTroca, mudarQtd, esvaziar, onFechar, finalizar }) {
  // veio do "Finalizar pedido": desce até a escolha de entrega e o total
  useEffect(() => {
    if (!finalizar) return
    const id = setTimeout(() => document.querySelector('.cat-sacola .cat-sacola-fim')?.scrollIntoView({ block: 'start', behavior: semMovimento() ? 'auto' : 'smooth' }), 450)
    return () => clearTimeout(id)
  }, [finalizar])
  // como receber: com as duas opções o cliente escolhe; com uma só, ela já vale
  const modos = [loja.entrega && 'entrega', loja.retirada && 'retirada'].filter(Boolean)
  const [receber, setReceber] = useState(modos.length === 1 ? modos[0] : '')
  const [falta, setFalta] = useState(0) // conta os toques sem escolher: faz a escolha tremer
  // dados de quem vai receber em casa: só vão na mensagem do WhatsApp, nada fica guardado
  const [dados, setDados] = useState({ nome: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', referencia: '' })
  const [faltaDados, setFaltaDados] = useState(0)
  const mudarDado = (campo) => (e) => setDados((d) => ({ ...d, [campo]: e.target.value }))
  const obrigatorios = ['nome', 'rua', 'numero', 'bairro', 'cidade']
  const vazios = receber === 'entrega' ? obrigatorios.filter((c) => !dados[c].trim()) : []
  const enderecoCliente = [
    [dados.rua.trim(), dados.numero.trim()].filter(Boolean).join(', ') + (dados.complemento.trim() ? ` - ${dados.complemento.trim()}` : ''),
    dados.bairro.trim(), dados.cidade.trim(),
  ].filter(Boolean).join(' - ')
  const textoReceber = receber === 'entrega' ? t('Entrega') : receber === 'retirada' ? t('Retirada no local') : ''
  const unitario = (i) => precoComEscolhas(i.p, i.escolhas) // preço de uma unidade, com o acréscimo das opções
  const comPreco = itens.filter((i) => i.p.preco != null)
  const total = comPreco.reduce((s, i) => s + unitario(i) * i.qtd, 0)
  // o total é o do Pix (o preço cadastrado); no cartão, em quantas vezes a loja deixar, com a taxa da maquininha
  const temPix = comPreco.some((i) => pixReal(i.p, unitario(i)) > 0)
  const vezes = Math.max(1, COND.parcelas || 1)
  const totalCartao = comPreco.reduce((s, i) => s + totalNoCartao(unitario(i) * i.qtd, taxa(vezes)), 0)
  const textoCartao = vezes > 1 ? t('{n}x de {valor} no cartão', { n: vezes, valor: moeda(Math.ceil(totalCartao / vezes), idioma()) }) : t('{valor} no cartão', { valor: moeda(totalCartao, idioma()) })
  const mostrarCartao = total > 0 && (vezes > 1 || totalCartao !== total)
  const semPreco = itens.length > comPreco.length
  const qtd = itens.reduce((s, i) => s + i.qtd, 0)
  const linhas = itens.map((i) => `• ${i.qtd}x ${i.p.nome}` + (i.escolhas.length ? ` [${textoEscolhas(i.p, i.escolhas)}]` : '') + (i.p.preco != null ? ` (${t('{preco} cada', { preco: valor(unitario(i)) })})` : ` (${t('Consulte')})`)
    + (i.p.sku ? `\n   SKU: ${skuDaVariacao(i.p, i.escolhas)}` : ''))
  const mensagem = [
    t('Olá, {loja}! Quero fazer um pedido pelo catálogo:', { loja: loja.nome }), '', ...linhas, '',
    comPreco.length ? `*${temPix ? t('Total no Pix') : t('Total')}: ${moeda(total, idioma())}*` + (semPreco ? ` ${t('+ itens sob consulta')}` : '') : '',
    comPreco.length && mostrarCartao ? `${t('Ou')} ${textoCartao}` : '',
    troca != null ? `${t('Buyback')}: *${troca.trim() || t('vou informar')}*` : '',
    textoReceber && `${t('Receber')}: *${textoReceber}*`,
    receber === 'entrega' ? `${t('Nome')}: ${dados.nome.trim()}` : '',
    receber === 'entrega' ? `${t('Endereço para entrega')}: ${enderecoCliente}` : '',
    receber === 'entrega' && dados.referencia.trim() ? `${t('Ponto de referência')}: ${dados.referencia.trim()}` : '',
    `${window.location.origin}/${endereco}`,
  ].filter((l) => l !== false).filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')

  // "Continuar comprando": fecha a sacolinha pelo mesmo caminho do X (com o movimento de saída)
  const fecharFolha = (e) => e.currentTarget.closest('.cat-folha')?.querySelector('.cat-fechar')?.click()
  return (
    <Folha rotulo={t('Sua sacolinha')} onFechar={onFechar} classe="cat-sacola" lado="direita">
      {/* no jeito da Apple/iPlace: título grande com o total, itens com "Remover" em azul, resumo e botão azul */}
      <div className="cat-sacola-topo">
        <h2>{qtd === 0 ? t('A sua sacolinha está vazia') : total > 0 ? t('Sua sacolinha totaliza {valor}.', { valor: moeda(total, idioma()) }) : t('Sua sacolinha')}</h2>
        {qtd > 0 && <small>{t('{n} item(ns)', { n: qtd })}</small>}
      </div>
      {itens.length === 0 && (
        <div className="cat-sacola-vazia">
          <button className="cat-sacola-continuar" onClick={fecharFolha}>{t('Continuar comprando')}</button>
        </div>
      )}
      <div className="cat-itens">
        {itens.map(({ p, qtd, escolhas }) => (
          <div key={p.id + '|' + escolhas.join('|')} className="cat-item">
            <span className="cat-item-foto">{fotosDaEscolha(p, escolhas)[0] ? <img src={miniatura(fotosDaEscolha(p, escolhas)[0])} alt="" /> : <IconeSemFoto />}</span>
            <span className="cat-item-txt">
              <b>{p.nome}</b>
              {escolhas.length > 0 && <span className="cat-item-var">{textoEscolhas(p, escolhas).split(' · ').map((x) => <small key={x}>{x}</small>)}</span>}
              <span className="cat-item-baixo">
                <span className="cat-qtd-botoes">
                  <button onClick={() => mudarQtd(p.id, -1, escolhas)} disabled={qtd === 1} aria-label="-1">−</button>
                  <b>{qtd}</b>
                  <button onClick={() => mudarQtd(p.id, 1, escolhas)} aria-label="+1">+</button>
                </span>
                <span className="cat-item-direita">
                  <b className="cat-item-preco">{p.preco == null ? <small>{t('Consulte')}</small> : valor(precoComEscolhas(p, escolhas) * qtd)}</b>
                  <button className="cat-item-remover" onClick={() => mudarQtd(p.id, -qtd, escolhas)}>{t('Remover')}</button>
                </span>
              </span>
            </span>
          </div>
        ))}
      </div>
      {itens.length > 0 && (
        <div className="cat-sacola-fim">
          {modos.length > 0 && (
            <div key={falta} className={'cat-var cat-receber' + (falta && !receber ? ' falta' : '')}>
              <span className="cat-var-nome">{t('Como quer receber?')}</span>
              {/* cartões de opção no jeito do checkout da Apple: ícone, título, explicação e a bolinha de marcar */}
              <div className="cat-receber-ops" role="radiogroup" aria-label={t('Como quer receber?')}>
                {modos.map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={receber === m} className={receber === m ? 'on' : ''} onClick={() => setReceber(m)}>
                    <span className="cat-receber-ic" aria-hidden="true">{m === 'entrega' ? <IconeCaminhao /> : <IconeLoja />}</span>
                    <span className="cat-receber-txt">
                      <b>{m === 'entrega' ? t('Receber em casa') : t('Retirar na loja')}</b>
                      <small>{m === 'entrega'
                        ? loja.entrega_info || t('Preencha o endereço de entrega.')
                        : t('Grátis')}</small>
                    </span>
                    <span className="cat-receber-marca" aria-hidden="true" />
                  </button>
                ))}
              </div>
              {/* retirar na loja: quadro com a loja, o endereço, o horário e "Como chegar" (como a retirada da Apple) */}
              {receber === 'retirada' && (
                <div className="cat-retirada">
                  <small>{t('Retirar em')}</small>
                  <b>{loja.nome}</b>
                  {loja.endereco_loja && <p>{loja.endereco_loja}</p>}
                  {loja.horario && <p className="cat-retirada-hora"><IconeRelogio /> <span>{loja.horario}</span></p>}
                  {loja.endereco_loja && (
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(enderecoNoMapa(loja.endereco_loja, loja.whatsapp))}`} target="_blank" rel="noopener noreferrer">
                      {t('Como chegar')} <IconeSeta />
                    </a>
                  )}
                  <small className="cat-retirada-nota">{t('A loja confirma pelo WhatsApp quando o pedido estiver pronto para retirada.')}</small>
                </div>
              )}
              {/* receber em casa: formulário com o nome e o endereço de quem vai receber */}
              {receber === 'entrega' && (
                <div key={faltaDados} className={'cat-entrega-form' + (faltaDados && vazios.length ? ' falta' : '')}>
                  <span className="cat-var-nome">{t('Dados para entrega')}</span>
                  {[
                    ['nome', t('Nome completo'), { autoComplete: 'name', maxLength: 80 }, 'largo'],
                    ['rua', t('Rua'), { autoComplete: 'address-line1', maxLength: 120 }, 'largo'],
                    ['numero', t('Número'), { inputMode: 'numeric', maxLength: 20 }, ''],
                    ['complemento', t('Complemento (opcional)'), { autoComplete: 'address-line2', maxLength: 60 }, ''],
                    ['bairro', t('Bairro'), { maxLength: 80 }, ''],
                    ['cidade', t('Cidade'), { autoComplete: 'address-level2', maxLength: 80 }, ''],
                    ['referencia', t('Ponto de referência (opcional)'), { maxLength: 120 }, 'largo'],
                  ].map(([campo, rotulo, extra, classe]) => (
                    <label key={campo} className={classe + (faltaDados && vazios.includes(campo) ? ' vazio' : '')}>
                      <span>{rotulo}</span>
                      <input value={dados[campo]} onChange={mudarDado(campo)} aria-invalid={faltaDados > 0 && vazios.includes(campo)} {...extra} />
                    </label>
                  ))}
                  {faltaDados > 0 && vazios.length > 0 && <small className="cat-entrega-aviso" role="alert">{t('Preencha os campos marcados.')}</small>}
                  <small className="cat-entrega-nota">{t('Seus dados vão só na mensagem para a loja; nada fica guardado no site.')}</small>
                </div>
              )}
            </div>
          )}
          {troca != null && (
            <div className="cat-sacola-troca">
              <IconeTroca />
              <span><b>{t('Buyback')}</b><small>{troca.trim() || t('Você informa pelo WhatsApp.')}</small></span>
              <button type="button" onClick={() => mudarTroca(null)}>{t('Tirar')}</button>
            </div>
          )}
          <div className="cat-resumo">
            <div className="cat-resumo-linha"><span>{t('Subtotal')}</span><span>{moeda(total, idioma())}</span></div>
            {receber && <div className="cat-resumo-linha"><span>{receber === 'retirada' ? t('Retirada') : t('Entrega')}</span><span>{receber === 'retirada' ? t('Grátis') : t('A combinar')}</span></div>}
            <div className="cat-total">
              <span>{temPix ? t('Total no Pix') : t('Total')}</span>
              <b>{moeda(total, idioma())}</b>
            </div>
            {mostrarCartao && <small className="cat-obs cat-total-pix">{t('ou')} {textoCartao}</small>}
            {semPreco && <small className="cat-obs">{t('+ itens sob consulta')}</small>}
          </div>
          <div className="cat-acoes">
            {modos.length > 0 && !receber
              ? <button className="cat-botao cat-sacola-enviar incompleto" onClick={() => setFalta((n) => n + 1)}>{t('Escolha entrega ou retirada')}</button>
              : vazios.length > 0
              ? <button className="cat-botao cat-sacola-enviar incompleto" onClick={(e) => { setFaltaDados((n) => n + 1); e.currentTarget.closest('.cat-sacola-fim')?.querySelector('.cat-entrega-form')?.scrollIntoView({ block: 'center', behavior: semMovimento() ? 'auto' : 'smooth' }) }}>{t('Preencha o endereço de entrega')}</button>
              : <a className="cat-botao cat-sacola-enviar" href={linkWhatsapp(loja.whatsapp, mensagem)} onClick={() => contar(endereco, 'pedido')} target="_blank" rel="noopener noreferrer"><IconeWhats /> {t('Enviar pedido pelo WhatsApp')}</a>}
          </div>
          <div className="cat-sacola-mais">
            <button className="cat-sacola-continuar" onClick={fecharFolha}>{t('Continuar comprando')}</button>
            <button className="cat-link" onClick={() => { if (window.confirm(t('Esvaziar a sacolinha?'))) esvaziar() }}>{t('Esvaziar sacolinha')}</button>
          </div>
        </div>
      )}
    </Folha>
  )
}

// ---------- ícones (desenhados aqui para a página não depender do painel)
const Svg = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const IconeLoja = () => <Svg size={18}><path d="M4 9.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5" /><path d="M3 9.5L5 4h14l2 5.5a2.5 2.5 0 0 1-4.5 1.3 2.6 2.6 0 0 1-4.5 0 2.6 2.6 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5z" /><path d="M10 20v-5h4v5" /></Svg>
const IconeInfo = () => <Svg size={20}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></Svg>
const IconeLocal = () => <Svg><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>
const IconeTelefone = () => <Svg><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.5 1.5A16.5 16.5 0 0 1 3.5 5.5 1.5 1.5 0 0 1 5 4z" /></Svg>
const IconeInstagram = () => <Svg><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></Svg>
const IconeRelogio = () => <Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>
const IconeTroca = () => <Svg size={18}><path d="M4 9a8 8 0 0 1 14.3-3.3L20 8" /><path d="M20 3v5h-5" /><path d="M20 15a8 8 0 0 1-14.3 3.3L4 16" /><path d="M4 21v-5h5" /></Svg>
const IconeCaixa = () => <Svg><path d="M3 7l9-4 9 4v10l-9 4-9-4z" /><path d="M3 7l9 4 9-4M12 11v10" /></Svg>
const IconeCaminhao = () => <Svg><path d="M2 6h11v10H2zM13 9h4.5L21 12.5V16h-8" /><circle cx="6" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Svg>
const IconeCartao = () => <Svg><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></Svg>
const IconeSetaBaixo = () => <Svg size={14}><path d="M6 9l6 6 6-6" /></Svg>
const IconePessoa = () => <Svg size={20}><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-3.6 4.2-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></Svg>
const IconeSeta = () => <Svg size={14}><path d="M9 6l6 6-6 6" /></Svg>
const IconeX = () => <Svg><path d="M6 6l12 12M18 6L6 18" /></Svg>
const IconeVisto = () => <Svg size={18}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
const IconeFiltro = () => <Svg size={18}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>
const IconeSacola = () => <Svg><path d="M5.5 8.5h13v10.2a2.3 2.3 0 0 1-2.3 2.3H7.8a2.3 2.3 0 0 1-2.3-2.3z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" /></Svg>
const IconeSemFoto = () => <Svg size={28}><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="9" cy="10.5" r="1.8" /><path d="M21 16l-5-5-8 9" /></Svg>
const IconeLupa = () => <Svg><circle cx="10.8" cy="10.8" r="6.3" /><path d="M19.5 19.5l-4.2-4.2" /></Svg>
const IconeMenu = () => <Svg size={22}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>
const IconeSacolaMais = () => <Svg size={19}><path d="M5.5 8.5h13v10.2a2.3 2.3 0 0 1-2.3 2.3H7.8a2.3 2.3 0 0 1-2.3-2.3z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" /><path d="M12 12v5M9.5 14.5h5" /></Svg>
const IconeCerto = () => <Svg size={18}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
const IconeCompartilhar = () => <Svg size={18}><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></Svg>
const IconeWhats = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.2A9.7 9.7 0 0 0 3.6 16.8L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.1-.1z" />
  </svg>
)

// Banners da loja no topo do catálogo (até 3). Com mais de um, passam sozinhos a cada 5 segundos;
// o cliente também arrasta com o dedo (a rolagem do próprio aparelho: acompanha o dedo e pode ser interrompida)
// ou toca nos pontinhos. Mexeu, a passagem automática para de vez: quem manda passa a ser o cliente.
// Com "reduzir movimento" ligado no aparelho, nada passa sozinho.
// banner do meio da página: a foto da loja na largura do conteúdo, com cantos arredondados (como os quadros da Apple)
function BannerMeio({ b, nome, onAbrir }) {
  const foto = (
    <picture>
      {b.celular && <source media="(max-width: 767px)" srcSet={b.celular} />}
      <img src={b.foto} alt={nome} loading="lazy" decoding="async" draggable={false} />
    </picture>
  )
  return b.link
    ? <button className="cat-banner-meio" data-secao="banners-meio" onClick={() => onAbrir(b.link)}>{foto}</button>
    : <div className="cat-banner-meio" data-secao="banners-meio">{foto}</div>
}

function Banners({ banners, nome, onAbrir }) {
  const trilho = useRef(null)
  const [atual, setAtual] = useState(0)
  const [parado, setParado] = useState(false)
  // altura do banner: segue o formato da primeira foto que aparece (a do celular no celular), para nunca cortar;
  // as outras se encaixam inteiras dentro desse espaço
  const [proporcao, setProporcao] = useState(null)
  const n = banners.length

  function irPara(i) {
    const el = trilho.current
    if (!el) return
    el.scrollTo({ left: i * el.clientWidth, behavior: semMovimento() ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    if (n < 2 || parado || semMovimento()) return
    const id = setInterval(() => { if (!document.hidden) irPara((atual + 1) % n) }, 5000)
    return () => clearInterval(id)
  }, [n, parado, atual])

  const aoRolar = () => {
    const el = trilho.current
    if (el && el.clientWidth) setAtual(Math.min(n - 1, Math.round(el.scrollLeft / el.clientWidth)))
  }
  const mexeu = () => setParado(true)
  // a foto do celular troca pela do computador (e vice-versa) quando a tela muda de tamanho: mede de novo
  const mediu = (e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setProporcao(w / h) }

  return (
    <section className={'cat-banner' + (banners.some((b) => b.celular) ? ' com-celular' : '')} data-secao="banners-topo" aria-label={nome} aria-roledescription={n > 1 ? t('carrossel') : undefined}
      style={proporcao ? { '--banner-proporcao': proporcao } : undefined}>
      <div ref={trilho} className="cat-banner-trilho" onScroll={n > 1 ? aoRolar : undefined}
        onPointerDown={n > 1 ? mexeu : undefined} onWheel={n > 1 ? mexeu : undefined}>
        {banners.map((b, i) => {
          const foto = (
            <picture>
              {b.celular && <source media="(max-width: 767px)" srcSet={b.celular} />}
              <img src={b.foto} alt="" decoding="async" fetchPriority={i === 0 ? 'high' : 'low'} loading={i === 0 ? 'eager' : 'lazy'} onLoad={i === 0 ? mediu : undefined} draggable={false} />
            </picture>
          )
          const escondido = i !== atual || undefined
          // banner com destino: tocar leva à categoria, ao produto ou a todos os produtos
          return b.link
            ? <button key={b.foto} type="button" className={'cat-banner-item' + (b.celular ? ' tem-celular' : '')} onClick={() => onAbrir(b.link)} aria-hidden={escondido} tabIndex={escondido ? -1 : undefined}
                aria-label={t('Banner {n} de {total}', { n: i + 1, total: n })}>{foto}</button>
            : <div key={b.foto} className={'cat-banner-item' + (b.celular ? ' tem-celular' : '')} aria-hidden={escondido}>{foto}</div>
        })}
      </div>
      {n > 1 && (
        <div className="cat-banner-pontos">
          <div className="cat-banner-pilula">
            {banners.map((b, i) => (
              <button key={b.foto} type="button" className={i === atual ? 'ativo' : ''} aria-label={t('Banner {n} de {total}', { n: i + 1, total: n })}
                aria-current={i === atual || undefined} onClick={() => { mexeu(); irPara(i) }}><i /></button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
