// Arte para Story (1080 × 1920, o tamanho dos Stories do Instagram e do status do WhatsApp):
// a cor da loja no fundo, logo e nome no topo, a foto grande do produto, o nome e o preço,
// e embaixo um cartão branco com o QR Code e o link do catálogo (que já abre no produto).
// Tudo desenhado no próprio aparelho; nada é enviado para lugar nenhum.
import { calcular } from './QrCode.jsx'
import { textoSobre } from '../dominio/catalogo.js'

const W = 1080, H = 1920
const FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

function carregar(url) {
  return new Promise((ok) => {
    if (!url) return ok(null)
    const img = new Image()
    img.crossOrigin = 'anonymous' // a foto vem do depósito público; sem isso o desenho não pode ser salvo
    img.onload = () => ok(img)
    img.onerror = () => ok(null) // sem foto: desenha o espaço vazio
    img.src = url
  })
}

function retangulo(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}

// a imagem preenche o espaço todo, cortando as sobras (como "cover")
function cobrir(g, img, x, y, w, h) {
  const e = Math.max(w / img.width, h / img.height)
  const sw = w / e, sh = h / e
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

// quebra o texto em até "max" linhas; a última ganha "…" se não couber
function linhas(g, texto, largura, max) {
  const palavras = texto.split(/\s+/), saida = []
  let atual = ''
  for (const p of palavras) {
    const teste = atual ? atual + ' ' + p : p
    if (g.measureText(teste).width <= largura || !atual) atual = teste
    else { saida.push(atual); atual = p }
  }
  if (atual) saida.push(atual)
  if (saida.length > max) {
    let ultima = saida.slice(max - 1).join(' ')
    while (ultima && g.measureText(ultima + '…').width > largura) ultima = ultima.slice(0, -1)
    return [...saida.slice(0, max - 1), ultima.trimEnd() + '…']
  }
  return saida
}

// mistura a cor com preto (q < 0) ou branco (q > 0)
function tom(hex, q) {
  const n = parseInt(hex.slice(1), 16), alvo = q < 0 ? 0 : 255, a = Math.abs(q)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (alvo - v) * a))
  return `rgb(${c.join(',')})`
}

/**
 * dados: { cor, loja, logo (url), foto (url), nome, preco (texto ou null), precoAntigo, selo ('-13%'), link, linkCurto, chamada }
 * devolve uma Promise com a imagem PNG (Blob)
 */
export async function desenharStory(d) {
  const [foto, logo] = await Promise.all([carregar(d.foto), carregar(d.logo)])
  const cor = /^#[0-9a-f]{6}$/i.test(d.cor || '') ? d.cor : '#1e63ff'
  const tinta = textoSobre(cor), claro = tinta === '#ffffff'
  const tela = document.createElement('canvas')
  tela.width = W; tela.height = H
  const g = tela.getContext('2d')

  // fundo: a cor da loja, um pouco mais funda embaixo, com um brilho suave no alto
  const fundo = g.createLinearGradient(0, 0, 0, H)
  fundo.addColorStop(0, tom(cor, claro ? 0.08 : 0.1)); fundo.addColorStop(1, tom(cor, claro ? -0.38 : -0.12))
  g.fillStyle = fundo; g.fillRect(0, 0, W, H)
  const brilho = g.createRadialGradient(W * 0.2, 120, 0, W * 0.2, 120, 900)
  brilho.addColorStop(0, 'rgba(255,255,255,.22)'); brilho.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = brilho; g.fillRect(0, 0, W, H)

  // topo: logo redonda + nome da loja (deixa ~250px livres no alto, onde o Instagram põe o nome e a barrinha)
  const M = 80
  let x = M
  const yTopo = 200
  if (logo) {
    g.save(); g.beginPath(); g.arc(M + 48, yTopo, 48, 0, Math.PI * 2); g.clip()
    g.fillStyle = '#fff'; g.fillRect(M, yTopo - 48, 96, 96); cobrir(g, logo, M, yTopo - 48, 96, 96); g.restore()
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(M + 48, yTopo, 48, 0, Math.PI * 2); g.stroke()
    x = M + 96 + 28
  }
  g.fillStyle = tinta; g.textBaseline = 'middle'; g.textAlign = 'left'
  g.font = `700 44px ${FONTE}`
  g.fillText(linhas(g, d.loja, W - x - M, 1)[0], x, yTopo)

  // foto grande, em cartão arredondado com sombra
  const fx = M, fy = 300, fw = W - M * 2, fh = 880, raio = 56
  g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 60; g.shadowOffsetY = 24
  retangulo(g, fx, fy, fw, fh, raio); g.fillStyle = '#f1f2f4'; g.fill(); g.restore()
  g.save(); retangulo(g, fx, fy, fw, fh, raio); g.clip()
  if (foto) cobrir(g, foto, fx, fy, fw, fh)
  else {
    g.fillStyle = tom(cor, 0.85); g.fillRect(fx, fy, fw, fh)
    g.fillStyle = tom(cor, 0.35); g.textAlign = 'center'; g.font = `800 360px ${FONTE}`
    g.fillText((d.nome.trim()[0] || '?').toUpperCase(), W / 2, fy + fh / 2 + 10)
  }
  g.restore()
  // selo de desconto no canto da foto
  if (d.selo) {
    g.font = `800 48px ${FONTE}`
    const sw = g.measureText(d.selo).width + 56
    retangulo(g, fx + 32, fy + 32, sw, 84, 42); g.fillStyle = '#e5243b'; g.fill()
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(d.selo, fx + 32 + sw / 2, fy + 32 + 44)
  }

  // nome (até 2 linhas) e preço
  g.textAlign = 'left'; g.fillStyle = tinta
  g.font = `700 66px ${FONTE}`
  let y = fy + fh + 90
  for (const l of linhas(g, d.nome, W - M * 2, 2)) { g.fillText(l, M, y); y += 78 }
  y += 22
  if (d.preco) {
    g.font = `800 92px ${FONTE}`
    g.fillText(d.preco, M, y)
    if (d.precoAntigo) {
      const px = M + g.measureText(d.preco).width + 32
      g.font = `500 50px ${FONTE}`; g.globalAlpha = 0.7
      g.fillText(d.precoAntigo, px, y + 10)
      const lw = g.measureText(d.precoAntigo).width
      g.fillRect(px, y + 10, lw, 5); g.globalAlpha = 1
    }
  }

  // cartão branco embaixo: QR Code + chamada + link
  const cy = H - 80 - 260, ch = 260
  retangulo(g, M, cy, W - M * 2, ch, 44); g.fillStyle = '#fff'; g.fill()
  const { n, escuro } = calcular(d.link)
  const lado = 196, q = lado / n, qx = M + 32, qy = cy + 32
  g.fillStyle = '#000'
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (escuro(l, c)) g.fillRect(qx + c * q, qy + l * q, q + 0.6, q + 0.6)
  const tx = qx + lado + 40, tw = W - M - 40 - tx
  g.fillStyle = '#10131a'; g.font = `700 46px ${FONTE}`
  g.fillText(linhas(g, d.chamada, tw, 1)[0], tx, cy + 100)
  g.fillStyle = tom(cor, claro ? -0.15 : -0.55); g.font = `600 34px ${FONTE}`
  const ll = linhas(g, d.linkCurto.replace(/\//g, '/ '), tw, 2).map((s) => s.replace(/\/ /g, '/'))
  ll.forEach((s, i) => g.fillText(s, tx, cy + 162 + i * 44))

  return new Promise((ok, falhou) => tela.toBlob((b) => (b ? ok(b) : falhou(new Error('sem-imagem'))), 'image/png'))
}
