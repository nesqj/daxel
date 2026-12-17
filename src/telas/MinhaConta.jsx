import { useEffect, useState } from 'react'
import { Avatar } from '../componentes/Avatar.jsx'
import EditarFoto from '../componentes/EditarFoto.jsx'
import { t } from '../i18n.js'
import {
  IconeCartao, IconeCheck, IconeCobranca, IconeConfig, IconePresente, IconeDireita, IconeEscudo, IconeFechar, IconeLapis, IconeLista, IconeLoja, IconeLua, IconeSair, IconeSeta, IconeSol,
} from '../componentes/icones.jsx'
import FolhaBase from '../componentes/FolhaBase.jsx'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { cobrancaDaLoja, meuProgramaIndicacao, nomeSituacao } from '../casos-de-uso/cobranca.js'

// "Minha conta" (no mesmo jeito do Brixa): abre por cima da tela ao tocar na foto de perfil.
// Mostra quem está logado, a loja, o painel da plataforma (para o administrador) e os atalhos.
export default function MinhaConta({ perfil, nome, email, escuro, onAlternarTema, loja, nomeDaLoja, logoDaLoja, lojas, adminPlataforma, trocarFoto, irPara, onFechar, onTrocarLoja, onAdmin, onSair }) {
  const [lojasAbertas, setLojasAbertas] = useState(true)
  const [editandoFoto, setEditandoFoto] = useState(false)
  const ir = (id) => { onFechar(); irPara(id) }

  // plano da loja e programa de indicação (só aparecem quando ligados no painel da plataforma)
  const [plano, setPlano] = useState(null)
  const [indicacao, setIndicacao] = useState(null)
  useEffect(() => {
    setPlano(null); setIndicacao(null) // trocou de loja: nada da anterior fica na tela
    if (!loja?.id) return
    let vivo = true
    cobrancaDaLoja(loja.id).then((c) => vivo && setPlano(c || null), () => {})
    meuProgramaIndicacao(loja.id).then((p) => vivo && setIndicacao(p?.ligada ? p : null), () => {})
    return () => { vivo = false }
  }, [loja?.id])
  const temCobranca = plano?.ligada && plano?.plano && !plano?.isenta

  // computador: menu que abre embaixo do nome da loja, no jeito do menu da conta da Shopify
  // (a loja no alto, as outras lojas, os atalhos e, no fim, quem está logado e o Sair)
  const [suspenso] = useState(() => window.matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    if (!suspenso) return
    const tecla = (e) => { if (e.key === 'Escape') onFechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [suspenso, onFechar])
  if (suspenso) {
    const outras = lojas.filter((l) => l.id !== loja?.id)
    const nomeAtual = nomeDaLoja || loja?.nome || ''
    return (
      <div className="sp-conta-fundo" onClick={onFechar}>
        <div className="sp-conta" role="dialog" aria-label={t('Minha conta')} onClick={(e) => e.stopPropagation()}>
          {loja && (
            <div className="sp-conta-bloco">
              <div className="sp-conta-loja">
                {/* a logo da loja; sem logo, a inicial do nome */}
                {logoDaLoja
                  ? <img className="sp-conta-sigla sp-conta-logo" src={urlArquivo(logoDaLoja)} alt="" />
                  : <span className="sp-conta-sigla">{(nomeAtual.trim()[0] || '?').toUpperCase()}</span>}
                <span className="sp-conta-txt"><b>{nomeAtual}</b><small>{t('Administrador da loja')}</small></span>
                {plano && <PlanoSelo c={plano} onAbrir={temCobranca ? () => ir('plano') : null} />}
              </div>
              {outras.map((l) => (
                <button key={l.id} type="button" className="sp-conta-item" onClick={() => { onFechar(); onTrocarLoja(l) }}>
                  <IconeLoja /><span>{l.nome}{l.suspensa && <small className="bad"> · {t('Suspensa')}</small>}</span>
                </button>
              ))}
              {adminPlataforma && (
                <button type="button" className="sp-conta-item" onClick={() => { onFechar(); onAdmin() }}>
                  <IconeEscudo /><span>{t('Admin Plataforma')}</span>
                </button>
              )}
            </div>
          )}
          <div className="sp-conta-bloco">
            {loja && <button type="button" className="sp-conta-item" onClick={() => ir('informacoes')}><IconeCartao /><span>{t('Pagamentos')}</span></button>}
            {temCobranca && <button type="button" className="sp-conta-item" onClick={() => ir('plano')}><IconeCobranca /><span>{t('Plano e cobrança')}</span></button>}
            {indicacao && (
              <button type="button" className="sp-conta-item" onClick={() => ir('indicacao')}>
                <IconePresente /><span>{t('Indique e ganhe')}</span><small className="mc-item-selo">{t('{pct}% off', { pct: indicacao.desconto_pct })}</small>
              </button>
            )}
            <button type="button" className="sp-conta-item" onClick={() => ir('termos')}><IconeLista /><span>{t('Termos e políticas')}</span></button>
            <button type="button" className="sp-conta-item" onClick={() => ir('config')}><IconeConfig /><span>{t('Configurações')}</span></button>
          </div>
          <div className="sp-conta-bloco">
            <div className="sp-conta-pessoa">
              <button type="button" className="sp-conta-foto" onClick={() => setEditandoFoto(true)} aria-label={t('Editar imagem')} title={t('Editar imagem')}>
                <Avatar perfil={perfil} nome={nome} />
              </button>
              <span className="sp-conta-txt"><b>{nome}</b>{email && email !== nome && <small>{email}</small>}</span>
            </div>
            <button type="button" className="sp-conta-item" onClick={onSair}><IconeSair /><span>{t('Sair')}</span></button>
          </div>
        </div>
        {editandoFoto && <EditarFoto perfil={perfil} nome={nome} trocar={trocarFoto} onFechar={() => setEditandoFoto(false)} />}
      </div>
    )
  }

  // celular: folha que sobe por cima da tela
  return (
    <FolhaBase classeFundo="mc-fundo" classeFolha="minha-conta" rotulo={t('Minha conta')} onFechar={onFechar} lado="direita">{(fechar) => (<>
        <div className="mc-topo">
          <button className="icone-btn" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button>
          <button className="icone-btn fora-pc" onClick={() => ir('config')} aria-label={t('Configurações')}><IconeConfig /></button>
        </div>

        <div className="mc-perfil">
          <button className="mc-foto" onClick={() => setEditandoFoto(true)} aria-label={t('Editar imagem')}>
            <Avatar perfil={perfil} nome={nome} grande />
            <span className="mc-lapis"><IconeLapis /></span>
          </button>
          <b className="mc-nome">{nome}</b>
          {email && email !== nome && <small className="mc-email">{email}</small>}
          {loja && (
            <div className="mc-selos">
              <span className="mc-papel">{t('Administrador da loja')}</span>
              {plano && <PlanoSelo c={plano} onAbrir={temCobranca ? () => ir('plano') : null} />}
            </div>
          )}
        </div>

        {lojas.length > 0 && (
          <>
            <button className="mc-secao" onClick={() => setLojasAbertas(!lojasAbertas)}>
              <span>{t('Suas lojas')}</span><IconeSeta aberto={lojasAbertas} />
            </button>
            {lojasAbertas && (
              <div className="mc-lojas">
                {lojas.map((l) => (
                  <button key={l.id} className={'mc-loja' + (l.id === loja?.id ? ' ativa' : '')} onClick={() => { if (l.id !== loja?.id) { onFechar(); onTrocarLoja(l) } }}>
                    <span className="mc-loja-icone"><IconeLoja /></span>
                    <span className="mc-loja-txt"><b>{l.id === loja?.id && nomeDaLoja ? nomeDaLoja : l.nome}</b><small>{t('Administrador da loja')}{l.suspensa ? <span className="bad"> · {t('Suspensa')}</span> : null}</small></span>
                    {l.id === loja?.id && <span className="mc-ok"><IconeCheck /></span>}
                  </button>
                ))}
                {adminPlataforma && (
                  <button className="mc-loja mc-loja-nova" onClick={() => { onFechar(); onAdmin() }}>
                    <span className="mc-loja-icone"><IconeEscudo /></span>
                    <span className="mc-loja-txt"><b>{t('Admin Plataforma')}</b><small>{t('Gerenciar lojas')}</small></span>
                    <IconeDireita />
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {editandoFoto && <EditarFoto perfil={perfil} nome={nome} trocar={trocarFoto} onFechar={() => setEditandoFoto(false)} />}

        <div className="mc-menu">
          {/* modo escuro: liga e desliga na hora (no computador fica no botão do topo) */}
          <button className="mc-item mc-tema fora-pc" role="switch" aria-checked={!!escuro} onClick={onAlternarTema}>
            <span className="mc-tema-icone">{escuro ? <IconeLua /> : <IconeSol />}</span>
            <span className="mc-tema-txt"><b>{t('Modo escuro')}</b><small>{t('Alternar aparência do app')}</small></span>
            <span className={'chave-tema' + (escuro ? ' ligada' : '')} aria-hidden="true"><i /></span>
          </button>
          {/* Pagamentos também aqui: no celular não está na barra de baixo */}
          {loja && (
            <button className="mc-item" onClick={() => ir('informacoes')}>
              <IconeCartao /><span>{t('Pagamentos')}</span><IconeDireita />
            </button>
          )}
          {temCobranca && (
            <button className="mc-item" onClick={() => ir('plano')}>
              <IconeCobranca /><span>{t('Plano e cobrança')}</span><IconeDireita />
            </button>
          )}
          {indicacao && (
            <button className="mc-item" onClick={() => ir('indicacao')}>
              <IconePresente /><span>{t('Indique e ganhe')}</span>
              <small className="mc-item-selo">{t('{pct}% off', { pct: indicacao.desconto_pct })}</small><IconeDireita />
            </button>
          )}
          <button className="mc-item" onClick={() => ir('termos')}>
            <IconeLista /><span>{t('Termos e políticas')}</span><IconeDireita />
          </button>
          {/* computador: Configurações fica aqui (no celular, na engrenagem do topo) */}
          <button className="mc-item so-pc" onClick={() => ir('config')}>
            <IconeConfig /><span>{t('Configurações')}</span><IconeDireita />
          </button>
          <button className="mc-item mc-sair" onClick={onSair}>
            <IconeSair /><span>{t('Sair')}</span>
          </button>
        </div>
    </>)}</FolhaBase>
  )
}

// selo "Meu plano" (embaixo do papel): o plano e, se tiver, o que importa agora (teste, atraso...)
function PlanoSelo({ c, onAbrir }) {
  const dias = (d) => Math.ceil((new Date(d) - Date.now()) / 86400000)
  const s = c.situacao
  const nome = c.plano && !c.isenta && c.ligada ? c.plano.nome : t('Grátis')
  let extra = '', dica = t('Meu plano'), ruim = false
  if (c.isenta) dica = t('Isenta de pagamento')
  else if (!c.ligada) dica = t('Sem cobrança no momento')
  else if (s === 'teste' && c.teste_ate) { const n = dias(c.teste_ate); extra = n > 0 ? t('teste: {n} dia(s)', { n }) : t('teste termina hoje') }
  else if (s === 'em_dia' && c.pago_ate) { const n = dias(c.pago_ate); dica = n > 0 ? t('Renova em {n} dia(s)', { n }) : t('Renova hoje') }
  else if (['atrasada', 'suspensa', 'aguardando'].includes(s)) { extra = nomeSituacao(s); ruim = true }
  const Tag = onAbrir ? 'button' : 'span' // sem página de cobrança para abrir: só mostra
  return (
    <Tag className={'mc-plano' + (ruim ? ' ruim' : '')} onClick={onAbrir || undefined} title={dica}>
      <IconeCobranca />{nome}{extra && <small> · {extra}</small>}
    </Tag>
  )
}
