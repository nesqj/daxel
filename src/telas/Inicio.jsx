import { useState } from 'react'
import { t } from '../i18n.js'
import { resumoDoCatalogo } from '../dominio/catalogo.js'
import { useCelular } from '../componentes/useCelular.js'
import FolhaBase from '../componentes/FolhaBase.jsx'
import { Avatar } from '../componentes/Avatar.jsx'
import { abrirCatalogo, copiarLink, mandarLink, podeMandar } from '../componentes/LinkDoCatalogo.jsx'
import {
  IconeAbrir, IconeCompartilhar, IconeCopiar, IconeDireita, IconeFechar,
  IconeLoja, IconeMais, IconeSino,
} from '../componentes/icones.jsx'
import Estatisticas from '../componentes/Estatisticas.jsx'

// Início: como está o catálogo, numa olhada só (no mesmo jeito do Início do Brixa).
// No computador, no jeito da Shopify: o desempenho com o gráfico de linha, os produtos mais vistos e o que falta fazer.
// No celular, o cartão do link, os atalhos, os números e o desempenho.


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
    !loja.whatsapp && { classe: 'bad', titulo: t('Falta o WhatsApp da loja'), desc: t('Sem ele, os clientes não conseguem mandar pedidos.'), acao: () => irPara('informacoes') },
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
    { nome: 'Minha loja', icone: IconeLoja, acao: () => irPara('temas') },
  ].filter(Boolean)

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

  // ---------- computador: no jeito da página inicial da Shopify ----------
  // os botões do catálogo ao lado do título, o desempenho com o gráfico e, ao lado dos mais vistos, o que falta fazer
  if (!celular) {
    const paraFazer = avisos.length > 0 && (
      <div className="painel sp-lista-cartao sp-fazer">
        <h3>{t('Para fazer')}</h3>
        {listaAvisos()}
      </div>
    )
    return (
      <section className="inicio inicio-pc sp-inicio">
        <div className="pag-acoes">
          <button className="botao-novo sec" onClick={() => copiarLink(loja.slug)}><IconeCopiar /> {t('Copiar link')}</button>
          <button className="botao-novo" onClick={() => abrirCatalogo(loja.slug)}><IconeAbrir /> {t('Ver catálogo')}</button>
        </div>
        <Estatisticas dados={dados} irPara={irPara} lado={paraFazer} />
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
