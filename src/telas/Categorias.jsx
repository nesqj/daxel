import { useState } from 'react'
import { t } from '../i18n.js'
import { criarCategoria, excluirCategoria, moverCategoria, mudarIconeCategoria, mudarVisibilidadeCategoria, renomearCategoria, usarCategoriasProntas } from '../casos-de-uso/catalogo.js'
import { ICONES_CATEGORIA, MODELOS_CATEGORIAS, iconeDaCategoria } from '../dominio/catalogo.js'
import IconeCategoria from '../componentes/IconeCategoria.jsx'
import { confirmar } from '../componentes/avisos-tela.jsx'
import { IconeDescer, IconeOlho, IconeOlhoFechado, IconeSubir } from '../componentes/icones.jsx'

// Categorias do catálogo no jeito do Brixa: criar, renomear (na própria linha), apagar e mudar a ordem em que aparecem para o cliente.
// No topo, as categorias prontas de loja de celular ou de roupas (com ícones); tocar no ícone de uma categoria troca o desenho.
export default function Categorias({ dados, executar, semTitulo }) {
  const [nome, setNome] = useState('')
  const [editando, setEditando] = useState(null) // { id, nome } enquanto renomeia
  const [ocupado, setOcupado] = useState(false)
  const [escolhendoIcone, setEscolhendoIcone] = useState(null) // id da categoria com a lista de ícones aberta
  const quantos = (id) => dados.produtos.filter((p) => p.categoria_id === id).length

  async function criar(e) {
    e.preventDefault()
    setOcupado(true)
    if (await executar(criarCategoria(dados, nome), t('Categoria criada.'))) setNome('')
    setOcupado(false)
  }
  async function renomear(c) {
    const novo = editando.nome.trim()
    if (!novo || novo === c.nome) return setEditando(null)
    if (await executar(renomearCategoria(dados, c, novo), t('Categoria renomeada.'))) setEditando(null)
  }
  async function excluir(c) {
    const n = quantos(c.id)
    const texto = n
      ? t('Excluir a categoria "{nome}"? Os {n} produtos dela continuam no catálogo, só ficam sem categoria.', { nome: c.nome, n })
      : t('Excluir a categoria "{nome}"?', { nome: c.nome })
    if (await confirmar(texto, { botao: t('Excluir') })) executar(excluirCategoria(c), t('Categoria excluída.'))
  }
  async function usarProntas(tipo) {
    const caso = usarCategoriasProntas(dados, tipo)
    const nomes = MODELOS_CATEGORIAS[tipo].map((m) => t(m.nome)).filter((n) => !dados.categorias.some((c) => c.nome.trim().toLowerCase() === n.toLowerCase()))
    if (!nomes.length) {
      setOcupado(true); await executar(caso, t('Essas categorias já estão na sua loja.')); setOcupado(false)
      return
    }
    if (!(await confirmar(t('Criar {n} categorias: {nomes}?', { n: nomes.length, nomes: nomes.join(', ') }), { botao: t('Criar') }))) return
    setOcupado(true)
    await executar(caso, t('Categorias criadas.'))
    setOcupado(false)
  }
  async function trocarIcone(c, icone) {
    setEscolhendoIcone(null)
    if ((c.icone || null) === icone) return
    await executar(mudarIconeCategoria(c, icone), t('Ícone trocado.'))
  }
  async function mostrarOuOcultar(c) {
    setOcupado(true)
    await executar(mudarVisibilidadeCategoria(c, !c.oculta), c.oculta ? t('"{nome}" voltou a aparecer no catálogo.', { nome: c.nome }) : t('"{nome}" foi ocultada do catálogo.', { nome: c.nome }))
    setOcupado(false)
  }
  async function mover(c, direcao) {
    setOcupado(true)
    await executar(moverCategoria(dados, c, direcao))
    setOcupado(false)
  }

  return (
    <section className="tela-registro">
      {!semTitulo && <h2>{t('Categorias')}</h2>}
      <div className="cat-pagina">
        <p className="texto-precos">{t('As categorias aparecem no topo do catálogo, nesta ordem, mesmo sem produto. Toque no olho para ocultar uma do catálogo.')}</p>
        {/* categorias prontas: um toque cria as categorias mais comuns do tipo de loja, já com ícone */}
        <div className="dx-prontas">
          <div className="dx-prontas-txt">
            <b>{t('Categorias prontas')}</b>
            <small>{t('Escolha o tipo da sua loja e as categorias mais comuns são criadas, já com ícone. Depois é só renomear ou excluir o que não usar.')}</small>
          </div>
          <div className="dx-prontas-botoes">
            <button type="button" className="sec" disabled={ocupado} onClick={() => usarProntas('celular')}><IconeCategoria id="celular" tamanho={20} /> {t('Loja de celular')}</button>
            <button type="button" className="sec" disabled={ocupado} onClick={() => usarProntas('roupas')}><IconeCategoria id="camiseta" tamanho={20} /> {t('Loja de roupas')}</button>
          </div>
        </div>

        <form className="cat-nova" onSubmit={criar}>
          <input required maxLength={40} placeholder={t('Nome da nova categoria (ex: Camisetas)')} value={nome} onChange={(e) => setNome(e.target.value)} />
          <button type="submit" disabled={ocupado || !nome.trim()}>+ {t('Criar categoria')}</button>
        </form>

        {dados.categorias.length === 0 ? (
          <div className="painel"><p className="vazio">{t('Nenhuma categoria ainda.')}</p></div>
        ) : (
          <div className="cat-lista">
            {dados.categorias.map((c, i) => {
              const renomeando = editando?.id === c.id
              return (
                <div key={c.id} className={'cat-item' + (c.oculta ? ' dx-oculta' : '')}>
                  <div className="cat-topo">
                    {renomeando ? (
                      <form className="cat-renomear" onSubmit={(e) => { e.preventDefault(); renomear(c) }}>
                        <input autoFocus maxLength={40} value={editando.nome} onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                          onKeyDown={(e) => { if (e.key === 'Escape') setEditando(null) }} aria-label={t('Nome da categoria')} />
                        <button type="submit">{t('Salvar')}</button>
                        <button type="button" className="sec" onClick={() => setEditando(null)}>{t('Cancelar')}</button>
                      </form>
                    ) : (
                      <>
                        <span className="cat-nome">
                          <button type="button" className={'cat-icone dx-cat-icone' + (escolhendoIcone === c.id ? ' on' : '')} onClick={() => setEscolhendoIcone(escolhendoIcone === c.id ? null : c.id)}
                            aria-label={t('Trocar ícone de {nome}', { nome: c.nome })} aria-expanded={escolhendoIcone === c.id} title={t('Trocar ícone')}>
                            <IconeCategoria id={iconeDaCategoria(c) || 'etiqueta'} />
                          </button>
                          <span className="cat-texto"><b>{c.nome}</b><small>{t('{n} produto(s)', { n: quantos(c.id) })}{c.oculta && <> · <span className="dx-oculta-txt">{t('Oculta no catálogo')}</span></>}</small></span>
                        </span>
                        <span className="cat-acoes">
                          <button className={'icone-btn dx-olho' + (c.oculta ? ' fechado' : '')} disabled={ocupado} onClick={() => mostrarOuOcultar(c)} aria-pressed={!!c.oculta}
                            aria-label={c.oculta ? t('Mostrar "{nome}" no catálogo', { nome: c.nome }) : t('Ocultar "{nome}" do catálogo', { nome: c.nome })}
                            title={c.oculta ? t('Mostrar no catálogo') : t('Ocultar do catálogo')}>{c.oculta ? <IconeOlhoFechado /> : <IconeOlho />}</button>
                          <button className="icone-btn" disabled={ocupado || i === 0} onClick={() => mover(c, -1)} aria-label={t('Subir')} title={t('Subir')}><IconeSubir /></button>
                          <button className="icone-btn" disabled={ocupado || i === dados.categorias.length - 1} onClick={() => mover(c, 1)} aria-label={t('Descer')} title={t('Descer')}><IconeDescer /></button>
                          <button className="edit" onClick={() => setEditando({ id: c.id, nome: c.nome })}>{t('Renomear')}</button>
                          <button className="del" onClick={() => excluir(c)}>{t('Excluir')}</button>
                        </span>
                      </>
                    )}
                  </div>
                  {escolhendoIcone === c.id && (
                    <div className="dx-icones" role="radiogroup" aria-label={t('Ícone de {nome}', { nome: c.nome })}>
                      <button type="button" role="radio" aria-checked={!c.icone} className={!c.icone ? 'on' : ''} onClick={() => trocarIcone(c, null)} title={t('Automático (pelo nome)')}>
                        <span className="dx-icones-auto">A</span>
                      </button>
                      {ICONES_CATEGORIA.map((id) => (
                        <button key={id} type="button" role="radio" aria-checked={c.icone === id} className={c.icone === id ? 'on' : ''} onClick={() => trocarIcone(c, id)} aria-label={id}>
                          <IconeCategoria id={id} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
