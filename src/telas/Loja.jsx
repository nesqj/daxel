import { useEffect, useRef, useState } from 'react'
import { IDIOMAS, t } from '../i18n.js'
import { COR_AUTOMATICA, CORES_SUGERIDAS, LIMITES_INFO, corAutomatica, MAX_BANNERS, MAX_BANNERS_TOTAL, bannersCompletos, aparencia, informacoes, condicoesPreco, condicoesDaLoja, lerWhatsapp, PIX_DESCONTOS, PARCELAS, precoNoPix, valorDaParcela, moeda, corValida, enderecoValido, limparEndereco, mostrarWhatsapp } from '../dominio/catalogo.js'
import { salvarLoja } from '../casos-de-uso/catalogo.js'
import { POLITICAS, politicasDe } from '../dominio/politicas.js'
import EditarPoliticas from './EditarPoliticas.jsx'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { linkDoCatalogo } from '../marca.js'
import { abrirCatalogo, copiarLink } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir, IconeCopiar, IconeEsquerda, IconeFechar, IconeFoto, IconeLapis, IconeLixo, IconeMais, IconeOlho } from '../componentes/icones.jsx'
import PreviaCatalogo from '../componentes/PreviaCatalogo.jsx'
import FolhaBase from '../componentes/FolhaBase.jsx'
import { useOrdenarArrastando } from '../componentes/useOrdenarArrastando.js'

// As partes de Minha loja, do jeito que o lojista pensa: quem é a loja, como ela aparece, como vende e onde fica.
const ABAS = [
  { id: 'identidade', nome: 'Identidade' },
  { id: 'visual', nome: 'Visual' },
  { id: 'vendas', nome: 'Vendas' },
  { id: 'link', nome: 'Link' },
]
// campos de cada aba (para marcar a aba que tem alteração por salvar)
const CAMPOS_DA_ABA = {
  identidade: ['nome', 'descricao'],
  visual: ['cor', 'tema', 'formato_foto', 'vitrine', 'aviso'],
  vendas: ['whatsapp', 'instagram', 'entrega', 'entrega_info', 'retirada', 'pagamento', 'horario', 'endereco_loja', 'pix_desconto', 'parcelas', 'aceita_troca', ...POLITICAS.map((p) => 'pol_' + p.id)],
  link: ['slug', 'idioma'],
}

