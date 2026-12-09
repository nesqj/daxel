// Divulgar: tudo o que serve para levar clientes até o catálogo, num lugar só.
// QR Code (ver, baixar e imprimir), o link, mensagens prontas e o link de uma categoria ou de um produto.
import { useState } from 'react'
import { idioma, t } from '../i18n.js'
import { fotoPequena, moeda, norm } from '../dominio/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { linkDoCatalogo } from '../marca.js'
import { aviso } from '../componentes/avisos-tela.jsx'
import { abrirCatalogo } from '../componentes/LinkDoCatalogo.jsx'
import QrCode, { baixarQr } from '../componentes/QrCode.jsx'
import ArteStory from '../componentes/ArteStory.jsx'
import { IconeAbrir, IconeBaixar, IconeCompartilhar, IconeCopiar, IconeEtiqueta, IconeFoto, IconeStory, IconeWhats } from '../componentes/icones.jsx'

const POR_VEZ = 8 // produtos mostrados antes do "Mostrar mais"

// mensagens prontas: o lojista escolhe, ajusta o texto se quiser e manda
const MENSAGENS = [
  { id: 'apresentar', nome: 'Apresentar a loja', texto: 'Olá! Conheça o catálogo da {loja}: {link}\nÉ só escolher os produtos e mandar o pedido pelo WhatsApp.' },
  { id: 'novidades', nome: 'Novidades', texto: 'Tem novidade na {loja}! Veja os produtos novos no nosso catálogo: {link}' },
  { id: 'encomendas', nome: 'Encomendas', texto: 'Estamos aceitando encomendas! Veja tudo o que a {loja} tem e faça o seu pedido pelo catálogo: {link}' },
]

async function copiar(texto, ok = t('Link copiado!')) {
  try { await navigator.clipboard.writeText(texto); aviso.ok(ok) }
  catch { aviso.info(texto) }
}
// WhatsApp sem número: a pessoa escolhe para quem (ou para qual grupo) mandar
const abrirWhats = (texto) => window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
// celular: a lista do aparelho (Instagram, Telegram...); sem isso, copia
async function mandar(titulo, texto, url) {
  if (!navigator.share) return copiar(url)
  try { await navigator.share({ title: titulo, text: texto, url }) } catch { /* cancelou */ }
}

// os dois botões de cada linha (categoria ou produto)
function Acoes({ link, texto, nome, onStory }) {
  return (
    <span className="dg-acoes">
      {onStory && <button type="button" className="icone-btn" onClick={onStory} aria-label={t('Arte para Story de {nome}', { nome })} title={t('Arte para Story')}><IconeStory /></button>}
      <button type="button" className="icone-btn" onClick={() => copiar(link)} aria-label={t('Copiar link de {nome}', { nome })} title={t('Copiar link')}><IconeCopiar /></button>
      <button type="button" className="icone-btn dg-whats" onClick={() => abrirWhats(`${texto}\n${link}`)} aria-label={t('Mandar {nome} no WhatsApp', { nome })} title={t('Mandar no WhatsApp')}><IconeWhats /></button>
    </span>
  )
}

