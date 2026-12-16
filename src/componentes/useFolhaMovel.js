// Movimento das folhas que abrem por cima (detalhes, notificações, calculadora, Minha conta), no jeito da Apple:
// - fecham pelo mesmo caminho por onde entraram (de baixo no celular; pela direita a Minha conta no computador)
// - no celular, arrastando para baixo a folha acompanha o dedo; ao soltar, segue na mesma velocidade
//   (vai até onde o gesto "jogaria" ela): fecha se passar da metade, senão volta com uma mola, sem quicar
// - dá para pegar a folha no meio do movimento (ela parte de onde está na tela, sem pular)
// - com "reduzir movimento" ligado no aparelho, só esmaece
import { useCallback, useEffect, useRef } from 'react'

const celular = () => window.matchMedia('(max-width: 767px)').matches
const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// mola criticamente amortecida (sem passar do ponto): resposta em segundos, velocidade inicial em px/s
// tolerancia: a que distância do fim já conta como chegou (ao fechar, a folha já saiu da tela antes do último pixel)
export function mola({ de, para, velocidade = 0, resposta = 0.35, tolerancia = 0.5, aoMudar, aoFim }) {
  const w = (2 * Math.PI) / resposta
  let x = de - para, v = velocidade, antes = performance.now(), id = 0
  const passo = (agora) => {
    let dt = Math.min(0.064, (agora - antes) / 1000)
    antes = agora
    // passos pequenos para ficar estável mesmo se um quadro demorar
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240)
      v += (-w * w * x - 2 * w * v) * h
      x += v * h
      dt -= h
    }
    if (Math.abs(x) < tolerancia && (tolerancia > 0.5 || Math.abs(v) < 20)) { aoMudar(para); aoFim?.(); return }
    aoMudar(para + x)
    id = requestAnimationFrame(passo)
  }
  id = requestAnimationFrame(passo)
  return () => cancelAnimationFrame(id)
}

// até onde o gesto levaria a folha se ela seguisse sozinha (igual à rolagem do iPhone)
export const projetar = (v, d = 0.998) => ((v / 1000) * d) / (1 - d)

