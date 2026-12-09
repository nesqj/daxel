// Ícones em linha (estilo traço fino), desenhados em SVG.
const Svg = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export const IconeCaminhao = () => (
  <Svg><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Svg>
)
export const IconePerfil = () => (
  <Svg><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0" /></Svg>
)
export const IconeEscudo = () => (
  <Svg><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></Svg>
)
export const IconeCelular = () => (
  <Svg><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></Svg>
)
export const IconePaleta = () => (
  <Svg><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7" r="1" /></Svg>
)
export const IconeEtiqueta = () => (
  <Svg><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l8 8a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-8-8a1 1 0 0 1-.3-.7z" /><circle cx="8" cy="8" r="1.4" /></Svg>
)
export const IconeSelo = () => (
  <Svg><circle cx="12" cy="9" r="5.5" /><path d="M8.5 13.3 7 21l5-2.6 5 2.6-1.5-7.7" /></Svg>
)
export const IconeBackup = () => (
  <Svg><ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" /><path d="M4.5 5.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6" /><path d="M4.5 11.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6" /></Svg>
)
export const IconeSair = () => (
  <Svg><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 8l-4 4 4 4" /><path d="M6 12h10" /></Svg>
)
export const IconeConfig = () => (
  <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /><circle cx="12" cy="12" r="6.5" /></Svg>
)
export const IconeAjuda = () => (
  <Svg><path d="M3 5.5A1.5 1.5 0 0 1 4.5 4H10a2 2 0 0 1 2 2v14a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 1 3 17z" /><path d="M21 5.5A1.5 1.5 0 0 0 19.5 4H14a2 2 0 0 0-2 2v14a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 0 21 17z" /></Svg>
)
export const IconeCarrinho = () => (
  <Svg><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2 3h3l2.6 12.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H6" /></Svg>
)
export const IconeCaixaProduto = () => (
  <Svg><path d="M3 7l9-4 9 4-9 4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></Svg>
)
export const IconeGrafico = () => (
  <Svg><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8 16v-4" /><path d="M12 16V8" /><path d="M16 16v-6" /><path d="M20 16V6" /></Svg>
)
export const IconeSeta = ({ aberto }) => (
  <Svg size={16}><path d={aberto ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'} /></Svg>
)
export const IconeRecolher = ({ recolhido }) => (
  <Svg size={18}>
    {recolhido ? <><path d="M6 7l5 5-5 5" /><path d="M13 7l5 5-5 5" /></> : <><path d="M18 7l-5 5 5 5" /><path d="M11 7l-5 5 5 5" /></>}
  </Svg>
)
export const IconeMenu = () => (
  <Svg size={22}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>
)
export const IconeLoja = () => (
  <Svg><path d="M4 9.5V20h16V9.5" /><path d="M3 9.5l1.6-5.5h14.8L21 9.5a2.6 2.6 0 0 1-4.5 1.6 2.6 2.6 0 0 1-4.5 0 2.6 2.6 0 0 1-4.5 0A2.6 2.6 0 0 1 3 9.5z" /><path d="M10 20v-5h4v5" /></Svg>
)
export const IconeInicio = () => (
  <Svg><path d="M4 11l8-7 8 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5h4v5" /></Svg>
)
export const IconePainel = () => (
  <Svg><path d="M4 16a8 8 0 1 1 16 0" /><path d="M12 16l4-5" /><circle cx="12" cy="16" r="1.2" /><path d="M3 20h18" /></Svg>
)
export const IconeUsuarios = () => (
  <Svg><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5a6 6 0 0 1 12 0" /><circle cx="17" cy="9.5" r="2.4" /><path d="M16 14.2a4.6 4.6 0 0 1 5 5.3" /></Svg>
)
export const IconeLista = () => (
  <Svg><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9z" /><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" /></Svg>
)
export const IconeChave = () => (
  <Svg><circle cx="8" cy="14" r="4" /><path d="M11 11l8-8" /><path d="M16 6l2.5 2.5M14 8l2 2" /></Svg>
)
export const IconeVoltar = () => (
  <Svg><path d="M10 6l-6 6 6 6" /><path d="M4 12h16" /></Svg>
)
export const IconeCobranca = () => (
  <Svg><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 9.5h18" /><path d="M7 15h4" /></Svg>
)
export const IconeCaixa = () => (
  <Svg><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M3 11h18" /><circle cx="12" cy="15" r="1.6" /><path d="M7 7V5h10v2" /></Svg>
)
export const IconeFiado = () => (
  <Svg><rect x="4" y="4" width="16" height="17" rx="2" /><path d="M8 2.5v3M16 2.5v3M4 9.5h16" /><path d="M9 15l2 2 4-4" /></Svg>
)
export const IconeFechar = () => (
  <Svg size={22}><path d="M6 6l12 12M18 6L6 18" /></Svg>
)
export const IconeLapis = () => (
  <Svg size={16}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M14 6l4 4" /></Svg>
)
export const IconeDireita = () => (
  <Svg size={18}><path d="M9 6l6 6-6 6" /></Svg>
)
export const IconeOlho = () => (
  <Svg size={22}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Svg>
)
export const IconeOlhoFechado = () => (
  <Svg size={22}><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Svg>
)
export const IconeSino = () => (
  <Svg size={22}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></Svg>
)
export const IconeMais = () => (
  <Svg size={20}><path d="M12 5v14M5 12h14" /></Svg>
)
export const IconeCheck = () => (
  <Svg size={22}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" /></Svg>
)
export const IconeExtrato = () => (
  <Svg><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></Svg>
)
export const IconeEntrada = () => (
  <Svg size={18}><path d="M12 4v15M6 13l6 6 6-6" /></Svg>
)
export const IconeSaida = () => (
  <Svg size={18}><path d="M12 20V5M6 11l6-6 6 6" /></Svg>
)
export const IconeBusca = () => (
  <Svg size={20}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
)
export const IconeFiltros = () => (
  <Svg size={18}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>
)
export const IconeBaixar = () => (
  <Svg size={20}><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></Svg>
)
export const IconeCalculadora = () => (
  <Svg><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8.5 7h7" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01" strokeWidth="2.2" /></Svg>
)
export const IconeSol = () => (
  <Svg size={20}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>
)
export const IconeLua = () => (
  <Svg size={20}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></Svg>
)
export const IconeEnviar = () => (
  <Svg size={20}><path d="M4 12l16-8-6 16-2.5-6.5z" /><path d="M11.5 13.5L20 4" /></Svg>
)
export const IconePresente = () => (
  <Svg><rect x="4" y="8.5" width="16" height="4" rx="1" /><path d="M5.5 12.5V20h13v-7.5" /><path d="M12 8.5V20" /><path d="M12 8.5c-1.5-3.5-5.5-4-5.5-1.5 0 1.5 2.5 1.5 5.5 1.5zM12 8.5c1.5-3.5 5.5-4 5.5-1.5 0 1.5-2.5 1.5-5.5 1.5z" /></Svg>
)
export const IconeCopiar = () => (
  <Svg><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></Svg>
)
export const IconeCompartilhar = () => (
  <Svg><path d="M12 3v12" /><path d="M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></Svg>
)
export const IconeAbrir = () => (
  <Svg><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></Svg>
)
export const IconeFoto = () => (
  <Svg><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="9" cy="10.5" r="1.8" /><path d="M21 16l-5-5-8 9" /></Svg>
)
export const IconeSubir = () => (
  <Svg><path d="M6 15l6-6 6 6" /></Svg>
)
export const IconeDescer = () => (
  <Svg><path d="M6 9l6 6 6-6" /></Svg>
)
export const IconeLixo = () => (
  <Svg><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></Svg>
)
export const IconeEsquerda = () => (
  <Svg><path d="M15 6l-6 6 6 6" /></Svg>
)
export const IconeWhats = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.2A9.7 9.7 0 0 0 3.6 16.8L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.1-.1z" />
  </svg>
)

// arte para Story (retângulo em pé com uma imagem)
export const IconeStory = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M9 15l2-2.5 1.6 1.8L14 13l1.5 2" /><circle cx="10.5" cy="8.5" r="1.2" />
  </svg>
)
