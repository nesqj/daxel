// Desempenho do catálogo (no Início), no jeito da página inicial da Shopify:
// um cartão com os quatro números (visitas, produtos vistos, pedidos e conversas) e, embaixo,
// o gráfico de linha do número escolhido: o período em azul e o anterior tracejado, para comparar.
// Ao lado, os produtos mais vistos. Os números vêm somados do banco; aqui só desenha.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { fotoPequena, variacao } from '../dominio/catalogo.js'
import { buscarEstatisticas } from '../casos-de-uso/estatisticas.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { IconeFoto } from './icones.jsx'

const NUMEROS = [
  { id: 'visita', nome: 'Visitas', dica: 'Vezes que abriram o catálogo' },
  { id: 'produto', nome: 'Produtos vistos', dica: 'Vezes que abriram um produto' },
  { id: 'pedido', nome: 'Pedidos enviados', dica: 'Pela sacolinha, no WhatsApp' },
  { id: 'whats', nome: 'Conversas', dica: 'Outros toques no WhatsApp' },
]

// "08/12" ou "seg., 08 de dez."
const nomeDia = (dia, longo) => new Date(dia + 'T12:00:00Z').toLocaleDateString(idioma(), longo
  ? { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' }
  : { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const numero = (n) => Number(n || 0).toLocaleString(idioma())

// topo "redondo" do eixo (1, 2, 5, 10, 20, 50...), com 3 linhas de grade
function topoDoEixo(maior) {
  if (maior <= 3) return 3
  const passo = 10 ** Math.floor(Math.log10(maior / 3))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * passo * 3 >= maior) return Math.ceil(m * passo) * 3
  return Math.ceil(maior)
}

function Variacao({ agora, antes }) {
  const v = variacao(agora, antes)
  if (v == null || v === 0) return <small className="sp-met-var igual">—</small>
  return <small className={'sp-met-var ' + (v > 0 ? 'sobe' : 'desce')}>{v > 0 ? '↗' : '↘'} {Math.abs(v)}%</small>
}

// gráfico de linha: largura medida na tela (o texto não estica); passar o mouse ou o dedo mostra o dia
function Grafico({ atual, anterior, rotulo }) {
  const caixa = useRef(null)
  const [largura, setLargura] = useState(0)
  const [foco, setFoco] = useState(null)
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => setLargura(el.clientWidth)
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const A = 220, esq = 34, dir = 8, cima = 10, baixo = 26
  const topo = topoDoEixo(Math.max(...atual.map((d) => d.total), ...anterior.map((d) => d.total)))
  const w = Math.max(0, largura - esq - dir), h = A - cima - baixo
  const n = atual.length
  const x = (i) => esq + (n > 1 ? (i / (n - 1)) * w : w / 2)
  const y = (v) => cima + h - (v / topo) * h
  const linha = (lista) => lista.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join('')
  const area = `${linha(atual)}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`
  const marcas = [0, topo / 3, (2 * topo) / 3, topo]
  // datas embaixo: todas com poucos dias e espaço; senão, o começo, o meio e o fim
  const dias = n > 10 || w < 420 ? [0, Math.floor((n - 1) / 2), n - 1] : atual.map((_, i) => i)

  function mover(e) {
    const r = caixa.current.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - esq) / (w || 1)) * (n - 1))
    setFoco(Math.min(n - 1, Math.max(0, i)))
  }

  return (
    <div ref={caixa} className="sp-graf" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setFoco(null)}>
      {largura > 0 && (
        <svg width={largura} height={A} role="img" aria-label={rotulo}>
          <defs>
            <linearGradient id="sp-graf-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--marca)" stopOpacity=".16" />
              <stop offset="1" stopColor="var(--marca)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {marcas.map((m) => (
            <g key={m}>
              <line className="sp-graf-grade" x1={esq} x2={esq + w} y1={y(m)} y2={y(m)} />
              <text className="sp-graf-txt" x={esq - 8} y={y(m) + 4} textAnchor="end">{numero(Math.round(m))}</text>
            </g>
          ))}
          {dias.map((i) => (
            <text key={i} className="sp-graf-txt" x={x(i)} y={A - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{nomeDia(atual[i].dia)}</text>
          ))}
          <path className="sp-graf-anterior" d={linha(anterior)} />
          <path d={area} fill="url(#sp-graf-area)" />
          <path className="sp-graf-linha" d={linha(atual)} />
          {foco != null && <>
            <line className="sp-graf-mira" x1={x(foco)} x2={x(foco)} y1={cima} y2={cima + h} />
            <circle className="sp-graf-ponto anterior" cx={x(foco)} cy={y(anterior[foco].total)} r="4" />
            <circle className="sp-graf-ponto" cx={x(foco)} cy={y(atual[foco].total)} r="4.5" />
          </>}
        </svg>
      )}
      {foco != null && (
        <div className={'sp-graf-dica' + (x(foco) > largura / 2 ? ' esq' : '')} style={{ left: x(foco) }}>
          <span><i className="sp-cor atual" />{nomeDia(atual[foco].dia, true)}<b>{numero(atual[foco].total)}</b></span>
          <span><i className="sp-cor anterior" />{nomeDia(anterior[foco].dia, true)}<b>{numero(anterior[foco].total)}</b></span>
        </div>
      )}
    </div>
  )
}

