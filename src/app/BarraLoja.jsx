// Barra escura no alto do painel (computador), no jeito do painel da Shopify:
// logo à esquerda, a busca no meio (acha produtos pelo nome, categoria ou SKU) e, à direita, o tema e a loja.
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n.js'
import { Avatar } from '../componentes/Avatar.jsx'
import { IconeLua, IconeSol } from '../componentes/icones.jsx'
import LogoDx from '../componentes/LogoDx.jsx'
import { logoProprio, nomeDoSistema } from '../marca.js'

const IconeLupa = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
  </svg>
)

export default function BarraLoja({ nomeDaLoja, perfil, nomeUsuario, escuro, alternarTema, abrirConta, buscar }) {
  const [texto, setTexto] = useState('')
  const campo = useRef(null)
  // Ctrl+K (ou Cmd+K) vai para a busca, como na Shopify
  useEffect(() => {
    const tecla = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.current?.focus() } }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
  function enviar(e) {
    e.preventDefault()
    buscar(texto.trim())
    setTexto('')
    campo.current?.blur()
  }
  return (
    <header className="sp-topo so-desktop">
      <div className="sp-topo-logo">
        {logoProprio() ? <img className="logo-img" src={logoProprio()} alt={nomeDoSistema()} /> : <LogoDx titulo={nomeDoSistema()} />}
      </div>
      <form className="sp-busca" role="search" onSubmit={enviar}>
        <IconeLupa />
        <input ref={campo} type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t('Pesquisar produtos')} aria-label={t('Pesquisar produtos')}
          onKeyDown={(e) => { if (e.key === 'Escape') { setTexto(''); e.currentTarget.blur() } }} />
        <kbd>Ctrl K</kbd>
      </form>
      <div className="sp-topo-dir">
        <button type="button" className="sp-topo-icone" onClick={alternarTema} aria-label={escuro ? t('Modo claro') : t('Modo escuro')} title={escuro ? t('Modo claro') : t('Modo escuro')}>
          {escuro ? <IconeSol /> : <IconeLua />}
        </button>
        <button type="button" className="sp-topo-loja" onClick={abrirConta} title={t('Minha conta')}>
          <span className="sp-topo-nome">{nomeDaLoja}</span>
          <Avatar perfil={perfil} nome={nomeDaLoja || nomeUsuario} />
        </button>
      </div>
    </header>
  )
}
