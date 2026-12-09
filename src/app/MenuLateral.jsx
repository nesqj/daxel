// Barra lateral: logo, grupos do menu, Sair e a versão do app
import { t } from '../i18n.js'
import pacote from '../../package.json'
import { logoDoSistema, logoProprio, nomeDoSistema } from '../marca.js'
import { IconeRecolher, IconeSair, IconeSeta, IconeVoltar } from '../componentes/icones.jsx'
import LogoDx from '../componentes/LogoDx.jsx'

function Item({ id, nome, icone: Icone, tambem, atual, aoEscolher }) {
  return (
    <button className={'item' + (atual === id || tambem?.includes(atual) ? ' ativo' : '')} onClick={() => aoEscolher(id)} title={t(nome)}>
      <Icone />
      <span className="rotulo">{t(nome)}</span>
    </button>
  )
}

export default function MenuLateral({ noAdmin, grupos, atual, aoEscolher, fechados, setFechados, recolhida, setRecolhida, voltarParaLoja, nomeDaLoja, sair }) {
  return (
    <aside className="lateral">
      <div className="topo">
        <div className="logo">
          {noAdmin ? (
            <>
              <img className="logo-img" src={logoDoSistema()} alt="" />
              <span className="rotulo logo-admin"><small>{nomeDoSistema()}</small><b>{t('Admin Plataforma')}</b></span>
            </>
          ) : logoProprio() ? <><img className="logo-img" src={logoProprio()} alt="" /><span className="rotulo">{nomeDoSistema()}</span></> : <LogoDx titulo={nomeDoSistema()} />}
        </div>
        <button className="icone-btn so-desktop" onClick={() => setRecolhida(!recolhida)} title={t('Recolher menu')}>
          <IconeRecolher recolhido={recolhida} />
        </button>
      </div>

      <nav>
        {grupos.map((g) => (
          <div key={g.nome || 'soltos'} className={'grupo' + (g.nome ? '' : ' soltos')}>
            {g.nome && <button className="grupo-titulo" onClick={() => setFechados({ ...fechados, [g.nome]: !fechados[g.nome] })}>
              <span className="rotulo">{t(g.nome)}</span>
              <IconeSeta aberto={!fechados[g.nome]} />
            </button>}
            {(!g.nome || !fechados[g.nome]) && g.itens.map((i) => <Item key={i.id} {...i} atual={atual} aoEscolher={aoEscolher} />)}
          </div>
        ))}
      </nav>

      <div className="rodape-lateral">
        {noAdmin && voltarParaLoja && (
          <button className="item" onClick={voltarParaLoja} title={t('Voltar para a loja')}>
            <IconeVoltar />
            <span className="rotulo">{t('Voltar para {loja}', { loja: nomeDaLoja })}</span>
          </button>
        )}
        <button className="item" onClick={sair} title={t('Sair')}>
          <IconeSair />
          <span className="rotulo">{t('Sair')}</span>
        </button>
        <div className="versao rotulo">{t('Versão')} {pacote.version}</div>
      </div>
    </aside>
  )
}
