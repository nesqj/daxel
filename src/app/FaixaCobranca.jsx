// Aviso no topo: pagamento em atraso, ou fim do teste grátis chegando.
// Fica num cartão como os do app: ícone redondo, título, uma frase menor e o botão para ver o plano.
import { t } from '../i18n.js'
import { IconeCobranca, IconePresente } from '../componentes/icones.jsx'

export default function FaixaCobranca({ faixa, adminDaLoja, verPlano }) {
  const atraso = faixa.tipo === 'atrasada'
  const titulo = atraso ? t('Pagamento em atraso')
    : faixa.dias === 0 ? t('Seu teste grátis termina hoje') : t('Seu teste grátis termina em {n} dia(s)', { n: faixa.dias })
  const texto = atraso
    ? (adminDaLoja ? t('Pague para a loja não ser suspensa.') : t('Avise o administrador da loja.'))
    : t('Assine para continuar usando.')
  return (
    <div className={'faixa-cobranca' + (atraso ? ' atraso' : '')}>
      <span className="fc-icone">{atraso ? <IconeCobranca /> : <IconePresente />}</span>
      <span className="fc-txt"><b>{titulo}</b><small>{texto}</small></span>
      {adminDaLoja && <button onClick={verPlano}>{atraso ? t('Pagar agora') : t('Ver planos')}</button>}
    </div>
  )
}
