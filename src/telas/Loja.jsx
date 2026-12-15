import { useEffect, useRef, useState } from 'react'
import { IDIOMAS, t } from '../i18n.js'
import { COR_AUTOMATICA, CORES_SUGERIDAS, LIMITES_INFO, corAutomatica, MAX_BANNERS, MAX_BANNERS_TOTAL, bannersCompletos, aparencia, informacoes, condicoesPreco, condicoesDaLoja, lerWhatsapp, PIX_DESCONTOS, PARCELAS, precoNoPix, valorDaParcela, moeda, corValida, enderecoValido, limparEndereco, mostrarWhatsapp, lerInstagram, temInformacoes } from '../dominio/catalogo.js'
import { salvarLoja } from '../casos-de-uso/catalogo.js'
import { POLITICAS, politicasDe } from '../dominio/politicas.js'
import EditarPoliticas from './EditarPoliticas.jsx'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { linkDoCatalogo } from '../marca.js'
import { abrirCatalogo, copiarLink } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir, IconeCopiar, IconeEsquerda, IconeFechar, IconeFoto, IconeLapis, IconeLixo, IconeMais, IconeDireita } from '../componentes/icones.jsx'
import { useOrdenarArrastando } from '../componentes/useOrdenarArrastando.js'

// Minha loja no jeito do editor de temas da Shopify: a tela toda vira o editor. No alto, sair, o nome da loja,
// a página que aparece na prévia, computador ou celular, desfazer/refazer e Salvar. À esquerda, as seções da loja
// (cabeçalho, página inicial e rodapé) ou as configurações do tema; tocar numa seção abre os ajustes dela à direita.
// No meio, a loja de verdade, ao vivo, mudando enquanto o lojista edita (e tocar numa parte dela abre a seção).
const SECOES = [
  { grupo: 'Cabeçalho', itens: [
    { id: 'aviso', nome: 'Barra de anúncio', icone: 'anuncio' },
    { id: 'cabecalho', nome: 'Cabeçalho', icone: 'cabecalho' },
  ] },
  { grupo: 'Página inicial', itens: [
    { id: 'banners-topo', nome: 'Banners do topo', icone: 'imagem' },
    { id: 'produtos', nome: 'Produtos', icone: 'grade' },
    { id: 'banners-meio', nome: 'Banners no meio da página', icone: 'imagem' },
  ] },
  { grupo: 'Rodapé', itens: [
    { id: 'rodape', nome: 'Rodapé', icone: 'rodape' },
    { id: 'politicas', nome: 'Termos e políticas', icone: 'documento' },
  ] },
]
// configurações do tema: valem para a loja toda (abrem como sanfona, na coluna da esquerda)
const CONFIG_TEMA = [
  { id: 'cores', nome: 'Cores e tema' },
  { id: 'preco', nome: 'Preço e pagamento' },
  { id: 'entrega', nome: 'Entrega e retirada' },
  { id: 'buyback', nome: 'Buyback' },
  { id: 'idioma', nome: 'Idioma' },
  { id: 'link', nome: 'Link do catálogo' },
]
// campos de cada seção (para marcar a que tem alteração por salvar)
const CAMPOS = {
  aviso: ['aviso'], cabecalho: ['nome'], produtos: ['formato_foto', 'vitrine'],
  rodape: ['descricao', 'whatsapp', 'instagram', 'horario', 'endereco_loja'], politicas: POLITICAS.map((p) => 'pol_' + p.id),
  cores: ['cor', 'tema'], preco: ['pix_desconto', 'parcelas', 'pagamento'], entrega: ['entrega', 'entrega_info', 'retirada'],
  buyback: ['aceita_troca'], idioma: ['idioma'], link: ['slug'],
}
const nomeDaSecao = (id) => [...SECOES.flatMap((g) => g.itens), ...CONFIG_TEMA].find((x) => x.id === id)?.nome || ''

