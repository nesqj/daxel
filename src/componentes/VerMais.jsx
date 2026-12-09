import { useState } from 'react'
import { t } from '../i18n.js'

// Listas longas: desenha só as primeiras e um botão "Ver mais" traz as próximas.
// "chave" muda quando a busca ou o filtro mudam: aí volta a mostrar só as primeiras.
export function useVerMais(lista, chave, passo = 60) {
  const [n, setN] = useState(passo)
  const [chaveAntes, setChaveAntes] = useState(chave)
  if (chave !== chaveAntes) {
    setChaveAntes(chave)
    setN(passo)
  }
  return {
    mostrar: lista.length > n ? lista.slice(0, n) : lista,
    resto: Math.max(0, lista.length - n),
    verMais: () => setN((x) => x + passo),
  }
}

export function BotaoVerMais({ resto, aoTocar }) {
  if (!(resto > 0)) return null
  return <button type="button" className="sec ver-mais" onClick={aoTocar}>{t('Ver mais ({n})', { n: resto })}</button>
}
