// Itens do menu do painel: barra lateral e barra de baixo no celular
import { IconeCaixaProduto, IconeCartao, IconeChave, IconeCobranca, IconeCompartilhar, IconeEscudo, IconeGrafico, IconeInicio, IconeLista, IconeLoja, IconePainel, IconePaleta, IconeUsuarios } from '../componentes/icones.jsx'

// Grupos e itens da barra lateral. Grupo sem nome = itens soltos no topo, sem título.
// "Catálogo" abre em Produtos e tem a aba Categorias dentro (tambem: telas que acendem o mesmo item)
const GRUPOS = [
  {
    nome: '',
    itens: [
      { id: 'inicio', nome: 'Início', icone: IconeInicio },
      { id: 'produtos', nome: 'Catálogo', icone: IconeCaixaProduto, tambem: ['categorias'], sub: [{ id: 'produtos', nome: 'Produtos' }, { id: 'categorias', nome: 'Categorias' }] },
      { id: 'divulgar', nome: 'Divulgar', icone: IconeCompartilhar },
    ],
  },
  {
    nome: 'Loja',
    itens: [
      { id: 'temas', nome: 'Minha loja', icone: IconeLoja, tambem: ['informacoes', 'loja'], sub: [{ id: 'temas', nome: 'Temas' }, { id: 'informacoes', nome: 'Informações' }] },
      { id: 'pagamentos', nome: 'Pagamentos', icone: IconeCartao },
    ],
  },
]

// Painel "Admin Plataforma" (só administradores da plataforma)
const GRUPOS_ADMIN = [
  {
    nome: 'Operação',
    itens: [
      { id: 'dashboard', nome: 'Dashboard', icone: IconePainel },
      { id: 'auditoria', nome: 'Auditoria', icone: IconeLista },
    ],
  },
  {
    nome: 'Clientes',
    itens: [
      { id: 'orgs', nome: 'Usuários', icone: IconeUsuarios },
      { id: 'admins', nome: 'Administradores', icone: IconeEscudo },
      { id: 'uso', nome: 'Uso', icone: IconeGrafico },
    ],
  },
  {
    nome: 'Plataforma',
    itens: [
      { id: 'cobranca', nome: 'Cobrança', icone: IconeCobranca },
      { id: 'marca', nome: 'Marca', icone: IconePaleta },
      { id: 'cadastro', nome: 'Cadastro', icone: IconeChave },
    ],
  },
]
// item do painel da plataforma aberto agora
export const itemDoAdmin = (tela) => GRUPOS_ADMIN.flatMap((g) => g.itens).find((i) => i.id === tela)

export const todosOsItens = () => GRUPOS.flatMap((g) => g.itens)
// o item do menu que fica aceso nesta tela (Categorias acende "Catálogo")
export const itemDaTela = (aba) => todosOsItens().find((i) => i.id === aba || i.tambem?.includes(aba))

// barra de baixo no celular (o botão "+" cria um produto)
export const BARRA_BAIXO = ['inicio', 'produtos', 'divulgar', 'temas']

export const gruposDoMenu = (noAdmin) => (noAdmin ? GRUPOS_ADMIN : GRUPOS)
