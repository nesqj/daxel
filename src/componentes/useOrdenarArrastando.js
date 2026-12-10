// Mudar a ordem arrastando (ex.: as miniaturas dos banners), com mouse ou com o dedo.
// - Mouse: arrasta depois de mover uns pixels (um clique simples continua sendo clique).
// - Dedo: segura um instante e arrasta (encostar e mexer logo é rolar a página, como sempre).
// A miniatura acompanha o ponteiro 1:1; as outras abrem espaço na hora. Ao soltar, ela vai para a vaga
// com uma mola, sem quicar, no mesmo embalo do gesto. Com "reduzir movimento" ligado, só troca de lugar.
import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { mola } from './useFolhaMovel.js'

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const LIMIAR = 8 // px antes de começar a arrastar (mouse) ou de desistir do toque longo (dedo)
const ESPERA_TOQUE = 280 // ms segurando o dedo para começar a arrastar
const ESCALA = 1.05 // a miniatura "levanta" um pouco enquanto está na mão

// quantos: quantos itens dá para arrastar; aoMover(de, para): grava a nova ordem
export function useOrdenarArrastando(quantos, aoMover) {
  const itens = useRef([])
  itens.current.length = quantos
  const aoMoverRef = useRef(aoMover)
  aoMoverRef.current = aoMover
  const ocupado = useRef(false) // arrastando ou terminando a animação
  const ignorarClique = useRef(false)

  function limpar(s) {
    for (const el of itens.current) {
      if (!el) continue
      el.style.transform = ''; el.style.transition = ''; el.style.zIndex = ''
      el.classList.remove('arrastando')
    }
    s?.trilho?.classList.remove('ordenando')
  }

  function comecar(s) {
    s.ativo = true
    s.vagas = itens.current.map((el) => el.getBoundingClientRect())
    const el = itens.current[s.i]
    el.classList.add('arrastando')
    el.style.zIndex = '2'
    el.style.transition = 'none'
    navigator.vibrate?.(8)
    // faixa que rola para o lado (celular): chegando perto da beirada, ela rola sozinha
    const trilho = el.parentElement
    if (trilho && trilho.scrollWidth > trilho.clientWidth + 1) {
      s.trilho = trilho
      s.rolagem0 = trilho.scrollLeft
      // limite medido antes de mexer: a miniatura na mão não "estica" a faixa para o vazio
      s.rolagemMax = trilho.scrollWidth - trilho.clientWidth
      trilho.classList.add('ordenando')
      const rolar = () => {
        if (!s.ativo) return
        const b = trilho.getBoundingClientRect(), borda = 56
        const v = s.px < b.left + borda ? -(b.left + borda - s.px) / 5 : s.px > b.right - borda ? (s.px - (b.right - borda)) / 5 : 0
        if (v) {
          const antes = trilho.scrollLeft
          trilho.scrollLeft = Math.max(0, Math.min(s.rolagemMax, antes + Math.max(-14, Math.min(14, v))))
          if (trilho.scrollLeft !== antes) mover(s, s.px, s.py)
        }
        s.quadro = requestAnimationFrame(rolar)
      }
      s.quadro = requestAnimationFrame(rolar)
    }
  }

  function mover(s, x, y) {
    s.px = x
    s.py = y
    // tudo é medido na posição do começo do gesto: o quanto a faixa já rolou entra no deslocamento
    const rolou = s.trilho ? s.trilho.scrollLeft - s.rolagem0 : 0
    s.dx = x - s.x0 + rolou
    s.dy = y - s.y0
    s.hist.push({ x, y, t: performance.now() })
    if (s.hist.length > 5) s.hist.shift()
    itens.current[s.i].style.transform = `translate(${s.dx}px, ${s.dy}px) scale(${semMovimento() ? 1 : ESCALA})`
    // vaga de destino: a que tem o centro mais perto do centro da miniatura arrastada
    const r = s.vagas[s.i]
    const cx = r.left + r.width / 2 + s.dx, cy = r.top + r.height / 2 + s.dy
    let alvo = s.i, melhor = Infinity
    s.vagas.forEach((q, k) => {
      const d = Math.hypot(q.left + q.width / 2 - cx, q.top + q.height / 2 - cy)
      if (d < melhor) { melhor = d; alvo = k }
    })
    if (alvo === s.alvo) return
    s.alvo = alvo
    // as outras andam uma vaga para abrir espaço (transição curta; se mudar de ideia, voltam de onde estão)
    itens.current.forEach((o, k) => {
      if (k === s.i || !o) return
      let nova = k
      if (s.i < alvo && k > s.i && k <= alvo) nova = k - 1
      else if (s.i > alvo && k < s.i && k >= alvo) nova = k + 1
      const p = s.vagas[k], q = s.vagas[nova]
      o.style.transition = semMovimento() ? 'none' : 'transform .28s cubic-bezier(.2, .8, .2, 1)'
      o.style.transform = nova === k ? '' : `translate(${q.left - p.left}px, ${q.top - p.top}px)`
    })
  }

  function soltar(s) {
    const el = itens.current[s.i]
    const r = s.vagas[s.i], q = s.vagas[s.alvo]
    const fx = q.left - r.left, fy = q.top - r.top
    const terminar = () => {
      // grava a ordem nova e tira os deslocamentos no mesmo quadro (sem piscar na posição antiga)
      flushSync(() => { if (s.alvo !== s.i) aoMoverRef.current(s.i, s.alvo) })
      limpar(s)
      ocupado.current = false
      // na faixa que rola: deixa à vista a miniatura que acabou de mudar de lugar
      if (s.trilho) itens.current[s.alvo]?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: semMovimento() ? 'auto' : 'smooth' })
    }
    if (semMovimento()) return terminar()
    // velocidade do ponteiro ao soltar (px/s): a mola começa no mesmo embalo
    const a = s.hist[0], b = s.hist[s.hist.length - 1]
    const seg = a && b && b.t > a.t ? (b.t - a.t) / 1000 : 0
    const vx = seg ? (b.x - a.x) / seg : 0, vy = seg ? (b.y - a.y) / seg : 0
    let px = s.dx, py = s.dy, prontos = 0
    const distancia = Math.hypot(s.dx - fx, s.dy - fy) || 1
    const aplicar = () => {
      // a miniatura "pousa": a escala volta a 1 conforme chega na vaga
      const falta = Math.min(1, Math.hypot(px - fx, py - fy) / distancia)
      el.style.transform = `translate(${px}px, ${py}px) scale(${1 + (ESCALA - 1) * falta})`
    }
    const fim = () => { if (++prontos === 2) terminar() }
    mola({ de: s.dx, para: fx, velocidade: vx, resposta: 0.3, aoMudar: (v) => { px = v; aplicar() }, aoFim: fim })
    mola({ de: s.dy, para: fy, velocidade: vy, resposta: 0.3, aoMudar: (v) => { py = v; aplicar() }, aoFim: fim })
  }

  // item(i): vai no elemento que se move; alca(i): na parte que se segura para arrastar
  const item = (i) => ({ ref: (el) => { itens.current[i] = el } })
  const alca = (i) => ({
    draggable: false,
    onPointerDown: (e) => {
      if (e.button !== 0 || ocupado.current || quantos < 2) return
      const el = itens.current[i]
      if (!el) return
      const s = { i, alvo: i, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, ativo: false, hist: [], id: e.pointerId, toque: e.pointerType !== 'mouse' }
      ocupado.current = true
      const pegar = () => { comecar(s); try { el.setPointerCapture(s.id) } catch { /* sem captura: segue pela janela */ } }
      if (s.toque) s.espera = setTimeout(pegar, ESPERA_TOQUE)
      const aoMexer = (ev) => {
        if (ev.pointerId !== s.id) return
        if (!s.ativo) {
          if (Math.hypot(ev.clientX - s.x0, ev.clientY - s.y0) < LIMIAR) return
          if (s.toque) return acabar(false) // mexeu antes de segurar: é rolagem da página
          pegar()
        }
        mover(s, ev.clientX, ev.clientY)
      }
      // enquanto arrasta com o dedo, a página não rola
      const travarRolagem = (ev) => { if (s.ativo && ev.cancelable) ev.preventDefault() }
      const aoSoltar = (ev) => { if (ev.pointerId === s.id) acabar(ev.type === 'pointerup') }
      const acabar = (soltou) => {
        clearTimeout(s.espera)
        window.removeEventListener('pointermove', aoMexer)
        window.removeEventListener('pointerup', aoSoltar)
        window.removeEventListener('pointercancel', aoSoltar)
        el.removeEventListener('touchmove', travarRolagem)
        if (!s.ativo) { ocupado.current = false; return }
        s.ativo = false // para a rolagem automática da faixa
        cancelAnimationFrame(s.quadro)
        // arrastou: o clique que vem logo depois não vale (não abre a escolha de foto)
        ignorarClique.current = true
        setTimeout(() => { ignorarClique.current = false }, 400)
        if (!soltou) s.alvo = s.i // cancelado pelo aparelho: volta para o lugar
        soltar(s)
      }
      window.addEventListener('pointermove', aoMexer)
      window.addEventListener('pointerup', aoSoltar)
      window.addEventListener('pointercancel', aoSoltar)
      el.addEventListener('touchmove', travarRolagem, { passive: false })
    },
    onClickCapture: (e) => {
      if (!ignorarClique.current) return
      ignorarClique.current = false
      e.preventDefault()
      e.stopPropagation()
    },
    // segurar o dedo não abre o menu do aparelho (salvar imagem etc.)
    onContextMenu: (e) => e.preventDefault(),
  })

  return { item, alca }
}
