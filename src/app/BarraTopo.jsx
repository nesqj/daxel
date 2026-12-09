// Barra do topo: foto (abre Minha conta) no celular, título da tela, botão do tema e quem está logado
import { t } from '../i18n.js'
import { Avatar } from '../componentes/Avatar.jsx'
import { IconeLua, IconeMenu, IconeSol } from '../componentes/icones.jsx'

export default function BarraTopo({ noAdmin, titulo, escuro, alternarTema, nomeUsuario, perfil, abrirMenu, abrirConta }) {
  return (
    <header className="barra-topo">
      {noAdmin
        ? <button className="icone-btn so-celular" onClick={abrirMenu} title={t('Abrir menu')}><IconeMenu /></button>
        : <button className="foto-topo so-celular" onClick={abrirConta} aria-label={t('Minha conta')}><Avatar perfil={perfil} nome={nomeUsuario} /></button>}
      <h1>{titulo}</h1>
      <button className="icone-btn tema-topo so-desktop" onClick={alternarTema} aria-label={escuro ? t('Modo claro') : t('Modo escuro')} title={escuro ? t('Modo claro') : t('Modo escuro')}>
        {escuro ? <IconeSol /> : <IconeLua />}
      </button>
      {nomeUsuario && (
        <button className="usuario so-desktop" onClick={abrirConta} title={t('Minha conta')}>
          <Avatar perfil={perfil} nome={nomeUsuario} />
          <span className="usuario-nome">{nomeUsuario}</span>
        </button>
      )}
    </header>
  )
}
