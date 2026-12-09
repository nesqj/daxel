// Computador (listas com o detalhe ao lado): o painel da direita antes de escolher um item, e o botão de fechar o detalhe.
import { t } from '../i18n.js'
import { IconeFechar } from './icones.jsx'

export function PainelVazio({ icone: Icone, titulo, texto }) {
  return (
    <div className="painel md-detalhe md-vazio">
      {Icone && <span className="md-vazio-icone"><Icone /></span>}
      <b>{titulo}</b>
      <small>{texto}</small>
    </div>
  )
}

export function FecharDetalhe({ onClick }) {
  return <button type="button" className="in-icone md-fechar" onClick={onClick} aria-label={t('Fechar')} title={t('Fechar')}><IconeFechar /></button>
}
