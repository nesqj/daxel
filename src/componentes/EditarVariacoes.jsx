// Variações do produto no formulário (ex.: Cor: Azul, Preto / Tamanho: P, M, G).
// Cada variação é um cartãozinho: nome em cima, opções como etiquetas com "x" e um campo para pôr mais
// (Enter ou vírgula adiciona; dá para colar "P, M, G" de uma vez).
import { useRef } from 'react'
import { idioma, t } from '../i18n.js'
import { CONDICOES, ordenarVariacoes, MAX_OPCOES, MAX_TEXTO_VARIACAO, MAX_VARIACOES, SUGESTOES_VARIACAO, ehGrupoDeCondicao, lerPreco, moeda, norm, separarOpcoes } from '../dominio/catalogo.js'
import { IconeFechar, IconeLixo } from './icones.jsx'

export default function EditarVariacoes({ variacoes, mudar }) {
  const refs = useRef([])
  const trocar = (i, campos) => mudar(variacoes.map((g, k) => (k === i ? { ...g, ...campos } : g)))
  const usados = new Set(variacoes.map((g) => norm(g.nome)))
  const sugestoes = SUGESTOES_VARIACAO.filter((s) => !usados.has(norm(t(s))))

  function novaVariacao(nome = '') {
    if (variacoes.length >= MAX_VARIACOES) return
    // "Condição" já vem com Novo, Swap, Open Box e CPO e com preço por opção (cada condição tem o seu preço)
    const condicao = ehGrupoDeCondicao({ nome: nome === t('Condição') ? 'Condição' : nome })
    // entra no lugar certo da ordem da Apple (Cor, Armazenamento, Condição, as outras)
    const nova = { nome, opcoes: condicao ? [...CONDICOES] : [], nova: '', extras: {}, comPreco: condicao }
    const lista = nome ? ordenarVariacoes([...variacoes, nova]) : [...variacoes, nova]
    mudar(lista)
    // já deixa o cursor onde faz sentido: no nome (se veio vazio) ou nas opções
    setTimeout(() => refs.current[lista.indexOf(nova)]?.[nome ? 'opcao' : 'nome']?.focus(), 30)
  }
  // põe as opções digitadas (sem repetir); devolve o que sobrou no campo
  function adicionar(i, texto) {
    const g = variacoes[i]
    const vistas = new Set(g.opcoes.map(norm))
    const novas = separarOpcoes(texto).map((o) => o.slice(0, MAX_TEXTO_VARIACAO)).filter((o) => !vistas.has(norm(o)) && vistas.add(norm(o)))
    trocar(i, { opcoes: [...g.opcoes, ...novas].slice(0, MAX_OPCOES), nova: '' })
  }
  function teclou(e, i) {
    const g = variacoes[i]
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (g.nova.trim()) adicionar(i, g.nova)
    } else if (e.key === 'Backspace' && !g.nova && g.opcoes.length) {
      trocar(i, { opcoes: g.opcoes.slice(0, -1) }) // apagar com o campo vazio tira a última opção
    }
  }

  return (
    <div className="dx-vars">
      {variacoes.map((g, i) => (
        <div key={i} className="dx-var">
          <div className="dx-var-topo">
            <input ref={(el) => { refs.current[i] = { ...refs.current[i], nome: el } }} className="dx-var-nome" maxLength={MAX_TEXTO_VARIACAO}
              placeholder={t('Nome. Ex: Tamanho')} value={g.nome} onChange={(e) => trocar(i, { nome: e.target.value })} aria-label={t('Nome da variação')} />
            <button type="button" className="icone-btn perigo" onClick={() => mudar(variacoes.filter((_, k) => k !== i))} aria-label={t('Tirar variação')} title={t('Tirar variação')}><IconeLixo /></button>
          </div>
          <div className="dx-var-opcoes" onClick={() => refs.current[i]?.opcao?.focus()}>
            {g.opcoes.map((o) => (
              <span key={o} className="dx-var-op">{o}
                <button type="button" onClick={(e) => { e.stopPropagation(); trocar(i, { opcoes: g.opcoes.filter((x) => x !== o) }) }} aria-label={t('Tirar {opcao}', { opcao: o })}><IconeFechar /></button>
              </span>
            ))}
            {g.opcoes.length < MAX_OPCOES && (
              <input ref={(el) => { refs.current[i] = { ...refs.current[i], opcao: el } }} className="dx-var-nova" enterKeyHint="done"
                placeholder={g.opcoes.length ? t('Mais uma...') : t('Opções. Ex: P, M, G')} value={g.nova}
                onChange={(e) => (e.target.value.includes(',') ? adicionar(i, e.target.value) : trocar(i, { nova: e.target.value }))}
                onKeyDown={(e) => teclou(e, i)} onBlur={() => g.nova.trim() && adicionar(i, g.nova)} aria-label={t('Nova opção')} />
            )}
          </div>

        </div>
      ))}

      {variacoes.length < MAX_VARIACOES && (
        <div className="dx-var-mais">
          {sugestoes.map((s) => <button key={s} type="button" className="dx-var-sug" onClick={() => novaVariacao(t(s))}>+ {t(s)}</button>)}
          <button type="button" className="dx-var-sug outra" onClick={() => novaVariacao()}>+ {t('Outra')}</button>
        </div>
      )}
    </div>
  )
}

