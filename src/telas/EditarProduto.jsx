import { useEffect, useRef, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { MAX_FOTOS, corDoNome, coresDasFotos, ehGrupoDeCor, desconto, ordenarVariacoes, fotoPequena, lerPreco, moeda, pixValido, precoNoPix, precoParaCampo } from '../dominio/catalogo.js'
import { duplicarProduto, excluirProduto, salvarProduto } from '../casos-de-uso/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { aviso, confirmar } from '../componentes/avisos-tela.jsx'
import { IconeEsquerda, IconeFechar, IconeFoto } from '../componentes/icones.jsx'
import FolhaBase from '../componentes/FolhaBase.jsx'
import EditarVariacoes from '../componentes/EditarVariacoes.jsx'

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
    pix: produto?.pix_desconto != null ? String(produto.pix_desconto) : '', // vazio = o da categoria
    categoria: produto?.categoria_id || '',
    descricao: produto?.descricao || '',
    // extras: acréscimo de cada opção, pelo nome da opção (texto do campo); comPreco: mostra os campos de preço
    variacoes: ordenarVariacoes(produto?.variacoes || []).map((g) => ({
      nome: g.nome, opcoes: [...g.opcoes], nova: '',
      extras: Object.fromEntries(g.opcoes.map((o, i) => [o, g.extras?.[i] ? precoParaCampo(g.extras[i]) : ''])),
      comPreco: !!g.extras?.some((x) => x > 0),
    })),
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
  function adiantarFoto(i) {
    setForm((f) => {
      const l = [...f.fotos]
      const grupo = (x) => (cores.includes(x.cor) ? x.cor : '')
      let j = i - 1
      while (j >= 0 && grupo(l[j]) !== grupo(l[i])) j--
      if (j < 0) return f
      ;[l[j], l[i]] = [l[i], l[j]]
      return { ...f, fotos: l }
    })
  }

  async function salvar(e, fechar) {
    e.preventDefault()
    setSalvando(true)
    // acréscimos na ordem das opções (só das variações com "preço diferente por opção" ligado)
    const variacoes = form.variacoes.map((g) => ({ ...g, extras: g.comPreco ? g.opcoes.map((o) => g.extras?.[o] ?? '') : undefined }))
    // fotos na ordem das fileiras (a capa é a primeira); cor que saiu da variação volta para "todas as cores"
    const ok = await executar(salvarProduto(dados, produto, { ...form, variacoes, fotos: grupos.flatMap((g) => g.fotos.map(({ x }) => ({ ...x, cor: g.cor }))) }), produto ? t('Produto salvo.') : t('Produto cadastrado.'))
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
  const mudarCorDaFoto = (i, cor) => setForm((f) => ({ ...f, fotos: f.fotos.map((x, k) => (k === i ? { ...x, cor } : x)) }))
  // as fotos ficam em grupos: uma fileira para cada cor e, por último, as que valem para todas as cores
  const grupoDe = (x) => (cores.includes(x.cor) ? x.cor : '')
  const grupos = [...cores, ''].map((cor) => ({ cor, fotos: form.fotos.map((x, i) => ({ x, i })).filter(({ x }) => grupoDe(x) === cor) }))
  // a capa é a primeira foto da primeira fileira que tiver fotos (a da primeira cor; sem cores com foto, a de todas)
  const capa = grupos.find((g) => g.fotos.length)?.fotos[0]?.i
  const fotoNaTela = ({ x, i }, k) => (
    <div key={x.caminho || x.previa} className="dx-foto-item">
      <img src={x.previa} alt="" />
      {i === capa && <span className="dx-capa">{t('Capa')}</span>}
      <button type="button" className="dx-foto-x" onClick={() => tirarFoto(i)} aria-label={t('Tirar foto')}><IconeFechar /></button>
      {k > 0 && <button type="button" className="dx-foto-mover" onClick={() => adiantarFoto(i)} aria-label={t('Mover para a esquerda')} title={t('Mover para a esquerda')}><IconeEsquerda /></button>}
      {cores.length > 0 && (
        <label className="dx-foto-trocar" title={t('Mudar a cor desta foto')}>
          <span aria-hidden="true">{t('Mudar cor')}</span>
          <select value={grupoDe(x)} onChange={(e) => mudarCorDaFoto(i, e.target.value)} aria-label={t('Cor da foto {n}', { n: k + 1 })}>
            <option value="">{t('Todas as cores')}</option>
            {cores.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      )}
    </div>
  )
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
          <div className="dx-fotos">
            {grupos[0].fotos.map(fotoNaTela)}
            {botaoMais('', !form.fotos.length)}
          </div>
        ) : (
          <div className="dx-fotos-cores">
            {grupos.map((g) => (
              <div key={g.cor || 'todas'} className="dx-fotos-grupo">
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
        <small className="dv-nota">{cores.length
          ? t('Até {n} fotos no total. Ponha as fotos de cada cor na fileira dela: no catálogo, ao escolher a cor, aparecem as fotos dela.', { n: MAX_FOTOS })
          : t('Até {n} fotos. A primeira é a capa do produto.', { n: MAX_FOTOS })}</small>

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
        <EditarVariacoes variacoes={form.variacoes} precoBase={form.mostrarPreco ? lerPreco(form.preco) : null} mudar={(variacoes) => setForm((f) => ({ ...f, variacoes }))} />

        </>,
    preco: <>
        <label>{t('Preço (R$)')}
          <span className="lf-preco"><span>R$</span><input inputMode="decimal" placeholder="0,00" disabled={!form.mostrarPreco} {...campo('preco')} /></span>
        </label>
        <label className="chave">
          <input type="checkbox" checked={form.mostrarPreco} onChange={(e) => setForm({ ...form, mostrarPreco: e.target.checked })} />
          <span className="trilho" />
          <span className="chave-texto">{t('Mostrar preço no catálogo')}<small>{t('Desligado, aparece "Consulte" no lugar do preço.')}</small></span>
        </label>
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
              {vale > 0 && base > 0 && <small className="dv-nota dx-promo-ok">{t('No catálogo: {valor} no Pix', { valor: moeda(precoNoPix(base, vale), idioma()) })}</small>}
            </label>
          )
        })()}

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
          <h1>{produto ? (form.nome.trim() || produto.nome) : t('Adicionar produto')}</h1>
          <div className="sp-prod-acoes">
            {produto && <button type="button" className="sec" disabled={salvando} onClick={() => duplicar(onFechar)}>{t('Duplicar')}</button>}
            <button type="submit" disabled={salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
          </div>
        </div>
        <div className="sp-prod-grade">
          <div className="sp-prod-col">
            <section className="sp-cartao">{p.nome}{p.descricao}</section>
            <section className="sp-cartao"><h3>{t('Mídia')}</h3>{p.fotos}</section>
            <section className="sp-cartao"><h3>{t('Preço')}</h3>{p.preco}</section>
            <section className="sp-cartao"><h3>{t('Variações')}</h3>{p.variacoes}</section>
          </div>
          <div className="sp-prod-col">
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