export default function Estatisticas({ dados, irPara, lado }) {
  const [dias, setDias] = useState(7)
  const [qual, setQual] = useState('visita')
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

  const escolhido = NUMEROS.find((n) => n.id === qual)
  return (
    <div className="sp-inicio-est">
      <div className="sp-periodo" role="group" aria-label={t('Período')}>
        {[7, 30].map((n) => <button key={n} type="button" className={dias === n ? 'on' : ''} aria-pressed={dias === n} onClick={() => setDias(n)}>{t('Últimos {n} dias', { n })}</button>)}
      </div>

      <div className="painel sp-met-cartao">
        {erro ? <p className="vazio">{t('Não foi possível carregar os números. Verifique a internet.')}</p>
          : !res ? <div className="dx-est-carregando" aria-label={t('Carregando...')}><i /><i /><i /><i /></div>
            : <>
              <div className="sp-mets" role="tablist" aria-label={t('Desempenho do catálogo')}>
                {NUMEROS.map((n) => (
                  <button key={n.id} type="button" role="tab" aria-selected={qual === n.id} className={'sp-met' + (qual === n.id ? ' on' : '')} title={t(n.dica)} onClick={() => setQual(n.id)}>
                    <small>{t(n.nome)}</small>
                    <span><b>{numero(res.totais[n.id])}</b><Variacao agora={res.totais[n.id]} antes={res.anteriores[n.id]} /></span>
                  </button>
                ))}
              </div>
              <Grafico key={dias + qual} atual={res.series[qual]} anterior={res.seriesAnteriores[qual]}
                rotulo={t('{nome} por dia nos últimos {n} dias', { nome: t(escolhido.nome), n: dias })} />
              <div className="sp-legenda">
                <span><i className="sp-cor atual" />{t('Últimos {n} dias', { n: dias })}</span>
                <span><i className="sp-cor anterior" />{t('Período anterior')}</span>
                {res.vazio && <button type="button" className="link pequeno" onClick={() => irPara('divulgar')}>{t('Ainda não há visitas. Divulgue o catálogo')}</button>}
              </div>
            </>}
      </div>

      <div className="sp-inicio-grade">
        <div className="painel sp-lista-cartao">
          <h3>{t('Produtos mais vistos')}</h3>
          {!res?.maisVistos?.length ? <p className="dx-mut sp-nada">{t('Nenhum produto foi aberto neste período.')}</p> : (
            <ol className="sp-lista">
              {res.maisVistos.map((m) => (
                <li key={m.produto.id}>
                  <span className="sp-lista-foto">{m.produto.fotos?.[0] ? <img src={urlArquivo(fotoPequena(m.produto.fotos[0]))} alt="" loading="lazy" /> : <IconeFoto />}</span>
                  <span className="sp-lista-nome">{m.produto.nome}</span>
                  <b>{t('{n} visualização(ões)', { n: numero(m.total) })}</b>
                </li>
              ))}
            </ol>
          )}
        </div>
        {lado}
      </div>
      <small className="dx-est-nota">{t('Só números, sem nenhum dado dos clientes. Quando você abre o catálogo com o painel aberto no mesmo aparelho, a visita não conta.')}</small>
    </div>
  )
}
