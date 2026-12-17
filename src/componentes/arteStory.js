// Arte para Story (1080 × 1920, o tamanho dos Stories do Instagram e do status do WhatsApp), no jeito da Apple:
// fundo branco, logo e nome da loja no topo, a condição, o nome grande, os detalhes, a foto do produto,
// o preço no Pix com as parcelas e, embaixo, o espaço para a figurinha "Link" do Instagram.
// Tudo desenhado no próprio aparelho; nada é enviado para lugar nenhum.

const W = 1080, H = 1920
// a letra Inter (gratuita, parecida com a da Apple) vai junto com o Daxel: a arte sai igual em qualquer aparelho
const FONTE = 'DaxelInter, -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto, Arial, sans-serif'
let inter = null
function carregarInter() {
  if (!inter) {
    inter = typeof FontFace === 'undefined' ? Promise.resolve()
      : new FontFace('DaxelInter', 'url(/fontes/InterVariable.woff2)', { weight: '100 900' }).load()
        .then((f) => { document.fonts.add(f) })
        .catch(() => { inter = null }) // sem internet: usa a letra do aparelho
  }
  return inter
}
// letras um pouco mais juntas nos textos grandes, como nos títulos da Apple
const juntar = (g, px) => { if ('letterSpacing' in g) g.letterSpacing = px + 'px' }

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

// centraliza uma linha de texto
function meio(g, texto, y) { g.textAlign = 'center'; g.fillText(texto, W / 2, y) }

// a imagem inteira dentro do espaço, sem cortar (como "contain"), com uma folga em volta
function conter(g, img, x, y, w, h, folga = 0.1) {
  const iw = w * (1 - folga * 2), ih = h * (1 - folga * 2)
  const e = Math.min(iw / img.width, ih / img.height)
  const dw = img.width * e, dh = img.height * e
  g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

/**
 * Arte no jeito das lojas da Apple: fundo branco, tudo centralizado.
 * dados: { loja, logo (url), foto (url), rotulo ('Seminovo'), nome, detalhes ('64 GB · Preto'),
 *          preco ('R$ 950'), aPartir (bool), noPix (bool), parcelas ('ou 10x de R$ 106,82 no cartão'),
 *          chamada ('Toque no link para comprar'), rodape ('Garantia de 90 dias · Testado') }
 * devolve uma Promise com a imagem PNG (Blob)
 */
export async function desenharStory(d) {
  const [foto, logo] = await Promise.all([carregar(d.foto), carregar(d.logo), carregarInter()])
  const tela = document.createElement('canvas')
  tela.width = W; tela.height = H
  const g = tela.getContext('2d')
  const TINTA = '#1d1d1f', CINZA = '#6e6e73', LARANJA = '#b64400', AZUL = '#0071e3'
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H)
  g.textBaseline = 'middle'

  // topo: logo pequena + nome da loja, no meio (deixa livre o alto, onde o Instagram põe o nome e a barrinha)
  const yTopo = 210
  g.font = `700 40px ${FONTE}`
  const nomeLoja = linhas(g, d.loja, W - 360, 1)[0]
  const lLogo = logo ? 72 + 22 : 0
  const xIni = (W - (lLogo + g.measureText(nomeLoja).width)) / 2
  if (logo) {
    g.save(); retangulo(g, xIni, yTopo - 36, 72, 72, 18); g.fillStyle = '#f5f5f7'; g.fill(); g.clip()
    conter(g, logo, xIni, yTopo - 36, 72, 72, 0.08); g.restore()
  }
  g.fillStyle = TINTA; g.textAlign = 'left'; g.fillText(nomeLoja, xIni + lLogo, yTopo)

  // rótulo (condição), nome grande e os detalhes
  let y = 330
  if (d.rotulo) { g.fillStyle = LARANJA; g.font = `500 40px ${FONTE}`; meio(g, d.rotulo, y); y += 105 } else y += 50
  g.fillStyle = TINTA
  let tam = 170
  g.font = `600 ${tam}px ${FONTE}`
  juntar(g, -tam * 0.02)
  while (tam > 96 && g.measureText(d.nome).width > W - 140) { tam -= 6; g.font = `600 ${tam}px ${FONTE}`; juntar(g, -tam * 0.02) }
  const nomes = linhas(g, d.nome, W - 140, 2)
  for (const l of nomes) { meio(g, l, y); y += tam * 1.02 }
  juntar(g, 0)
  y += 6
  if (d.detalhes) { g.fillStyle = CINZA; g.font = `400 42px ${FONTE}`; meio(g, linhas(g, d.detalhes, W - 160, 1)[0], y); y += 50 }

  // de baixo para cima: o espaço da figurinha "Link", a chamada, as parcelas e o preço; a foto ocupa o que sobra no meio
  const bw = 720, bh = 150, bx = (W - bw) / 2, by = H - 330 - (d.rodape ? 20 : 0)
  const yChamada = by - 54, yParcelas = yChamada - 95, yPreco = d.parcelas ? yParcelas - 65 : yChamada - 115

  // foto do produto inteira, num quadro cinza claro de cantos arredondados
  // o quadro usa a largura toda e a altura que sobra, para a foto sair grande
  const fy = y + 30, fh = Math.max(360, yPreco - 80 - fy), fw = W - 160, fx = 80
  retangulo(g, fx, fy, fw, fh, 56); g.fillStyle = '#f5f5f7'; g.fill()
  if (foto) { g.save(); retangulo(g, fx, fy, fw, fh, 56); g.clip(); conter(g, foto, fx, fy, fw, fh, 0.05); g.restore() }

  // preço (no Pix) e as parcelas
  if (d.preco) {
    g.fillStyle = TINTA; g.font = `700 76px ${FONTE}`; juntar(g, -1)
    meio(g, (d.aPartir ? 'A partir de ' : '') + d.preco + (d.noPix ? ' no Pix' : ''), yPreco); juntar(g, 0)
    if (d.parcelas) { g.fillStyle = CINZA; g.font = `400 40px ${FONTE}`; meio(g, d.parcelas, yParcelas) }
  } else { g.fillStyle = TINTA; g.font = `700 64px ${FONTE}`; meio(g, d.consulte || 'Consulte', yPreco) }

  // embaixo: a chamada e o espaço para a figurinha "Link" do Instagram (contorno azul)
  g.fillStyle = TINTA; g.font = `500 36px ${FONTE}`; meio(g, d.chamada, yChamada)
  retangulo(g, bx, by, bw, bh, 40); g.strokeStyle = AZUL; g.lineWidth = 5; g.stroke()
  // linha de baixo escrita pela loja (ex.: "Garantia de 90 dias · Testado · Nota fiscal")
  if (d.rodape) { g.fillStyle = CINZA; g.font = `400 32px ${FONTE}`; meio(g, linhas(g, d.rodape, W - 160, 1)[0], by + bh + 60) }

  return new Promise((ok, falhou) => tela.toBlob((b) => (b ? ok(b) : falhou(new Error('sem-imagem'))), 'image/png'))
}
