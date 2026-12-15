// Termos e políticas do catálogo de cada loja: Privacidade, Trocas e devoluções, Garantia e Termos de compra.
// Cada loja começa com um texto pronto (montado com o nome, o WhatsApp, o endereço e o jeito de vender dela)
// e pode trocar pelo seu no painel. Texto vazio = usa o pronto (que se atualiza quando a loja muda os dados).
// Formato do texto: parágrafos separados por linha em branco; uma linha curta sozinha, sem ponto final, vira título.
import { mostrarWhatsapp } from './catalogo.js'

export const POLITICAS = [
  { id: 'privacidade', nome: 'Política de privacidade', curto: 'Privacidade' },
  { id: 'trocas', nome: 'Trocas e devoluções', curto: 'Trocas e devoluções' },
  { id: 'garantia', nome: 'Garantia', curto: 'Garantia' },
  { id: 'termos', nome: 'Termos de compra', curto: 'Termos de compra' },
]
export const MAX_POLITICA = 4000
export const politicaPorId = (id) => POLITICAS.find((p) => p.id === id)

// os textos guardados pela loja (vazio = usa o pronto)
export function politicasDe(l = {}) {
  const p = l.politicas && typeof l.politicas === 'object' ? l.politicas : {}
  return Object.fromEntries(POLITICAS.map(({ id }) => [id, String(p[id] ?? '').replace(/\r\n/g, '\n').slice(0, MAX_POLITICA)]))
}

// o texto que o cliente vê: o da loja ou o pronto
export const textoPolitica = (id, l, extra) => politicasDe(l)[id].trim() || textoPadraoPolitica(id, l, extra)

// separa o texto em blocos: { titulo } ou { texto }
export function blocosPolitica(texto) {
  return String(texto || '').replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) =>
    !b.includes('\n') && b.length <= 60 && !/[.!?:;,]$/.test(b) ? { titulo: b } : { texto: b })
}

// texto pronto. extra: { seminovos } = a loja vende aparelhos seminovos (Swap, Open Box, CPO)
export function textoPadraoPolitica(id, l = {}, { seminovos = false } = {}) {
  const en = l.idioma === 'en-US'
  const loja = (l.nome || '').trim() || (en ? 'the store' : 'a loja')
  const whats = l.whatsapp ? mostrarWhatsapp(l.whatsapp) : ''
  const fale = whats ? (en ? `on WhatsApp ${whats}` : `pelo WhatsApp ${whats}`) : (en ? 'through the store contacts' : 'pelos contatos da loja')
  const endereco = (l.endereco_loja || '').trim()
  const partes = en ? INGLES : PORTUGUES
  return partes[id]({ loja, fale, endereco, l, seminovos }).filter(Boolean).join('\n\n')
}

