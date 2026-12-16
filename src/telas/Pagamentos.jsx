// Pagamentos: como o cliente paga.
// Cartão: em até quantas vezes e a taxa da maquininha de cada número de parcelas (a taxa entra no preço, para a loja receber o valor cheio).
// Pix: o desconto de cada categoria (cada produto pode ter o seu, no cadastro do produto).
// E o texto com as formas que a loja aceita, que aparece no catálogo.
import { useState } from 'react'
import { t } from '../i18n.js'
import { LIMITES_INFO, PARCELAS, PIX_DESCONTOS, condicoesPreco, moeda, pixValido, precoNoPix, taxaParaCampo, lerTaxa, totalNoCartao, valorDaParcela } from '../dominio/catalogo.js'
import { salvarPagamentos } from '../casos-de-uso/catalogo.js'

const EXEMPLO = 100000 // as contas de exemplo usam um produto de R$ 1.000,00

const formDe = (dados) => {
  const c = condicoesPreco(dados.loja)
  return {
    parcelas: c.parcelas,
    taxas: Array.from({ length: 24 }, (_, i) => taxaParaCampo(c.taxas_cartao[i] || 0)),
    pagamento: dados.loja.pagamento || '',
    pix: Object.fromEntries(dados.categorias.map((cat) => [cat.id, pixValido(cat.pix_desconto)])),
  }
}
const opcoesCom = (lista, atual) => (lista.includes(atual) ? lista : [...lista, atual].sort((a, b) => a - b))

export default function Pagamentos({ dados, executar, irPara }) {
  const [form, setForm] = useState(() => formDe(dados))
  const [salvando, setSalvando] = useState(false)
  const mudou = JSON.stringify(form) !== JSON.stringify(formDe(dados))
  const proprios = dados.produtos.filter((p) => p.pix_desconto != null).length

  async function salvar(e) {
    e?.preventDefault()
    setSalvando(true)
    await executar(salvarPagamentos(dados, form), t('Pagamentos salvos.'))
    setSalvando(false)
  }
  const mudarTaxa = (i, v) => setForm((f) => ({ ...f, taxas: f.taxas.map((x, k) => (k === i ? v.replace(/[^\d,.]/g, '').slice(0, 5) : x)) }))

  return (
    <section className="tela-registro dx-pagamentos">
      <div className="pag-acoes">
        <button type="button" className="botao-novo" disabled={!mudou || salvando} onClick={salvar}>{salvando ? t('Salvando...') : t('Salvar')}</button>
      </div>
      <p className="texto-precos">{t('Como o cliente paga: o desconto no Pix, as parcelas no cartão com a taxa da sua maquininha e as formas que você aceita.')}</p>

      <form className="pf" onSubmit={salvar}>
        <div className="pf-grupo">
          <h3 className="pg-titulo">{t('Cartão de crédito')}</h3>
          <label>{t('Parcelar em até')}
            <select value={form.parcelas} onChange={(e) => setForm({ ...form, parcelas: Number(e.target.value) })}>
              {opcoesCom(PARCELAS, form.parcelas).map((n) => <option key={n} value={n}>{n > 1 ? t('{n}x', { n }) : t('Não parcelar (não mostrar)')}</option>)}
            </select>
          </label>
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
        </div>

        <div className="pf-grupo">
          <h3 className="pg-titulo">{t('Desconto no Pix')}</h3>
          <p className="pf-dica pg-dica">{t('Escolha o desconto de cada categoria. Um produto pode ter um desconto diferente: abra o produto em Catálogo e mude em "Desconto no Pix".')}</p>
          {dados.categorias.length === 0
            ? <p className="pf-dica pg-dica">{t('Você ainda não tem categorias.')} <button type="button" className="link pequeno" onClick={() => irPara('categorias')}>{t('Criar categorias')}</button></p>
            : (
              <div className="pg-pix">
                {dados.categorias.map((c) => (
                  <label key={c.id} className="pg-pix-linha">
                    <span>{c.nome}{form.pix[c.id] > 0 && <small>{t('{a} vira {b} no Pix', { a: moeda(EXEMPLO), b: moeda(precoNoPix(EXEMPLO, form.pix[c.id])) })}</small>}</span>
                    <select value={form.pix[c.id]} onChange={(e) => setForm({ ...form, pix: { ...form.pix, [c.id]: Number(e.target.value) } })}>
                      {opcoesCom(PIX_DESCONTOS, form.pix[c.id]).map((n) => <option key={n} value={n}>{n ? n + '%' : t('Sem desconto')}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            )}
          {proprios > 0 && <p className="pf-dica pg-dica">{t('{n} produto(s) com desconto próprio, que vale no lugar do da categoria.', { n: proprios })}</p>}
        </div>

        <div className="pf-grupo">
          <h3 className="pg-titulo">{t('Formas de pagamento')}</h3>
          <label>{t('O que a loja aceita')}
            <input maxLength={LIMITES_INFO.pagamento} placeholder={t('Ex: Pix, cartão e dinheiro')} value={form.pagamento} onChange={(e) => setForm({ ...form, pagamento: e.target.value })} />
            <small className="pf-dica">{t('Aparece no catálogo, em "Veja todas as formas de pagamento" e nas informações da loja.')}</small>
          </label>
        </div>
        <button type="submit" className="pf-salvar so-celular" disabled={!mudou || salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
      </form>
    </section>
  )
}
