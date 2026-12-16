// Modo de exemplo: o catálogo público lê a loja guardada no navegador (mesmo formato da função catalogo_publico)
import { esperar, fotoDoArmazem, gravar, ler } from './armazem.js'
import { condicoesPreco, informacoes } from '../src/dominio/catalogo.js'
import { bloqueada, completarCobranca } from './cobranca.js'

export const configurado = true

export async function buscarCatalogo(endereco) {
  await esperar()
  const d = ler()
  const o = d.lojas.find((l) => l.slug === endereco && !l.suspensa)
  // loja bloqueada por falta de pagamento: catálogo fora do ar (como no banco)
  if (!o || bloqueada(completarCobranca(d), o.id)) return null
  const produtos = d.produtos.filter((p) => p.loja_id === o.id && !p.oculto)
  return {
    loja: { nome: o.nome, slug: o.slug, descricao: o.descricao, cor: o.cor, whatsapp: o.whatsapp, instagram: o.instagram, idioma: o.idioma, logo: o.logo, banners: o.banners || (o.banner ? [o.banner] : []), banners_celular: o.banners_celular || [], banners_links: o.banners_links || [], banners_lugar: o.banners_lugar || [],
      tema: o.tema || 'auto', formato_foto: o.formato_foto || 'quadrada', vitrine: o.vitrine || 'grade', ...informacoes(o), ...condicoesPreco(o), politicas: o.politicas || {} },
    categorias: d.categorias.filter((c) => c.loja_id === o.id && !c.oculta)
      .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)).map((c) => ({ id: c.id, nome: c.nome, icone: c.icone || null })),
    produtos: produtos.sort((a, b) => (a.ordem || 0) - (b.ordem || 0) || a.nome.localeCompare(b.nome)).map((p) => ({
      id: p.id, categoria: d.categorias.some((c) => c.id === p.categoria_id && !c.oculta) ? p.categoria_id : null, nome: p.nome, descricao: p.descricao,
      preco: p.mostrar_preco ? (p.promo_centavos ?? p.preco_centavos) : null,
      preco_antigo: p.mostrar_preco && p.promo_centavos != null ? p.preco_centavos : null,
      destaque: !!p.destaque, novo_em: p.novo_em || p.atualizado_em || null, fotos: p.fotos, variacoes: p.variacoes || [], sku: p.sku || null,
      pix_desconto: p.pix_desconto ?? d.categorias.find((c) => c.id === p.categoria_id)?.pix_desconto ?? 0,
    })),
  }
}

export const urlFoto = (caminho) => fotoDoArmazem(ler(), caminho)

// modo de exemplo: as contagens ficam no navegador, no mesmo formato da tabela "estatisticas"
export async function registrar(loja, evento, produto = '') {
  const d = ler()
  const o = d.lojas.find((l) => l.slug === loja)
  if (!o || !['visita', 'produto', 'pedido', 'whats'].includes(evento)) return
  const chave = evento === 'produto' ? produto : ''
  const dia = new Date().toLocaleDateString('sv')
  d.estatisticas = d.estatisticas || []
  const achou = d.estatisticas.find((e) => e.loja_id === o.id && e.dia === dia && e.tipo === evento && e.chave === chave)
  if (achou) achou.total++
  else d.estatisticas.push({ loja_id: o.id, dia, tipo: evento, chave, total: 1 })
  gravar(d)
}