const PORTUGUES = {
  privacidade: ({ loja, fale }) => [
    `Esta política explica como a ${loja} trata os seus dados quando você usa este catálogo.`,
    'Quais dados usamos',
    'O catálogo não pede cadastro nem senha. Quando você envia um pedido ou uma pergunta, o WhatsApp abre com uma mensagem pronta. O que você escrever ali (nome, endereço de entrega, produtos e, se for o caso, o aparelho para o Buyback) vai só nessa mensagem para a loja. O site não guarda esses dados.',
    'O que fica no seu aparelho',
    'Os produtos da sacolinha ficam guardados no seu próprio navegador, para você não perder o pedido ao fechar a página. Para apagar, é só esvaziar a sacolinha ou limpar os dados do navegador.',
    'Contagem de visitas',
    'Contamos quantas vezes o catálogo e os produtos são abertos e quantos pedidos são enviados, sem identificar quem você é.',
    'Para que usamos seus dados',
    'Só para atender o seu pedido: confirmar produtos, preço, pagamento, entrega ou retirada, e falar com você sobre a compra. Não vendemos seus dados. Eles só são passados a outras empresas quando for preciso para a entrega ou o pagamento.',
    'Seus direitos',
    `Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar os seus dados. É só falar com a loja ${fale}.`,
  ],
  trocas: ({ fale, endereco, l }) => [
    'Direito de arrependimento',
    'Como a compra é combinada a distância (pelo WhatsApp), você pode desistir em até 7 dias depois de receber o produto, como garante o Código de Defesa do Consumidor (art. 49). O produto deve voltar com todos os acessórios e a embalagem, sem sinais de uso. O valor pago é devolvido pela mesma forma de pagamento.',
    l.retirada && 'Nas compras retiradas e conferidas na loja, as trocas seguem as regras abaixo.',
    'Produto com defeito',
    `Se o produto apresentar defeito, fale com a loja ${fale}. A loja avalia e, conforme o caso, conserta, troca por outro igual ou devolve o valor, dentro dos prazos da garantia.`,
    'Trocas por outro motivo',
    'Trocas por cor, tamanho ou modelo dependem de estoque e precisam ser combinadas com a loja. O produto deve estar sem uso e com a embalagem.',
    'Como pedir',
    `Mande uma mensagem ${fale} com o nome de quem comprou, o produto e o motivo.` + (endereco ? ` Você também pode ir até a loja: ${endereco}.` : ''),
  ],
  garantia: ({ fale, seminovos }) => [
    'Produtos novos',
    'Produtos novos têm a garantia legal de 90 dias para defeitos (Código de Defesa do Consumidor, art. 26), além da garantia do fabricante quando houver. Nos aparelhos Apple novos e lacrados, a garantia do fabricante é de 1 ano, contada da data da compra. Guarde a nota fiscal: ela é necessária para usar a garantia.',
    seminovos && 'Seminovos (Swap, Open Box e CPO)',
    seminovos && 'Aparelhos seminovos têm garantia da loja de 90 dias contra defeitos, contada da entrega. Aparelhos CPO ou Open Box que ainda estejam na garantia do fabricante seguem também com ela.',
    'O que a garantia não cobre',
    'Quedas, batidas, tela ou vidro quebrado, contato com líquidos, mau uso, desgaste natural (como o da bateria) e aparelhos abertos ou consertados por outra pessoa.',
    'Como usar a garantia',
    `Fale com a loja ${fale} e informe o produto, a data da compra e o problema. A loja orienta se o atendimento é na loja ou na assistência do fabricante.`,
  ],
  termos: ({ loja, fale, endereco, l }) => [
    `Estes termos valem para as compras feitas pelo catálogo da ${loja}.`,
    'Como funciona',
    'O catálogo mostra os produtos e os preços. O pedido é enviado pelo WhatsApp e só fica confirmado quando a loja responde confirmando o estoque, o valor e a forma de entrega ou retirada.',
    'Preços e estoque',
    'Os preços podem mudar sem aviso e valem no momento da confirmação do pedido. Se um produto acabar ou aparecer com preço errado, a loja avisa e você pode escolher outro produto ou cancelar.',
    'Pagamento',
    (l.pagamento ? `Formas de pagamento: ${l.pagamento.trim().replace(/\.$/, '')}.` : 'As formas de pagamento são combinadas pelo WhatsApp.')
      + (l.pix_desconto > 0 ? ` No Pix, ${l.pix_desconto}% de desconto.` : '') + (l.parcelas > 1 ? ` No cartão, em até ${l.parcelas}x.` : ''),
    (l.entrega || l.retirada) && 'Entrega e retirada',
    l.entrega && (l.entrega_info ? (/^entrega/i.test(l.entrega_info.trim()) ? '' : 'Entrega: ') + `${l.entrega_info.trim().replace(/\.$/, '')}.` : 'Entrega: o prazo e o valor são informados pelo WhatsApp.'),
    l.retirada && (endereco ? `Retirada grátis na loja: ${endereco}. A loja avisa quando o pedido estiver pronto.` : 'Retirada grátis na loja. A loja avisa quando o pedido estiver pronto.'),
    l.aceita_troca && 'Buyback (aparelho na troca)',
    l.aceita_troca && 'O valor do seu aparelho usado só é definido depois que a loja avalia o aparelho pessoalmente. Se o aparelho não estiver como foi descrito, o valor pode mudar ou a troca pode não ser aceita.',
    'Fotos e descrições',
    'As fotos são ilustrativas e as cores podem variar um pouco conforme a tela. Em caso de dúvida, pergunte à loja antes de comprar.',
    'Contato',
    `Dúvidas sobre o pedido: fale com a loja ${fale}.` + (endereco ? ` Endereço: ${endereco}.` : ''),
  ],
}

