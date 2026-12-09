// Filtros em pílula (Hoje / Semana / Mês, Em aberto / Pagos...) e abas: a marca da opção escolhida
// desliza até a nova opção, em vez de pular (jeito Apple). Vale para todo .an-pilulas, .in-filtros e .abas do app,
// sem precisar mexer em cada tela: um observador acompanha qual botão está marcado.
const GRUPOS = '.an-pilulas, .in-filtros, .abas'
const MARCADO = 'button.on, button.ativa'

function posicionar(grupo) {
  const b = grupo.querySelector(MARCADO)
  // nenhuma opção marcada (ou escondida): sem marca. Só mexe na classe se ela estiver lá: mexer na classe
  // avisa o observador de novo, e mexer sempre faria um ciclo sem fim
  if (!b || !b.offsetWidth) { if (grupo.classList.contains('com-marca')) grupo.classList.remove('com-marca'); return }
  grupo.style.setProperty('--marca-x', b.offsetLeft + 'px')
  grupo.style.setProperty('--marca-y', b.offsetTop + 'px')
  grupo.style.setProperty('--marca-l', b.offsetWidth + 'px')
  grupo.style.setProperty('--marca-a', b.offsetHeight + 'px')
  if (!grupo.classList.contains('com-marca')) {
    // primeira vez: aparece já no lugar; só depois passa a deslizar
    grupo.classList.add('com-marca')
    if (!grupo.classList.contains('marca-pronta')) requestAnimationFrame(() => requestAnimationFrame(() => grupo.classList.add('marca-pronta')))
  }
}

let pendente = 0
const atualizar = () => {
  if (pendente) return
  pendente = requestAnimationFrame(() => {
    pendente = 0
    document.querySelectorAll(GRUPOS).forEach(posicionar)
  })
}

export function ligarPilulas() {
  const obs = new MutationObserver((muds) => {
    let algo = false
    for (const m of muds) {
      // trocou a opção marcada: move na hora (antes de a tela ser desenhada), sem esperar um quadro
      // (as mudanças na classe do próprio grupo são as desta função: não contam)
      const grupo = m.type === 'attributes' && !m.target.matches?.(GRUPOS) && m.target.closest?.(GRUPOS)
      if (grupo) posicionar(grupo)
      else if (m.type === 'childList') algo = true
    }
    if (algo) atualizar() // telas e listas que mudaram: confere no próximo quadro
  })
  obs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  window.addEventListener('resize', atualizar)
  document.fonts?.ready.then(atualizar)
  atualizar()
}
