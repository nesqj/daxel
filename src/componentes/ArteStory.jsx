// Folha com a prévia da arte para Story de um produto: baixar a imagem ou mandar direto (celular).
import { useEffect, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { desconto, moeda } from '../dominio/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { aviso } from './avisos-tela.jsx'
import { desenharStory } from './arteStory.js'
import FolhaBase from './FolhaBase.jsx'
import { IconeBaixar, IconeCompartilhar, IconeCopiar, IconeFechar } from './icones.jsx'

// nome de arquivo simples: "story-bolo-de-cenoura.png"
const arquivo = (nome) => 'story-' + (nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'produto') + '.png'

export default function ArteStory({ loja, produto: p, link, onFechar }) {
  const [imagem, setImagem] = useState(null) // { blob, url }
  const [erro, setErro] = useState(false)
  const nomeArquivo = arquivo(p.nome)

  useEffect(() => {
    let vivo = true, url = null
    const mostra = p.preco_centavos != null && p.mostrar_preco
    const promo = mostra && p.promo_centavos != null && p.promo_centavos < p.preco_centavos
    const pct = promo ? desconto(p.preco_centavos, p.promo_centavos) : 0
    desenharStory({
      cor: loja.cor, loja: loja.nome, logo: loja.logo ? urlArquivo(loja.logo) : null,
      foto: p.fotos[0] ? urlArquivo(p.fotos[0]) : null, nome: p.nome,
      preco: mostra ? moeda(promo ? p.promo_centavos : p.preco_centavos, idioma()) : null,
      precoAntigo: promo ? moeda(p.preco_centavos, idioma()) : null, selo: pct ? `-${pct}%` : null,
      link, linkCurto: link.replace(/^https?:\/\//, ''), chamada: t('Peça pelo catálogo'),
    })
      .then((blob) => { if (!vivo) return; url = URL.createObjectURL(blob); setImagem({ blob, url }) })
      .catch(() => { if (vivo) setErro(true) })
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [loja, p, link])

  const arquivoPronto = imagem && new File([imagem.blob], nomeArquivo, { type: 'image/png' })
  const podeMandar = !!(arquivoPronto && navigator.canShare?.({ files: [arquivoPronto] }))

  function baixar() {
    const a = document.createElement('a')
    a.href = imagem.url; a.download = nomeArquivo; a.click()
    aviso.ok(t('Imagem salva!'))
  }
  async function mandar() {
    try { await navigator.share({ files: [arquivoPronto] }) } catch { /* cancelou */ }
  }
  async function copiarLink() {
    try { await navigator.clipboard.writeText(link); aviso.ok(t('Link copiado!')) } catch { aviso.info(link) }
  }

  return (
    <FolhaBase classeFolha="dv-folha dg-story-folha" rotulo={t('Arte para Story')} onFechar={onFechar}>{(fechar) => (
      <div className="dg-story">
        <div className="notif-topo"><button type="button" className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
        <h2 className="notif-titulo">{t('Arte para Story')}</h2>
        <p className="notif-sub">{t('Pronta para os Stories do Instagram e o status do WhatsApp.')}</p>

        <div className="dg-story-previa">
          {erro ? <p className="vazio">{t('Não foi possível montar a imagem. Tente de novo.')}</p>
            : imagem ? <img src={imagem.url} alt={t('Arte para Story de {nome}', { nome: p.nome })} />
              : <span className="dg-story-carregando" aria-label={t('Carregando...')} />}
        </div>

        <div className="dg-botoes dg-story-botoes">
          {podeMandar && <button type="button" onClick={mandar}><IconeCompartilhar /> {t('Mandar')}</button>}
          <button type="button" className={podeMandar ? 'sec' : ''} onClick={baixar} disabled={!imagem}><IconeBaixar /> {t('Baixar imagem')}</button>
        </div>

        <div className="dg-story-dica">
          <p>{t('No Instagram, use a figurinha "Link" com o endereço abaixo: quem tocar já cai neste produto no catálogo.')}</p>
          <button type="button" className="sec" onClick={copiarLink}><IconeCopiar /> {t('Copiar link do produto')}</button>
        </div>
      </div>
    )}</FolhaBase>
  )
}