export default function Loja({ dados, executar, aoSalvar, irPara }) {
  const l = dados.loja
  const inicial = () => ({
    nome: l.nome, slug: l.slug, descricao: l.descricao, cor: l.cor,
    whatsapp: mostrarWhatsapp(l.whatsapp), instagram: l.instagram ? '@' + l.instagram : '', idioma: l.idioma, ...aparencia(l), ...informacoes(l), ...condicoesPreco(l),
    // termos e políticas: um texto por política ('' = usa o texto pronto)
    ...Object.fromEntries(Object.entries(politicasDe(l)).map(([id, texto]) => ['pol_' + id, texto])),
  })
  const [form, setForm] = useState(inicial)
  const [logo, setLogo] = useState(undefined) // undefined = não mexeu; null = tirar; File = nova
  const [previa, setPrevia] = useState('')
  // banners (fotos de capa do catálogo, até 3): undefined = não mexeu; ou a lista nova.
  // Cada um: a foto do computador ({ caminho } ou { arquivo, previa }), celular (a foto em pé, no mesmo formato, ou null) e link (para onde leva)
  const [banners, setBanners] = useState(undefined)
  const refBanner = useRef(null)
  const trocandoBanner = useRef(null) // posição do banner sendo trocado (null = acrescentar um novo)
  const lugarNovo = useRef('topo') // grupo que recebe o banner novo
  const refCelular = useRef(null)
  const trocandoCelular = useRef(0) // posição do banner que recebe a foto do celular
  const previasBanner = useRef([])
  const [salvando, setSalvando] = useState(false)
  const [erros, setErros] = useState({}) // { nome, slug }: aparecem depois de tentar salvar
  const [lado, setLado] = useState('secoes') // coluna da esquerda: 'secoes' ou 'tema'
  const [secao, setSecao] = useState(null) // seção aberta (os ajustes dela aparecem à direita)
  const [configAberta, setConfigAberta] = useState(null) // item aberto nas configurações do tema
  const [pagina, setPagina] = useState('inicio') // página da loja que aparece na prévia
  const [aparelho, setAparelho] = useState('computador') // prévia como no computador ou no celular
  const [telaCheia, setTelaCheia] = useState(false) // esconde as colunas e deixa só a loja
  const [vendoLoja, setVendoLoja] = useState(false) // celular: a prévia aparece no lugar dos ajustes
  const refArquivo = useRef(null)
  const refNome = useRef(null)
  const refEndereco = useRef(null)
  const refQuadro = useRef(null)
  const rolarPrevia = useRef(true) // escolher a seção no editor rola a prévia até ela (tocada na própria prévia, não)
  const [prontas, setProntas] = useState(0) // conta as vezes que a prévia abriu (a cada vez, recebe o rascunho de novo)
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  // as fotos escolhidas e ainda não salvas continuam valendo para desfazer e refazer: só são liberadas ao sair
  useEffect(() => () => previasBanner.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const logoNaTela = logo === null ? '' : logo ? previa : urlArquivo(l.logo)
  const todosBanners = banners ?? bannersCompletos(l).map((b) => ({ caminho: b.foto, celular: b.celular ? { caminho: b.celular } : null, link: b.link, lugar: b.lugar }))
  // dois grupos (até MAX_BANNERS em cada): os do topo e os do meio da página. A lista fica sempre com os do topo primeiro,
  // assim a posição de cada banner na lista serve para os dois grupos
  const bannersTopo = todosBanners.filter((b) => b.lugar !== 'meio')
  const bannersMeio = todosBanners.filter((b) => b.lugar === 'meio')
  const listaBanners = [...bannersTopo, ...bannersMeio]
  const noLugar = (g) => (g === 'meio' ? bannersMeio : bannersTopo).length
  // para onde o banner pode levar: todos os produtos, uma categoria ou um produto
  const destinosBanner = [
    ...dados.categorias.map((c) => ({ v: 'c:' + c.id, nome: c.nome, grupo: 'c' })),
    ...dados.produtos.map((pr) => ({ v: 'p:' + pr.id, nome: pr.nome, grupo: 'p' })),
  ]
  const verBanner = (b) => b.previa || urlArquivo(b.caminho)
  // arrastar uma miniatura para outra posição muda a ordem dos banners (dentro do mesmo grupo)
  const reordenar = (inicio) => (de, para) => {
    const nova = [...listaBanners]
    nova.splice(inicio + para, 0, nova.splice(inicio + de, 1)[0])
    setBanners(nova)
  }
  const ordenarTopo = useOrdenarArrastando(bannersTopo.length, reordenar(0))
  const ordenarMeio = useOrdenarArrastando(bannersMeio.length, reordenar(bannersTopo.length))
  const enderecoOk = enderecoValido(form.slug)

  // cartão de um banner: foto do computador à esquerda; à direita, a foto do celular, para onde leva e os botões.
  // i = posição na lista toda; k = posição dentro do grupo
  const cartaoBanner = (b, i, k, ordenar, lugar) => {
    const outro = lugar === 'meio' ? 'topo' : 'meio'
    return (
      <div key={b.caminho || b.previa} className="dx-banner-mini" {...ordenar.item(k)}>
        <button type="button" className="dx-banner-mini-foto" {...ordenar.alca(k)} onClick={() => abrirEscolhaBanner(i)} aria-label={t('Trocar banner {n}', { n: k + 1 })} title={t('Trocar')}>
          <img src={verBanner(b)} alt="" draggable={false} />
          <span className="dx-banner-num" aria-hidden="true">{k + 1}</span>
        </button>
        <div className="dx-banner-campos">
          <div className="dx-banner-celular">
            <button type="button" className={'dx-banner-celular-foto' + (b.celular ? '' : ' vazio')} onClick={() => abrirEscolhaCelular(i)}
              aria-label={b.celular ? t('Trocar a foto do celular do banner {n}', { n: k + 1 }) : t('Pôr uma foto do celular no banner {n}', { n: k + 1 })}>
              {b.celular ? <img src={verBanner(b.celular)} alt="" /> : <IconeMais />}
            </button>
            <span>
              <b>{t('Foto do celular')}</b>
              <small>{b.celular ? t('Foto em pé') : t('Opcional. Sem ela, aparece a do computador.')}</small>
              {b.celular && <button type="button" className="dx-link-pequeno" onClick={() => tirarCelular(i)}>{t('Tirar')}</button>}
            </span>
          </div>
          <label className="dx-banner-link">
            <span>{t('Ao tocar, abre')}</span>
            <select value={b.link || ''} onChange={(e) => mudarLink(i, e.target.value)}>
              <option value="">{t('Nada (só a foto)')}</option>
              <option value="todos">{t('Todos os produtos')}</option>
              {destinosBanner.some((d) => d.grupo === 'c') && <optgroup label={t('Categorias')}>{destinosBanner.filter((d) => d.grupo === 'c').map((d) => <option key={d.v} value={d.v}>{d.nome}</option>)}</optgroup>}
              {destinosBanner.some((d) => d.grupo === 'p') && <optgroup label={t('Produtos')}>{destinosBanner.filter((d) => d.grupo === 'p').map((d) => <option key={d.v} value={d.v}>{d.nome}</option>)}</optgroup>}
              {b.link && !['todos', ...destinosBanner.map((d) => d.v)].includes(b.link) && <option value={b.link}>{t('(foi apagado)')}</option>}
            </select>
          </label>
          <div className="dx-banner-mini-acoes">
            {noLugar(outro) < MAX_BANNERS && (
              <button type="button" className="dx-banner-mover" onClick={() => mudarLugar(i, outro)}>
                {outro === 'meio' ? t('Mover para o meio') : t('Mover para o topo')}
              </button>
            )}
            {k > 0 && <button type="button" className="dx-banner-subir" onClick={() => subirBanner(i)} aria-label={t('Passar o banner {n} para antes', { n: k + 1 })} title={t('Passar para antes')}><IconeEsquerda /></button>}
            <button type="button" onClick={() => abrirEscolhaBanner(i)} aria-label={t('Trocar banner {n}', { n: k + 1 })} title={t('Trocar')}><IconeLapis /></button>
            <button type="button" className="bad" onClick={() => tirarBanner(i)} aria-label={t('Tirar banner {n}', { n: k + 1 })} title={t('Tirar')}><IconeLixo /></button>
          </div>
        </div>
      </div>
    )
  }

  // o que mudou e ainda não foi salvo
  const antes = inicial()
  const mudados = Object.keys(form).filter((k) => form[k] !== antes[k])
  const totalMudado = mudados.length + (logo !== undefined ? 1 : 0) + (banners !== undefined ? 1 : 0)
  const mudou = totalMudado > 0
  const bannersMudaram = (lugar) => banners !== undefined && JSON.stringify(listaBanners.filter((b) => (b.lugar === 'meio') === (lugar === 'meio')).map((b) => [b.caminho || b.previa, b.celular?.caminho || b.celular?.previa || '', b.link || '']))
    !== JSON.stringify(bannersCompletos(l).filter((b) => (b.lugar === 'meio') === (lugar === 'meio')).map((b) => [b.foto, b.celular || '', b.link || '']))
  const secaoMudou = (id) => (CAMPOS[id] || []).some((k) => mudados.includes(k)) ||
    (id === 'cabecalho' && logo !== undefined) || (id === 'banners-topo' && bannersMudaram('topo')) || (id === 'banners-meio' && bannersMudaram('meio'))
  const secaoComErro = (id) => (id === 'cabecalho' && erros.nome && !form.nome.trim()) || (id === 'link' && !enderecoOk)

  // fechar ou recarregar a página com alteração por salvar: o navegador pergunta antes
  useEffect(() => {
    if (!mudou) return
    const avisar = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [mudou])

  function escolherLogo(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !f.type.startsWith('image/')) return
    const u = URL.createObjectURL(f)
    previasBanner.current.push(u)
    setLogo(f)
    setPrevia(u)
  }
  const tirarLogo = () => { setLogo(null); setPrevia('') }

  function escolherBanner(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !f.type.startsWith('image/')) return
    const previa = URL.createObjectURL(f)
    previasBanner.current.push(previa)
    const i = trocandoBanner.current
    // trocar a foto do computador mantém a do celular e o destino
    setBanners(i == null ? [...listaBanners, { arquivo: f, previa, celular: null, link: '', lugar: lugarNovo.current }].slice(0, MAX_BANNERS_TOTAL)
      : listaBanners.map((b, k) => (k === i ? { ...b, caminho: undefined, arquivo: f, previa } : b)))
  }
  function escolherCelular(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !f.type.startsWith('image/')) return
    const previa = URL.createObjectURL(f)
    previasBanner.current.push(previa)
    const i = trocandoCelular.current
    setBanners(listaBanners.map((b, k) => (k === i ? { ...b, celular: { arquivo: f, previa } } : b)))
  }
  function abrirEscolhaCelular(i) {
    trocandoCelular.current = i
    refCelular.current?.click()
  }
  const tirarCelular = (i) => setBanners(listaBanners.map((b, k) => (k === i ? { ...b, celular: null } : b)))
  const mudarLink = (i, v) => setBanners(listaBanners.map((b, k) => (k === i ? { ...b, link: v } : b)))
  const mudarLugar = (i, v) => setBanners(listaBanners.map((b, k) => (k === i ? { ...b, lugar: v } : b)))
  function abrirEscolhaBanner(i, lugar = 'topo') {
    trocandoBanner.current = i
    lugarNovo.current = lugar
    refBanner.current?.click()
  }
  const tirarBanner = (i) => setBanners(listaBanners.filter((_, k) => k !== i))
  // passa o banner uma posição para a frente (o 1º é o que aparece primeiro)
  const subirBanner = (i) => setBanners(listaBanners.map((b, k) => (k === i - 1 ? listaBanners[i] : k === i ? listaBanners[i - 1] : b)))

  // leva até o campo com problema (abre a seção ou a configuração dele)
  function mostrarCampo(id, ref) {
    setVendoLoja(false); setTelaCheia(false)
    if (id === 'link') { setLado('tema'); setConfigAberta('link') } else { setLado('secoes'); setSecao(id) }
    setTimeout(() => { ref.current?.focus(); ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 80)
  }

  async function salvar(e) {
    e.preventDefault()
    const problemas = { nome: !form.nome.trim(), slug: !enderecoOk }
    setErros(problemas)
    if (problemas.nome) return mostrarCampo('cabecalho', refNome)
    if (problemas.slug) return mostrarCampo('link', refEndereco)
    setSalvando(true)
    const ok = await executar(salvarLoja(dados, form, logo, banners?.map((b) => ({ foto: b.arquivo || b.caminho, celular: b.celular ? b.celular.arquivo || b.celular.caminho : '', link: b.link || '', lugar: b.lugar || 'topo' }))), t('Loja salva.'))
    setSalvando(false)
    if (ok) { setLogo(undefined); setBanners(undefined); setErros({}); aoSalvar?.() }
  }
  function desfazer() {
    setForm(inicial()); setLogo(undefined); setPrevia(''); setBanners(undefined); setErros({})
  }

  // ---------- desfazer e refazer (como no editor da Shopify): guarda cada mudança (ao digitar, depois de uma pausa)
  const historia = useRef({ lista: [], pos: -1, aplicando: false })
  const [, setPassos] = useState(0)
  useEffect(() => {
    const h = historia.current
    if (h.aplicando) { h.aplicando = false; return }
    const id = setTimeout(() => {
      h.lista = [...h.lista.slice(0, h.pos + 1), { form, logo, previa, banners }].slice(-80)
      h.pos = h.lista.length - 1
      setPassos((n) => n + 1)
    }, h.lista.length ? 400 : 0)
    return () => clearTimeout(id)
  }, [form, logo, previa, banners])
  const atualNaHistoria = () => { const a = historia.current.lista[historia.current.pos]; return !!a && a.form === form && a.logo === logo && a.banners === banners }
  function irNaHistoria(passo) {
    const h = historia.current
    // mudança ainda sem pausa: entra na história antes de voltar
    if (!atualNaHistoria()) { h.lista = [...h.lista.slice(0, h.pos + 1), { form, logo, previa, banners }]; h.pos = h.lista.length - 1 }
    const alvo = h.lista[h.pos + passo]
    if (!alvo) return
    h.pos += passo
    h.aplicando = true
    setForm(alvo.form); setLogo(alvo.logo); setPrevia(alvo.previa); setBanners(alvo.banners)
    setPassos((n) => n + 1)
  }
  const podeDesfazer = historia.current.pos > 0 || (historia.current.pos >= 0 && !atualNaHistoria())
  const podeRefazer = historia.current.pos < historia.current.lista.length - 1 && atualNaHistoria()

  // atalhos: Ctrl+Z desfaz, Ctrl+Shift+Z (ou Ctrl+Y) refaz, Ctrl+S salva. Dentro de um campo de texto, o Ctrl+Z é do próprio campo
  const refSalvar = useRef(null)
  const refHistoria = useRef(irNaHistoria)
  useEffect(() => { refHistoria.current = irNaHistoria })
  useEffect(() => {
    const tecla = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k === 's') { e.preventDefault(); refSalvar.current?.click(); return }
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (k === 'z') { e.preventDefault(); refHistoria.current(e.shiftKey ? 1 : -1) } else if (k === 'y') { e.preventDefault(); refHistoria.current(1) }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  // ---------- prévia ao vivo: a loja de verdade num quadro; o rascunho vai por mensagem a cada mudança
  const primeiroProduto = dados.produtos.find((p) => p.fotos?.length) || dados.produtos[0]
  const PAGINAS = [
    { id: 'inicio', nome: t('Página inicial'), busca: '' },
    primeiroProduto && { id: 'produto', nome: t('Página do produto'), busca: '&p=' + primeiroProduto.id },
    { id: 'politicas', nome: t('Termos e políticas'), busca: '&c=politica-' + POLITICAS[0].id },
    temInformacoes({ ...l, ...form }) && { id: 'lojas', nome: t('Informações da loja'), busca: '&c=lojas' },
  ].filter(Boolean)
  const paginaAtual = PAGINAS.find((p) => p.id === pagina) || PAGINAS[0]
  const enderecoPrevia = `/${l.slug}?previa=1${paginaAtual.busca}`
  const nomes = Object.fromEntries(SECOES.flatMap((g) => g.itens).map((x) => [x.id, t(x.nome)]))
  const rascunho = {
    nome: form.nome.trim() || l.nome, descricao: form.descricao.trim(), cor: corValida(form.cor) ? form.cor : l.cor,
    whatsapp: lerWhatsapp(form.whatsapp), instagram: lerInstagram(form.instagram), idioma: form.idioma,
    logo: logo === null ? '' : logo ? previa : l.logo || '',
    banners: listaBanners.map((b) => b.previa || b.caminho),
    banners_celular: listaBanners.map((b) => (b.celular ? b.celular.previa || b.celular.caminho : '')),
    banners_links: listaBanners.map((b) => b.link || ''),
    banners_lugar: listaBanners.map((b) => b.lugar || 'topo'),
    ...aparencia(form), ...informacoes(form), ...condicoesPreco(form),
    politicas: Object.fromEntries(POLITICAS.map((p) => [p.id, form['pol_' + p.id] || ''])),
  }
  const textoRascunho = JSON.stringify(rascunho)
  const mandar = (msg) => refQuadro.current?.contentWindow?.postMessage(msg, window.location.origin)
  useEffect(() => {
    const aoReceber = (e) => {
      if (e.origin !== window.location.origin || e.source !== refQuadro.current?.contentWindow || !e.data) return
      if (e.data.tipo === 'daxel-previa-pronta') setProntas((n) => n + 1)
      if (e.data.tipo === 'daxel-previa-escolheu' && nomeDaSecao(e.data.id)) {
        rolarPrevia.current = false
        setLado('secoes'); setSecao(e.data.id)
      }
    }
    window.addEventListener('message', aoReceber)
    return () => window.removeEventListener('message', aoReceber)
  }, [])
  useEffect(() => { mandar({ tipo: 'daxel-previa', loja: JSON.parse(textoRascunho), nomes }) }, [textoRascunho, prontas]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // nas configurações do tema, nenhuma seção fica marcada na prévia
    mandar({ tipo: 'daxel-previa-secao', id: lado === 'secoes' ? secao : null, rolar: rolarPrevia.current && lado === 'secoes' })
    rolarPrevia.current = true
  }, [secao, lado, prontas]) // eslint-disable-line react-hooks/exhaustive-deps
  const realcar = (id) => mandar({ tipo: 'daxel-previa-realce', id })

  function abrirSecao(id) {
    setSecao((s) => (s === id ? null : id))
    // a página da seção aparece na prévia (banners e produtos ficam na página inicial; as políticas, na delas)
    if (['banners-topo', 'produtos', 'banners-meio'].includes(id)) setPagina('inicio')
    if (id === 'politicas') setPagina('politicas')
  }
  function sair() {
    if (mudou && !window.confirm(t('Sair sem salvar? As alterações feitas aqui serão perdidas.'))) return
    irPara?.('inicio')
  }

  const auto = corAutomatica(form.cor)
  const corPropria = corValida(form.cor) && !auto && !CORES_SUGERIDAS.includes(form.cor.toLowerCase())

  // ---------- os ajustes de cada seção e de cada configuração do tema
  const ajustes = {
    aviso: (
      <Bloco>
        <label>{t('Texto do anúncio')}
          <input maxLength={LIMITES_INFO.aviso} placeholder={t('Ex: iPhone 13 com 10% de desconto no Pix até sexta!')} {...campo('aviso')} />
          <small className="pf-dica">{t('Uma faixa na cor da loja, acima dos produtos. Bom para prazos, feriados e promoções. Deixe vazio para não mostrar.')}</small>
        </label>
      </Bloco>
    ),
    cabecalho: <>
      <Bloco titulo={t('Logo')}>
        <div className="dx-logo-campo">
          <button type="button" className={'dx-logo-caixa' + (logoNaTela ? ' tem' : '')} onClick={() => refArquivo.current?.click()} aria-label={logoNaTela ? t('Trocar logo') : t('Escolher logo')}>
            {logoNaTela ? <img src={logoNaTela} alt="" /> : <span><IconeFoto /> {t('Escolher logo')}</span>}
          </button>
          {logoNaTela && (
            <div className="dx-logo-acoes">
              <button type="button" className="link pequeno" onClick={() => refArquivo.current?.click()}>{t('Trocar logo')}</button>
              <button type="button" className="link pequeno bad" onClick={tirarLogo}>{t('Tirar logo')}</button>
            </div>
          )}
        </div>
        <small className="pf-dica">{t('Aparece no cabeçalho do catálogo, no lugar do nome. Fica melhor com fundo transparente (PNG).')}</small>
      </Bloco>
      <Bloco>
        <label>{t('Nome da loja')}
          <input ref={refNome} maxLength={60} {...campo('nome')} aria-invalid={erros.nome && !form.nome.trim() ? true : undefined} />
          {erros.nome && !form.nome.trim()
            ? <small className="pf-dica bad">{t('Dê um nome à loja.')}</small>
            : <small className="pf-dica">{t('Sem logo, o nome aparece no cabeçalho do catálogo.')}</small>}
        </label>
      </Bloco>
    </>,
    'banners-topo': (
      <Bloco>
        <p className="dx-bloco-dica">{t('Fotos de capa no alto do catálogo. Com mais de um, eles passam sozinhos. Use fotos deitadas de 1557 × 407, como a iPlace.')}</p>
        <div className="dx-banners">
          {bannersTopo.map((b, k) => cartaoBanner(b, k, k, ordenarTopo, 'topo'))}
          {bannersTopo.length < MAX_BANNERS && (
            <button type="button" className="dx-banner-novo" onClick={() => abrirEscolhaBanner(null, 'topo')}>
              <IconeMais /><span>{bannersTopo.length ? t('Adicionar outro banner') : t('Adicionar banner')}</span>
              <small>{t('Até {n}', { n: MAX_BANNERS })}</small>
            </button>
          )}
        </div>
      </Bloco>
    ),
    'banners-meio': (
      <Bloco>
        <p className="dx-bloco-dica">{t('Aparecem entre as fileiras de produtos da página inicial, como na Apple. Use fotos deitadas, por exemplo 1557 × 600.')}</p>
        <div className="dx-banners">
          {bannersMeio.map((b, k) => cartaoBanner(b, bannersTopo.length + k, k, ordenarMeio, 'meio'))}
          {bannersMeio.length < MAX_BANNERS && (
            <button type="button" className="dx-banner-novo" onClick={() => abrirEscolhaBanner(null, 'meio')}>
              <IconeMais /><span>{bannersMeio.length ? t('Adicionar outro banner') : t('Adicionar banner')}</span>
              <small>{t('Até {n}', { n: MAX_BANNERS })}</small>
            </button>
          )}
        </div>
      </Bloco>
    ),
    produtos: (
      <Bloco>
        <Escolha titulo={t('Formato das fotos')} valor={form.formato_foto} mudar={(v) => setForm({ ...form, formato_foto: v })} opcoes={[
          { id: 'quadrada', nome: t('Quadrada'), icone: <span className="dx-op-forma quadrada" /> },
          { id: 'retrato', nome: t('Em pé'), dica: t('Roupas, bolsas'), icone: <span className="dx-op-forma retrato" /> },
          { id: 'paisagem', nome: t('Deitada'), dica: t('Pratos, ambientes'), icone: <span className="dx-op-forma paisagem" /> },
        ]} />
        <Escolha titulo={t('Como mostrar os produtos')} valor={form.vitrine} mudar={(v) => setForm({ ...form, vitrine: v })} opcoes={[
          { id: 'grade', nome: t('Grade'), dica: t('Fotos grandes'), icone: <span className="dx-op-vitrine grade"><i /><i /><i /><i /></span> },
          { id: 'lista', nome: t('Lista'), dica: t('Com descrição, bom para cardápio'), icone: <span className="dx-op-vitrine lista"><i /><i /><i /></span> },
        ]} />
        <small className="pf-dica">{t('Os produtos, as fotos e os preços você muda em Catálogo.')}</small>
      </Bloco>
    ),
    rodape: <>
      <Bloco>
        <label>{t('Descrição curta')}
          <textarea rows={4} maxLength={300} placeholder={t('Ex: Moda feminina e masculina com peças novas toda semana. Entregamos em toda a cidade.')} {...campo('descricao')} />
          <small className="pf-dica">{t('Aparece no rodapé do catálogo.')}</small>
        </label>
      </Bloco>
      <Bloco titulo={t('Contato')}>
        <label>{t('WhatsApp da loja')}
          <input type="tel" inputMode="tel" placeholder="(11) 98888-7777" {...campo('whatsapp')} />
          <small className="pf-dica">{t('Os pedidos dos clientes chegam neste número.')}</small>
        </label>
        <label>{t('Instagram')}
          <input placeholder="@sualoja" autoCapitalize="none" {...campo('instagram')} />
        </label>
      </Bloco>
      <Bloco titulo={t('Atendimento')}>
        <small className="pf-dica dx-info-dica">{t('Aparecem em "Informações da loja", no topo do catálogo. Respondem as perguntas que todo cliente faz.')}</small>
        <label>{t('Horário de atendimento')}
          <textarea rows={2} maxLength={LIMITES_INFO.horario} placeholder={t('Ex: Seg a Sex: 9h às 18h. Sábado: 9h às 13h')} {...campo('horario')} />
        </label>
        <label>{t('Endereço')}
          <input maxLength={LIMITES_INFO.endereco_loja} placeholder={t('Ex: Rua das Flores, 123 - Centro, Fortaleza - CE')} {...campo('endereco_loja')} />
          <small className="pf-dica">{t('Coloque a cidade e o estado para o mapa achar a loja. Se você só vende online, deixe vazio.')}</small>
        </label>
      </Bloco>
    </>,
    politicas: (
      <Bloco>
        <small className="pf-dica dx-info-dica">{t('Aparecem no rodapé do catálogo. Os textos prontos já usam o nome, o WhatsApp, o endereço e o jeito de vender da sua loja. Leia e ajuste ao seu jeito; em caso de dúvida, peça ajuda a um contador ou advogado.')}</small>
        <EditarPoliticas form={form} setForm={setForm} loja={{ ...l, ...form, whatsapp: lerWhatsapp(form.whatsapp) }}
          seminovos={condicoesDaLoja(dados.produtos).some((c) => !/^novo$/i.test(c))} />
      </Bloco>
    ),
    cores: <>
      <Bloco titulo={t('Cor da loja')}>
        <div className="dx-cores">
          {/* automática: metade branca e metade preta */}
          <button type="button" className={'dx-cor dx-cor-auto' + (auto ? ' escolhida' : '')} onClick={() => setForm({ ...form, cor: COR_AUTOMATICA })}
            aria-label={t('Automática')} title={t('Automática')} aria-pressed={auto} />
          {CORES_SUGERIDAS.map((c) => (
            <button key={c} type="button" className={'dx-cor' + (form.cor.toLowerCase() === c ? ' escolhida' : '')} style={{ background: c }}
              onClick={() => setForm({ ...form, cor: c })} aria-label={c} aria-pressed={form.cor.toLowerCase() === c} />
          ))}
          {/* outra cor: o círculo de arco-íris abre o seletor do aparelho; escolhida, ele mostra a cor */}
          <label className={'dx-cor dx-cor-livre' + (corPropria ? ' escolhida' : '')} style={corPropria ? { background: form.cor } : undefined} title={t('Outra cor')}>
            <input type="color" value={corValida(form.cor) ? form.cor : '#1e63ff'} onChange={(e) => setForm({ ...form, cor: e.target.value })} aria-label={t('Outra cor')} />
            {!corPropria && <span>+</span>}
          </label>
        </div>
        <small className="pf-dica">{auto ? t('Automática: branca no tema escuro e preta no tema claro.')
          : corPropria ? t('Cor escolhida: {cor}', { cor: form.cor.toUpperCase() })
            : t('Usada nos botões, no aviso e nos detalhes do catálogo.')}</small>
      </Bloco>
      <Bloco>
        <Escolha titulo={t('Tema do catálogo')} valor={form.tema} mudar={(v) => setForm({ ...form, tema: v })} opcoes={[
          { id: 'auto', nome: t('Automático'), dica: t('Segue o celular do cliente'), icone: <span className="dx-op-tema auto" /> },
          { id: 'escuro', nome: t('Escuro'), icone: <span className="dx-op-tema escuro" /> },
          { id: 'claro', nome: t('Claro'), icone: <span className="dx-op-tema claro" /> },
        ]} />
      </Bloco>
    </>,
    preco: (
      <Bloco>
        <div className="dx-dois">
          <label>{t('Desconto no Pix')}
            <select value={form.pix_desconto} onChange={(e) => setForm({ ...form, pix_desconto: Number(e.target.value) })}>
              {(PIX_DESCONTOS.includes(form.pix_desconto) ? PIX_DESCONTOS : [...PIX_DESCONTOS, form.pix_desconto].sort((a, b) => a - b))
                .map((n) => <option key={n} value={n}>{n ? n + '%' : t('Sem desconto')}</option>)}
            </select>
          </label>
          <label>{t('Parcelas no cartão')}
            <select value={form.parcelas} onChange={(e) => setForm({ ...form, parcelas: Number(e.target.value) })}>
              {(PARCELAS.includes(form.parcelas) ? PARCELAS : [...PARCELAS, form.parcelas].sort((a, b) => a - b))
                .map((n) => <option key={n} value={n}>{n > 1 ? t('Até {n}x', { n }) : t('Não mostrar')}</option>)}
            </select>
          </label>
        </div>
        {/* exemplo com um preço de R$ 100,00, para o lojista ver o efeito */}
        <small className="pf-dica">{form.pix_desconto || form.parcelas > 1
          ? t('Exemplo: um produto de {preco} aparece como {pix}', {
            preco: moeda(10000),
            pix: [form.pix_desconto ? t('{valor} no Pix', { valor: moeda(precoNoPix(10000, form.pix_desconto)) }) : moeda(10000),
              form.parcelas > 1 && t('ou {n}x de {valor}', { n: form.parcelas, valor: moeda(valorDaParcela(10000, form.parcelas)) })].filter(Boolean).join(' '),
          })
          : t('Mostre ao lado do preço o valor com desconto no Pix e em quantas vezes dá para parcelar.')}</small>
        <label>{t('Formas de pagamento')}
          <input maxLength={LIMITES_INFO.pagamento} placeholder={t('Ex: Pix, cartão e dinheiro')} {...campo('pagamento')} />
        </label>
      </Bloco>
    ),
    entrega: (
      <Bloco>
        <label className="chave dx-ajuste">
          <input type="checkbox" checked={form.entrega} onChange={(e) => setForm({ ...form, entrega: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Faço entrega')}<small>{t('O cliente pode pedir para receber em casa.')}</small></span>
        </label>
        {form.entrega && (
          <label>{t('Sobre a entrega')}
            <input maxLength={LIMITES_INFO.entrega_info} placeholder={t('Ex: Grátis no centro. Outros bairros: R$ 10,00')} {...campo('entrega_info')} />
          </label>
        )}
        <label className="chave dx-ajuste">
          <input type="checkbox" checked={form.retirada} onChange={(e) => setForm({ ...form, retirada: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('O cliente pode retirar')}<small>{t('Na sacolinha, o cliente escolhe entre entrega e retirada.')}</small></span>
        </label>
      </Bloco>
    ),
    buyback: (
      <Bloco>
        <label className="chave dx-ajuste">
          <input type="checkbox" checked={form.aceita_troca} onChange={(e) => setForm({ ...form, aceita_troca: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Aceito Buyback (aparelho na troca)')}<small>{t('Nos aparelhos (iPhone, iPad, Mac, relógio, celular), o cliente escolhe "Com Buyback" e diz qual aparelho tem. Isso vai junto no pedido do WhatsApp.')}</small></span>
        </label>
      </Bloco>
    ),
    idioma: (
      <Bloco>
        <label className="dx-sem-rotulo">
          <select aria-label={t('Idioma do catálogo')} {...campo('idioma')}>
            {IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
          </select>
          <small className="pf-dica">{t('Os textos do catálogo (botões, sacolinha, avisos) aparecem neste idioma.')}</small>
        </label>
      </Bloco>
    ),
    link: (
      <Bloco>
        <label>{t('Endereço do catálogo')}
          <span className="dx-endereco">
            <span>{linkDoCatalogo('').replace(/^https?:\/\//, '')}</span>
            <input ref={refEndereco} maxLength={40} value={form.slug} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!enderecoOk || undefined}
              onChange={(e) => setForm({ ...form, slug: limparEndereco(e.target.value) })} />
          </span>
          {!enderecoOk
            ? <small className="pf-dica bad">{t('Use de 3 a 40 letras minúsculas, números e hífen (sem hífen no começo ou no fim).')}</small>
            : form.slug !== l.slug
              ? <small className="pf-dica warn">{t('Atenção: o link antigo para de funcionar. Mande o novo para seus clientes.')}</small>
              : <small className="pf-dica">{t('É o link que você manda para os clientes.')}</small>}
        </label>
        <div className="dx-pf-botoes">
          <button type="button" className="sec" onClick={() => copiarLink(l.slug)}><IconeCopiar /> {t('Copiar link')}</button>
          <button type="button" className="sec" onClick={() => abrirCatalogo(l.slug)}><IconeAbrir /> {t('Abrir catálogo')}</button>
        </div>
      </Bloco>
    ),
  }

  const marca = (id) => (secaoComErro(id) ? <i className="dx-ed-marca erro" title={t('Precisa de ajuste')} /> : secaoMudou(id) ? <i className="dx-ed-marca" title={t('Alterado')} /> : null)
  const comAjustes = !!secao && lado === 'secoes'

  return (
    <section className="tela-registro dx-ed-raiz">
    <form className={'dx-editor' + (telaCheia ? ' cheia' : '') + (comAjustes ? ' com-ajustes' : '') + (vendoLoja ? ' vendo-loja' : '')} onSubmit={salvar} noValidate>
      <input ref={refArquivo} type="file" accept="image/*" hidden onChange={escolherLogo} />
      <input ref={refBanner} type="file" accept="image/*" hidden onChange={escolherBanner} />
      <input ref={refCelular} type="file" accept="image/*" hidden onChange={escolherCelular} />

      {/* barra do alto */}
      <header className="dx-ed-topo">
        <div className="dx-ed-topo-esq">
          <button type="button" className="dx-ed-icone" onClick={sair} aria-label={t('Sair do editor')} title={t('Sair do editor')}><IconeSair /></button>
          <div className="dx-ed-loja">
            <b>{form.nome.trim() || t('Sua loja')}</b>
            <span className="dx-ed-selo"><i aria-hidden="true" />{t('No ar')}</span>
          </div>
        </div>
        <label className="dx-ed-pagina">
          <IconeCasa />
          <select value={paginaAtual.id} onChange={(e) => setPagina(e.target.value)} aria-label={t('Página da prévia')}>
            {PAGINAS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
          <IconeSetaBaixo />
        </label>
        <div className="dx-ed-topo-dir">
          <div className="dx-ed-grupo dx-ed-so-pc" role="group" aria-label={t('Ver como')}>
            <button type="button" className={'dx-ed-icone' + (aparelho === 'computador' ? ' on' : '')} aria-pressed={aparelho === 'computador'} onClick={() => setAparelho('computador')} title={t('Computador')} aria-label={t('Computador')}><IconeComputador /></button>
            <button type="button" className={'dx-ed-icone' + (aparelho === 'celular' ? ' on' : '')} aria-pressed={aparelho === 'celular'} onClick={() => setAparelho('celular')} title={t('Celular')} aria-label={t('Celular')}><IconeTelefone /></button>
            <button type="button" className={'dx-ed-icone' + (telaCheia ? ' on' : '')} aria-pressed={telaCheia} onClick={() => setTelaCheia((v) => !v)} title={t('Tela cheia')} aria-label={t('Tela cheia')}><IconeTelaCheia /></button>
          </div>
          <div className="dx-ed-grupo">
            <button type="button" className="dx-ed-icone" onClick={() => irNaHistoria(-1)} disabled={!podeDesfazer} title={t('Desfazer')} aria-label={t('Desfazer')}><IconeDesfazer /></button>
            <button type="button" className="dx-ed-icone" onClick={() => irNaHistoria(1)} disabled={!podeRefazer} title={t('Refazer')} aria-label={t('Refazer')}><IconeDesfazer refazer /></button>
          </div>
          <button type="button" className="dx-ed-icone dx-ed-so-pc" onClick={() => abrirCatalogo(l.slug)} title={t('Abrir catálogo')} aria-label={t('Abrir catálogo')}><IconeAbrir /></button>
          <button ref={refSalvar} type="submit" className="dx-ed-salvar" disabled={salvando || !mudou}>{salvando ? t('Salvando...') : t('Salvar')}</button>
        </div>
      </header>

      <div className="dx-ed-corpo">
        {/* trilho de ícones: seções ou configurações do tema */}
        <nav className="dx-ed-trilho" aria-label={t('Editor')}>
          <button type="button" className={'dx-ed-icone' + (lado === 'secoes' ? ' on' : '')} aria-pressed={lado === 'secoes'} onClick={() => { setLado('secoes'); setVendoLoja(false) }} title={t('Seções')} aria-label={t('Seções')}><IconeSecoes /></button>
          <button type="button" className={'dx-ed-icone' + (lado === 'tema' ? ' on' : '')} aria-pressed={lado === 'tema'} onClick={() => { setLado('tema'); setVendoLoja(false) }} title={t('Configurações do tema')} aria-label={t('Configurações do tema')}><IconePincel /></button>
        </nav>

        {/* coluna da esquerda */}
        <aside className="dx-ed-lado" onPointerLeave={() => realcar(null)}>
          {lado === 'secoes' ? <>
            <h2 className="dx-ed-titulo">{paginaAtual.nome}</h2>
            {SECOES.map((g) => (
              <div key={g.grupo} className="dx-ed-grupo-secoes">
                <h3>{t(g.grupo)}</h3>
                <ul>
                  {g.itens.map((x) => (
                    <li key={x.id}>
                      <button type="button" className={'dx-ed-secao' + (secao === x.id ? ' on' : '')} aria-pressed={secao === x.id}
                        onClick={() => abrirSecao(x.id)} onPointerEnter={() => realcar(x.id)} onFocus={() => realcar(x.id)}>
                        <IconeSecao tipo={x.icone} />
                        <span>{t(x.nome)}</span>
                        {marca(x.id)}
                        <IconeDireita />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </> : <>
            <h2 className="dx-ed-titulo">{t('Configurações do tema')}</h2>
            <div className="dx-ed-sanfonas">
              {CONFIG_TEMA.map((c) => (
                <div key={c.id} className={'dx-ed-sanfona' + (configAberta === c.id ? ' aberta' : '')}>
                  <button type="button" aria-expanded={configAberta === c.id} onClick={() => setConfigAberta((a) => (a === c.id ? null : c.id))}>
                    <span>{t(c.nome)}</span>{marca(c.id)}<IconeSetaBaixo />
                  </button>
                  {configAberta === c.id && <div className="dx-ed-sanfona-corpo">{ajustes[c.id]}</div>}
                </div>
              ))}
            </div>
          </>}
          <button type="button" className="dx-ed-ver-loja" onClick={() => setVendoLoja(true)}><IconeTelefone /> {t('Ver a loja')}</button>
        </aside>

        {/* no meio: a loja de verdade */}
        <div className={'dx-ed-tela ' + aparelho}>
          <div className="dx-ed-quadro">
            <iframe key={enderecoPrevia} ref={refQuadro} src={enderecoPrevia} title={t('Prévia da loja')} />
          </div>
          {vendoLoja && <button type="button" className="dx-ed-voltar-editar" onClick={() => setVendoLoja(false)}><IconeEsquerda /> {t('Voltar a editar')}</button>}
        </div>

        {/* à direita: os ajustes da seção escolhida */}
        {comAjustes && (
          <aside className="dx-ed-ajustes" aria-label={t(nomeDaSecao(secao))}>
            <div className="dx-ed-ajustes-topo">
              <button type="button" className="dx-ed-icone dx-ed-so-celular" onClick={() => setSecao(null)} aria-label={t('Voltar')}><IconeEsquerda /></button>
              <h2>{t(nomeDaSecao(secao))}</h2>
              <button type="button" className="dx-ed-icone dx-ed-so-pc" onClick={() => setSecao(null)} aria-label={t('Fechar')} title={t('Fechar')}><IconeFechar /></button>
            </div>
            <div className="dx-ed-ajustes-corpo" key={secao}>{ajustes[secao]}</div>
          </aside>
        )}
      </div>
    </form>
    </section>
  )
}

// ícones do editor (traço fino, como os do painel)
const Tracos = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const IconeSair = () => <Tracos><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" /><path d="M15 8l4 4-4 4M19 12H9" /></Tracos>
const IconeCasa = () => <Tracos size={16}><path d="M4 11l8-7 8 7" /><path d="M6 9.5V20h12V9.5" /></Tracos>
const IconeSetaBaixo = () => <Tracos size={16}><path d="M6 9l6 6 6-6" /></Tracos>
const IconeComputador = () => <Tracos><rect x="3" y="4.5" width="18" height="12" rx="1.5" /><path d="M8.5 20h7M12 16.5V20" /></Tracos>
const IconeTelefone = () => <Tracos><rect x="7" y="2.5" width="10" height="19" rx="2.2" /><path d="M11 18.5h2" /></Tracos>
const IconeTelaCheia = () => <Tracos><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Tracos>
const IconeDesfazer = ({ refazer }) => (
  <Tracos><g transform={refazer ? 'translate(24 0) scale(-1 1)' : undefined}><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></g></Tracos>
)
const IconeSecoes = () => <Tracos><rect x="4" y="3.5" width="16" height="5" rx="1.2" /><rect x="4" y="10.5" width="16" height="10" rx="1.2" /></Tracos>
const IconePincel = () => <Tracos><path d="M14.5 4.5l5 5L11 18l-5-5z" /><path d="M6 13c-2 0-3 1.5-3 3.5V20h3.5c2 0 3.5-1 3.5-3" /></Tracos>
function IconeSecao({ tipo }) {
  if (tipo === 'anuncio') return <Tracos size={16}><path d="M4 10v4h3l6 4V6l-6 4z" /><path d="M17 9.5a3.5 3.5 0 0 1 0 5" /></Tracos>
  if (tipo === 'cabecalho') return <Tracos size={16}><rect x="3.5" y="4" width="17" height="16" rx="1.5" /><path d="M3.5 9h17" /></Tracos>
  if (tipo === 'imagem') return <Tracos size={16}><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 16l-5-5-8 8" /></Tracos>
  if (tipo === 'grade') return <Tracos size={16}><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></Tracos>
  if (tipo === 'rodape') return <Tracos size={16}><rect x="3.5" y="4" width="17" height="16" rx="1.5" /><path d="M3.5 15h17" /></Tracos>
  return <Tracos size={16}><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z" /><path d="M9.5 12h5M9.5 15.5h5" /></Tracos>
}

// um grupo de ajustes, com título pequeno
function Bloco({ titulo, children }) {
  return (
    <div className="dx-bloco">
      {titulo && <h3 className="dx-bloco-titulo">{titulo}</h3>}
      {children}
    </div>
  )
}

// Opções lado a lado (tema, formato das fotos, vitrine): cada uma com um desenhinho, o nome e uma dica curta
function Escolha({ titulo, valor, mudar, opcoes }) {
  return (
    <div className="dx-pf-campo" role="radiogroup" aria-label={titulo}>
      <span className="dx-bloco-titulo">{titulo}</span>
      <div className="dx-opcoes">
        {opcoes.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} className={'dx-opcao' + (valor === o.id ? ' escolhida' : '')} onClick={() => mudar(o.id)}>
            {o.icone}
            <b>{o.nome}</b>
            {o.dica && <small>{o.dica}</small>}
          </button>
        ))}
      </div>
    </div>
  )
}
