// Página pública do catálogo (daxel.vercel.app/<endereço da loja>). Não usa nada do painel do lojista.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Catalogo from './Catalogo.jsx'
import './catalogo.css'

const endereco = decodeURIComponent(window.location.pathname.replace(/^\/+|\/+$/g, '')).toLowerCase()

createRoot(document.getElementById('root')).render(
  <StrictMode><Catalogo endereco={endereco} /></StrictMode>,
)
