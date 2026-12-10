import { useState } from 'react'
import { t } from '../i18n.js'
import { resumoDoCatalogo } from '../dominio/catalogo.js'
import { linkDoCatalogo } from '../marca.js'
import { useCelular } from '../componentes/useCelular.js'
import FolhaBase from '../componentes/FolhaBase.jsx'
import { Avatar } from '../componentes/Avatar.jsx'
import { abrirCatalogo, copiarLink, mandarLink, podeMandar } from '../componentes/LinkDoCatalogo.jsx'
import {
  IconeAbrir, IconeCaixaProduto, IconeCompartilhar, IconeCopiar, IconeDireita, IconeEtiqueta, IconeFechar, IconeFoto,
  IconeLoja, IconeMais, IconeSino,
} from '../componentes/icones.jsx'
import Estatisticas from '../componentes/Estatisticas.jsx'

// Início: como está o catálogo, numa olhada só (no mesmo jeito do Início do Brixa).
// No computador, um painel com números, desempenho, produtos por categoria, atalhos e avisos.
// No celular, o cartão do link, os atalhos, os números e o desempenho.

// cartão de número do painel do computador
function Kpi({ rotulo, valor, sub, classe, onClick, icone: Icone }) {
  const Caixa = onClick ? 'button' : 'div'
  return (
    <Caixa className="pc-kpi" onClick={onClick}>
      <span className="pc-kpi-topo"><small>{rotulo}</small>{Icone && <span className="pc-kpi-icone"><Icone /></span>}</span>
      <b className={classe || ''}>{valor}</b>
      {sub && <small className="in-sub">{sub}</small>}
    </Caixa>
  )
}