export default function Divulgar({ dados }) {
  const { loja, categorias, produtos } = dados
  const link = linkDoCatalogo(loja.slug)
  const linkCurto = link.replace(/^https?:\/\//, '')
  const [msgId, setMsgId] = useState(MENSAGENS[0].id)
  const modelo = (id) => t(MENSAGENS.find((m) => m.id === id).texto, { loja: loja.nome, link })
  const [texto, setTexto] = useState(() => modelo(MENSAGENS[0].id))
  const [busca, setBusca] = useState('')
  const [quantos, setQuantos] = useState(POR_VEZ)
  const [story, setStory] = useState(null) // produto com a arte aberta

  function escolherMensagem(id) { setMsgId(id); setTexto(modelo(id)) }

  // só as categorias que aparecem para o cliente (com produto)
  const porCategoria = {}
  for (const p of produtos) if (p.categoria_id) porCategoria[p.categoria_id] = (porCategoria[p.categoria_id] || 0) + 1
  const cats = categorias.filter((c) => porCategoria[c.id])

  const achados = produtos
    .filter((p) => !busca.trim() || norm(p.nome).includes(norm(busca)))
    .sort((a, b) => a.nome.localeCompare(b.nome))
  // preço como o cliente vê (escondido = "Consulte")
  // (em promoção: o preço da promoção)
  const valor = (p) => (p.preco_centavos == null || !p.mostrar_preco ? null : moeda(p.promo_centavos ?? p.preco_centavos, idioma()))

  return (
    <section className="tela-registro dg">
      <h2>{t('Divulgar')}</h2>
      <p className="texto-precos">{t('Mande o link do catálogo para os clientes, coloque nas redes sociais ou imprima o QR Code.')}</p>

      {/* o catálogo inteiro: QR Code + link */}
      <div className="painel dg-capa">
        <div className="dg-qr">
          <QrCode texto={link} rotulo={t('QR Code do catálogo')} />
        </div>
        <div className="dg-capa-txt">
          <small className="dg-rotulo">{t('Link do seu catálogo')}</small>
          <a className="dg-url" href={link} target="_blank" rel="noopener noreferrer">{linkCurto}</a>
          <p className="dg-dica">{t('O cliente aponta a câmera do celular para o QR Code e o catálogo abre. Imprima e deixe no balcão, na embalagem ou no cartão de visita.')}</p>
          <div className="dg-botoes">
            <button type="button" onClick={() => copiar(link)}><IconeCopiar /> {t('Copiar link')}</button>
            <button type="button" className="sec" onClick={() => baixarQr({ texto: link, titulo: loja.nome, legenda: linkCurto, arquivo: `qrcode-${loja.slug}.png` })}><IconeBaixar /> {t('Baixar QR Code')}</button>
            {navigator.share && <button type="button" className="sec" onClick={() => mandar(loja.nome, t('Veja o nosso catálogo:'), link)}><IconeCompartilhar /> {t('Mandar')}</button>}
            <button type="button" className="sec" onClick={() => abrirCatalogo(loja.slug)}><IconeAbrir /> {t('Abrir')}</button>
          </div>
        </div>
      </div>

      {/* mensagens prontas */}
      <h3 className="dg-titulo">{t('Mensagens prontas')}</h3>
      <div className="painel dg-msg">
        <div className="an-pilulas">
          {MENSAGENS.map((m) => <button key={m.id} type="button" className={msgId === m.id ? 'on' : ''} onClick={() => escolherMensagem(m.id)}>{t(m.nome)}</button>)}
        </div>
        <textarea rows={4} maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={t('Texto da mensagem')} />
        <small className="pf-dica">{t('Pode mudar o texto como quiser antes de mandar.')}</small>
        <div className="dg-botoes">
          <button type="button" className="dg-botao-whats" onClick={() => abrirWhats(texto)} disabled={!texto.trim()}><IconeWhats /> {t('Mandar no WhatsApp')}</button>
          <button type="button" className="sec" onClick={() => copiar(texto, t('Texto copiado!'))} disabled={!texto.trim()}><IconeCopiar /> {t('Copiar texto')}</button>
        </div>
      </div>

      {/* uma categoria só (abre o catálogo já nela) */}
      {cats.length > 0 && (
        <>
          <h3 className="dg-titulo">{t('Divulgar uma categoria')}</h3>
          <p className="dg-sub">{t('O link abre o catálogo direto na categoria.')}</p>
          <div className="painel dg-lista">
            {cats.map((c) => (
              <div key={c.id} className="dg-linha">
                <span className="dg-icone"><IconeEtiqueta /></span>
                <span className="dg-linha-txt"><b>{c.nome}</b><small>{t('{n} produto(s)', { n: porCategoria[c.id] })}</small></span>
                <Acoes nome={c.nome} link={`${link}?c=${encodeURIComponent(c.id)}`} texto={t('Veja {categoria} na {loja}:', { categoria: c.nome, loja: loja.nome })} />
              </div>
            ))}
          </div>
        </>
      )}

      {/* um produto só (abre o catálogo já com o produto aberto) */}
      {produtos.length > 0 && (
        <>
          <h3 className="dg-titulo">{t('Divulgar um produto')}</h3>
          <p className="dg-sub">{t('O link abre o catálogo já mostrando o produto. No primeiro botão, uma arte pronta para o Story.')}</p>
          <div className="painel dg-lista">
            {produtos.length > POR_VEZ && (
              <input className="busca dg-busca" type="search" placeholder={t('Buscar produto...')} value={busca} onChange={(e) => { setBusca(e.target.value); setQuantos(POR_VEZ) }} />
            )}
            {achados.length === 0 && <p className="vazio">{t('Nada encontrado.')}</p>}
            {achados.slice(0, quantos).map((p) => (
              <div key={p.id} className="dg-linha">
                <span className="dg-icone dg-foto">{p.fotos[0] ? <img src={urlArquivo(fotoPequena(p.fotos[0]))} alt="" loading="lazy" /> : <IconeFoto />}</span>
                <span className="dg-linha-txt"><b>{p.nome}</b><small>{valor(p) ?? t('Consulte')}</small></span>
                <Acoes nome={p.nome} link={`${link}?p=${encodeURIComponent(p.id)}`} texto={p.nome + (valor(p) ? ' · ' + valor(p) : '')} onStory={() => setStory(p)} />
              </div>
            ))}
            {achados.length > quantos && (
              <button type="button" className="link pequeno dg-mais" onClick={() => setQuantos((n) => n + POR_VEZ * 2)}>{t('Mostrar mais')}</button>
            )}
          </div>
        </>
      )}
      {story && <ArteStory loja={loja} produto={story} link={`${link}?p=${encodeURIComponent(story.id)}`} onFechar={() => setStory(null)} />}
    </section>
  )
}
