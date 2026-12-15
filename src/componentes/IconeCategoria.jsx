// Ícones de linha das categorias (aparelhos e roupas), no estilo das lojas da Apple: traço bem fino e cantos suaves;
// celular e tablet aparecem em dupla (um na frente, outro atrás, mostrando a câmera).
// Desenhados numa grade de 32 (aparelhos); as roupas, numa de 24, são ampliadas para ficar do mesmo tamanho e traço.
// Usados na faixa de categorias do catálogo e na tela Categorias do painel. Os nomes estão em ICONES_CATEGORIA (dominio).
const TRACO = 1.15

const APARELHOS = {
  celular: <>
    <path d="M13 25h-3a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v1" />
    <rect x="9" y="5" width="4.2" height="4.2" rx="1.4" />
    <rect x="13" y="7" width="12" height="22" rx="3" />
    <path d="M17.6 9.6h2.8" />
  </>,
  android: <>
    <path d="M13 25h-3a2.6 2.6 0 0 1-2.6-2.6V5.6A2.6 2.6 0 0 1 10 3h6.4A2.6 2.6 0 0 1 19 5.6V7" />
    <rect x="9.2" y="4.9" width="3.4" height="5.6" rx="1.7" />
    <rect x="13" y="7" width="12" height="22" rx="2.6" />
    <circle cx="19" cy="9.7" r=".55" />
  </>,
  tablet: <>
    <path d="M9 25H6.5A2.5 2.5 0 0 1 4 22.5v-17A2.5 2.5 0 0 1 6.5 3h12A2.5 2.5 0 0 1 21 5.5V7" />
    <rect x="6" y="5" width="3.6" height="3.6" rx="1.2" />
    <rect x="9" y="7" width="19" height="22" rx="2.5" />
  </>,
  notebook: <>
    <rect x="6" y="8" width="20" height="13.5" rx="1.6" />
    <path d="M3 23.6h26l-.5.8a1.8 1.8 0 0 1-1.5.8H5a1.8 1.8 0 0 1-1.5-.8z" />
  </>,
  relogio: <>
    <rect x="9" y="8.5" width="14" height="15" rx="4" />
    <path d="M11.6 8.5l.6-4.5h7.6l.6 4.5M11.6 23.5l.6 4.5h7.6l.6-4.5" />
    <path d="M23 13.2h.4a.7.7 0 0 1 .7.7v2a.7.7 0 0 1-.7.7H23" />
  </>,
  fone: <>
    <path d="M10.8 5.5a3.6 3.6 0 0 0-.4 7.2h1.2V24a1.4 1.4 0 0 0 2.8 0V9.6a4 4 0 0 0-3.6-4.1z" />
    <path d="M21.2 5.5a3.6 3.6 0 0 1 .4 7.2h-1.2V24a1.4 1.4 0 0 1-2.8 0V9.6a4 4 0 0 1 3.6-4.1z" />
  </>,
  carregador: <>
    <rect x="9" y="10" width="14" height="14" rx="3.2" />
    <path d="M13.5 10V6M18.5 10V6M14.5 20h3" />
  </>,
  etiqueta: <>
    <path d="M5 16.3V6.2A1.2 1.2 0 0 1 6.2 5h10.1l11 11a1.2 1.2 0 0 1 0 1.7l-9.6 9.6a1.2 1.2 0 0 1-1.7 0z" />
    <circle cx="10.6" cy="10.6" r="1.6" />
  </>,
}

// roupas (grade de 24)
const ROUPAS = {
  camiseta: <path d="M8.6 3.5 4 6l1.8 4.1 2.2-1v11.4h8V9.1l2.2 1L20 6l-4.6-2.5a3.4 3.4 0 0 1-6.8 0z" />,
  camisa: <><path d="M8.6 3.5 4 6l1.8 4.1 2.2-1v11.4h8V9.1l2.2 1L20 6l-4.6-2.5" /><path d="M8.6 3.5 12 7.5l3.4-4M12 7.5v13M12 11h.01M12 14.5h.01" /></>,
  calca: <><path d="M7 3h10l1.6 17.5h-4.2L12 9.5l-2.4 11H5.4z" /><path d="M7 6h10" /></>,
  short: <><path d="M5.5 4.5h13l1.5 12h-6.2L12 10.5l-1.8 6H4z" /><path d="M5.5 7.3h13" /></>,
  vestido: <><path d="M9.3 3h5.4l-.9 4.2 4.7 13.3H5.5l4.7-13.3z" /><path d="M10.2 7.2h3.6" /></>,
  saia: <><path d="M8 6h8l3.6 13.5H4.4z" /><path d="M8 8.6h8" /></>,
  jaqueta: <><path d="M8.6 3.5 5 5.6 3.5 20h3.1L8 11v9.5h8V11l1.4 9h3.1L19 5.6l-3.6-2.1L12 6z" /><path d="M12 6v14.5" /></>,
  tenis: <><path d="M3 9.5v7.5h18v-.6a2.2 2.2 0 0 0-1.7-2.2L15 13l-3-2-2.8.6L7 9.8z" /><path d="M3 14.5h18M9.5 11.6l1 1.4M11.5 11.2l1 1.4" /></>,
  bolsa: <><path d="M5.2 8.5h13.6v10.2a2.3 2.3 0 0 1-2.3 2.3h-9a2.3 2.3 0 0 1-2.3-2.3z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" /></>,
  bone: <><path d="M3.5 16c0-5 3.2-8.5 7.5-8.5s7.5 3.5 7.5 8.5" /><path d="M3.5 16h17.3a.8.8 0 0 0 .4-1.5L18.5 13" /><path d="M11 7.5c-1.3 2.2-1.8 5-1.7 8.5" /></>,
  oculos: <><circle cx="6.8" cy="14" r="3.3" /><circle cx="17.2" cy="14" r="3.3" /><path d="M10.1 13.4c1.2-.8 2.6-.8 3.8 0M3.5 13.2 2.4 8.5M20.5 13.2l1.1-4.7" /></>,
}
const ESCALA = 1.2 // 24 → quase 29 de 32, centrado

export default function IconeCategoria({ id, tamanho = 24 }) {
  const roupa = ROUPAS[id]
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={TRACO} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {roupa
        ? <g transform={`translate(${16 - 12 * ESCALA} ${16 - 12 * ESCALA}) scale(${ESCALA})`} strokeWidth={TRACO / ESCALA}>{roupa}</g>
        : APARELHOS[id] || APARELHOS.etiqueta}
    </svg>
  )
}
