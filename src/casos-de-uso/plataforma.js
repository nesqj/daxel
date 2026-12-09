// Painel do administrador da plataforma (o banco confere quem pode cada coisa).
// As telas pedem aqui, e não direto à infra: por enquanto é só uma passagem para infra/banco.js.
import { t } from '../i18n.js'
export {
  adminUso as usoDasLojas, adminUsuarios as listarUsuarios, adminCriarLoja as criarLoja, adminSuspender as suspenderLoja,
  adminExcluirLoja as excluirLoja, adminCadastroLoja as buscarCadastroLoja, adminSalvarCadastroLoja as salvarCadastroLoja,
  adminAdmins as listarAdmins, adminAdicionarAdmin as adicionarAdmin, adminRemoverAdmin as removerAdmin,
  adminConfig as configPlataforma, adminDefinirCadastro as definirCadastro, adminPedidos as listarPedidos,
  adminAprovarPedido as aprovarPedido, adminRecusarPedido as recusarPedido, adminAuditoria as auditoria,
  adminSalvarMarca as salvarMarca, marcaPlataforma,
} from '../infra/banco.js'

// Nome legível de cada ação da auditoria
const ACOES = {
  'loja.criada': 'Loja criada', 'loja.salva': 'Dados da loja alterados', 'loja.suspensa': 'Loja suspensa',
  'loja.reativada': 'Loja reativada', 'loja.excluida': 'Loja excluída', 'loja.cadastro': 'Cadastro do cliente alterado',
  'dono.definido': 'Loja entregue ao usuário', 'convite.criado': 'Convite criado', 'convite.aceito': 'Convite aceito',
  'produto.criado': 'Produto criado', 'produto.alterado': 'Produto alterado', 'produto.excluido': 'Produto excluído',
  'categoria.criada': 'Categoria criada', 'categoria.alterada': 'Categoria alterada', 'categoria.excluida': 'Categoria excluída',
  'admin.primeiro': 'Primeiro administrador da plataforma', 'admin.adicionado': 'Administrador da plataforma adicionado',
  'admin.removido': 'Administrador da plataforma removido', 'cadastro.modo': 'Modo de cadastro alterado',
  'pedido.criado': 'Pedido de cadastro recebido', 'pedido.aprovado': 'Pedido de cadastro aprovado', 'pedido.recusado': 'Pedido de cadastro recusado',
  'plataforma.marca': 'Marca da plataforma alterada',
  'cobranca.plano': 'Plano da loja alterado', 'cobranca.config': 'Cobrança configurada', 'cobranca.provedor': 'Provedor de cobrança escolhido',
  'cobranca.segredo': 'Senha do servidor trocada', 'cobranca.conectada': 'Provedor de cobrança conectado',
  'cobranca.isenta': 'Loja isenta de cobrança', 'cobranca.cobrar': 'Loja volta a ser cobrada', 'cobranca.pago-manual': 'Pagamento registrado à mão',
  'cobranca.teste': 'Teste grátis estendido', 'cobranca.pago': 'Pagamento recebido', 'cobranca.cancelada': 'Assinatura cancelada no provedor',
  'plano.criado': 'Plano criado', 'plano.alterado': 'Plano alterado', 'plano.padrao': 'Plano padrão escolhido', 'plano.arquivado': 'Plano arquivado',
  'indicacao.config': 'Programa de indicação configurado', 'indicacao.usada': 'Loja entrou por indicação', 'indicacao.credito': 'Desconto de indicação ganho',
  'indicacao.desconto': 'Desconto de indicação lançado', 'indicacao.usado-manual': 'Desconto de indicação dado à mão',
}
export const nomeAcao = (a) => (ACOES[a] ? t(ACOES[a]) : a)