// Minha loja: em cima a logo, o nome e o link; abaixo, as abas. No computador a prévia do catálogo fica sempre ao lado
// (e realça a parte que o campo muda); no celular ela abre por cima, no botão "Ver prévia".
// A barra de salvar só aparece quando há alteração.
export default function Loja({ dados, executar, aoSalvar }) {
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
  const [aba, setAba] = useState('identidade')
  const [verPrevia, setVerPrevia] = useState(false) // celular: prévia aberta por cima
  const [erros, setErros] = useState({}) // { nome, slug }: aparecem depois de tentar salvar
  const [destaque, setDestaque] = useState(null) // parte da prévia realçada (a que o campo em uso muda)
  const focoArea = useRef(null)
  const refArquivo = useRef(null)
  const refNome = useRef(null)
  const refEndereco = useRef(null)
  const refAbas = useRef(null)
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  useEffect(() => () => previa && URL.revokeObjectURL(previa), [previa])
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
  const abaMudou = (id) => CAMPOS_DA_ABA[id].some((k) => mudados.includes(k)) ||
    (id === 'identidade' && logo !== undefined) || (id === 'visual' && banners !== undefined)
  const abaComErro = (id) => (id === 'identidade' && erros.nome) || (id === 'link' && (erros.slug || !enderecoOk))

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
    setLogo(f)
    setPrevia(URL.createObjectURL(f))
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

  // leva até o campo com problema (abre a aba dele)
  function mostrarCampo(id, ref) {
    setAba(id)
    setTimeout(() => { ref.current?.focus(); ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60)
  }

  async function salvar(e) {
    e.preventDefault()
    const problemas = { nome: !form.nome.trim(), slug: !enderecoOk }
    setErros(problemas)
    if (problemas.nome) return mostrarCampo('identidade', refNome)
    if (problemas.slug) return mostrarCampo('link', refEndereco)
    setSalvando(true)
    const ok = await executar(salvarLoja(dados, form, logo, banners?.map((b) => ({ foto: b.arquivo || b.caminho, celular: b.celular ? b.celular.arquivo || b.celular.caminho : '', link: b.link || '', lugar: b.lugar || 'topo' }))), t('Loja salva.'))
    setSalvando(false)
    if (ok) { setLogo(undefined); setBanners(undefined); setErros({}); aoSalvar?.() }
  }
  function desfazer() {
    setForm(inicial()); setLogo(undefined); setPrevia(''); setBanners(undefined); setErros({})
  }

  // abas: setas do teclado passam de uma para outra (como nas abas do sistema)
  function teclaNasAbas(e) {
    const i = ABAS.findIndex((a) => a.id === aba)
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ABAS.length - 1 : null
    if (n == null) return
    e.preventDefault()
    const nova = ABAS[(n + ABAS.length) % ABAS.length].id
    setAba(nova)
    refAbas.current?.querySelector(`[data-aba="${nova}"]`)?.focus()
  }

  // realce na prévia: a parte que o campo em uso muda (foco do teclado ou o mouse por cima)
  const areaDe = (e) => e.target.closest?.('[data-previa]')?.dataset.previa || null
  const realce = {
    onFocusCapture: (e) => { focoArea.current = areaDe(e); setDestaque(focoArea.current) },
    onBlurCapture: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) { focoArea.current = null; setDestaque(null) } },
    onPointerOver: (e) => { if (e.pointerType === 'mouse') setDestaque(areaDe(e) || focoArea.current) },
    onPointerLeave: () => setDestaque(focoArea.current),
  }

  const auto = corAutomatica(form.cor)
  const corPropria = corValida(form.cor) && !auto && !CORES_SUGERIDAS.includes(form.cor.toLowerCase())
  const indice = ABAS.findIndex((a) => a.id === aba)

  const previaDoCatalogo = (
    <PreviaCatalogo nome={form.nome} descricao={form.descricao} cor={corValida(form.cor) ? form.cor : '#1e63ff'} logo={logoNaTela} banner={bannersTopo[0] ? verBanner(bannersTopo[0]) : ''} totalBanners={bannersTopo.length}
      tema={form.tema} formato={form.formato_foto} vitrine={form.vitrine} produtos={dados.produtos} categorias={dados.categorias} idioma={form.idioma} aviso={form.aviso.trim()}
      fatos={[form.entrega && t('Entrega'), form.retirada && t('Retirada'), form.pagamento.trim() && t('Pagamento'), form.horario.trim() && t('Horário')].filter(Boolean)}
      destaque={destaque} />
  )

  return (
    <section className="tela-registro dx-loja">
      <h2>{t('Minha loja')}</h2>
      <form className="dx-loja-grade" onSubmit={salvar} noValidate>
        <div className="dx-loja-campos">
          {/* topo: nome e o link do catálogo com o botão de copiar (a logo fica na aba Identidade) */}
          <div className="dx-loja-cabeca">
            <input ref={refArquivo} type="file" accept="image/*" hidden onChange={escolherLogo} />
            <div className="dx-loja-ident">
              <b>{form.nome.trim() || t('Sua loja')}</b>
              <span className="dx-loja-link">
                <a href={linkDoCatalogo(l.slug)} target="_blank" rel="noopener noreferrer">{linkDoCatalogo(l.slug).replace(/^https?:\/\//, '')}</a>
                <button type="button" className="icone-btn" onClick={() => copiarLink(l.slug)} aria-label={t('Copiar link')} title={t('Copiar link')}><IconeCopiar /></button>
              </span>
            </div>
          </div>

          {/* abas: uma pílula desliza para a escolhida */}
          <div className="dx-abas" role="tablist" aria-label={t('Partes da loja')} ref={refAbas} onKeyDown={teclaNasAbas} style={{ '--n': ABAS.length, '--i': indice }}>
            <span className="dx-abas-pilula" aria-hidden="true" />
            {ABAS.map((a) => (
              <button key={a.id} type="button" role="tab" id={'aba-' + a.id} data-aba={a.id} aria-selected={aba === a.id} aria-controls="dx-aba-painel"
                tabIndex={aba === a.id ? 0 : -1} className={aba === a.id ? 'on' : ''} onClick={() => setAba(a.id)}>
                {t(a.nome)}
                {abaComErro(a.id) ? <i className="dx-aba-marca erro" title={t('Precisa de ajuste')} /> : abaMudou(a.id) && <i className="dx-aba-marca" title={t('Alterado')} />}
              </button>
            ))}
          </div>

          <div id="dx-aba-painel" role="tabpanel" aria-labelledby={'aba-' + aba} className="dx-aba-painel" key={aba} {...realce}>
            {aba === 'identidade' && <>
              <Bloco titulo={t('Logo')} area="logo">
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
              <Bloco titulo={t('Nome e descrição')} area="logo">
                <label>{t('Nome da loja')}
                  <input ref={refNome} maxLength={60} {...campo('nome')} aria-invalid={erros.nome && !form.nome.trim() ? true : undefined} />
                  {erros.nome && !form.nome.trim()
                    ? <small className="pf-dica bad">{t('Dê um nome à loja.')}</small>
                    : <small className="pf-dica">{t('Sem logo, o nome aparece no cabeçalho do catálogo.')}</small>}
                </label>
                <label>{t('Descrição curta')}
                  <textarea rows={3} maxLength={300} placeholder={t('Ex: Moda feminina e masculina com peças novas toda semana. Entregamos em toda a cidade.')} {...campo('descricao')} />
                  <small className="pf-dica">{t('Aparece no rodapé do catálogo.')}</small>
                </label>
              </Bloco>
            </>}

            {aba === 'visual' && <>
              <Bloco titulo={t('Banners do topo')} area="banner">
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
              <Bloco titulo={t('Banners no meio da página')} area="banner">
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
              <input ref={refBanner} type="file" accept="image/*" hidden onChange={escolherBanner} />
              <input ref={refCelular} type="file" accept="image/*" hidden onChange={escolherCelular} />


              <Bloco titulo={t('Cor da loja')} area="cor">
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

              <Bloco area="tema">
                <Escolha titulo={t('Tema do catálogo')} valor={form.tema} mudar={(v) => setForm({ ...form, tema: v })} opcoes={[
                  { id: 'auto', nome: t('Automático'), dica: t('Segue o celular do cliente'), icone: <span className="dx-op-tema auto" /> },
                  { id: 'escuro', nome: t('Escuro'), icone: <span className="dx-op-tema escuro" /> },
                  { id: 'claro', nome: t('Claro'), icone: <span className="dx-op-tema claro" /> },
                ]} />
              </Bloco>
              <Bloco area="produtos">
                <Escolha titulo={t('Formato das fotos')} valor={form.formato_foto} mudar={(v) => setForm({ ...form, formato_foto: v })} opcoes={[
                  { id: 'quadrada', nome: t('Quadrada'), icone: <span className="dx-op-forma quadrada" /> },
                  { id: 'retrato', nome: t('Em pé'), dica: t('Roupas, bolsas'), icone: <span className="dx-op-forma retrato" /> },
                  { id: 'paisagem', nome: t('Deitada'), dica: t('Pratos, ambientes'), icone: <span className="dx-op-forma paisagem" /> },
                ]} />
                <Escolha titulo={t('Como mostrar os produtos')} valor={form.vitrine} mudar={(v) => setForm({ ...form, vitrine: v })} opcoes={[
                  { id: 'grade', nome: t('Grade'), dica: t('Fotos grandes'), icone: <span className="dx-op-vitrine grade"><i /><i /><i /><i /></span> },
                  { id: 'lista', nome: t('Lista'), dica: t('Com descrição, bom para cardápio'), icone: <span className="dx-op-vitrine lista"><i /><i /><i /></span> },
                ]} />
              </Bloco>

              <Bloco titulo={t('Aviso no topo do catálogo')} area="aviso">
                <label className="dx-sem-rotulo">
                  <input maxLength={LIMITES_INFO.aviso} placeholder={t('Ex: iPhone 13 com 10% de desconto no Pix até sexta!')} aria-label={t('Aviso')} {...campo('aviso')} />
                  <small className="pf-dica">{t('Uma faixa na cor da loja, acima dos produtos. Bom para prazos, feriados e promoções. Deixe vazio para não mostrar.')}</small>
                </label>
              </Bloco>
            </>}

            {aba === 'vendas' && <>
              <Bloco titulo={t('Contato')} area="sacola">
                <label>{t('WhatsApp da loja')}
                  <input type="tel" inputMode="tel" placeholder="(11) 98888-7777" {...campo('whatsapp')} />
                  <small className="pf-dica">{t('Os pedidos dos clientes chegam neste número.')}</small>
                </label>
                <label>{t('Instagram')}
                  <input placeholder="@sualoja" autoCapitalize="none" {...campo('instagram')} />
                </label>
              </Bloco>
              <Bloco titulo={t('Preço no catálogo')} area="produtos">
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
              </Bloco>
              <Bloco titulo={t('Entrega e pagamento')} area="fatos">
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
                <label>{t('Formas de pagamento')}
                  <input maxLength={LIMITES_INFO.pagamento} placeholder={t('Ex: Pix, cartão e dinheiro')} {...campo('pagamento')} />
                </label>
                <label className="chave dx-ajuste">
                  <input type="checkbox" checked={form.aceita_troca} onChange={(e) => setForm({ ...form, aceita_troca: e.target.checked })} />
                  <span className="trilho" />
                  <span className="chave-texto">{t('Aceito Buyback (aparelho na troca)')}<small>{t('Nos aparelhos (iPhone, iPad, Mac, relógio, celular), o cliente escolhe "Com Buyback" e diz qual aparelho tem. Isso vai junto no pedido do WhatsApp.')}</small></span>
                </label>
              </Bloco>
              <Bloco titulo={t('Atendimento')} area="fatos">
                <small className="pf-dica dx-info-dica">{t('Aparecem em "Informações da loja", no topo do catálogo. Respondem as perguntas que todo cliente faz.')}</small>
                <label>{t('Horário de atendimento')}
                  <textarea rows={2} maxLength={LIMITES_INFO.horario} placeholder={t('Ex: Seg a Sex: 9h às 18h. Sábado: 9h às 13h')} {...campo('horario')} />
                </label>
                <label>{t('Endereço')}
                  <input maxLength={LIMITES_INFO.endereco_loja} placeholder={t('Ex: Rua das Flores, 123 - Centro, Fortaleza - CE')} {...campo('endereco_loja')} />
                  <small className="pf-dica">{t('Coloque a cidade e o estado para o mapa achar a loja. Se você só vende online, deixe vazio.')}</small>
                </label>
              </Bloco>
              <Bloco titulo={t('Termos e políticas')}>
                <small className="pf-dica dx-info-dica">{t('Aparecem no rodapé do catálogo. Os textos prontos já usam o nome, o WhatsApp, o endereço e o jeito de vender da sua loja. Leia e ajuste ao seu jeito; em caso de dúvida, peça ajuda a um contador ou advogado.')}</small>
                <EditarPoliticas form={form} setForm={setForm} loja={{ ...l, ...form, whatsapp: lerWhatsapp(form.whatsapp) }}
                  seminovos={condicoesDaLoja(dados.produtos).some((c) => !/^novo$/i.test(c))} />
              </Bloco>
            </>}

            {aba === 'link' && <>
              <Bloco titulo={t('Link do catálogo')}>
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
              <Bloco titulo={t('Idioma do catálogo')}>
                <label className="dx-sem-rotulo">
                  <select aria-label={t('Idioma do catálogo')} {...campo('idioma')}>
                    {IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
                  </select>
                  <small className="pf-dica">{t('Os textos do catálogo (botões, sacolinha, avisos) aparecem neste idioma.')}</small>
                </label>
              </Bloco>
            </>}
          </div>

          {/* barra de baixo: "Ver prévia" (celular) e, com alteração, Desfazer e Salvar */}
          <div className={'dx-loja-barra' + (mudou ? ' mudou' : '')}>
            <button type="button" className="sec dx-ver-previa" onClick={() => setVerPrevia(true)}><IconeOlho /> {t('Ver prévia')}</button>
            {mudou && <>
              <span className="dx-barra-txt" role="status"><i aria-hidden="true" />{totalMudado === 1 ? t('1 alteração não salva') : t('{n} alterações não salvas', { n: totalMudado })}</span>
              <button type="button" className="link dx-barra-desfazer" onClick={desfazer} disabled={salvando}>{t('Desfazer')}</button>
              <button type="submit" className="dx-barra-salvar" disabled={salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
            </>}
          </div>
        </div>

        {/* computador: a prévia fica fixa ao lado */}
        <aside className="dx-loja-previa" aria-label={t('Prévia do catálogo')}>
          {previaDoCatalogo}
          <small className="pf-dica">{mudou ? t('Prévia ao vivo. Para o cliente ver, salve.') : t('É assim que o cliente vê o catálogo.')}</small>
          <button type="button" className="link pequeno" onClick={() => abrirCatalogo(l.slug)}><IconeAbrir /> {t('Abrir catálogo')}</button>
        </aside>
      </form>

      {verPrevia && (
        <FolhaBase classeFolha="dv-folha dx-previa-folha" rotulo={t('Prévia do catálogo')} onFechar={() => setVerPrevia(false)}>{(fechar) => (
          <>
            <div className="notif-topo"><button type="button" className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
            <h2 className="notif-titulo">{t('Prévia do catálogo')}</h2>
            <p className="notif-sub">{mudou ? t('Prévia ao vivo. Para o cliente ver, salve.') : t('É assim que o cliente vê o catálogo.')}</p>
            {previaDoCatalogo}
            <button type="button" className="sec dx-previa-abrir" onClick={() => abrirCatalogo(l.slug)}><IconeAbrir /> {t('Abrir catálogo')}</button>
          </>
        )}</FolhaBase>
      )}
    </section>
  )
}

// um cartão da aba, com título pequeno; "area" diz qual parte da prévia ele muda (para o realce)
function Bloco({ titulo, area, children }) {
  return (
    <div className="pf-grupo dx-bloco" data-previa={area}>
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
