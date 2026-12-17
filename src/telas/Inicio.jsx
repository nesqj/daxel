import { t } from '../i18n.js'
import { resumoDoCatalogo } from '../dominio/catalogo.js'
import { useCelular } from '../componentes/useCelular.js'
import { Avatar } from '../componentes/Avatar.jsx'
import { abrirCatalogo, copiarLink, mandarLink, podeMandar } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir, IconeCompartilhar, IconeCopiar } from '../componentes/icones.jsx'
import Estatisticas from '../componentes/Estatisticas.jsx'

// Início: como está o catálogo, numa olhada só (no mesmo jeito do Início do Brixa).
// No computador: o desempenho com o gráfico de linha e os produtos mais vistos.
// No celular, o cartão do link, os números e o desempenho (sem avisos: o app não recebe nem manda notificações).


export default function Inicio({ dados, irPara, nome, perfil, abrirConta }) {
  const celular = useCelular()
  const { loja, produtos, categorias } = dados
  const r = resumoDoCatalogo(dados)
  const primeiroNome = String(nome || '').trim().split(/\s+/)[0]

  // abre a aba Produtos já com um filtro (sem foto, sem categoria...)
  const verProdutos = (filtro) => { try { sessionStorage.setItem('produtos-filtro', filtro) } catch { /* sem acesso */ } irPara('produtos') }

  // ---------- computador: no jeito da página inicial da Shopify ----------
  // os botões do catálogo ao lado do título, o desempenho com o gráfico e os mais vistos
  if (!celular) {
    return (
      <section className="inicio inicio-pc sp-inicio">
        <div className="pag-acoes">
          <button className="botao-novo sec" onClick={() => copiarLink(loja.slug)}><IconeCopiar /> {t('Copiar link')}</button>
          <button className="botao-novo" onClick={() => abrirCatalogo(loja.slug)}><IconeAbrir /> {t('Ver catálogo')}</button>
        </div>
        <Estatisticas dados={dados} irPara={irPara} />
      </section>
    )
  }

  // ---------- celular ----------
  return (
    <section className="inicio">
      <div className="in-topo">
        <button className="in-foto" onClick={abrirConta} aria-label={t('Minha conta')}><Avatar perfil={perfil} nome={nome} /></button>
        <div className="in-ola dx-in-ola"><span>{t('Bem-vindo,')} <b>{primeiroNome}</b></span></div>
      </div>

      {/* cartão principal: o link do catálogo e os botões de mandar e copiar */}
      <div className="in-cartao">
        <div className="in-cartao-topo">
          <span><small>{loja.nome}</small><b className="dx-cartao-link">/{loja.slug}</b>
            <small className="in-sub">{t('{n} produto(s) no catálogo', { n: produtos.length })}</small></span>
          <button className="in-cartao-extrato" onClick={() => abrirCatalogo(loja.slug)} aria-label={t('Ver catálogo')} title={t('Ver catálogo')}><IconeAbrir /></button>
        </div>
        <div className="in-cartao-botoes">
          <button onClick={() => mandarLink(loja.slug, loja.nome)}>{podeMandar() ? <IconeCompartilhar /> : <IconeCopiar />}{podeMandar() ? t('Mandar link') : t('Copiar link')}</button>
          {podeMandar() && <button className="sec" onClick={() => copiarLink(loja.slug)}><IconeCopiar />{t('Copiar')}</button>}
        </div>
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