export default function Inicio({ dados, executar, irPara, nome, perfil, abrirConta, novoProduto }) {
  const celular = useCelular()
  const { loja, produtos, categorias } = dados
  const r = resumoDoCatalogo(dados)
  const [verAvisos, setVerAvisos] = useState(false)
  const primeiroNome = String(nome || '').trim().split(/\s+/)[0]

  // abre a aba Produtos já com um filtro (sem foto, sem categoria...)
  const verProdutos = (filtro) => { try { sessionStorage.setItem('produtos-filtro', filtro) } catch { /* sem acesso */ } irPara('produtos') }

  // avisos: o que falta ou pede atenção
  const avisos = [
    !loja.whatsapp && { classe: 'bad', titulo: t('Falta o WhatsApp da loja'), desc: t('Sem ele, os clientes não conseguem mandar pedidos.'), acao: () => irPara('loja') },
    produtos.length === 0 && { classe: 'warn', titulo: t('Seu catálogo ainda está vazio'), desc: t('Cadastre o primeiro produto com fotos, preço e descrição.'), acao: novoProduto },
    categorias.length === 0 && { classe: 'neutro', titulo: t('Crie as categorias'), desc: t('Categorias ajudam o cliente a achar o que procura. Ex: Camisetas, Calças, iPhones.'), acao: () => irPara('categorias') },
    r.semFoto.length > 0 && { classe: 'warn', titulo: t('{n} produto(s) sem foto', { n: r.semFoto.length }), desc: t('Produtos com foto chamam muito mais atenção.'), acao: () => verProdutos('semfoto') },
    !loja.logo && { classe: 'neutro', titulo: t('Coloque a logo da loja'), desc: t('Ela aparece no topo do catálogo.'), acao: () => irPara('loja') },
    r.semCategoria.length > 0 && categorias.length > 0 && { classe: 'neutro', titulo: t('{n} produto(s) sem categoria', { n: r.semCategoria.length }), desc: t('Aparecem em "Outros" no fim do catálogo.'), acao: () => verProdutos('semcategoria') },
    !loja.descricao.trim() && { classe: 'neutro', titulo: t('Escreva a descrição da loja'), desc: t('Uma frase curta sobre o que você vende, no topo do catálogo.'), acao: () => irPara('loja') },
  ].filter(Boolean)

  // atalhos (botões quadrados com ícone)
  const acoes = [
    { nome: 'Novo produto', icone: IconeMais, acao: novoProduto, destaque: true },
    { nome: 'Ver catálogo', icone: IconeAbrir, acao: () => abrirCatalogo(loja.slug) },
    { nome: 'Divulgar', icone: IconeCompartilhar, acao: () => irPara('divulgar') },
    { nome: 'Minha loja', icone: IconeLoja, acao: () => irPara('loja') },
  ].filter(Boolean)

  const maior = Math.max(1, ...r.porCategoria.map((c) => c.total))
  const listaAvisos = (fecharAntes) => avisos.length === 0
    ? <p className="vazio">{t('Tudo certo. Seu catálogo está completo.')}</p>
    : avisos.map((a, i) => (
      <button key={i} className={'notif-item' + (a.classe === 'bad' ? ' urgente' : '')} onClick={() => { fecharAntes?.(); a.acao() }}>
        {a.classe === 'bad' ? <span className="notif-alerta">!</span> : <span className={'notif-ponto ' + a.classe} />}
        <span className="notif-txt"><b>{a.titulo}</b><small>{a.desc}</small></span>
        <IconeDireita />
      </button>
    ))

  const saude = (
    <div className="dx-saude">
      <span className="dx-saude-topo"><small>{t('Catálogo completo')}</small><b>{r.completo}%</b></span>
      <span className="dx-barra"><i style={{ width: r.completo + '%' }} /></span>
    </div>
  )

  // ---------- computador: painel com tudo à vista ----------
  if (!celular) {
    return (
      <section className="inicio inicio-pc">
        <div className="pc-ola">
          <span><b>{t('Olá,')} {primeiroNome}</b><small>{t('Veja como está o catálogo da {loja}.', { loja: loja.nome })}</small></span>
          <span className="dx-ola-link">
            <button className="sec" onClick={() => copiarLink(loja.slug)}><IconeCopiar /> {t('Copiar link')}</button>
            <button onClick={() => abrirCatalogo(loja.slug)}><IconeAbrir /> {t('Ver catálogo')}</button>
          </span>
        </div>

        <div className="pc-kpis">
          <Kpi rotulo={t('Produtos')} icone={IconeCaixaProduto} onClick={() => verProdutos('todos')} valor={produtos.length}
            sub={produtos.length ? t('{n} com foto', { n: produtos.length - r.semFoto.length }) : t('Nenhum ainda')} />
          <Kpi rotulo={t('Sem foto')} icone={IconeFoto} onClick={() => verProdutos('semfoto')} valor={r.semFoto.length} classe={r.semFoto.length ? 'warn' : 'ok'}
            sub={r.semFoto.length ? t('Produtos com foto chamam mais atenção') : t('Todos com foto')} />
          <Kpi rotulo={t('Categorias')} icone={IconeEtiqueta} onClick={() => irPara('categorias')} valor={categorias.length}
            sub={r.semCategoria.length ? t('{n} produto(s) sem categoria', { n: r.semCategoria.length }) : null} />
          <Kpi rotulo={t('Catálogo completo')} icone={IconeLoja} valor={r.completo + '%'} classe={r.completo === 100 ? 'ok' : ''}
            sub={<span className="dx-barra"><i style={{ width: r.completo + '%' }} /></span>} />
        </div>

        <Estatisticas dados={dados} irPara={irPara} />

        <div className="pc-grade">
          <div className="painel">
            <div className="painel-titulo inicio-titulo">
              <h3>{t('Produtos por categoria')}</h3>
              <small className="dx-mut">{t('{n} produto(s)', { n: produtos.length })}</small>
            </div>
            {r.porCategoria.length === 0 ? <p className="vazio">{t('Crie categorias para organizar o catálogo.')}</p> : (
              <div className="dx-barras">
                {r.porCategoria.map((c) => (
                  <button key={c.id} className="dx-barras-linha" onClick={() => verProdutos(c.id === 'sem' ? 'semcategoria' : 'cat:' + c.id)}>
                    <span className="dx-barras-nome">{c.nome ?? t('Sem categoria')}</span>
                    <span className="dx-barras-trilho"><i style={{ width: (c.total / maior) * 100 + '%' }} /></span>
                    <b>{c.total}</b>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pc-lado">
            <div className="painel">
              <h3 className="pc-h3">{t('Atalhos')}</h3>
              <div className="pc-acoes">
                {acoes.slice(0, 4).map((a) => (
                  <button key={a.nome} className={'pc-acao' + (a.destaque ? ' destaque' : '')} onClick={a.acao}>
                    <span className="in-acao-circulo"><a.icone /></span><span>{t(a.nome)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="painel">
              <h3 className="pc-h3">{t('Avisos')}</h3>
              {listaAvisos()}
            </div>
          </div>
        </div>

        <div className="pc-baixo dx-pc-baixo">
          <div className="painel">
            <div className="painel-titulo inicio-titulo"><h3>{t('Link do seu catálogo')}</h3></div>
            <a className="dx-link-url" href={linkDoCatalogo(loja.slug)} target="_blank" rel="noopener noreferrer">{linkDoCatalogo(loja.slug).replace(/^https?:\/\//, '')}</a>
            <p className="dx-mut dx-link-dica">{t('Mande este link para os clientes pelo WhatsApp, coloque na bio do Instagram ou imprima num cartão. Quem abre vê os produtos e faz o pedido direto no seu WhatsApp.')}</p>
            <div className="dx-link-botoes">
              <button onClick={() => copiarLink(loja.slug)}><IconeCopiar /> {t('Copiar link')}</button>
              <button className="sec" onClick={() => abrirCatalogo(loja.slug)}><IconeAbrir /> {t('Abrir')}</button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // ---------- celular ----------
  return (
    <section className="inicio">
      <div className="in-topo">
        <button className="in-foto" onClick={abrirConta} aria-label={t('Minha conta')}><Avatar perfil={perfil} nome={nome} /></button>
        <div className="in-ola dx-in-ola"><span>{t('Bem-vindo,')} <b>{primeiroNome}</b></span></div>
        <button className="in-icone" onClick={() => setVerAvisos(true)} aria-label={t('Avisos')}>
          <IconeSino />{avisos.length > 0 && <span className="in-bolinha" />}
        </button>
      </div>
      {verAvisos && (
        <FolhaBase rotulo={t('Avisos')} onFechar={() => setVerAvisos(false)}>{(fechar) => (<>
          <div className="notif-topo"><button className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
          <h2 className="notif-titulo">{t('Avisos')}</h2>
          <p className="notif-sub">{avisos.length ? t('Resolva os itens para deixar o catálogo completo') : t('Tudo certo. Seu catálogo está completo.')}</p>
          {listaAvisos(() => setVerAvisos(false))}
        </>)}</FolhaBase>
      )}

      {/* cartão principal: o link do catálogo e os botões de mandar e copiar */}
      <div className="in-cartao">
        <div className="in-cartao-topo">
          <span><small>{loja.nome}</small><b className="dx-cartao-link">/{loja.slug}</b>
            <small className="in-sub">{t('{n} produto(s) no catálogo', { n: produtos.length })}</small></span>
          <button className="in-cartao-extrato" onClick={() => abrirCatalogo(loja.slug)} aria-label={t('Ver catálogo')} title={t('Ver catálogo')}><IconeAbrir /></button>
        </div>
        <div className="in-cartao-receber dx-cartao-saude">{saude}</div>
        <div className="in-cartao-botoes">
          <button onClick={() => mandarLink(loja.slug, loja.nome)}>{podeMandar() ? <IconeCompartilhar /> : <IconeCopiar />}{podeMandar() ? t('Mandar link') : t('Copiar link')}</button>
          {podeMandar() && <button className="sec" onClick={() => copiarLink(loja.slug)}><IconeCopiar />{t('Copiar')}</button>}
        </div>
      </div>

      <div className="in-acoes">
        {acoes.map((a) => (
          <button key={a.nome} className={'in-acao' + (a.destaque ? ' destaque' : '')} onClick={a.acao}>
            <span className="in-acao-circulo"><a.icone /></span>
            <span>{t(a.nome)}</span>
          </button>
        ))}
      </div>

      <div className="in-resumo dx-in-resumo">
        <button onClick={() => verProdutos('todos')}><small>{t('Produtos')}</small><b>{produtos.length}</b></button>
        <button onClick={() => irPara('categorias')}><small>{t('Categorias')}</small><b>{categorias.length}</b></button>
        <button onClick={() => verProdutos('semfoto')}><small>{t('Sem foto')}</small><b className={r.semFoto.length ? 'warn' : ''}>{r.semFoto.length}</b></button>
      </div>

      <Estatisticas dados={dados} irPara={irPara} />

    </section>
  )
}