const INGLES = {
  privacidade: ({ loja, fale }) => [
    `This policy explains how ${loja} handles your data when you use this catalog.`,
    'What data we use',
    'The catalog asks for no sign-up or password. When you send an order or a question, WhatsApp opens with a ready message. What you write there (name, delivery address, products and, if any, the Buyback device) goes only in that message to the store. The site does not keep this data.',
    'What stays on your device',
    'The items in your bag are kept in your own browser, so you do not lose your order when you close the page. To erase them, empty the bag or clear your browser data.',
    'Visit counts',
    'We count how many times the catalog and products are opened and how many orders are sent, without identifying you.',
    'Why we use your data',
    'Only to handle your order: confirm products, price, payment, delivery or pickup, and talk to you about the purchase. We do not sell your data. It is only shared with other companies when needed for delivery or payment.',
    'Your rights',
    `You can ask to see, correct or delete your data. Just contact the store ${fale}.`,
  ],
  trocas: ({ fale, endereco }) => [
    'Right of withdrawal',
    'Since the purchase is arranged remotely (on WhatsApp), you may cancel within 7 days after receiving the product. It must come back with all accessories and the box, with no signs of use. The amount paid is refunded by the same payment method.',
    'Defective product',
    `If the product has a defect, contact the store ${fale}. The store will evaluate it and, depending on the case, repair it, replace it or refund you, within the warranty period.`,
    'Other exchanges',
    'Exchanges for color, size or model depend on stock and must be arranged with the store. The product must be unused and in its box.',
    'How to ask',
    `Send a message ${fale} with the buyer's name, the product and the reason.` + (endereco ? ` You can also visit the store: ${endereco}.` : ''),
  ],
  garantia: ({ fale, seminovos }) => [
    'New products',
    'New products have a 90-day legal warranty against defects, plus the manufacturer warranty when there is one. New, sealed Apple devices have a 1-year manufacturer warranty from the purchase date. Keep the invoice: you need it to use the warranty.',
    seminovos && 'Pre-owned (Swap, Open Box and CPO)',
    seminovos && 'Pre-owned devices have a 90-day store warranty against defects, from delivery. CPO or Open Box devices still under manufacturer warranty keep it too.',
    'What is not covered',
    'Drops, bumps, broken screen or glass, liquid contact, misuse, natural wear (such as the battery) and devices opened or repaired by someone else.',
    'How to use the warranty',
    `Contact the store ${fale} with the product, the purchase date and the problem. The store will tell you whether service is at the store or at the manufacturer.`,
  ],
  termos: ({ loja, fale, endereco, l }) => [
    `These terms apply to purchases made through the ${loja} catalog.`,
    'How it works',
    'The catalog shows products and prices. The order is sent on WhatsApp and is only confirmed when the store replies confirming stock, price and delivery or pickup.',
    'Prices and stock',
    'Prices may change without notice and are valid when the order is confirmed. If a product runs out or shows a wrong price, the store will let you know and you can pick another product or cancel.',
    'Payment',
    (l.pagamento ? `Payment methods: ${l.pagamento.trim().replace(/\.$/, '')}.` : 'Payment methods are arranged on WhatsApp.')
      + (l.pix_desconto > 0 ? ` ${l.pix_desconto}% off with Pix.` : '') + (l.parcelas > 1 ? ` Up to ${l.parcelas} card installments.` : ''),
    (l.entrega || l.retirada) && 'Delivery and pickup',
    l.entrega && (l.entrega_info ? (/^delivery/i.test(l.entrega_info.trim()) ? '' : 'Delivery: ') + `${l.entrega_info.trim().replace(/\.$/, '')}.` : 'Delivery: time and cost are given on WhatsApp.'),
    l.retirada && (endereco ? `Free pickup at the store: ${endereco}. The store lets you know when the order is ready.` : 'Free pickup at the store. The store lets you know when the order is ready.'),
    l.aceita_troca && 'Buyback (trade-in)',
    l.aceita_troca && 'The value of your used device is only set after the store evaluates it in person. If the device is not as described, the value may change or the trade-in may be declined.',
    'Photos and descriptions',
    'Photos are illustrative and colors may vary slightly depending on the screen. If in doubt, ask the store before buying.',
    'Contact',
    `Questions about your order: contact the store ${fale}.` + (endereco ? ` Address: ${endereco}.` : ''),
  ],
}