// lado: 'baixo' (padrão) ou 'direita' (painel lateral no computador)
// pegador: se informado, só dá para arrastar começando nessa parte (ex.: o topo de uma janela com conversa rolando)
export function useFolhaMovel(onFechar, { lado = 'baixo', pegador } = {}) {
  const folha = useRef(null)
  const fundo = useRef(null)
  const parar = useRef(null) // para a mola que estiver rodando
  const fechando = useRef(false)
  const fecharRef = useRef(onFechar)
  fecharRef.current = onFechar

  // onde a folha está agora na tela (px), mesmo no meio da animação de entrada
  const posicaoAtual = () => {
    const el = folha.current
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    return eixo() === 'x' ? m.m41 : m.m42
  }
  const eixo = () => (!celular() && lado === 'direita' ? 'x' : celular() ? 'y' : null)
  const tamanho = () => { const r = folha.current.getBoundingClientRect(); return eixo() === 'x' ? r.width : r.height }
  const mover = (p) => {
    const el = folha.current, f = fundo.current
    if (!el) return
    el.style.transform = eixo() === 'x' ? `translateX(${p}px)` : `translateY(${p}px)`
    // o escuro do fundo some aos poucos conforme a folha sai (o escuro é uma camada própria: a folha não esmaece junto)
    if (f) f.style.setProperty('--fundo', String(Math.max(0, 1 - Math.max(0, p) / tamanho())))
  }
  // tira a animação de entrada do CSS e deixa a folha onde ela está agora (para continuar dali)
  const assumir = () => {
    const el = folha.current
    const p = posicaoAtual()
    el.style.animation = 'none'
    fundo.current?.classList.add('fundo-parado') // o escurecer de entrada (no ::before) para de rodar
    mover(p)
    return p
  }

  const fechar = useCallback((vel) => {
    const velocidade = typeof vel === 'number' && Number.isFinite(vel) ? vel : 0 // (de um botão vem o clique, não a velocidade)
    if (fechando.current) return
    const el = folha.current
    if (!el) return fecharRef.current()
    fechando.current = true
    parar.current?.()
    // sem deslizar (computador com a folha no meio, ou "reduzir movimento"): esmaece
    if (!eixo() || reduzido()) {
      el.style.animation = 'none'
      el.style.transition = 'opacity .16s ease, transform .16s ease'
      el.style.opacity = '0'
      if (!reduzido()) el.style.transform = 'scale(.97)'
      if (fundo.current) { fundo.current.style.animation = 'none'; fundo.current.style.transition = 'opacity .16s ease'; fundo.current.style.opacity = '0' }
      setTimeout(() => fecharRef.current(), 160)
      return
    }
    const de = assumir()
    parar.current = mola({ de, para: tamanho(), velocidade: Math.max(velocidade, 0), resposta: 0.28, tolerancia: 3, aoMudar: mover, aoFim: () => fecharRef.current() })
  }, [lado]) // eslint-disable-line react-hooks/exhaustive-deps

  // Esc fecha
  useEffect(() => {
    // com uma folha aberta por cima de outra (ex.: "Item adicionado" sobre o produto), o Esc fecha só a de cima
    const esc = (e) => {
      if (e.key !== 'Escape') return
      const f = fundo.current, irmas = f?.classList[0] ? document.querySelectorAll('.' + f.classList[0]) : []
      if (f && irmas.length > 1 && irmas[irmas.length - 1] !== f) return
      fechar()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [fechar])

  // celular: arrastar para baixo fecha (só quando a folha está rolada até o topo)
  useEffect(() => {
    const el = folha.current
    if (!el) return
    let inicio = null, inicioX = 0, arrastando = false, desistiu = false, base = 0, hist = []
    const ini = (e) => {
      if (!celular() || fechando.current || e.touches.length !== 1) return
      if (pegador && !e.target.closest?.(pegador)) return
      inicio = e.touches[0].clientY
      inicioX = e.touches[0].clientX
      arrastando = false; desistiu = false; hist = []
    }
    const mov = (e) => {
      if (inicio == null || desistiu) return
      const y = e.touches[0].clientY, dy = y - inicio
      if (!arrastando) {
        // só assume depois de uns 8px para baixo, com a folha no topo; senão é rolagem normal
        if (Math.abs(dy) < 8) { if (Math.abs(e.touches[0].clientX - inicioX) >= 8) desistiu = true; return } // foi para o lado primeiro (fotos): não é a folha
        if (dy < 0 || el.scrollTop > 0) { desistiu = true; return }
        arrastando = true
        parar.current?.()
        base = assumir() // pega a folha de onde ela está (até no meio de uma animação)
        inicio = y
      }
      e.preventDefault()
      let p = base + (y - inicio)
      if (p < 0) p = -(Math.abs(p) * 0.55 * 60) / (60 + 0.55 * Math.abs(p)) // passou do topo: resiste aos poucos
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
      const p = posicaoAtual()
      if (p + projetar(v) > tamanho() / 2) fechar(v)
      else parar.current = mola({ de: p, para: 0, velocidade: v, resposta: 0.3, aoMudar: mover })
    }
    el.addEventListener('touchstart', ini, { passive: true })
    el.addEventListener('touchmove', mov, { passive: false })
    el.addEventListener('touchend', fim)
    el.addEventListener('touchcancel', fim)
    return () => {
      el.removeEventListener('touchstart', ini); el.removeEventListener('touchmove', mov)
      el.removeEventListener('touchend', fim); el.removeEventListener('touchcancel', fim)
      parar.current?.()
    }
  }, [fechar]) // eslint-disable-line react-hooks/exhaustive-deps

  return { folha, fundo, fechar }
}
