// Linha de lista que desliza para o lado (igual ao Mail do iPhone): arrastando para a esquerda aparecem
// botões como Editar e Excluir. A linha acompanha o dedo; ao soltar, segue na velocidade do gesto e fica
// aberta (se passou da metade dos botões) ou volta, com uma mola, sem quicar.
// Só uma linha fica aberta por vez; tocar na linha aberta (ou em qualquer outro lugar) fecha.
// acoes: [{ rotulo, tipo: 'perigo' | 'ok' | 'neutro', aoTocar }] ou com href (link, ex.: WhatsApp)
import { useEffect, useRef, useState } from 'react'
import { mola, projetar } from './useFolhaMovel.js'

let abertaAgora = null // a linha aberta no momento (fecha quando outra abre)

// linha aberta: tocar fora dela fecha. Um ouvinte só para todas as linhas (não um por linha)
let ouvindoFora = false
function ouvirFora() {
  if (ouvindoFora) return
  ouvindoFora = true
  document.addEventListener('touchstart', (e) => {
    const a = abertaAgora
    if (a && a.p !== 0 && !a.el?.contains(e.target)) a.fechar?.()
  }, { passive: true })
}

export default function LinhaDeslizante({ acoes = [], children }) {
  const caixa = useRef(null)
  const frente = useRef(null)
  const botoes = useRef(null)
  const [aberta, setAberta] = useState(false)
  const estado = useRef({ p: 0, parar: null, fechar: null })
  const tem = acoes.length > 0

  useEffect(() => {
    if (!tem) return
    const el = caixa.current, fr = frente.current
    const s = estado.current
    s.el = el
    ouvirFora()
    const largura = () => botoes.current?.offsetWidth || 0
    const mover = (p) => { s.p = p; fr.style.transform = p ? `translateX(${p}px)` : '' }
    const ir = (para, v = 0) => {
      s.parar?.()
      const abrir = para !== 0
      if (abrir) { if (abertaAgora && abertaAgora !== s) abertaAgora.fechar(); abertaAgora = s } else if (abertaAgora === s) abertaAgora = null
      setAberta(abrir)
      s.parar = mola({ de: s.p, para, velocidade: v, resposta: 0.32, aoMudar: mover, aoFim: () => { if (!abrir) el.classList.remove('mostrando') } })
    }
    s.fechar = () => ir(0)

    let inicio = null, arrastando = false, desistiu = false, base = 0, hist = []
    const ini = (e) => {
      if (e.touches.length !== 1) return
      inicio = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      arrastando = false; desistiu = false; hist = []
    }
    const mov = (e) => {
      if (!inicio || desistiu) return
      const x = e.touches[0].clientX, dx = x - inicio.x, dy = e.touches[0].clientY - inicio.y
      if (!arrastando) {
        if (Math.hypot(dx, dy) < 8) return
        // de lado: é com a linha; para cima/baixo: é a rolagem da lista
        if (Math.abs(dx) <= Math.abs(dy)) { desistiu = true; return }
        arrastando = true
        s.parar?.()
        if (abertaAgora && abertaAgora !== s) abertaAgora.fechar()
        base = s.p // pega a linha de onde ela está (até no meio do movimento)
        inicio.x = x
        el.classList.add('mostrando', 'arrastando')
      }
      e.preventDefault()
      const w = largura()
      let p = base + (x - inicio.x)
      // além do fim (para a direita, ou além dos botões): resiste aos poucos
      if (p > 0) p = (p * 0.55 * 40) / (40 + 0.55 * p)
      else if (p < -w) { const o = -w - p; p = -w - (o * 0.55 * 60) / (60 + 0.55 * o) }
      mover(p)
      hist.push({ p, t: performance.now() })
      if (hist.length > 6) hist.shift()
    }
    const fim = () => {
      if (!arrastando) { inicio = null; return }
      arrastando = false; inicio = null
      el.classList.remove('arrastando')
      s.arrastou = true // o toque que termina o arrasto não conta como clique na linha
      setTimeout(() => { s.arrastou = false }, 50)
      const ult = hist[hist.length - 1], pri = hist.find((h) => ult.t - h.t <= 100) || hist[0]
      const v = ult.t > pri.t && performance.now() - ult.t < 100 ? ((ult.p - pri.p) / (ult.t - pri.t)) * 1000 : 0
      const w = largura()
      ir(s.p + projetar(v) < -w / 2 ? -w : 0, v)
    }

    el.addEventListener('touchstart', ini, { passive: true })
    el.addEventListener('touchmove', mov, { passive: false })
    el.addEventListener('touchend', fim)
    el.addEventListener('touchcancel', fim)
    return () => {
      s.parar?.()
      if (abertaAgora === s) abertaAgora = null
      el.removeEventListener('touchstart', ini); el.removeEventListener('touchmove', mov)
      el.removeEventListener('touchend', fim); el.removeEventListener('touchcancel', fim)
    }
  }, [tem])

  if (!tem) return children

  // linha aberta: o toque nela só fecha (não abre os detalhes)
  const naFrente = (e) => {
    const s = estado.current
    if (s.arrastou || s.p !== 0) { e.preventDefault(); e.stopPropagation(); if (!s.arrastou) s.fechar?.() }
  }
  const tocar = (a) => () => { estado.current.fechar?.(); a.aoTocar?.() }

  return (
    <div className="ld" ref={caixa}>
      <div className="ld-acoes" ref={botoes} inert={!aberta}>
        {acoes.map((a) => a.href
          ? <a key={a.rotulo} className={'ld-acao ' + (a.tipo || 'neutro')} href={a.href} target="_blank" rel="noreferrer" onClick={() => estado.current.fechar?.()}>{a.rotulo}</a>
          : <button key={a.rotulo} type="button" className={'ld-acao ' + (a.tipo || 'neutro')} onClick={tocar(a)}>{a.rotulo}</button>)}
      </div>
      <div className="ld-frente" ref={frente} onClickCapture={naFrente}>{children}</div>
    </div>
  )
}
