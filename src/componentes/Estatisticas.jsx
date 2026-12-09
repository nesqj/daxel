// Desempenho do catálogo (no Início): visitas, produtos vistos, pedidos e conversas no WhatsApp,
// comparados com o período anterior, as visitas dia a dia e os produtos mais vistos.
// Os números vêm somados do banco; aqui só desenha.
import { useEffect, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { variacao } from '../dominio/catalogo.js'
import { buscarEstatisticas } from '../casos-de-uso/estatisticas.js'

const NUMEROS = [
  { id: 'visita', nome: 'Visitas', dica: 'Vezes que abriram o catálogo' },
  { id: 'produto', nome: 'Produtos vistos', dica: 'Vezes que abriram um produto' },
  { id: 'pedido', nome: 'Pedidos enviados', dica: 'Pela sacolinha, no WhatsApp' },
  { id: 'whats', nome: 'Conversas', dica: 'Outros toques no WhatsApp' },
]

// "seg., 08/12"
const nomeDia = (dia, longo) => new Date(dia + 'T12:00:00Z').toLocaleDateString(idioma(), longo
  ? { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' }
  : { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

function Variacao({ agora, antes }) {
  const v = variacao(agora, antes)
  if (v == null) return null // sem números do período anterior para comparar
  if (v === 0) return <small className="dx-est-var">= {t('igual ao período anterior')}</small>
  return <small className={'dx-est-var ' + (v > 0 ? 'sobe' : 'desce')}>{v > 0 ? '↑' : '↓'} {Math.abs(v)}% <span>{t('vs. período anterior')}</span></small>
}

// visitas por dia: barras finas, uma cor só; passar o mouse (ou tocar) mostra o dia e o número
function Grafico({ visitas }) {
  const [foco, setFoco] = useState(null)
  const maior = Math.max(1, ...visitas.map((v) => v.total))
  const meio = Math.floor(visitas.length / 2)
  return (
    <div className="dx-est-grafico" onMouseLeave={() => setFoco(null)}>
      <div className="dx-est-barras" role="list" aria-label={t('Visitas por dia')}>
        {visitas.map((v, i) => (
          <div key={v.dia} role="listitem" tabIndex={0} className={'dx-est-col' + (foco === i ? ' foco' : '')}
            aria-label={`${nomeDia(v.dia, true)}: ${t('{n} visita(s)', { n: v.total })}`}
            onMouseEnter={() => setFoco(i)} onFocus={() => setFoco(i)} onBlur={() => setFoco(null)} onClick={() => setFoco(foco === i ? null : i)}>
            <i style={{ height: v.total ? Math.max(4, (v.total / maior) * 100) + '%' : 0 }} />
            {foco === i && (
              <span className={'dx-est-dica' + (i < 3 ? ' esq' : i > visitas.length - 4 ? ' dir' : '')}>
                <b>{t('{n} visita(s)', { n: v.total })}</b><small>{nomeDia(v.dia, true)}</small>
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="dx-est-eixo" aria-hidden="true">
        <span>{nomeDia(visitas[0].dia)}</span>
        {visitas.length > 10 && <span>{nomeDia(visitas[meio].dia)}</span>}
        <span>{t('hoje')}</span>
      </div>
    </div>
  )
}

export default function Estatisticas({ dados, irPara }) {
  const [dias, setDias] = useState(7)
  const [res, setRes] = useState(null) // null = carregando
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let vivo = true
    setErro(false)
    buscarEstatisticas(dados, dias)
      .then((r) => { if (vivo) setRes(r) })
      .catch(() => { if (vivo) setErro(true) })
    return () => { vivo = false }
  }, [dados, dias])

  const maiorProduto = Math.max(1, ...(res?.maisVistos || []).map((m) => m.total))

  return (
    <div className="painel dx-est">
      <div className="painel-titulo inicio-titulo dx-est-topo">
        <h3>{t('Desempenho do catálogo')}</h3>
        <div className="an-pilulas">
          {[7, 30].map((n) => <button key={n} className={dias === n ? 'on' : ''} onClick={() => setDias(n)}>{t('{n} dias', { n })}</button>)}
        </div>
      </div>

      {erro ? <p className="vazio">{t('Não foi possível carregar os números. Verifique a internet.')}</p>
        : !res ? <div className="dx-est-carregando" aria-label={t('Carregando...')}><i /><i /><i /><i /></div>
          : res.vazio ? (
            <div className="dx-est-vazio">
              <b>{t('Ainda não há visitas')}</b>
              <p>{t('Os números aparecem aqui quando os clientes abrirem o seu catálogo. Mande o link para eles!')}</p>
              <button onClick={() => irPara('divulgar')}>{t('Divulgar o catálogo')}</button>
            </div>
          ) : (
            <>
              <div className="dx-est-numeros">
                {NUMEROS.map((n) => (
                  <div key={n.id} className="dx-est-num" title={t(n.dica)}>
                    <small>{t(n.nome)}</small>
                    <b>{res.totais[n.id].toLocaleString(idioma())}</b>
                    <Variacao agora={res.totais[n.id]} antes={res.anteriores[n.id]} />
                  </div>
                ))}
              </div>

              <div className="dx-est-partes">
                <div>
                  <h4 className="dx-est-h4">{t('Visitas por dia')}</h4>
                  <Grafico key={dias} visitas={res.visitas} />
                </div>
                <div>
                  <h4 className="dx-est-h4">{t('Produtos mais vistos')}</h4>
                  {res.maisVistos.length === 0 ? <p className="dx-mut dx-est-nada">{t('Nenhum produto foi aberto neste período.')}</p> : (
                    <div className="dx-barras">
                      {res.maisVistos.map((m) => (
                        <div key={m.produto.id} className="dx-barras-linha">
                          <span className="dx-barras-nome">{m.produto.nome}</span>
                          <span className="dx-barras-trilho"><i style={{ width: (m.total / maiorProduto) * 100 + '%' }} /></span>
                          <b>{m.total}</b>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
      <small className="dx-est-nota">{t('Só números, sem nenhum dado dos clientes. Quando você abre o catálogo com o painel aberto no mesmo aparelho, a visita não conta.')}</small>
    </div>
  )
}
