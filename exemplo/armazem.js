// Modo de exemplo: os "dados do banco" ficam guardados neste navegador (localStorage).
// Começa com uma loja fictícia, com produtos e fotos desenhadas (nenhum dado real).
const CHAVE = 'exemplo-banco-v1'

function foto(texto, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="270" r="150" fill="#ffffff33"/><circle cx="300" cy="270" r="100" fill="#ffffff55"/><text x="300" y="500" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#fff" text-anchor="middle">${texto}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const LOJA = 'loja-exemplo'
function inicial() {
  const arquivos = {}
  const f = (nome, texto, c1, c2) => { const c = `${LOJA}/p/${nome}.svg`; arquivos[c] = foto(texto, c1, c2); return c }
  const categorias = [
    { id: 'cat-bolos', loja_id: LOJA, nome: 'Bolos', ordem: 1 },
    { id: 'cat-doces', loja_id: LOJA, nome: 'Doces', ordem: 2 },
    { id: 'cat-salgados', loja_id: LOJA, nome: 'Salgados', ordem: 3 },
  ]
  const p = (id, categoria_id, nome, preco, descricao, fotos, extra = {}) => ({
    id, loja_id: LOJA, categoria_id, nome, descricao, preco_centavos: preco, mostrar_preco: true, fotos, variacoes: [], ordem: 0, destaque: false, promo_centavos: null, atualizado_em: new Date().toISOString(), ...extra,
  })
  const produtos = [
    p('p1', 'cat-bolos', 'Bolo de chocolate', 8990, 'Massa fofinha de chocolate com recheio e cobertura de brigadeiro.\nServe 15 pessoas.', [f('bolo-choc', 'Chocolate', '#7c4a2d', '#3b2314'), f('bolo-choc-2', 'Fatia', '#a0653f', '#5a3420')], {
      variacoes: [{ nome: 'Tamanho', opcoes: ['Médio (15 fatias)', 'Grande (30 fatias)'], extras: [0, 6000] }],
    }),
    p('p2', 'cat-bolos', 'Bolo de cenoura', 6990, 'Com cobertura de chocolate. Serve 12 pessoas.', [f('bolo-cen', 'Cenoura', '#f59e0b', '#c2410c')], { destaque: true }),
    p('p3', 'cat-bolos', 'Bolo de aniversário personalizado', null, 'Escolha o sabor, o tamanho e o tema. Encomende com 5 dias de antecedência.', [f('bolo-aniv', 'Festa', '#ec4899', '#8b5cf6')], {
      mostrar_preco: false,
      variacoes: [{ nome: 'Tamanho', opcoes: ['P (15 fatias)', 'M (25 fatias)', 'G (40 fatias)'] }, { nome: 'Massa', opcoes: ['Chocolate', 'Baunilha', 'Red velvet'] }],
    }),
    p('p4', 'cat-doces', 'Brigadeiro gourmet (cento)', 15000, 'Cento de brigadeiros de chocolate belga.', [f('brig', 'Brigadeiro', '#4b2e1e', '#1f130c')], { destaque: true, promo_centavos: 12990 }),
    p('p5', 'cat-doces', 'Beijinho (cento)', 14000, 'Cento de beijinhos de coco.', [f('beij', 'Beijinho', '#f5f5f4', '#d6d3d1')]),
    p('p6', 'cat-doces', 'Pudim de leite', 4500, '', [f('pudim', 'Pudim', '#eab308', '#a16207')]),
    p('p7', 'cat-salgados', 'Coxinha (cento)', 9000, 'Massa de batata, recheio de frango com catupiry.', [f('coxa', 'Coxinha', '#d97706', '#92400e')]),
    p('p8', 'cat-salgados', 'Empada de palmito', 800, 'Unidade.', []),
  ]
  return {
    lojas: [{ id: LOJA, nome: 'Doce Ateliê (exemplo)', slug: 'doce-atelie', descricao: 'Bolos, doces e salgados caseiros sob encomenda.\nEsta é uma loja de exemplo.', cor: '#db2777', whatsapp: '5511900000000', instagram: 'doceatelie.exemplo', idioma: 'pt-BR', logo: null, tema: 'auto', formato_foto: 'quadrada', vitrine: 'grade',
      aviso: 'Encomendas para o fim de semana até quinta-feira!', horario: 'Seg a Sex: 9h às 18h\nSábado: 9h às 13h', endereco_loja: 'Rua das Flores, 123 - Centro, São Paulo - SP',
      entrega: true, retirada: true, entrega_info: 'Entrega grátis no centro. Outros bairros: R$ 10,00.', pagamento: 'Pix, cartão de crédito e débito, dinheiro',
      suspensa: false, criada_em: new Date().toISOString() }],
    membros: [], perfis: {}, admins: [], categorias, produtos, arquivos, estatisticas: numerosDeExemplo(produtos),
  }
}

export function ler() {
  try { const d = JSON.parse(localStorage.getItem(CHAVE)); if (d) return d } catch { /* recomeça */ }
  const d = inicial()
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
    produtos.forEach((p, k) => { const n = (visitas * (8 - k)) % 5; if (n) linhas.push({ loja_id: LOJA, dia, tipo: 'produto', chave: p.id, total: n }) })
  }
  return linhas
}

export function gravar(d) {
  try { localStorage.setItem(CHAVE, JSON.stringify(d)) } catch { throw new Error('Sem espaço no navegador para guardar mais fotos no modo de exemplo.') }
}
export const LOJA_EXEMPLO = LOJA
export const esperar = () => new Promise((r) => setTimeout(r, 120))
export const fotoDoArmazem = (d, caminho) => (caminho ? d.arquivos[caminho] || d.arquivos[caminho.replace(/-p(\.[a-z]+)$/i, '$1')] || '' : '')
