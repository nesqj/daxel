// Reduz uma foto no próprio aparelho antes de enviar: menos espera para o lojista
// e um catálogo leve para o cliente. Usa WebP quando o navegador sabe gerar; senão, JPEG (ou PNG para logo).

function carregar(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); ok(img) }
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('imagem')) }
    img.src = url
  })
}

function paraBlob(canvas, tipo, qualidade) {
  return new Promise((ok) => canvas.toBlob((b) => ok(b), tipo, qualidade))
}

// lado: tamanho máximo do lado maior; transparente: mantém o fundo transparente (logo)
async function reduzirUma(img, lado, { transparente = false, qualidade = 0.82 } = {}) {
  const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * escala))
  const h = Math.max(1, Math.round(img.naturalHeight * escala))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!transparente) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h) }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  let blob = await paraBlob(canvas, 'image/webp', qualidade)
  if (!blob || blob.type !== 'image/webp') blob = await paraBlob(canvas, transparente ? 'image/png' : 'image/jpeg', qualidade)
  // ainda grande demais (limite do depósito é 1 MB): tenta com menos qualidade
  if (blob && blob.size > 900 * 1024 && qualidade > 0.5) return reduzirUma(img, lado, { transparente, qualidade: qualidade - 0.15 })
  return blob
}

export const extensao = (blob) => ({ 'image/webp': 'webp', 'image/png': 'png' }[blob?.type] || 'jpg')

// foto de produto: grande (1200 px) e pequena para as listas (480 px)
export async function prepararFoto(arquivo) {
  const img = await carregar(arquivo)
  const [grande, pequena] = await Promise.all([reduzirUma(img, 1200), reduzirUma(img, 480, { qualidade: 0.78 })])
  if (!grande || !pequena) throw new Error('imagem')
  return { grande, pequena }
}

// banner (foto de capa do catálogo): até 2560 px de largura e qualidade alta, porque ocupa a tela toda
// (em monitor grande ou tela de alta definição, foto pequena fica borrada)
export async function prepararBanner(arquivo) {
  const img = await carregar(arquivo)
  const banner = await reduzirUma(img, 2560, { qualidade: 0.92 })
  if (!banner) throw new Error('imagem')
  return banner
}

// logo da loja: até 512 px, mantendo o fundo transparente
export async function prepararLogo(arquivo) {
  const img = await carregar(arquivo)
  const logo = await reduzirUma(img, 512, { transparente: true, qualidade: 0.9 })
  if (!logo) throw new Error('imagem')
  return logo
}
