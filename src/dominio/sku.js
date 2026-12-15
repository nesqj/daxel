// SKU (código do produto): cada produto ganha um número sozinho ao ser criado (100001, 100002...), e cada
// variação tem o seu, com as opções escolhidas no fim (ex.: 100015-128GB-PRETO-CPO). Serve para achar o produto
// na busca e vai junto no pedido do WhatsApp, para a loja saber exatamente qual aparelho o cliente quer.
export const SKU_INICIAL = 100000
const parte = (o) => String(o ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
// SKU da variação escolhida (escolhas na ordem das variações do produto; sem escolhas = o do produto)
export function skuDaVariacao(p, escolhas = []) {
  if (!p?.sku) return ''
  return [p.sku, ...escolhas.filter(Boolean).map(parte).filter(Boolean)].join('-')
}
// próximo número da loja (depois do maior que já existe)
export const proximoSku = (skus = []) => String(Math.max(SKU_INICIAL, ...skus.map((s) => (/^\d+$/.test(String(s)) ? Number(s) : 0))) + 1)
// a busca acha pelo SKU do produto ou de uma variação (com ou sem hífen, a partir de 3 letras/números)
const soCodigo = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
export function combinaSku(p, busca) {
  const b = soCodigo(busca)
  const s = soCodigo(p?.sku)
  if (!s || b.length < 3 || !/\d/.test(b)) return false
  return s.startsWith(b) || b.startsWith(s)
}
