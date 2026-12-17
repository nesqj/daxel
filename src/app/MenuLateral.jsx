// Barra lateral: logo, grupos do menu, Sair e a versão do app
import { t } from '../i18n.js'
import pacote from '../../package.json'
import { logoDoSistema, logoProprio, nomeDoSistema } from '../marca.js'
import { IconeMais, IconeRecolher, IconeSair, IconeSeta, IconeVoltar } from '../componentes/icones.jsx'
import LogoDx from '../componentes/LogoDx.jsx'

// item aberto com partes (Catálogo: Produtos e Categorias): as partes aparecem embaixo, como no menu da Shopify
function Item({ id, nome, icone: Icone, tambem, sub, atual, aoEscolher }) {
  const aberto = atual === id || tambem?.includes(atual)
  return (
    <>
      <button className={'item' + (aberto ? ' ativo' : '') + (aberto && sub ? ' com-sub' : '')} onClick={() => aoEscolher(id)} title={t(nome)} aria-current={aberto && !sub ? 'page' : undefined}>
        <Icone />
        <span className="rotulo">{t(nome)}</span>
      </button>
      {aberto && sub && (
        <div className="sub-itens">
          {sub.map((s) => (
            <button key={s.id} className={'sub-item' + (atual === s.id ? ' ativo' : '')} onClick={() => aoEscolher(s.id)} aria-current={atual === s.id ? 'page' : undefined}>
              <span className="rotulo">{t(s.nome)}</span>
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default function MenuLateral({ noAdmin, grupos, atual, aoEscolher, fechados, setFechados, recolhida, setRecolhida, voltarParaLoja, nomeDaLoja, sair, novoProduto }) {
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

      {novoProduto && (
        <div className="m3-fab-area">
          <button type="button" className="m3-fab" onClick={novoProduto} aria-label={t('Novo produto')} title={t('Novo produto')}><IconeMais /></button>
        </div>
      )}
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
