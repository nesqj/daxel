// Cobrança das lojas (planos, Stripe ou Asaas) e programa de indicação.
// O banco confere quem pode cada coisa; os pagamentos passam pelas funções de servidor da Vercel (pasta api/).
import { t } from '../i18n.js'
import { chamarServidor } from '../infra/servidor.js'
export {
  cobrancaDaLoja, trocarPlano, listarPlanos, cobrancaConfig, definirCobranca, definirProvedor, trocarSegredoServidor,
  salvarPlano, planoPadrao, arquivarPlano, cobrancaResumo, isentarLoja, marcarPago, estenderTeste,
  meuProgramaIndicacao, usarIndicacao, indicacaoAdmin, salvarIndicacaoConfig, marcarCreditoUsado,
} from '../infra/banco.js'

export const SITUACOES = {
  isenta: { nome: 'Isenta', classe: '' },
  teste: { nome: 'Teste grátis', classe: 'ok' },
  em_dia: { nome: 'Em dia', classe: 'ok' },
  aguardando: { nome: 'Aguardando o 1º pagamento', classe: 'bad' },
  atrasada: { nome: 'Em atraso', classe: 'bad' },
  suspensa: { nome: 'Suspensa por falta de pagamento', classe: 'bad' },
}
export const nomeSituacao = (s) => t(SITUACOES[s]?.nome || s || '-')
// loja bloqueada por falta de pagamento: o dono só vê a cobrança
export const bloqueada = (s) => s === 'suspensa' || s === 'aguardando'

// Funções de servidor da cobrança (pasta api/, na Vercel)
const ERROS_SERVIDOR = {
  'sem-permissao': 'Você não tem permissão para fazer isso.',
  indisponivel: 'Serviço indisponível no momento. Tente de novo mais tarde.',
  'sem-provedor': 'Escolha o provedor em Cobrança → Conexão.',
  'cobranca-desligada': 'A cobrança está desligada.',
  'loja-isenta': 'Esta loja não tem plano para pagar.',
  'cpf-cnpj': 'Informe um CPF ou CNPJ válido de quem paga.',
  'sem-fatura': 'Não há fatura em aberto agora.',
  'erro-stripe': 'A Stripe recusou o pedido.',
  'erro-asaas': 'O Asaas recusou o pedido.',
}
export async function servidor(caminho, corpo, metodo = 'POST') {
  let r
  try {
    r = await chamarServidor('cobranca/' + caminho, corpo, metodo)
  } catch {
    throw new Error(t('Não foi possível concluir. Verifique a internet e tente de novo.'))
  }
  const j = r.dados
  if (!j) throw new Error(t('Serviço indisponível no momento. Tente de novo mais tarde.'))
  if (!r.ok) throw new Error(t(ERROS_SERVIDOR[j.erro] || 'Não foi possível concluir. Verifique a internet e tente de novo.'))
  return j
}
