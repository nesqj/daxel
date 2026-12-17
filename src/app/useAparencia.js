// Aparência do painel: tema (claro/escuro/automático), idioma do perfil e marca da plataforma (painel → Marca).
// O tema e o idioma ficam guardados também no navegador, para a tela de login já abrir do jeito certo.
import { useEffect, useState } from 'react'
import { definirIdioma } from '../i18n.js'
import { marcaPlataforma } from '../casos-de-uso/plataforma.js'
import { supabaseConfigurado } from '../casos-de-uso/conta.js'
import { definirMarca } from '../marca.js'
import { corTextoSobre, hexValido } from '../formato.js'

const PREF = 'daxel-pref'

export function useAparencia({ perfil, mudarPerfil, trocarTema }) {
  const pref = (() => { try { return JSON.parse(localStorage.getItem(PREF)) || {} } catch { return {} } })()
  const [temaAtivo, setTemaAtivo] = useState(document.documentElement.dataset.theme || 'dark')
  const [marca, setMarcaNaTela] = useState({})
  const setMarca = (m) => { definirMarca(m); setMarcaNaTela(m || {}) }
  // marca da plataforma: vale já na tela de entrada
  useEffect(() => { if (supabaseConfigurado) marcaPlataforma().then(setMarca) }, [])

  useEffect(() => {
    if (!perfil) return
    try { localStorage.setItem(PREF, JSON.stringify({ tema: perfil.tema, idioma: perfil.idioma })) } catch { /* sem acesso */ }
  }, [perfil?.tema, perfil?.idioma]) // eslint-disable-line react-hooks/exhaustive-deps

  definirIdioma(perfil?.idioma || pref.idioma || 'pt-BR')

  const tema = perfil?.tema || pref.tema || marca.tema || 'escuro'
  function alternarTema() {
    const novo = temaAtivo === 'dark' ? 'claro' : 'escuro'
    try { localStorage.setItem(PREF, JSON.stringify({ ...pref, tema: novo })) } catch { /* sem acesso */ }
    if (perfil) mudarPerfil({ tema: novo }, trocarTema(novo))
    else aplicarTema(novo)
  }
  const [temaSemConta, aplicarTema] = useState(null)
  const temaFinal = perfil ? tema : temaSemConta || tema

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)')
    const aplicar = () => {
      const claro = temaFinal === 'claro' || (temaFinal === 'auto' && mq?.matches)
      document.documentElement.dataset.theme = claro ? 'light' : 'dark'
      setTemaAtivo(claro ? 'light' : 'dark')
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', claro ? '#fbf8ff' : '#121318')
    }
    aplicar()
    if (temaFinal !== 'auto' || !mq) return
    mq.addEventListener('change', aplicar)
    return () => mq.removeEventListener('change', aplicar)
  }, [temaFinal])

  // cor da marca da plataforma (no tema escuro, a dele; sem ela, a do tema claro)
  const corClaro = hexValido(marca.cor) ? marca.cor : null
  const cor = temaAtivo === 'light' ? corClaro : hexValido(marca.corEscuro) ? marca.corEscuro : corClaro
  useEffect(() => {
    const raiz = document.documentElement.style
    if (cor) { raiz.setProperty('--pri', cor); raiz.setProperty('--pri-txt', corTextoSobre(cor)) }
    else { raiz.removeProperty('--pri'); raiz.removeProperty('--pri-txt') }
  }, [cor])

  return { temaAtivo, alternarTema, marca, setMarca }
}
