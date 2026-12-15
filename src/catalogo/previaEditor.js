// Prévia ao vivo do editor de Minha loja (no jeito do editor de temas da Shopify).
// O painel abre o catálogo de verdade num quadro, com ?previa no endereço, e manda por mensagem o que o lojista
// mudou e ainda não salvou. Aqui dentro: passar o mouse numa parte da loja mostra um contorno com o nome dela,
// e tocar nela escolhe a mesma seção no editor. Fora do editor, nada disso liga.
export const PREVIA_DO_EDITOR = (() => {
  try { return window.parent !== window && new URLSearchParams(window.location.search).has('previa') } catch { return false }
})()

export function ligarPreviaDoEditor(mudarRascunho) {
  const origem = window.location.origin
  const enviar = (msg) => window.parent.postMessage(msg, origem)
  let nomes = {} // nome de cada seção, vindo do editor (no idioma do painel)
  let sobre = null // parte com o mouse por cima
  let realce = null // seção apontada na lista do editor
  let escolhida = null // seção aberta no editor
  let quadro = 0

  const moldura = (classe) => {
    const d = document.createElement('div')
    d.className = 'cat-ed-moldura ' + classe
    d.setAttribute('aria-hidden', 'true')
    d.appendChild(document.createElement('span'))
    d.hidden = true
    document.body.appendChild(d)
    return d
  }
  const passar = moldura('passar')
  const marcada = moldura('marcada')
  const achar = (id) => (id ? document.querySelector(`[data-secao="${id}"]`) : null)

  function posicionar(caixa, el) {
    const r = el?.isConnected && !document.body.classList.contains('sem-rolar') ? el.getBoundingClientRect() : null
    if (!r || !r.width || !r.height) { caixa.hidden = true; return }
    caixa.hidden = false
    caixa.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px`
    caixa.classList.toggle('dentro', r.top < 24)
    caixa.firstChild.textContent = nomes[el.dataset.secao] || ''
  }
  // os contornos acompanham a página (rolagem, fotos carregando, banners passando)
  const desenhar = () => {
    const el = sobre || achar(realce)
    const m = achar(escolhida)
    posicionar(marcada, m)
    posicionar(passar, el && el !== m ? el : null)
    quadro = requestAnimationFrame(desenhar)
  }
  quadro = requestAnimationFrame(desenhar)

  const aoPassar = (e) => { sobre = e.pointerType === 'mouse' ? e.target.closest?.('[data-secao]') || null : null }
  const aoSair = () => { sobre = null }
  const aoTocar = (e) => {
    const el = e.target.closest?.('[data-secao]')
    if (!el) return
    escolhida = el.dataset.secao
    enviar({ tipo: 'daxel-previa-escolheu', id: escolhida })
  }
  const aoReceber = (e) => {
    if (e.origin !== origem || e.source !== window.parent || !e.data) return
    const m = e.data
    if (m.tipo === 'daxel-previa') {
      nomes = m.nomes || nomes
      mudarRascunho(m.loja || null)
    } else if (m.tipo === 'daxel-previa-secao') {
      escolhida = m.id || null
      const el = achar(escolhida)
      if (el && m.rolar) {
        const alta = el.getBoundingClientRect().height > window.innerHeight * 0.8
        el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: alta ? 'start' : 'center' })
      }
    } else if (m.tipo === 'daxel-previa-realce') {
      realce = m.id || null
    }
  }
  document.addEventListener('pointerover', aoPassar)
  document.documentElement.addEventListener('pointerleave', aoSair)
  document.addEventListener('click', aoTocar, true)
  window.addEventListener('message', aoReceber)
  enviar({ tipo: 'daxel-previa-pronta' })

  return () => {
    cancelAnimationFrame(quadro)
    document.removeEventListener('pointerover', aoPassar)
    document.documentElement.removeEventListener('pointerleave', aoSair)
    document.removeEventListener('click', aoTocar, true)
    window.removeEventListener('message', aoReceber)
    passar.remove(); marcada.remove()
  }
}
