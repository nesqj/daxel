// QR Code do link do catálogo: desenho na tela (SVG) e imagem para baixar e imprimir (PNG).
// A biblioteca qrcode-generator só calcula os quadradinhos; o desenho é feito aqui.
import qrcode from 'qrcode-generator'

export function calcular(texto) {
  const qr = qrcode(0, 'M') // 0 = tamanho automático; M = aguenta até ~15% do código sujo ou amassado
  qr.addData(texto)
  qr.make()
  const n = qr.getModuleCount()
  return { n, escuro: (l, c) => qr.isDark(l, c) }
}

// na tela: um caminho só, com 4 quadradinhos de margem branca (a câmera precisa dela para achar o código)
export default function QrCode({ texto, rotulo }) {
  const { n, escuro } = calcular(texto)
  let d = ''
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (escuro(l, c)) d += `M${c + 4} ${l + 4}h1v1h-1z`
  return (
    <svg className="dx-qr" viewBox={`0 0 ${n + 8} ${n + 8}`} role="img" aria-label={rotulo} shapeRendering="crispEdges">
      <rect width={n + 8} height={n + 8} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  )
}

// imagem para baixar: cartão branco com o nome da loja, o código e o link embaixo (bom para imprimir e colar no balcão)
export function baixarQr({ texto, titulo, legenda, arquivo }) {
  const { n, escuro } = calcular(texto)
  const L = 1200, margem = 120, lado = L - margem * 2, q = lado / n
  const tela = document.createElement('canvas')
  tela.width = L; tela.height = L + 260
  const g = tela.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, tela.width, tela.height)
  g.fillStyle = '#111'; g.textAlign = 'center'
  g.font = '700 64px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
  g.fillText(titulo, L / 2, 130, L - 120)
  const topo = 200
  g.fillStyle = '#000'
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (escuro(l, c)) g.fillRect(Math.floor(margem + c * q), Math.floor(topo + l * q), Math.ceil(q), Math.ceil(q))
  g.fillStyle = '#555'
  g.font = '500 40px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
  g.fillText(legenda, L / 2, topo + lado + 110, L - 120)
  const a = document.createElement('a')
  a.href = tela.toDataURL('image/png')
  a.download = arquivo
  a.click()
}