// Preço por opção (fica no quadro Preço): uma linha por variação ("Armazenamento: o preço muda conforme a opção");
// ligada, aparece cada opção com quanto ela soma ao preço do produto e o total
export function PrecosPorOpcao({ variacoes, mudar, precoBase: base }) {
  const precoBase = Number.isFinite(base) ? base : null // preço do produto ainda inválido ou vazio: sem total
  const trocar = (i, campos) => mudar(variacoes.map((g, k) => (k === i ? { ...g, ...campos } : g)))
  const grupos = variacoes.map((g, i) => ({ g, i })).filter(({ g }) => g.nome.trim() && g.opcoes.length > 0)
  if (!grupos.length) return null
  return (
    <div className="dx-precos-op">
      <b className="dx-precos-op-titulo">{t('Preço por opção')}</b>
      <small className="dv-nota">{t('Ponha no preço acima o valor da opção mais barata. Ligue as variações em que o preço muda e diga quanto cada opção soma.')}</small>
      {grupos.map(({ g, i }) => (
        <div key={i} className={'dx-precos-op-grupo' + (g.comPreco ? ' on' : '')}>
          <label className="chave">
            <input type="checkbox" checked={!!g.comPreco} onChange={(e) => trocar(i, { comPreco: e.target.checked })} />
            <span className="trilho" />
            <span className="chave-texto">{g.nome}<small>{g.comPreco ? t('O preço muda conforme a opção.') : t('Todas as opções com o mesmo preço.')}</small></span>
          </label>
          {g.comPreco && (
            <div className="dx-var-precos">
              {precoBase == null && <small className="dv-nota">{t('O produto está sem preço ("Consulte"): os acréscimos só aparecem quando ele tiver preço.')}</small>}
              {g.opcoes.map((o) => {
                const extra = lerPreco(g.extras?.[o] ?? '')
                const final = precoBase != null && !Number.isNaN(extra) ? precoBase + (extra || 0) : null
                return (
                  <div key={o} className="dx-var-preco">
                    <span className="dx-var-preco-nome">{o}</span>
                    <span className="lf-preco"><span>+ R$</span>
                      <input inputMode="decimal" placeholder="0,00" value={g.extras?.[o] ?? ''} aria-label={t('Acréscimo de {opcao}', { opcao: o })}
                        onChange={(e) => trocar(i, { extras: { ...g.extras, [o]: e.target.value } })} />
                    </span>
                    <small className={'dx-var-final' + (Number.isNaN(extra) ? ' bad' : '')}>{Number.isNaN(extra) ? t('Valor inválido') : final != null ? '= ' + moeda(final, idioma()) : ''}</small>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
