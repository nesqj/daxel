// Pagamentos (dentro de Minha loja → Informações): o quadro "Cartão de crédito", com em até quantas vezes
// e a taxa da maquininha de cada número de parcelas (a taxa entra no preço, para a loja receber o valor cheio).
import { t } from '../i18n.js'
import { PARCELAS, condicoesPreco, moeda, pixValido, taxaParaCampo, lerTaxa, totalNoCartao, valorDaParcela } from '../dominio/catalogo.js'

const EXEMPLO = 100000 // as contas de exemplo usam um produto de R$ 1.000,00

export const formPagamentos = (dados) => {
  const c = condicoesPreco(dados.loja)
  return {
    parcelas: c.parcelas,
    taxas: Array.from({ length: 24 }, (_, i) => taxaParaCampo(c.taxas_cartao[i] || 0)),
    pix: Object.fromEntries(dados.categorias.map((cat) => [cat.id, pixValido(cat.pix_desconto) ? String(pixValido(cat.pix_desconto)) : ''])),
  }
}
const opcoesCom = (lista, atual) => (lista.includes(atual) ? lista : [...lista, atual].sort((a, b) => a - b))

export function QuadroCartao({ Quadro, form, setForm, aberto, alternar }) {
  const comTaxa = form.taxas.slice(0, form.parcelas).some((x) => lerTaxa(x) > 0)
  const resumoCartao = form.parcelas > 1
    ? t('Até {n}x', { n: form.parcelas }) + ' · ' + (comTaxa ? t('com a taxa da maquininha') : t('sem juros'))
    : t('Não parcela')
  // desconto de verdade no Pix: quanto o Pix sai mais barato que o cartão à vista (taxa do 1x), arredondado para baixo
  const pixReal = Math.max(0, Math.floor((1 - EXEMPLO / totalNoCartao(EXEMPLO, lerTaxa(form.taxas[0]))) * 100))
  const mudarTaxa = (i, v) => setForm((f) => ({ ...f, taxas: f.taxas.map((x, k) => (k === i ? v.replace(/[^\d,.]/g, '').slice(0, 5) : x)) }))
  return (
    <Quadro titulo={t('Cartão de crédito')} resumo={resumoCartao} aberto={aberto} alternar={alternar}>
          <p className="pf-dica pg-dica">{t('Como o cliente paga: o preço do produto é o do Pix; no cartão, entra a taxa da sua maquininha.')}</p>
          <label>{t('Parcelar em até')}
            <select value={form.parcelas} onChange={(e) => setForm({ ...form, parcelas: Number(e.target.value) })}>
              {opcoesCom(PARCELAS, form.parcelas).map((n) => <option key={n} value={n}>{n > 1 ? t('{n}x', { n }) : t('Não parcelar (não mostrar)')}</option>)}
            </select>
          </label>
          <p className="pf-dica pg-dica">{pixReal > 0
            ? t('No catálogo aparece "{n}% de desconto no Pix": a diferença entre o preço do produto (o do Pix) e o cartão à vista, com a taxa do 1x.', { n: pixReal })
            : t('Com uma taxa no 1x, o catálogo mostra sozinho o desconto no Pix (a diferença para o cartão à vista).')}</p>
          {form.parcelas > 1 && <>
            <p className="pf-dica pg-dica">{t('Digite a taxa que a sua maquininha cobra em cada parcela (veja no app da maquininha). A taxa é somada ao preço, para você receber o valor cheio. Deixe vazio para "sem juros".')}</p>
            <div className="pg-taxas" role="table" aria-label={t('Taxas da maquininha')}>
              <div className="pg-linha pg-cabeca" role="row">
                <span role="columnheader">{t('Parcelas')}</span>
                <span role="columnheader">{t('Taxa')}</span>
                <span role="columnheader">{t('Produto de {valor} fica', { valor: moeda(EXEMPLO) })}</span>
              </div>
              {Array.from({ length: form.parcelas }, (_, i) => {
                const n = i + 1, taxa = lerTaxa(form.taxas[i])
                return (
                  <div key={n} className="pg-linha" role="row">
                    <span role="cell"><b>{n}x</b>{n === 1 && <small>{t('à vista')}</small>}</span>
                    <span role="cell" className="pg-taxa">
                      <input inputMode="decimal" placeholder="0" aria-label={t('Taxa em {n}x', { n })} value={form.taxas[i]} onChange={(e) => mudarTaxa(i, e.target.value)} />
                      <span>%</span>
                    </span>
                    <span role="cell" className="pg-conta">
                      {taxa > 0
                        ? <>{n > 1 ? t('{n}x de {valor}', { n, valor: moeda(valorDaParcela(EXEMPLO, n, taxa)) }) : moeda(totalNoCartao(EXEMPLO, taxa))}
                          <small>{t('Total {valor}', { valor: moeda(n > 1 ? valorDaParcela(EXEMPLO, n, taxa) * n : totalNoCartao(EXEMPLO, taxa)) })}</small></>
                        : <>{n > 1 ? t('{n}x de {valor}', { n, valor: moeda(valorDaParcela(EXEMPLO, n)) }) : moeda(EXEMPLO)}<small>{t('sem juros')}</small></>}
                    </span>
                  </div>
                )
              })}
            </div>
          </>}
        </Quadro>
  )
}
