// Modo de exemplo: os "dados do banco" ficam guardados neste navegador (localStorage).
// Começa com uma loja fictícia, com produtos e fotos desenhadas (nenhum dado real).
import { proximoSku } from '../src/dominio/sku.js'
const CHAVE = 'exemplo-banco-v2'

function foto(texto, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="270" r="150" fill="#ffffff33"/><circle cx="300" cy="270" r="100" fill="#ffffff55"/><text x="300" y="500" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#fff" text-anchor="middle">${texto}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const LOJA = 'loja-exemplo'
function inicial() {
  const arquivos = {}
  const f = (nome, texto, c1, c2) => { const c = `${LOJA}/p/${nome}.svg`; arquivos[c] = foto(texto, c1, c2); return c }
  const categorias = [
    { id: 'cat-camisetas', loja_id: LOJA, nome: 'Camisetas', ordem: 1 },
    { id: 'cat-calcas', loja_id: LOJA, nome: 'Calças e bermudas', ordem: 2 },
    { id: 'cat-iphones', loja_id: LOJA, nome: 'iPhones', ordem: 3 },
    { id: 'cat-acessorios', loja_id: LOJA, nome: 'Acessórios', ordem: 4 },
  ]
  const p = (id, categoria_id, nome, preco, descricao, fotos, extra = {}) => ({
    id, loja_id: LOJA, categoria_id, nome, descricao, preco_centavos: preco, mostrar_preco: true, fotos, variacoes: [], ordem: 0, destaque: false, promo_centavos: null, atualizado_em: new Date().toISOString(), ...extra,
  })
  const produtos = [
    p('p1', 'cat-camisetas', 'Camiseta básica algodão', 5990, 'Algodão 100%, toque macio e caimento reto.\nModelagem unissex.', [f('cam-basica', 'Básica', '#334155', '#0f172a'), f('cam-basica-2', 'Costas', '#64748b', '#334155')], {
      variacoes: [{ nome: 'Cor', opcoes: ['Preta', 'Branca', 'Cinza'] }, { nome: 'Tamanho', opcoes: ['P', 'M', 'G', 'GG'], extras: [0, 0, 0, 1000] }],
    }),
    p('p2', 'cat-camisetas', 'Camiseta oversized estampada', 7990, 'Malha encorpada, modelagem larga e estampa em silk.', [f('cam-over', 'Oversized', '#f59e0b', '#c2410c')], {
      destaque: true, variacoes: [{ nome: 'Tamanho', opcoes: ['P', 'M', 'G'] }],
    }),
    p('p3', 'cat-calcas', 'Calça jeans slim', 15990, 'Jeans com elastano, lavagem escura.', [f('calca-jeans', 'Jeans', '#1e3a8a', '#172554')], {
      promo_centavos: 12990, variacoes: [{ nome: 'Tamanho', opcoes: ['38', '40', '42', '44'] }],
    }),
    p('p4', 'cat-calcas', 'Bermuda de sarja', 8990, 'Sarja com elastano, bolsos laterais.', [f('bermuda', 'Bermuda', '#a8a29e', '#57534e')]),
    p('p5', 'cat-iphones', 'iPhone 15 128 GB', 469900, 'Novo, lacrado, com nota fiscal e 1 ano de garantia Apple.', [f('iphone15', 'iPhone 15', '#ec4899', '#8b5cf6'), f('iphone15-2', 'Câmera', '#6366f1', '#312e81')], {
      destaque: true,
      variacoes: [{ nome: 'Armazenamento', opcoes: ['128 GB', '256 GB'], extras: [0, 70000] }, { nome: 'Cor', opcoes: ['Preto', 'Azul', 'Rosa'] }],
    }),
    p('p6', 'cat-iphones', 'iPhone 13 128 GB (seminovo)', 239900, 'Bateria acima de 85%, sem marcas de uso. 3 meses de garantia da loja.', [f('iphone13', 'iPhone 13', '#0ea5e9', '#0369a1')], {
      promo_centavos: 219900,
    }),
    p('p7', 'cat-iphones', 'iPhone 16 Pro', null, 'Consulte cores, armazenamento e disponibilidade pelo WhatsApp.', [f('iphone16pro', 'iPhone 16 Pro', '#78716c', '#292524')], {
      mostrar_preco: false,
      variacoes: [{ nome: 'Armazenamento', opcoes: ['256 GB', '512 GB', '1 TB'] }],
    }),
    p('p8', 'cat-acessorios', 'Capinha de silicone para iPhone', 4990, 'Proteção com toque aveludado. Escolha o modelo do seu iPhone.', [f('capinha', 'Capinha', '#10b981', '#047857')], {
      variacoes: [{ nome: 'Modelo', opcoes: ['iPhone 13', 'iPhone 15', 'iPhone 16'] }],
    }),
    p('p9', 'cat-acessorios', 'Carregador USB-C 20W', 9990, 'Carregamento rápido, compatível com iPhone.', []),
  ]
  return {
    lojas: [{ id: LOJA, nome: 'Estilo & Tech (exemplo)', slug: 'estilo-tech', descricao: 'Roupas, iPhones e acessórios com peças novas toda semana.\nEsta é uma loja de exemplo.', cor: '#2563eb', whatsapp: '5511900000000', instagram: 'estilotech.exemplo', idioma: 'pt-BR', logo: null, tema: 'auto', formato_foto: 'quadrada', vitrine: 'grade',
      aviso: 'iPhone 13 com 10% de desconto no Pix até sexta!', horario: 'Seg a Sex: 9h às 18h\nSábado: 9h às 13h', endereco_loja: 'Rua das Flores, 123 - Centro, São Paulo - SP',
      entrega: true, retirada: true, entrega_info: 'Entrega grátis no centro. Outros bairros: R$ 10,00.', pagamento: 'Pix, cartão de crédito (até 12x) e débito',
      suspensa: false, criada_em: new Date().toISOString() }],
    membros: [], perfis: {}, admins: [], categorias, produtos, arquivos, estatisticas: numerosDeExemplo(produtos),
  }
}

export function ler() {
  try { const d = JSON.parse(localStorage.getItem(CHAVE)); if (d) return darSkus(d) } catch { /* recomeça */ }
  const d = darSkus(inicial())
  gravar(d)
  return d
}
// estatísticas fictícias dos últimos 30 dias (só no modo de exemplo, para a tela não começar vazia)
function numerosDeExemplo(produtos) {
  const linhas = []
  for (let i = 0; i < 30; i++) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const dia = d.toLocaleDateString('sv')
    const visitas = 6 + ((i * 7) % 11) + (d.getDay() === 5 || d.getDay() === 6 ? 6 : 0)
    linhas.push({ loja_id: LOJA, dia, tipo: 'visita', chave: '', total: visitas })
    linhas.push({ loja_id: LOJA, dia, tipo: 'pedido', chave: '', total: (i * 5) % 3 })
    linhas.push({ loja_id: LOJA, dia, tipo: 'whats', chave: '', total: (i * 3) % 4 })
    produtos.forEach((p, k) => { const n = (visitas * (9 - k)) % 5; if (n) linhas.push({ loja_id: LOJA, dia, tipo: 'produto', chave: p.id, total: n }) })
  }
  return linhas
}

// SKU dos produtos (como o gatilho do banco): quem não tem ganha o próximo número da loja, na ordem do catálogo
export function darSkus(d) {
  for (const p of [...(d.produtos || [])].sort((a, b) => (a.ordem || 0) - (b.ordem || 0) || String(a.nome).localeCompare(b.nome))) {
    if (!p.sku) p.sku = proximoSku(d.produtos.filter((x) => x.loja_id === p.loja_id).map((x) => x.sku))
  }
  return d
}
export function gravar(d) {
  try { localStorage.setItem(CHAVE, JSON.stringify(d)) } catch { throw new Error('Sem espaço no navegador para guardar mais fotos no modo de exemplo.') }
}
export const LOJA_EXEMPLO = LOJA
export const esperar = () => new Promise((r) => setTimeout(r, 120))
export const fotoDoArmazem = (d, caminho) => (caminho ? d.arquivos[caminho] || d.arquivos[caminho.replace(/-p(\.[a-z]+)$/i, '$1')] || '' : '')

