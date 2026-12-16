import { useEffect, useMemo, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { filtrarProdutos, fotoPequena, moeda, norm, porOrdem } from '../dominio/catalogo.js'
import { excluirProduto } from '../casos-de-uso/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { confirmar } from '../componentes/avisos-tela.jsx'
import { IconeFechar, IconeFoto } from '../componentes/icones.jsx'
import { BotaoVerMais, useVerMais } from '../componentes/VerMais.jsx'
import { useCelular } from '../componentes/useCelular.js'
import EditarProduto from './EditarProduto.jsx'
import OrganizarProdutos from '../componentes/OrganizarProdutos.jsx'

// Lista de produtos da loja (no mesmo jeito da tela de produtos do Brixa):
// busca, pílulas de situação e ordem, quantos produtos; no celular, cartões compactos; no computador, tabela.
// Tocar no produto (ou em "Editar") abre o formulário.
export default function Produtos({ dados, executar, irPara, novo, semTitulo }) {
  const celular = useCelular()
  // busca pedida pela barra do alto do painel
  const [busca, setBusca] = useState(() => { try { const b = sessionStorage.getItem('produtos-busca'); sessionStorage.removeItem('produtos-busca'); return b || '' } catch { return '' } })
  // filtro pedido pelo Início (toque num número ou aviso): 'semfoto', 'semcategoria', 'cat:<id>'...
  const [pedido] = useState(() => { try { const f = sessionStorage.getItem('produtos-filtro'); sessionStorage.removeItem('produtos-filtro'); return f || '' } catch { return '' } })
  const [categoria, setCategoria] = useState(() => (pedido === 'semcategoria' ? 'sem' : pedido.startsWith('cat:') ? pedido.slice(4) : null)) // null = todas; 'sem' = sem categoria
  const [situacao, setSituacao] = useState(() => (pedido === 'semfoto' ? 'semfoto' : 'todos')) // 'todos' | 'semfoto'
  const [ordem, setOrdem] = useState('catalogo') // 'catalogo' (como o cliente vê), 'az' ou 'recentes' (alterados por último primeiro)
  const [organizando, setOrganizando] = useState(false)
  const [aberto, setAberto] = useState(null) // produto no formulário; {} = novo

  // botão "+ Produto" (barra de baixo / Início): abre o formulário de produto novo
  useEffect(() => { if (novo) setAberto({}) }, [novo])

  const nomeCategoria = useMemo(() => Object.fromEntries(dados.categorias.map((c) => [c.id, c.nome])), [dados.categorias])
  // posição da categoria no catálogo (sem categoria fica no fim, como no catálogo)
  const posCategoria = (p) => { const i = dados.categorias.findIndex((c) => c.id === p.categoria); return i < 0 ? 1e6 : i }
  const produtos = useMemo(() => dados.produtos.map((p) => ({ ...p, categoria: p.categoria_id })), [dados.produtos])
  const b = norm(busca)
  // a busca acha pelo nome, pela descrição ou pelo nome da categoria
  const lista = [
    ...filtrarProdutos(produtos, { busca, categoria }),
    ...(b ? filtrarProdutos(produtos, { categoria }).filter((p) => p.categoria && norm(nomeCategoria[p.categoria]).includes(b) && !norm(p.nome).includes(b) && !norm(p.descricao).includes(b)) : []),
  ]
    .filter((p) => situacao === 'todos' || (situacao === 'ocultos' ? p.oculto : !p.fotos.length))
    .sort(ordem === 'az' ? (x, y) => x.nome.localeCompare(y.nome)
      : ordem === 'recentes' ? (x, y) => String(y.atualizado_em || '').localeCompare(String(x.atualizado_em || ''))
        : (x, y) => posCategoria(x) - posCategoria(y) || porOrdem(x, y))
  const { mostrar, resto, verMais } = useVerMais(lista, [busca, categoria, situacao, ordem].join('|'))
  const filtrando = b || categoria || situacao !== 'todos'

  // em promoção: o preço normal riscado e o promocional
  const preco = (p) => (p.preco_centavos == null || !p.mostrar_preco ? null
    : p.promo_centavos != null ? <span className="dx-preco-promo"><s>{moeda(p.preco_centavos, idioma())}</s>{moeda(p.promo_centavos, idioma())}</span>
      : moeda(p.preco_centavos, idioma()))
  const marcas = (p) => (p.destaque ? ' · ★ ' + t('Destaque') : '')
  const selo = (p) => p.oculto && <span className="dx-selo-oculto">{t('Oculto')}</span>
  const nomeCat = (p) => (p.categoria ? nomeCategoria[p.categoria] : t('Sem categoria'))
  const foto = (p) => (p.fotos[0] ? <img src={urlArquivo(fotoPequena(p.fotos[0]))} alt="" loading="lazy" decoding="async" /> : <IconeFoto />)

  async function excluir(p) {
    if (!(await confirmar(t('Excluir "{produto}"? As fotos dele também serão apagadas.', { produto: p.nome }), { botao: t('Excluir') }))) return
    executar(excluirProduto(p), t('Produto excluído.'))
  }

  const pilula = (id, nome) => <button className={situacao === id ? 'on' : ''} onClick={() => setSituacao(id)}>{t(nome)}</button>
  const vazio = produtos.length ? t('Nada encontrado.') : t('Nenhum produto ainda. Toque em "Novo produto".')

  // computador: o produto abre como página (no jeito da Shopify), no lugar da lista
  if (aberto && window.matchMedia('(min-width: 768px)').matches) {
    return <EditarProduto dados={dados} produto={aberto.id ? aberto : null} executar={executar} irPara={irPara} onFechar={() => setAberto(null)} />
  }

  return (
    <section className="tela-registro dx-produtos">
      {!semTitulo && <h2>{t('Produtos')}</h2>}
      <div className="pag-acoes">
        {produtos.length > 1 && <button className="botao-novo sec dx-organizar" onClick={() => setOrganizando(true)}>{t('Organizar')}</button>}
        <button className="botao-novo" onClick={() => setAberto({})}>+ {t('Novo produto')}</button>
      </div>
      <p className="texto-precos">{celular
        ? t('Toque no produto para mudar as fotos, o preço, a categoria ou a descrição. Produto que acabou de vez: exclua.')
        : t('Os produtos que aparecem no seu catálogo. Em "Editar" você muda as fotos, o preço, a categoria ou a descrição. Produto que acabou de vez: exclua.')}</p>

      <div className="cb-busca">
        <input className="busca" type="search" placeholder={t('Buscar produto, categoria ou SKU...')} value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="an-pilulas">
          {pilula('todos', 'Todos')}
          {(situacao === 'ocultos' || produtos.some((p) => p.oculto)) && pilula('ocultos', 'Ocultos')}
          {(situacao === 'semfoto' || produtos.some((p) => !p.fotos.length)) && pilula('semfoto', 'Sem foto')}
          <span className="pilula-sep" />
          <button className={ordem === 'catalogo' ? 'on' : ''} onClick={() => setOrdem('catalogo')}>{t('Como no catálogo')}</button>
          <button className={ordem === 'az' ? 'on' : ''} onClick={() => setOrdem('az')}>{t('A–Z')}</button>
          <button className={ordem === 'recentes' ? 'on' : ''} onClick={() => setOrdem('recentes')}>{t('Mais recentes')}</button>
        </div>
      </div>

      <div className="info-produtos">
        <small className="qtd-produtos">{filtrando ? t('{n} de {total} produto(s)', { n: lista.length, total: produtos.length }) : t('{n} produto(s) cadastrado(s)', { n: produtos.length })}</small>
        {/* filtro de categoria pedido pelo Início: mostra qual é e deixa tirar */}
        {categoria && (
          <button className="dx-filtro-cat" onClick={() => setCategoria(null)} aria-label={t('Tirar filtro')}>
            {categoria === 'sem' ? t('Sem categoria') : nomeCategoria[categoria] || t('Categoria')}<IconeFechar />
          </button>
        )}
      </div>

      {celular ? (
        // celular: cartão compacto (foto, nome, categoria, preço e situação); tocar abre o formulário
        <div className="cb-lista">
          {lista.length === 0 && <div className="cb-vazio">{vazio}</div>}
          {mostrar.map((p) => (
            <div key={p.id} className="cb-item vd-clicavel" role="button" tabIndex={0}
              onClick={() => setAberto(p)} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) setAberto(p) }}>
              <div className="cb-topo">
                <span className="cb-avatar dx-cb-foto">{foto(p)}</span>
                <span className="cb-quem">
                  <b className="quebra-linhas">{p.nome}{selo(p)}</b>
                  <small>{p.sku ? 'SKU ' + p.sku + ' · ' : ''}{nomeCat(p)}{p.fotos.length ? ' · ' + t('{n} foto(s)', { n: p.fotos.length }) : ' · ' + t('sem foto')}{p.variacoes?.length ? ' · ' + p.variacoes.map((g) => g.nome).join(', ') : ''}{marcas(p)}</small>
                </span>
                <span className="cb-valor">
                  <b>{preco(p) ?? <small className="dx-consulte">{t('Consulte')}</small>}</b>
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // computador: tabela, como no Brixa
        <div className="tw">
          <table>
            <thead>
              <tr><th>{t('Produto')}</th><th>{t('Categoria')}</th><th className="n">{t('Preço')}</th><th></th></tr>
            </thead>
            <tbody>
              {lista.length === 0 && <tr><td colSpan="4" className="vazio">{vazio}</td></tr>}
              {mostrar.map((p) => (
                <tr key={p.id} className="vd-clicavel" onClick={() => setAberto(p)}>
                  <td>
                    <span className="dx-td-produto">
                      <span className="cb-avatar dx-cb-foto">{foto(p)}</span>
                      <span>{p.nome}{selo(p)}<small className="sub-linha">{p.sku ? 'SKU ' + p.sku + ' · ' : ''}{p.fotos.length ? t('{n} foto(s)', { n: p.fotos.length }) : t('sem foto')}{p.variacoes?.length ? ' · ' + p.variacoes.map((g) => g.nome).join(', ') : ''}{marcas(p)}</small></span>
                    </span>
                  </td>
                  <td>{nomeCat(p)}</td>
                  <td className="n">{preco(p) ?? <span className="dx-consulte">{t('Consulte')}</span>}</td>
                  <td className="acoes">
                    <button className="edit" onClick={(e) => { e.stopPropagation(); setAberto(p) }}>{t('Editar')}</button>{' '}
                    <button className="del" onClick={(e) => { e.stopPropagation(); excluir(p) }}>{t('Excluir')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <BotaoVerMais resto={resto} aoTocar={verMais} />

      {organizando && <OrganizarProdutos dados={dados} executar={executar} onFechar={() => setOrganizando(false)} />}
      {aberto && <EditarProduto dados={dados} produto={aberto.id ? aberto : null} executar={executar} irPara={irPara} onFechar={() => setAberto(null)} />}
    </section>
  )
}
