import { useState } from 'react'
import { t } from '../i18n.js'
import { criarCategoria, excluirCategoria, moverCategoria, renomearCategoria } from '../casos-de-uso/catalogo.js'
import { confirmar } from '../componentes/avisos-tela.jsx'
import { IconeDescer, IconeEtiqueta, IconeSubir } from '../componentes/icones.jsx'

// Categorias do catálogo no jeito do Brixa: criar, renomear (na própria linha), apagar e mudar a ordem em que aparecem para o cliente.
export default function Categorias({ dados, executar, semTitulo }) {
  const [nome, setNome] = useState('')
  const [editando, setEditando] = useState(null) // { id, nome } enquanto renomeia
  const [ocupado, setOcupado] = useState(false)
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
  async function mover(c, direcao) {
    setOcupado(true)
    await executar(moverCategoria(dados, c, direcao))
    setOcupado(false)
  }

  return (
    <section className="tela-registro">
      {!semTitulo && <h2>{t('Categorias')}</h2>}
      <div className="cat-pagina">
        <p className="texto-precos">{t('As categorias aparecem no topo do catálogo, nesta ordem. Categoria sem produto não aparece para o cliente.')}</p>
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
                <div key={c.id} className="cat-item">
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
                          <span className="cat-icone"><IconeEtiqueta /></span>
                          <span className="cat-texto"><b>{c.nome}</b><small>{t('{n} produto(s)', { n: quantos(c.id) })}</small></span>
                        </span>
                        <span className="cat-acoes">
                          <button className="icone-btn" disabled={ocupado || i === 0} onClick={() => mover(c, -1)} aria-label={t('Subir')} title={t('Subir')}><IconeSubir /></button>
                          <button className="icone-btn" disabled={ocupado || i === dados.categorias.length - 1} onClick={() => mover(c, 1)} aria-label={t('Descer')} title={t('Descer')}><IconeDescer /></button>
                          <button className="edit" onClick={() => setEditando({ id: c.id, nome: c.nome })}>{t('Renomear')}</button>
                          <button className="del" onClick={() => excluir(c)}>{t('Excluir')}</button>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
