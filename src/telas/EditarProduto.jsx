import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { idioma, t } from '../i18n.js'
import { MAX_FOTOS, corDoNome, coresDasFotos, ehGrupoDeCor, desconto, ordenarVariacoes, fotoPequena, lerPreco, moeda, pixValido, precoNoPix, precoParaCampo } from '../dominio/catalogo.js'
import { duplicarProduto, excluirProduto, salvarProduto } from '../casos-de-uso/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { aviso, confirmar } from '../componentes/avisos-tela.jsx'
import { IconeEsquerda, IconeEstrela, IconeFechar, IconeFoto } from '../componentes/icones.jsx'
import FolhaBase from '../componentes/FolhaBase.jsx'
import EditarVariacoes, { PrecosPorOpcao } from '../componentes/EditarVariacoes.jsx'

// Formulário do produto (novo ou editar), numa folha por cima da lista.
// Fotos: até 5; a primeira é a capa. Fotos novas só sobem quando tocar em Salvar.
export default function EditarProduto({ dados, produto, executar, irPara, onFechar }) {
  const [form, setForm] = useState(() => ({
    nome: produto?.nome || '',
    preco: precoParaCampo(produto?.preco_centavos),
    mostrarPreco: produto ? produto.mostrar_preco : true,
    emPromocao: produto?.promo_centavos != null,
    promo: precoParaCampo(produto?.promo_centavos),
    destaque: !!produto?.destaque,
    oculto: !!produto?.oculto,
    pix: produto?.pix_desconto != null ? String(produto.pix_desconto) : '', // vazio = o da categoria
    categoria: produto?.categoria_id || '',
    descricao: produto?.descricao || '',
    // extras: acréscimo de cada opção, pelo nome da opção (texto do campo); comPreco: mostra os campos de preço
    variacoes: ordenarVariacoes(produto?.variacoes || []).map((g) => ({
      nome: g.nome, opcoes: [...g.opcoes], nova: '',
      extras: Object.fromEntries(g.opcoes.map((o, i) => [o, g.extras?.[i] ? precoParaCampo(g.extras[i]) : ''])),
      comPreco: !!g.extras?.some((x) => x > 0),
    })),
    capa: produto?.fotos?.[0] || '', // foto de capa (caminho ou, na foto nova, a prévia)
    fotos: (produto?.fotos || []).map((caminho) => ({ caminho, previa: urlArquivo(fotoPequena(caminho)), cor: coresDasFotos(produto?.variacoes || [])[caminho] || '' })),
  }))
  const [salvando, setSalvando] = useState(false)
  const [emPagina] = useState(() => window.matchMedia('(min-width: 768px)').matches)
  useEffect(() => { if (emPagina) window.scrollTo(0, 0) }, [emPagina])
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const refNome = useRef(null)
  // produto novo: no computador já deixa o cursor no nome (no celular não, para o teclado não empurrar a folha)
  useEffect(() => { if (!produto && window.matchMedia('(min-width: 768px)').matches) setTimeout(() => refNome.current?.focus({ preventScroll: true }), 350) }, [produto])
  // prévias das fotos novas: liberadas ao fechar
  useEffect(() => () => form.fotos.forEach((f) => f.arquivo && URL.revokeObjectURL(f.previa)), []) // eslint-disable-line react-hooks/exhaustive-deps

  function escolherFotos(e, cor = '') {
    const arquivos = [...(e.target.files || [])].filter((f) => f.type.startsWith('image/'))
    e.target.value = ''
    const cabem = MAX_FOTOS - form.fotos.length
    if (arquivos.length > cabem) aviso.alerta(t('Cada produto pode ter até {n} fotos.', { n: MAX_FOTOS }))
    const novas = arquivos.slice(0, Math.max(0, cabem)).map((arquivo) => ({ arquivo, previa: URL.createObjectURL(arquivo), cor }))
    setForm((f) => ({ ...f, fotos: [...f.fotos, ...novas] }))
  }
  function tirarFoto(i) {
    setForm((f) => ({ ...f, fotos: f.fotos.filter((_, k) => k !== i) }))
  }
  // passa a foto para a esquerda (a primeira é a capa)

  async function salvar(e, fechar) {
    e.preventDefault()
    setSalvando(true)
    // acréscimos na ordem das opções (só das variações com "preço diferente por opção" ligado)
    const variacoes = form.variacoes.map((g) => ({ ...g, extras: g.comPreco ? g.opcoes.map((o) => g.extras?.[o] ?? '') : undefined }))
    // fotos na ordem das fileiras (a capa é a primeira); cor que saiu da variação volta para "todas as cores"
    const emOrdem = grupos.flatMap((g) => g.fotos.map(({ x }) => ({ ...x, cor: g.cor })))
    // a capa vai primeiro (a primeira foto gravada é a capa do produto)
    const k = form.fotos[capa]
    const ehCapa = (y) => !!k && y.caminho === k.caminho && y.previa === k.previa
    const fotos = [...emOrdem.filter(ehCapa), ...emOrdem.filter((y) => !ehCapa(y))]
    const ok = await executar(salvarProduto(dados, produto, { ...form, variacoes, fotos }), produto ? t('Produto salvo.') : t('Produto cadastrado.'))
    setSalvando(false)
    if (ok) fechar()
  }

  async function duplicar(fechar) {
    setSalvando(true)
    const ok = await executar(duplicarProduto(dados, produto), t('Cópia criada: "{nome}". Toque nela para editar.', { nome: t('{nome} (cópia)', { nome: produto.nome }) }))
    setSalvando(false)
    if (ok) fechar()
  }

  async function excluir(fechar) {
    if (!(await confirmar(t('Excluir "{produto}"? As fotos dele também serão apagadas.', { produto: produto.nome }), { botao: t('Excluir') }))) return
    setSalvando(true)
    const ok = await executar(excluirProduto(produto), t('Produto excluído.'))
    setSalvando(false)
    if (ok) fechar()
  }

  const nomeCategoria = dados.categorias.find((c) => c.id === form.categoria)?.nome
  const sub = produto
    ? (nomeCategoria || t('Sem categoria')) + (produto.sku ? ' · SKU ' + produto.sku : '')
    : t('Fotos, preço e descrição aparecem no seu catálogo.')

  // cores do produto (da variação "Cor"): cada foto pode ser de uma cor; no catálogo, escolher a cor mostra as fotos dela
  const cores = (form.variacoes.find((g) => ehGrupoDeCor(g))?.opcoes || []).filter(Boolean)
  // as fotos ficam em grupos: uma fileira para cada cor e, por último, as que valem para todas as cores
  const grupoDe = (x) => (cores.includes(x.cor) ? x.cor : '')
  const grupos = [...cores, ''].map((cor) => ({ cor, fotos: form.fotos.map((x, i) => ({ x, i })).filter(({ x }) => grupoDe(x) === cor) }))
  // a capa é a primeira foto da primeira fileira que tiver fotos (a da primeira cor; sem cores com foto, a de todas)
  const escolhida = form.fotos.findIndex((x) => (x.caminho || x.previa) === form.capa)
  const capa = escolhida >= 0 ? escolhida : grupos.find((g) => g.fotos.length)?.fotos[0]?.i
  // usar como capa: a foto vai para o começo (assim fica a primeira da fileira dela e a seta continua certa)
  const usarComoCapa = (i) => setForm((f) => ({ ...f, capa: f.fotos[i].caminho || f.fotos[i].previa, fotos: [f.fotos[i], ...f.fotos.filter((_, k) => k !== i)] }))
  // na fileira dela, a capa aparece primeiro
  for (const g of grupos) g.fotos.sort((a, b) => Number(b.i === capa) - Number(a.i === capa))

  // arrastar as fotos: muda a ordem e, soltando em outra fileira, muda a cor da foto.
  // mouse: começa ao mexer um pouco; toque: segurar um instante (se mexer antes, é a página rolando)
  const [arrasto, setArrasto] = useState(null) // { i, x, y, dx, dy, w, h, alvo: { cor, j, depois } }
  function alvoEm(x, y) {
    const grupo = document.elementFromPoint(x, y)?.closest('[data-cor]')
    if (!grupo) return null
    let j = null, depois = false, melhor = Infinity
    for (const el of grupo.querySelectorAll('[data-i]')) {
      const r = el.getBoundingClientRect()
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2))
      if (d < melhor) { melhor = d; j = Number(el.dataset.i); depois = x > r.left + r.width / 2 }
    }
    return { cor: grupo.dataset.cor, j, depois }
  }
  function soltarFoto(i, { cor, j, depois }) {
    setForm((f) => {
      if (j === i) return f
      const foto = { ...f.fotos[i], cor }
      const l = f.fotos.filter((_, k) => k !== i)
      let pos
      if (j == null) { // fileira sem fotos (ou fora das fotos): vai para o fim dela
        let k = -1
        l.forEach((x, n) => { if (grupoDe(x) === cor) k = n })
        pos = k >= 0 ? k + 1 : l.length
      } else pos = l.indexOf(f.fotos[j]) + (depois ? 1 : 0)
      l.splice(pos, 0, foto)
      // soltou antes da capa: ela vira a capa
      const novaCapa = j === capa && !depois ? foto.caminho || foto.previa : f.capa
      const c = l.findIndex((x) => (x.caminho || x.previa) === novaCapa)
      if (c > 0) l.unshift(l.splice(c, 1)[0])
      return { ...f, fotos: l, capa: novaCapa }
    })
  }
  function pegarFoto(e, i) {
    if (e.button > 0 || e.target.closest('button, label, select, input')) return
    const r = e.currentTarget.getBoundingClientRect()
    const ini = { x: e.clientX, y: e.clientY }
    const toque = e.pointerType !== 'mouse'
    let ativo = false, alvo = null
    const comecar = (x, y) => {
      ativo = true
      setArrasto({ i, x, y, dx: ini.x - r.left, dy: ini.y - r.top, w: r.width, h: r.height, alvo: null })
      navigator.vibrate?.(10)
    }
    const timer = toque ? setTimeout(() => comecar(ini.x, ini.y), 250) : null
    const segurar = (ev) => { if (ativo) ev.preventDefault() } // não rolar a página enquanto arrasta
    const mover = (ev) => {
      if (!ativo) {
        if (Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) < 6) return
        if (toque) return acabar()
        comecar(ev.clientX, ev.clientY)
      }
      alvo = alvoEm(ev.clientX, ev.clientY)
      setArrasto((a) => a && { ...a, x: ev.clientX, y: ev.clientY, alvo })
      if (ev.clientY < 80) window.scrollBy(0, -12)
      else if (ev.clientY > window.innerHeight - 80) window.scrollBy(0, 12)
    }
    const soltar = () => { if (ativo && alvo) soltarFoto(i, alvo); acabar() }
    function acabar() {
      clearTimeout(timer)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', acabar)
      window.removeEventListener('touchmove', segurar)
      if (ativo) setArrasto(null)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', acabar)
    window.addEventListener('touchmove', segurar, { passive: false })
  }
  const alvo = arrasto?.alvo

  const fotoNaTela = ({ x, i }) => (
    <div key={x.caminho || x.previa} data-i={i} onPointerDown={(e) => pegarFoto(e, i)} onContextMenu={(e) => e.preventDefault()}
      className={'dx-foto-item' + (arrasto?.i === i ? ' dx-arrastando' : '') + (alvo?.j === i && arrasto.i !== i ? (alvo.depois ? ' dx-solta-depois' : ' dx-solta-antes') : '')}>
      <img src={x.previa} alt="" draggable={false} />
      {i === capa && <span className="dx-capa">{t('Capa')}</span>}
      <button type="button" className="dx-foto-x" onClick={() => tirarFoto(i)} aria-label={t('Tirar foto')}><IconeFechar /></button>
      {i !== capa && (
        <button type="button" className="dx-foto-tornar-capa" onClick={() => usarComoCapa(i)} aria-label={t('Usar como capa')} title={t('Usar como capa')}><IconeEstrela /></button>
      )}
    </div>
  )
  const fantasma = arrasto && createPortal(
    <div className="dx-foto-fantasma" style={{ left: arrasto.x - arrasto.dx, top: arrasto.y - arrasto.dy, width: arrasto.w, height: arrasto.h }}>
      <img src={form.fotos[arrasto.i]?.previa} alt="" />
    </div>, document.body)
  const soltaAqui = (cor) => (alvo && alvo.cor === cor && (alvo.j == null || alvo.j !== arrasto.i) ? ' dx-solta' : '')
  const botaoMais = (cor, vazio) => form.fotos.length < MAX_FOTOS && (
    <label className="dx-foto-add">
      <IconeFoto />
      <span>{vazio ? t('Adicionar fotos') : t('Mais fotos')}</span>
      <input type="file" accept="image/*" multiple hidden onChange={(e) => escolherFotos(e, cor)} />
    </label>
  )

  // pedaços do formulário: a folha (celular) e a página (computador) usam os mesmos, só arrumados de outro jeito
  const partes = (fechar) => ({
    fotos: <>
        {cores.length === 0 ? (
          <div className="dx-fotos" data-cor="">
            {grupos[0].fotos.map(fotoNaTela)}
            {botaoMais('', !form.fotos.length)}
          </div>
        ) : (
          <div className="dx-fotos-cores">
            {grupos.map((g) => (
              <div key={g.cor || 'todas'} className={'dx-fotos-grupo' + soltaAqui(g.cor)} data-cor={g.cor}>
                <span className="dx-fotos-grupo-nome">
                  {g.cor ? <i className="dx-fotos-bolinha" style={{ background: corDoNome(g.cor) || 'var(--campo)' }} /> : null}
                  <b>{g.cor || t('Todas as cores')}</b>
                  <small>{g.cor ? t('{n} foto(s)', { n: g.fotos.length }) : t('Aparecem em qualquer cor')}</small>
                </span>
                <div className="dx-fotos">
                  {g.fotos.map(fotoNaTela)}
                  {botaoMais(g.cor, !g.fotos.length)}
                </div>
              </div>
            ))}
          </div>
        )}
        {fantasma}
        <small className="dv-nota">{cores.length
          ? t('Até {n} fotos no total. Arraste as fotos para mudar a ordem ou para a fileira de outra cor: no catálogo, ao escolher a cor, aparecem as fotos dela.', { n: MAX_FOTOS })
          : t('Até {n} fotos. Arraste para mudar a ordem. A primeira é a capa do produto.', { n: MAX_FOTOS })}</small>

        </>,
    nome: <>
        <label>{t('Nome do produto')} *
          <input ref={refNome} required maxLength={80} placeholder={t('Ex: iPhone 15 128 GB')} {...campo('nome')} />
        </label>
</>,
    categoria: <>
        <label>{t('Categoria')}
          <select {...campo('categoria')}>
            <option value="">{t('Sem categoria')}</option>
            {dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        {dados.categorias.length === 0 && (
          <small className="dv-nota">{t('Você ainda não tem categorias.')} <button type="button" className="link pequeno" onClick={() => { fechar(); irPara('categorias') }}>{t('Criar categorias')}</button></small>
        )}
</>,
    descricao: <>
        <label>{t('Descrição')}
          <textarea rows={3} maxLength={1000} placeholder={t('Tamanho, cor, tecido, armazenamento, estado...')} {...campo('descricao')} />
        </label>

        </>,
    variacoes: <>
        <small className="dv-nota dx-var-dica">{t('Ex: Cor (Azul, Preto) ou Tamanho (P, M, G). O cliente escolhe antes de pôr na sacolinha, e a escolha vai no pedido.')}</small>
        <EditarVariacoes variacoes={form.variacoes} mudar={(variacoes) => setForm((f) => ({ ...f, variacoes }))} />

        </>,
    preco: <>
        <label>{t('Preço (R$)')}
          <span className="lf-preco"><span>R$</span><input inputMode="decimal" placeholder="0,00" disabled={!form.mostrarPreco} {...campo('preco')} /></span>
        </label>
        {form.mostrarPreco && <PrecosPorOpcao variacoes={form.variacoes} precoBase={lerPreco(form.preco)} mudar={(variacoes) => setForm((f) => ({ ...f, variacoes }))} />}
        <label className="chave">
          <input type="checkbox" checked={form.emPromocao} onChange={(e) => setForm({ ...form, emPromocao: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Em promoção')}<small>{t('O preço normal aparece riscado, com o promocional ao lado.')}</small></span>
        </label>
        {form.emPromocao && (() => {
          const normal = lerPreco(form.preco), promo = lerPreco(form.promo)
          const pct = desconto(normal, promo)
          return (
            <label>{t('Preço promocional (R$)')}
              <span className="lf-preco"><span>R$</span><input inputMode="decimal" placeholder="0,00" {...campo('promo')} /></span>
              {pct > 0
                ? <small className="dv-nota dx-promo-ok">{t('No catálogo: de {antes} por {agora} ({pct}% off)', { antes: moeda(normal, idioma()), agora: moeda(promo, idioma()), pct })}</small>
                : form.promo.trim() && <small className="dv-nota bad">{t('Precisa ser menor que o preço normal.')}</small>}
            </label>
          )
        })()}

        {(() => {
          const daCategoria = pixValido(dados.categorias.find((c) => c.id === form.categoria)?.pix_desconto)
          const vale = form.pix === '' ? daCategoria : pixValido(form.pix)
          const base = form.emPromocao ? lerPreco(form.promo) : lerPreco(form.preco)
          // vazio = o da categoria (aparece apagado no campo); digitar um número vale só para este produto (0 = sem desconto)
          return (
            <label>{t('Desconto no Pix')}
              <span className="lf-preco dx-pix-campo">
                <input inputMode="numeric" placeholder={String(daCategoria)} value={form.pix} onChange={(e) => setForm({ ...form, pix: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
                <span>%</span>
              </span>
              <small className="dv-nota">{form.pix === ''
                ? (form.categoria ? t('Vazio: usa o da categoria ({n}%). Digite outro valor só para este produto.', { n: daCategoria }) : t('Digite o desconto no Pix deste produto.'))
                : form.categoria ? t('Só este produto. Apague para voltar ao da categoria ({n}%).', { n: daCategoria }) : t('Desconto no Pix deste produto.')}</small>
              {vale > 0 && base > 0 && <small className="dv-nota dx-promo-ok">{t('No catálogo: {valor} no Pix, com "{n}% de desconto no Pix" escrito embaixo.', { valor: moeda(precoNoPix(base), idioma()), n: vale })}</small>}
              <small className="dv-nota">{t('O preço acima é o do Pix. No cartão, o preço sobe para o Pix sair esse tanto mais barato (ou pela taxa da maquininha, se ela for maior).')}</small>
            </label>
          )
        })()}
        <label className="chave">
          <input type="checkbox" checked={form.mostrarPreco} onChange={(e) => setForm({ ...form, mostrarPreco: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Mostrar preço no catálogo')}<small>{t('Desligado, aparece "Consulte" no lugar do preço.')}</small></span>
        </label>

        </>,
    status: <>
        <select className="dx-status" value={form.oculto ? 'oculto' : 'ativo'} onChange={(e) => setForm({ ...form, oculto: e.target.value === 'oculto' })} aria-label={t('Status')}>
          <option value="ativo">{t('Ativo')}</option>
          <option value="oculto">{t('Oculto')}</option>
        </select>
        <small className="dv-nota">{form.oculto
          ? t('Não aparece no catálogo. Continua aqui no painel, com fotos e preço, para mostrar de novo quando quiser.')
          : t('Aparece no catálogo da loja.')}</small>
        </>,
    destaque: <>
        <label className="chave">
          <input type="checkbox" checked={form.destaque} onChange={(e) => setForm({ ...form, destaque: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Mostrar em Destaques')}<small>{t('Aparece no topo do catálogo, antes das categorias. Bom para o carro-chefe e as novidades.')}</small></span>
        </label>

</>,
  })

  // computador: página inteira no jeito da página de produto da Shopify
  // (título com a seta de voltar e o Salvar ao lado; à esquerda o conteúdo, à direita a organização)
  if (emPagina) {
    const p = partes(onFechar)
    return (
      <form className="dx-form dx-form-folha sp-produto" onSubmit={(e) => salvar(e, onFechar)}>
        <div className="sp-prod-cabeca">
          <button type="button" className="sp-prod-voltar" onClick={onFechar} aria-label={t('Voltar para Produtos')} title={t('Voltar para Produtos')}><IconeEsquerda /></button>
          <h1>{produto ? (form.nome.trim() || produto.nome) : t('Adicionar produto')}{form.oculto && <span className="dx-selo-oculto">{t('Oculto')}</span>}</h1>
          <div className="sp-prod-acoes">
            {produto && <button type="button" className="sec" disabled={salvando} onClick={() => duplicar(onFechar)}>{t('Duplicar')}</button>}
            <button type="submit" disabled={salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
          </div>
        </div>
        <div className="sp-prod-grade">
          <div className="sp-prod-col">
            <section className="sp-cartao">{p.nome}{p.descricao}</section>
            <section className="sp-cartao"><h3>{t('Mídia')}</h3>{p.fotos}</section>
            <section className="sp-cartao"><h3>{t('Variações')}</h3>{p.variacoes}</section>
            <section className="sp-cartao"><h3>{t('Preço')}</h3>{p.preco}</section>
          </div>
          <div className="sp-prod-col">
            <section className="sp-cartao"><h3>{t('Status')}</h3>{p.status}</section>
            <section className="sp-cartao"><h3>{t('Organização do produto')}</h3>{p.categoria}
              {produto?.sku && <label>SKU<input readOnly value={produto.sku} /></label>}
            </section>
            <section className="sp-cartao"><h3>{t('Destaque')}</h3>{p.destaque}</section>
          </div>
        </div>
        <div className="sp-prod-rodape">
          {produto && <button type="button" className="sp-excluir" disabled={salvando} onClick={() => excluir(onFechar)}>{t('Excluir produto')}</button>}
          <button type="submit" disabled={salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
        </div>
      </form>
    )
  }

  // celular: folha de detalhes no padrão do Brixa: X redondo, nome grande, seções com título pequeno e Excluir discreto no rodapé
  return (
    <FolhaBase classeFolha="dv-folha" rotulo={produto ? t('Editar produto') : t('Novo produto')} onFechar={onFechar}>{(fechar) => {
      const p = partes(fechar)
      return (
      <form className="dx-form dx-form-folha" onSubmit={(e) => salvar(e, fechar)}>
        <div className="notif-topo"><button type="button" className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
        <h2 className="notif-titulo">{produto ? (form.nome.trim() || produto.nome) : t('Novo produto')}</h2>
        <p className="notif-sub">{sub}</p>

        <h3 className="dv-secao">{t('Status')}</h3>
        {p.status}
        <h3 className="dv-secao">{t('Fotos')}</h3>
        {p.fotos}
        <h3 className="dv-secao">{t('Produto')}</h3>
        {p.nome}
        {p.categoria}
        {p.descricao}
        <h3 className="dv-secao">{t('Variações')}</h3>
        {p.variacoes}
        <h3 className="dv-secao">{t('Preço')}</h3>
        {p.preco}
        <h3 className="dv-secao">{t('Destaque')}</h3>
        {p.destaque}
        <button type="submit" className="dx-salvar" disabled={salvando}>{salvando ? t('Salvando...') : produto ? t('Salvar alterações') : t('Cadastrar produto')}</button>
        {produto && (
          <div className="dv-rodape dx-rodape-produto">
            <button type="button" className="link pequeno" disabled={salvando} onClick={() => duplicar(fechar)}>{t('Duplicar produto')}</button>
            <button type="button" className="link pequeno bad" disabled={salvando} onClick={() => excluir(fechar)}>{t('Excluir produto')}</button>
          </div>
        )}
      </form>
      )
    }}</FolhaBase>
  )
}
