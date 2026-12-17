// Divulgar: tudo o que serve para levar clientes até o catálogo, num lugar só.
// QR Code (ver, baixar e imprimir) e o link do catálogo.
import { t } from '../i18n.js'
import { linkDoCatalogo } from '../marca.js'
import { aviso } from '../componentes/avisos-tela.jsx'
import { abrirCatalogo } from '../componentes/LinkDoCatalogo.jsx'
import QrCode, { baixarQr } from '../componentes/QrCode.jsx'
import { IconeAbrir, IconeBaixar, IconeCompartilhar, IconeCopiar } from '../componentes/icones.jsx'

async function copiar(texto, ok = t('Link copiado!')) {
  try { await navigator.clipboard.writeText(texto); aviso.ok(ok) }
  catch { aviso.info(texto) }
}
// celular: a lista do aparelho (Instagram, Telegram...); sem isso, copia
async function mandar(titulo, texto, url) {
  if (!navigator.share) return copiar(url)
  try { await navigator.share({ title: titulo, text: texto, url }) } catch { /* cancelou */ }
}

export default function Divulgar({ dados }) {
  const { loja } = dados
  const link = linkDoCatalogo(loja.slug)
  const linkCurto = link.replace(/^https?:\/\//, '')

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

    </section>
  )
}
