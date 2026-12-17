// Os campos da loja como ficam nos formulários do painel (editor do tema e Informações)
import { aparencia, condicoesPreco, informacoes, mostrarWhatsapp } from '../dominio/catalogo.js'
import { politicasDe } from '../dominio/politicas.js'

export const formDaLoja = (l) => ({
  nome: l.nome, slug: l.slug, descricao: l.descricao, cor: l.cor,
  whatsapp: mostrarWhatsapp(l.whatsapp), instagram: l.instagram ? '@' + l.instagram : '', idioma: l.idioma, ...aparencia(l), ...informacoes(l), ...condicoesPreco(l),
  // termos e políticas: um texto por política ('' = usa o texto pronto)
  ...Object.fromEntries(Object.entries(politicasDe(l)).map(([id, texto]) => ['pol_' + id, texto])),
})
