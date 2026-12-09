// Painel → Cobrança → Indicação: lança agora os descontos de indicação pendentes (os avisos de pagamento já fazem isso sozinhos).
import { ErroHttp, endereco, rpc, tokenDe } from '../_lib/comum.js'
import { aplicarDescontos } from '../_lib/indicacao.js'

export default endereco('POST', async (req) => {
  if (!(await rpc('e_admin_plataforma', {}, tokenDe(req)))) throw new ErroHttp(403, 'sem-permissao')
  return aplicarDescontos()
})
