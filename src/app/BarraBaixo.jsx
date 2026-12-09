// Barra de baixo no celular: as abas principais + o botão "+ Produto" em destaque
import { t } from '../i18n.js'
import { IconeMais } from '../componentes/icones.jsx'
import { BARRA_BAIXO, todosOsItens } from './menu.js'

export default function BarraBaixo({ aba, irPara, novoProduto }) {
  const itens = BARRA_BAIXO.map((id) => todosOsItens().find((i) => i.id === id))
  return (
    <nav className="barra-baixo so-celular">
      {itens.map(({ id, nome, icone: Icone, tambem }) => (
        <button key={id} className={'bb-item' + (aba === id || tambem?.includes(aba) ? ' ativo' : '')} onClick={() => irPara(id)}>
          <Icone /><span>{t(nome)}</span>
        </button>
      ))}
      <button className="bb-vender" onClick={novoProduto} aria-label={t('Novo produto')}>
        <IconeMais /><span>{t('Produto')}</span>
      </button>
    </nav>
  )
}
