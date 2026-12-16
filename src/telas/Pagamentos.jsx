// Pagamentos: como o cliente paga.
// Cartão: em até quantas vezes e a taxa da maquininha de cada número de parcelas (a taxa entra no preço, para a loja receber o valor cheio).
// Pix: o desconto de cada categoria (cada produto pode ter o seu, no cadastro do produto).
import { useState } from 'react'
import { t } from '../i18n.js'
import { PARCELAS, condicoesPreco, moeda, pixValido, taxaParaCampo, lerTaxa, totalNoCartao, valorDaParcela } from '../dominio/catalogo.js'
import { salvarPagamentos } from '../casos-de-uso/catalogo.js'
import { IconeDireita } from '../componentes/icones.jsx'

// quadro que abre e fecha: fechado, mostra só o título e um resumo do que está configurado
function Quadro({ titulo, resumo, aberto, alternar, children }) {
  return (
    <div className={'pf-grupo pg-quadro' + (aberto ? ' aberto' : '')}>
      <button type="button" className="pg-quadro-topo" aria-expanded={aberto} onClick={alternar}>
        <span><b className="pg-titulo">{titulo}</b><small>{resumo}</small></span>
        <IconeDireita />
      </button>
      {aberto && <div className="pg-quadro-corpo">{children}</div>}
    </div>
  )
}

const EXEMPLO = 100000 // as contas de exemplo usam um produto de R$ 1.000,00

const formDe = (dados) => {
  const c = condicoesPreco(dados.loja)
  return {
    parcelas: c.parcelas,
    taxas: Array.from({ length: 24 }, (_, i) => taxaParaCampo(c.taxas_cartao[i] || 0)),
    pix: Object.fromEntries(dados.categorias.map((cat) => [cat.id, pixValido(cat.pix_desconto) ? String(pixValido(cat.pix_desconto)) : ''])),
  }
}
const opcoesCom = (lista, atual) => (lista.includes(atual) ? lista : [...lista, atual].sort((a, b) => a - b))

export default function Pagamentos({ dados, executar, irPara }) {
  const [form, setForm] = useState(() => formDe(dados))
  const [salvando, setSalvando] = useState(false)
  const mudou = JSON.stringify(form) !== JSON.stringify(formDe(dados))
  const proprios = dados.produtos.filter((p) => p.pix_desconto != null).length
  const [aberto, setAberto] = useState(null) // 'cartao', 'pix' ou nenhum (os dois começam fechados)
  const alternar = (q) => setAberto((a) => (a === q ? null : q))
  // resumos dos quadros fechados
  const comTaxa = form.taxas.slice(0, form.parcelas).some((x) => lerTaxa(x) > 0)
  const resumoCartao = form.parcelas > 1
    ? t('Até {n}x', { n: form.parcelas }) + ' · ' + (comTaxa ? t('com a taxa da maquininha') : t('sem juros'))
    : t('Não parcela')
  const pixes = dados.categorias.map((c) => pixValido(form.pix[c.id]) || 0)
  // desconto de verdade no Pix: quanto o Pix sai mais barato que o cartão à vista (taxa do 1x), arredondado para baixo
  const pixReal = Math.max(0, Math.floor((1 - EXEMPLO / totalNoCartao(EXEMPLO, lerTaxa(form.taxas[0]))) * 100))
  const resumoPix = !pixes.length || pixes.every((x) => !x) ? t('Sem desconto')
    : pixReal > 0 ? (pixes.every(Boolean) ? t('{n}% em todas as categorias', { n: pixReal }) : t('{n}% em algumas categorias', { n: pixReal }))
      : t('Sem taxa no 1x: o desconto não aparece')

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
      <p className="texto-precos">{t('Como o cliente paga: o desconto no Pix e as parcelas no cartão com a taxa da sua maquininha.')}</p>

      <form className="pf" onSubmit={salvar}>
        <Quadro titulo={t('Cartão de crédito')} resumo={resumoCartao} aberto={aberto === 'cartao'} alternar={() => alternar('cartao')}>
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
        </Quadro>

        <Quadro titulo={t('Desconto no Pix')} resumo={resumoPix} aberto={aberto === 'pix'} alternar={() => alternar('pix')}>
          <p className="pf-dica pg-dica">{t('Ligue o desconto no Pix nas categorias que quiser (qualquer número acima de 0). O catálogo mostra o desconto de verdade: a diferença entre o preço do produto (que é o do Pix) e o cartão à vista com a taxa da maquininha do 1x. Um produto pode ser diferente: abra o produto em Catálogo e mude em "Desconto no Pix".')}</p>
          {dados.categorias.length === 0
            ? <p className="pf-dica pg-dica">{t('Você ainda não tem categorias.')} <button type="button" className="link pequeno" onClick={() => irPara('categorias')}>{t('Criar categorias')}</button></p>
            : (
              <div className="pg-pix">
                {dados.categorias.map((c) => (
                  <label key={c.id} className="pg-pix-linha">
                    <span>{c.nome}{pixValido(form.pix[c.id]) > 0 && <small>{pixReal > 0 ? t('Aparece "{n}% de desconto no Pix"', { n: pixReal }) : t('Sem taxa no 1x: o desconto não aparece')}</small>}</span>
                    <span className="pg-taxa pg-pix-campo">
                      <input inputMode="numeric" placeholder="0" aria-label={t('Desconto no Pix de {nome}', { nome: c.nome })} value={form.pix[c.id]}
                        onChange={(e) => setForm({ ...form, pix: { ...form.pix, [c.id]: e.target.value.replace(/\D/g, '').slice(0, 2) } })} />
                      <span>%</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          {proprios > 0 && <p className="pf-dica pg-dica">{t('{n} produto(s) com desconto próprio, que vale no lugar do da categoria.', { n: proprios })}</p>}
        </Quadro>

        <button type="submit" className="pf-salvar so-celular" disabled={!mudou || salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
      </form>
    </section>
  )
}
