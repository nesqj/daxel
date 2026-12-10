import { useEffect, useRef, useState } from 'react'
import { IDIOMAS, t } from '../i18n.js'
import { COR_AUTOMATICA, CORES_SUGERIDAS, LIMITES_INFO, corAutomatica, MAX_BANNERS, bannersDe, aparencia, informacoes, corValida, enderecoValido, limparEndereco, mostrarWhatsapp, textoSobre } from '../dominio/catalogo.js'
import { salvarLoja } from '../casos-de-uso/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { linkDoCatalogo } from '../marca.js'
import { abrirCatalogo, copiarLink } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir, IconeCopiar, IconeDescer, IconeEsquerda, IconeFoto, IconeLapis, IconeLixo, IconeMais } from '../componentes/icones.jsx'
import PreviaCatalogo from '../componentes/PreviaCatalogo.jsx'
import { useOrdenarArrastando } from '../componentes/useOrdenarArrastando.js'

// Minha loja (no padrão das páginas de Configurações do Brixa): a logo e o nome no topo,
// os campos em grupos com título pequeno e um botão "Salvar alterações" que só acende quando algo mudou.
export default function Loja({ dados, executar, aoSalvar }) {
  const l = dados.loja
  const inicial = () => ({
    nome: l.nome, slug: l.slug, descricao: l.descricao, cor: l.cor,
    whatsapp: mostrarWhatsapp(l.whatsapp), instagram: l.instagram ? '@' + l.instagram : '', idioma: l.idioma, ...aparencia(l), ...informacoes(l),
  })
  const [form, setForm] = useState(inicial)
  const [logo, setLogo] = useState(undefined) // undefined = não mexeu; null = tirar; File = nova
  const [previa, setPrevia] = useState('')
  // banners (fotos de capa do catálogo, até 3): undefined = não mexeu; ou a lista nova, cada um { caminho } ou { arquivo, previa }
  const [banners, setBanners] = useState(undefined)
  const refBanner = useRef(null)
  const trocandoBanner = useRef(null) // posição do banner sendo trocado (null = acrescentar um novo)
  const previasBanner = useRef([])
  const [salvando, setSalvando] = useState(false)
  const [aberto, setAberto] = useState(null) // a parte aberta (uma por vez); as outras ficam só com o resumo
  const grupo = { aberto, alternar: (id) => setAberto((a) => (a === id ? null : id)) }
  const refArquivo = useRef(null)
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  useEffect(() => () => previa && URL.revokeObjectURL(previa), [previa])
  useEffect(() => () => previasBanner.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const logoNaTela = logo === null ? '' : logo ? previa : urlArquivo(l.logo)
  const listaBanners = banners ?? bannersDe(l).map((c) => ({ caminho: c }))
  const verBanner = (b) => b.previa || urlArquivo(b.caminho)
  // arrastar uma miniatura para outra posição muda a ordem dos banners
  const ordenarBanners = useOrdenarArrastando(listaBanners.length, (de, para) => {
    const nova = [...listaBanners]
    nova.splice(para, 0, nova.splice(de, 1)[0])
    setBanners(nova)
  })
  const enderecoOk = enderecoValido(form.slug)
  const mudou = JSON.stringify(form) !== JSON.stringify(inicial()) || logo !== undefined || banners !== undefined

  function escolherLogo(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !f.type.startsWith('image/')) return
    setLogo(f)
    setPrevia(URL.createObjectURL(f))
  }

  function escolherBanner(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !f.type.startsWith('image/')) return
    const previa = URL.createObjectURL(f)
    previasBanner.current.push(previa)
    const novo = { arquivo: f, previa }
    const i = trocandoBanner.current
    setBanners(i == null ? [...listaBanners, novo].slice(0, MAX_BANNERS) : listaBanners.map((b, k) => (k === i ? novo : b)))
  }
  function abrirEscolhaBanner(i) {
    trocandoBanner.current = i
    refBanner.current?.click()
  }
  const tirarBanner = (i) => setBanners(listaBanners.filter((_, k) => k !== i))
  // passa o banner uma posição para a frente (o 1º é o que aparece primeiro)
  const subirBanner = (i) => setBanners(listaBanners.map((b, k) => (k === i - 1 ? listaBanners[i] : k === i ? listaBanners[i - 1] : b)))

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const ok = await executar(salvarLoja(dados, form, logo, banners?.map((b) => b.arquivo || b.caminho)), t('Loja salva.'))
    setSalvando(false)
    if (ok) { setLogo(undefined); setBanners(undefined); aoSalvar?.() }
  }

  // o que já está preenchido em Informações para o cliente
  function resumoInfo() {
    const itens = [form.horario.trim() && t('Horário'), form.endereco_loja.trim() && t('Endereço'), form.entrega && t('Entrega'), form.retirada && t('Retirada'), form.pagamento.trim() && t('Pagamento')].filter(Boolean)
    return itens.length ? itens.join(' · ') : t('Nada preenchido')
  }

  const auto = corAutomatica(form.cor)
  // na logo de exemplo e no resumo, a cor automática aparece como a cor do texto do painel
  const corNaTela = auto ? 'var(--txt)' : form.cor
  const corLetra = auto ? 'var(--bg)' : corValida(form.cor) ? textoSobre(form.cor) : '#fff'
  const corPropria = corValida(form.cor) && !auto && !CORES_SUGERIDAS.includes(form.cor.toLowerCase())
  return (
    <section className="tela-registro">
      <h2>{t('Minha loja')}</h2>
      <form className="pf dx-pf-loja" onSubmit={salvar}>
        {/* topo: logo (toque para trocar), nome e endereço, como a foto de perfil no Brixa */}
        <div className="mc-perfil pf-topo">
          <button type="button" className="mc-foto" onClick={() => refArquivo.current?.click()} aria-label={logoNaTela ? t('Trocar logo') : t('Escolher logo')}>
            <span className="dx-logo-grande" style={{ background: corNaTela, color: corLetra }}>
              {logoNaTela ? <img src={logoNaTela} alt="" /> : <b>{(form.nome || '?').trim()[0]?.toUpperCase()}</b>}
            </span>
            <span className="mc-lapis"><IconeLapis /></span>
          </button>
          <input ref={refArquivo} type="file" accept="image/*" hidden onChange={escolherLogo} />
          <b className="mc-nome">{form.nome.trim() || t('Sua loja')}</b>
          <small className="mc-email">{linkDoCatalogo(l.slug).replace(/^https?:\/\//, '')}</small>
          {logoNaTela && <button type="button" className="link pequeno bad" onClick={() => { setLogo(null); setPrevia('') }}>{t('Tirar logo')}</button>}
        </div>

        <Grupo id="link" titulo={t('Link do catálogo')} resumo={'/' + form.slug + (enderecoOk ? '' : ' · ' + t('precisa de ajuste'))} {...grupo}>
          <label>{t('Endereço do catálogo')} *
            <span className="dx-endereco">
              <span>{linkDoCatalogo('').replace(/^https?:\/\//, '')}</span>
              <input required maxLength={40} value={form.slug} autoCapitalize="none" autoCorrect="off" spellCheck={false}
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
        </Grupo>

        <Grupo id="dados" titulo={t('Dados da loja')} resumo={form.nome.trim() || t('Sem nome')} {...grupo}>
          <label>{t('Nome da loja')} *
            <input required maxLength={60} {...campo('nome')} />
          </label>
          <label>{t('Descrição curta')}
            <textarea rows={3} maxLength={300} placeholder={t('Ex: Moda feminina e masculina com peças novas toda semana. Entregamos em toda a cidade.')} {...campo('descricao')} />
            <small className="pf-dica">{t('Aparece no rodapé do catálogo.')}</small>
          </label>
        </Grupo>

        <Grupo id="contato" titulo={t('Contato')} resumo={[form.whatsapp, form.instagram].filter(Boolean).join(' · ') || t('Nada preenchido')} {...grupo}>
          <label>{t('WhatsApp da loja')}
            <input type="tel" inputMode="tel" placeholder="(11) 98888-7777" {...campo('whatsapp')} />
            <small className="pf-dica">{t('Os pedidos dos clientes chegam neste número.')}</small>
          </label>
          <label>{t('Instagram')}
            <input placeholder="@sualoja" autoCapitalize="none" {...campo('instagram')} />
          </label>
        </Grupo>

        <Grupo id="aviso" titulo={t('Aviso no topo do catálogo')} resumo={form.aviso.trim() || t('Sem aviso')} {...grupo}>
          <label>{t('Aviso')}
            <input maxLength={LIMITES_INFO.aviso} placeholder={t('Ex: iPhone 13 com 10% de desconto no Pix até sexta!')} {...campo('aviso')} />
            <small className="pf-dica">{t('Uma faixa na cor da loja, acima dos produtos. Bom para prazos, feriados e promoções. Deixe vazio para não mostrar.')}</small>
          </label>
        </Grupo>

        <Grupo id="info" titulo={t('Informações para o cliente')} resumo={resumoInfo()} {...grupo}>
          <small className="pf-dica dx-info-dica">{t('Aparecem em "Informações da loja", no topo do catálogo. Respondem as perguntas que todo cliente faz.')}</small>
          <label>{t('Horário de atendimento')}
            <textarea rows={2} maxLength={LIMITES_INFO.horario} placeholder={t('Ex: Seg a Sex: 9h às 18h. Sábado: 9h às 13h')} {...campo('horario')} />
          </label>
          <label>{t('Endereço')}
            <input maxLength={LIMITES_INFO.endereco_loja} placeholder={t('Ex: Rua das Flores, 123 - Centro')} {...campo('endereco_loja')} />
            <small className="pf-dica">{t('Se você só vende online, deixe vazio.')}</small>
          </label>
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
        </Grupo>

        <Grupo id="aparencia" titulo={t('Aparência do catálogo')} resumo={t('Banner, cor, tema, fotos e idioma')} cor={corValida(form.cor) ? corNaTela : null} {...grupo}>
          <PreviaCatalogo nome={form.nome} descricao={form.descricao} cor={corValida(form.cor) ? form.cor : '#1e63ff'} logo={logoNaTela} banner={listaBanners[0] ? verBanner(listaBanners[0]) : ''} totalBanners={listaBanners.length}
            tema={form.tema} formato={form.formato_foto} vitrine={form.vitrine} produtos={dados.produtos} categorias={dados.categorias} idioma={form.idioma} aviso={form.aviso.trim()}
            fatos={[form.entrega && t('Entrega'), form.retirada && t('Retirada'), form.pagamento.trim() && t('Pagamento'), form.horario.trim() && t('Horário')].filter(Boolean)} />
          <small className="pf-dica dx-previa-dica">{t('Prévia: muda na hora. Para o cliente ver, salve.')}</small>

          {/* logo: aparece no cabeçalho do catálogo, ao lado do nome (é a mesma do topo desta página) */}
          <div className="dx-pf-campo">
            <span>{t('Logo')}</span>
            <div className="dx-logo-campo">
              <button type="button" className={'dx-logo-caixa' + (logoNaTela ? ' tem' : '')} onClick={() => refArquivo.current?.click()} aria-label={logoNaTela ? t('Trocar logo') : t('Escolher logo')}>
                {logoNaTela ? <img src={logoNaTela} alt="" /> : <span><IconeFoto /> {t('Escolher logo')}</span>}
              </button>
              {logoNaTela && (
                <div className="dx-logo-acoes">
                  <button type="button" className="link pequeno" onClick={() => refArquivo.current?.click()}>{t('Trocar logo')}</button>
                  <button type="button" className="link pequeno bad" onClick={() => { setLogo(null); setPrevia('') }}>{t('Tirar logo')}</button>
                </div>
              )}
            </div>
            <small className="pf-dica">{t('Aparece no cabeçalho do catálogo, ao lado do nome da loja. Fica melhor com fundo transparente (PNG).')}</small>
          </div>

          {/* banners: fotos de capa no topo do catálogo (até 3, passam em sequência), embaixo do cabeçalho */}
          <div className="dx-pf-campo">
            <span>{t('Banners (fotos de capa)')}</span>
            {/* miniaturas lado a lado: tocar na foto troca; botões pequenos para mudar a ordem e tirar */}
            <div className="dx-banners">
              {listaBanners.map((b, i) => (
                <div key={b.caminho || b.previa} className="dx-banner-mini" {...ordenarBanners.item(i)}>
                  <button type="button" className="dx-banner-mini-foto" {...ordenarBanners.alca(i)} onClick={() => abrirEscolhaBanner(i)} aria-label={t('Trocar banner {n}', { n: i + 1 })} title={t('Trocar')}>
                    <img src={verBanner(b)} alt="" draggable={false} />
                  </button>
                  <div className="dx-banner-mini-acoes">
                    <span className="dx-banner-num" aria-hidden="true">{i + 1}</span>
                    {i > 0 && <button type="button" onClick={() => subirBanner(i)} aria-label={t('Passar o banner {n} para antes', { n: i + 1 })} title={t('Passar para antes')}><IconeEsquerda /></button>}
                    <button type="button" onClick={() => abrirEscolhaBanner(i)} aria-label={t('Trocar banner {n}', { n: i + 1 })} title={t('Trocar')}><IconeLapis /></button>
                    <button type="button" className="bad" onClick={() => tirarBanner(i)} aria-label={t('Tirar banner {n}', { n: i + 1 })} title={t('Tirar')}><IconeLixo /></button>
                  </div>
                </div>
              ))}
              {listaBanners.length < MAX_BANNERS && (
                <button type="button" className="dx-banner-novo" onClick={() => abrirEscolhaBanner(null)}>
                  {listaBanners.length ? <IconeMais /> : <IconeFoto />}
                  <span>{listaBanners.length ? t('Adicionar') : t('Escolher foto')}</span>
                </button>
              )}
            </div>
            <input ref={refBanner} type="file" accept="image/*" hidden onChange={escolherBanner} />
            <small className="pf-dica">{t('Aparecem no topo do catálogo. Com mais de um, eles passam sozinhos, um de cada vez (até {n}); arraste para mudar a ordem. Use fotos deitadas, de boa qualidade (por exemplo, 1800 × 800).', { n: MAX_BANNERS })}</small>
          </div>

          <div className="dx-pf-campo">
            <span>{t('Cor da loja')}</span>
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
            {auto && <small className="pf-dica">{t('Automática: branca no tema escuro e preta no tema claro.')}</small>}
            {corPropria && <small className="pf-dica">{t('Cor escolhida: {cor}', { cor: form.cor.toUpperCase() })}</small>}
          </div>

          <Escolha titulo={t('Tema do catálogo')} valor={form.tema} mudar={(v) => setForm({ ...form, tema: v })} opcoes={[
            { id: 'auto', nome: t('Automático'), dica: t('Segue o celular do cliente'), icone: <span className="dx-op-tema auto" /> },
            { id: 'escuro', nome: t('Escuro'), icone: <span className="dx-op-tema escuro" /> },
            { id: 'claro', nome: t('Claro'), icone: <span className="dx-op-tema claro" /> },
          ]} />
          <Escolha titulo={t('Formato das fotos')} valor={form.formato_foto} mudar={(v) => setForm({ ...form, formato_foto: v })} opcoes={[
            { id: 'quadrada', nome: t('Quadrada'), icone: <span className="dx-op-forma quadrada" /> },
            { id: 'retrato', nome: t('Em pé'), dica: t('Roupas, bolsas'), icone: <span className="dx-op-forma retrato" /> },
            { id: 'paisagem', nome: t('Deitada'), dica: t('Pratos, ambientes'), icone: <span className="dx-op-forma paisagem" /> },
          ]} />
          <Escolha titulo={t('Como mostrar os produtos')} valor={form.vitrine} mudar={(v) => setForm({ ...form, vitrine: v })} opcoes={[
            { id: 'grade', nome: t('Grade'), dica: t('Fotos grandes'), icone: <span className="dx-op-vitrine grade"><i /><i /><i /><i /></span> },
            { id: 'lista', nome: t('Lista'), dica: t('Com descrição, bom para cardápio'), icone: <span className="dx-op-vitrine lista"><i /><i /><i /></span> },
          ]} />
          <label>{t('Idioma do catálogo')}
            <select {...campo('idioma')}>
              {IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
          </label>
        </Grupo>

        <button type="submit" className="pf-salvar" disabled={salvando || !mudou || !enderecoOk}>
          {salvando ? t('Salvando...') : mudou ? t('Salvar alterações') : t('Tudo salvo')}
        </button>
        {mudou && !salvando && <button type="button" className="link pequeno dx-desfazer" onClick={() => { setForm(inicial()); setLogo(undefined); setPrevia(''); setBanners(undefined) }}>{t('Desfazer alterações')}</button>}
      </form>
    </section>
  )
}

// uma parte da tela: fechada mostra o título e um resumo; tocando, abre com os campos
function Grupo({ id, titulo, resumo, cor, aberto, alternar, children }) {
  const estaAberto = aberto === id
  return (
    <div className={'pf-grupo dx-grupo' + (estaAberto ? ' aberto' : '')}>
      <button type="button" className="dx-grupo-topo" onClick={() => alternar(id)} aria-expanded={estaAberto} aria-controls={'grupo-' + id}>
        <span className="dx-grupo-txt">
          <b>{titulo}</b>
          {!estaAberto && <small>{cor && <i className="dx-grupo-cor" style={{ background: cor }} />}<span>{resumo}</span></small>}
        </span>
        <span className="dx-grupo-seta"><IconeDescer /></span>
      </button>
      {estaAberto && <div id={'grupo-' + id} className="dx-grupo-corpo">{children}</div>}
    </div>
  )
}

// Opções lado a lado (tema, formato das fotos, vitrine): cada uma com um desenhinho, o nome e uma dica curta
function Escolha({ titulo, valor, mudar, opcoes }) {
  return (
    <div className="dx-pf-campo" role="radiogroup" aria-label={titulo}>
      <span>{titulo}</span>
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
