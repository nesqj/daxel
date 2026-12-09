// Link do catálogo: copiar, mandar (compartilhar do celular) e abrir. O cartão e as ações soltas (usadas no Início).
import { t } from '../i18n.js'
import { linkDoCatalogo } from '../marca.js'
import { aviso } from './avisos-tela.jsx'
import { IconeAbrir, IconeCompartilhar, IconeCopiar } from './icones.jsx'

export async function copiarLink(slug) {
  const link = linkDoCatalogo(slug)
  try { await navigator.clipboard.writeText(link); aviso.ok(t('Link copiado!')) }
  catch { aviso.info(link) }
}
export const podeMandar = () => typeof navigator !== 'undefined' && !!navigator.share
// celular: abre a lista do aparelho (WhatsApp, Instagram...); sem isso, copia o link
export async function mandarLink(slug, nome) {
  if (!podeMandar()) return copiarLink(slug)
  try { await navigator.share({ title: nome || '', text: t('Veja o nosso catálogo:'), url: linkDoCatalogo(slug) }) } catch { /* cancelou */ }
}
export const abrirCatalogo = (slug) => window.open(linkDoCatalogo(slug), '_blank', 'noopener')

export default function LinkDoCatalogo({ slug, nome }) {
  const link = linkDoCatalogo(slug)
  return (
    <div className="dx-link">
      <small>{t('Link do seu catálogo')}</small>
      <a href={link} target="_blank" rel="noopener noreferrer" className="dx-link-url">{link.replace(/^https?:\/\//, '')}</a>
      <div className="dx-link-botoes">
        <button type="button" onClick={() => copiarLink(slug)}><IconeCopiar /> {t('Copiar link')}</button>
        {podeMandar() && <button type="button" className="sec" onClick={() => mandarLink(slug, nome)}><IconeCompartilhar /> {t('Mandar')}</button>}
        <a className="botao-sec" href={link} target="_blank" rel="noopener noreferrer"><IconeAbrir /> {t('Abrir')}</a>
      </div>
    </div>
  )
}
