import { useEffect, useState } from 'react'
import { aviso } from '../componentes/avisos-tela.jsx'
import * as Org from '../casos-de-uso/cobranca.js'
import { t } from '../i18n.js'
import { brl, dataTs } from '../formato.js'
import { nomeDoSistema } from '../marca.js'

// "Indique e ganhe" (aba própria, aberta pela Minha conta): o link de indicação da loja e o que ela já ganhou.
// Só aparece quando o programa está ligado no painel da plataforma.
export default function Indicacao({ lojaId, pagina }) {
  const [p, setP] = useState(undefined)
  useEffect(() => { Org.meuProgramaIndicacao(lojaId).then(setP, () => setP(null)) }, [lojaId])
  if (p === undefined) return pagina ? <p className="vazio">{t('Carregando...')}</p> : null
  if (!p?.ligada) return pagina ? <div className="painel"><p className="vazio">{t('O programa de indicação não está disponível agora.')}</p></div> : null

  const link = `${window.location.origin}/?indicacao=${p.codigo}`
  const msg = t('Uso o {app} para montar o catálogo da minha loja e receber pedidos pelo WhatsApp. Crie o seu pelo meu link: {link}', { app: nomeDoSistema(), link })
  async function copiar() {
    try { await navigator.clipboard.writeText(link); aviso.ok(t('Link copiado.')) } catch { aviso.alerta(t('Não deu para copiar. Selecione o link e copie.')) }
  }
  const assinaram = p.indicadas.filter((x) => x.pagou).length
  const usados = p.creditos.filter((c) => c.usado_em).length
  const esperando = p.creditos.length - usados

  return (
    <div className="ind">
      <div className="ind-topo">
        <span className="ind-selo">%</span>
        <span className="ind-txt">
          <b>{t('Indique e ganhe {pct}% de desconto', { pct: p.desconto_pct })}</b>
          <small>{t('Para cada loja que assinar pelo seu link, você ganha {pct}% de desconto em uma mensalidade. Os descontos acumulam, um por mês.', { pct: p.desconto_pct })}
            {p.limite ? ' ' + t('Até {n} descontos.', { n: p.limite }) : ''}</small>
        </span>
      </div>
      <div className="ind-link">
        <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label={t('Seu link de indicação')} />
      </div>
      <div className="ind-botoes">
        <button onClick={copiar}>{t('Copiar link')}</button>
        <a className="botao sec" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">{t('Mandar no WhatsApp')}</a>
      </div>
      <div className="ind-numeros">
        <span><b>{p.indicadas.length}</b><small>{t('Indicadas')}</small></span>
        <span><b>{assinaram}</b><small>{t('Assinaram')}</small></span>
        <span><b>{esperando}</b><small>{t('Descontos a usar')}</small></span>
        <span><b>{usados}</b><small>{t('Descontos usados')}</small></span>
      </div>
      {p.indicadas.length > 0 && (
        <div className="ind-lista">
          {p.indicadas.map((x, k) => {
            const c = p.creditos.find((y) => y.loja === x.nome)
            return (
              <div key={k} className="ind-item">
                <span><b>{x.nome}</b><small>{t('Indicada em {data}', { data: dataTs(x.desde) })}</small></span>
                <span className={'cb-selo ' + (c?.usado_em ? 'ok' : x.pagou ? 'ok' : '')}>
                  {c?.usado_em ? t('Desconto usado') + (c.valor_centavos ? ' · ' + brl(c.valor_centavos / 100) : '')
                    : c?.aplicado_em ? t('Desconto na próxima mensalidade')
                      : c ? t('Desconto garantido')
                        : x.pagou ? t('Assinou') : t('Esperando assinar')}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
