// Menu lateral do celular no jeito da Apple: arrastando para a esquerda (no menu ou no escuro ao lado)
// ele acompanha o dedo; ao soltar, segue na velocidade do gesto: fecha se passar da metade, senão volta
// com uma mola, sem quicar. Dá para pegar o menu no meio do movimento.
import { useEffect } from 'react'
import { mola, projetar } from '../componentes/useFolhaMovel.js'

const celular = () => window.matchMedia('(max-width: 767px)').matches

export function useMenuArrastavel(aberto, fechar) {
  useEffect(() => {
    const menu = document.querySelector('.lateral')
    const fundo = document.querySelector('.fundo-menu')
    const limpar = () => {
      for (const el of [menu, fundo]) { if (el) { el.style.transform = ''; el.style.transition = ''; el.style.opacity = '' } }
    }
    limpar() // abriu ou fechou pelo botão: o CSS cuida do movimento
    if (!aberto || !menu || !celular()) return

    let parar = null, inicio = null, arrastando = false, desistiu = false, base = 0, hist = []
    const largura = () => menu.getBoundingClientRect().width
    const onde = () => new DOMMatrixReadOnly(getComputedStyle(menu).transform).m41
    const mover = (p) => {
      menu.style.transition = 'none'
      menu.style.transform = `translateX(${p}px)`
      if (fundo) { fundo.style.transition = 'none'; fundo.style.opacity = String(Math.max(0, Math.min(1, 1 + p / largura()))) }
    }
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
        // só assume se o gesto for de lado e para a esquerda; senão é rolagem do menu
        if (Math.abs(dx) <= Math.abs(dy) || dx > 0) { desistiu = true; return }
        arrastando = true
        parar?.()
        base = onde() // pega o menu de onde ele está (até no meio da animação de abrir)
        inicio.x = x
      }
      e.preventDefault()
      let p = base + (x - inicio.x)
      if (p > 0) p = (p * 0.55 * 40) / (40 + 0.55 * p) // para a direita não há mais nada: resiste
      mover(p)
      hist.push({ p, t: performance.now() })
      if (hist.length > 6) hist.shift()
    }
    const fim = () => {
      if (!arrastando) { inicio = null; return }
      arrastando = false; inicio = null
      const ult = hist[hist.length - 1], pri = hist.find((h) => ult.t - h.t <= 100) || hist[0]
      // (se o dedo parou antes de soltar, não há velocidade)
      const v = ult && pri && ult.t > pri.t && performance.now() - ult.t < 100 ? ((ult.p - pri.p) / (ult.t - pri.t)) * 1000 : 0 // px/s
      const p = onde(), w = largura()
      if (p + projetar(v) < -w / 2) parar = mola({ de: p, para: -w, velocidade: Math.min(v, 0), resposta: 0.28, tolerancia: 3, aoMudar: mover, aoFim: fechar })
      else parar = mola({ de: p, para: 0, velocidade: v, resposta: 0.3, aoMudar: mover, aoFim: limpar })
    }
    const alvos = [menu, fundo].filter(Boolean)
    for (const el of alvos) {
      el.addEventListener('touchstart', ini, { passive: true })
      el.addEventListener('touchmove', mov, { passive: false })
      el.addEventListener('touchend', fim)
      el.addEventListener('touchcancel', fim)
    }
    return () => {
      parar?.()
      for (const el of alvos) {
        el.removeEventListener('touchstart', ini); el.removeEventListener('touchmove', mov)
        el.removeEventListener('touchend', fim); el.removeEventListener('touchcancel', fim)
      }
    }
  }, [aberto]) // eslint-disable-line react-hooks/exhaustive-deps
}
