// Minha loja → Temas, no jeito da Shopify: o tema da loja com uma miniatura dela e o botão Personalizar (abre o editor)
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n.js'
import { corAutomatica } from '../dominio/catalogo.js'
import { abrirCatalogo } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir } from '../componentes/icones.jsx'

// a miniatura mostra a loja como num computador (1440 px de largura), encolhida para caber na largura toda do quadro
const LARGURA = 1440

const NOME_DO_TEMA = { auto: 'Automático', escuro: 'Escuro', claro: 'Claro' }

export default function Temas({ dados, irPara }) {
  const l = dados.loja
  const modo = t(NOME_DO_TEMA[l.tema] || NOME_DO_TEMA.auto)
  const refQuadro = useRef(null)
  const [escala, setEscala] = useState(0)
  useEffect(() => {
    const el = refQuadro.current
    if (!el) return
    const medir = () => setEscala(el.clientWidth / LARGURA)
    medir()
    const obs = new ResizeObserver(medir)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return (
    <section className="tela-registro dx-temas">
      <div className="dx-tema-atual">
        <div ref={refQuadro} className="dx-tema-miniatura" aria-hidden="true">
          {escala > 0 && <iframe src={`/${l.slug}?previa=1`} title="" tabIndex={-1} loading="lazy" scrolling="no"
            style={{ width: LARGURA, height: `calc(100% / ${escala})`, transform: `scale(${escala})` }} />}
        </div>
        <div className="dx-tema-rodape">
          <div className="dx-tema-info">
            <span className="dx-tema-nome"><b>{l.nome}</b><span className="dx-tema-selo"><i aria-hidden="true" />{t('Tema atual')}</span></span>
            <small>
              {t('Tema {modo}', { modo: modo.toLowerCase() })} · <span className="dx-tema-cor" style={{ background: corAutomatica(l.cor) ? 'linear-gradient(90deg,#fff 50%,#000 50%)' : l.cor }} /> {corAutomatica(l.cor) ? t('Cor automática') : String(l.cor).toUpperCase()}
            </small>
          </div>
          <div className="dx-tema-acoes">
            <button type="button" className="sec" onClick={() => abrirCatalogo(l.slug)}><IconeAbrir /> {t('Ver loja')}</button>
            <button type="button" className="botao-novo" onClick={() => irPara('loja')}>{t('Personalizar')}</button>
          </div>
        </div>
      </div>
    </section>
  )
}
