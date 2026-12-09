// Puxar a tela para baixo para atualizar (celular), igual ao iPhone: com a página no topo, puxando para baixo
// aparece uma bolinha que acompanha o dedo (com resistência). Soltando depois do ponto, ela gira enquanto
// busca as novidades; soltando antes, só volta. Não vale dentro das janelas que sobem de baixo, do menu,
// do Jorgin e das confirmações (lá, puxar para baixo tem outro uso).
import { useEffect, useRef } from 'react'
import { mola } from '../componentes/useFolhaMovel.js'

const celular = () => window.matchMedia('(max-width: 767px)').matches
const FORA = '.notif-fundo, .dialogo-fundo, .as-janela, .lateral, .fundo-menu, .bp-lista, input, textarea, select'
const PONTO = 60 // quanto a bolinha desce para valer (o dedo puxa uns 136 px)

// algum pedaço entre o dedo e a página está rolado para baixo? (então o gesto é rolagem dele)
function roladoAcima(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return true
  return false
}

export default function PuxarAtualizar({ aoAtualizar }) {
  const bola = useRef(null)
  const atualizar = useRef(aoAtualizar)
  atualizar.current = aoAtualizar

  useEffect(() => {
    const el = bola.current
    let inicio = null, puxando = false, desistiu = false, ocupado = false, d = 0, parar = null
    const mostrar = (x) => {
      d = x
      const p = Math.min(1, x / PONTO)
      el.style.transform = `translate(-50%, ${x - 48}px) rotate(${p * 270}deg)`
      el.style.opacity = String(Math.min(1, x / 40))
      el.classList.toggle('pronto', x >= PONTO)
    }
    const voltar = () => { parar = mola({ de: d, para: 0, resposta: 0.3, tolerancia: 1, aoMudar: mostrar, aoFim: () => el.classList.remove('visivel', 'girando') }) }

    const ini = (e) => {
      if (ocupado || !celular() || e.touches.length !== 1 || window.scrollY > 0) return
      if (e.target.closest?.(FORA) || roladoAcima(e.target)) return
      inicio = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      puxando = false; desistiu = false
    }
    const mov = (e) => {
      if (!inicio || desistiu) return
      const dx = e.touches[0].clientX - inicio.x, dy = e.touches[0].clientY - inicio.y
      if (!puxando) {
        if (Math.hypot(dx, dy) < 8) return
        if (dy <= 0 || Math.abs(dx) > dy || window.scrollY > 0) { desistiu = true; return }
        puxando = true
        parar?.()
        inicio.y = e.touches[0].clientY
        el.classList.add('visivel')
      }
      e.preventDefault()
      const y = Math.max(0, e.touches[0].clientY - inicio.y)
      mostrar((y * 0.55 * 300) / (300 + 0.55 * y)) // resistência: quanto mais puxa, menos anda
    }
    const fim = async () => {
      if (!puxando) { inicio = null; return }
      puxando = false; inicio = null
      if (d < PONTO) return voltar()
      // passou do ponto: fica girando no lugar enquanto atualiza
      ocupado = true
      parar = mola({ de: d, para: PONTO, resposta: 0.25, tolerancia: 1, aoMudar: mostrar })
      el.classList.add('girando')
      navigator.vibrate?.(8)
      const espera = new Promise((r) => setTimeout(r, 600)) // gira pelo menos um pouco, para se ver que atualizou
      try { await Promise.all([atualizar.current(), espera]) } finally {
        ocupado = false
        parar?.()
        voltar()
      }
    }
    document.addEventListener('touchstart', ini, { passive: true })
    document.addEventListener('touchmove', mov, { passive: false })
    document.addEventListener('touchend', fim)
    document.addEventListener('touchcancel', fim)
    return () => {
      parar?.()
      document.removeEventListener('touchstart', ini); document.removeEventListener('touchmove', mov)
      document.removeEventListener('touchend', fim); document.removeEventListener('touchcancel', fim)
    }
  }, [])

  return (
    <div ref={bola} className="pxa" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v4.5h-4.5" />
      </svg>
    </div>
  )
}
