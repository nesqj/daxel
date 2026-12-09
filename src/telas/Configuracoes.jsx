import { useEffect, useState } from 'react'
import { aviso } from '../componentes/avisos-tela.jsx'
import { IconeCelular, IconeDireita, IconeEscudo, IconeLapis, IconePerfil, IconeVoltar } from '../componentes/icones.jsx'
import { Avatar } from '../componentes/Avatar.jsx'
import EditarFoto from '../componentes/EditarFoto.jsx'
import { IDIOMAS, t } from '../i18n.js'
import { useCelular } from '../componentes/useCelular.js'
import { SENHA_MINIMA, trocarSenha } from '../casos-de-uso/conta.js'

// Configurações (no mesmo jeito do Brixa): no computador, o menu à esquerda e a página ao lado;
// no celular, a lista, e cada item abre a própria página.
const SECOES = [
  {
    titulo: 'Sua conta',
    itens: [
      { id: 'perfil', nome: 'Perfil', desc: 'Seu nome, foto e idioma.', icone: IconePerfil },
      { id: 'senha', nome: 'Senha', desc: 'Troque a senha de acesso.', icone: IconeEscudo },
      { id: 'celular', nome: 'App no celular', desc: 'Instale o painel na tela de início do celular.', icone: IconeCelular },
    ],
  },
]
const TODOS = SECOES.flatMap((s) => s.itens)

// conta: { perfil, nome, email, salvarPerfil(campos), trocarFoto(foto) }
export default function Configuracoes({ conta }) {
  const [aberta, setAberta] = useState(null)
  const celular = useCelular()
  const item = TODOS.find((i) => i.id === aberta) || (celular ? null : TODOS[0])

  const pagina = item && (() => {
    const Pagina = { perfil: Perfil, senha: Senha, celular: AppCelular }[item.id]
    return (
      <>
        <div className="config-titulo">
          <h3>{t(item.nome)}</h3>
          <small>{t(item.id === 'perfil' ? 'Informações pessoais. O e-mail de acesso ainda não pode ser trocado.' : item.desc)}</small>
        </div>
        <Pagina key={item.id} conta={conta} />
      </>
    )
  })()

  const menu = (
    <>
      <button className="cl-usuario" onClick={() => setAberta('perfil')}>
        <Avatar perfil={conta.perfil} nome={conta.nome} />
        <span><b>{conta.nome}</b>{conta.email && conta.email !== conta.nome && <small>{conta.email}</small>}</span>
      </button>
      {SECOES.map((sec) => (
        <div key={sec.titulo} className="cl-grupo">
          <small className="cl-grupo-titulo">{t(sec.titulo)}</small>
          {sec.itens.map((i) => (
            <button key={i.id} className={'cl-item' + (!celular && item?.id === i.id ? ' on' : '')} onClick={() => setAberta(i.id)}>
              <i.icone /><span>{t(i.nome)}</span>{celular && <IconeDireita />}
            </button>
          ))}
        </div>
      ))}
    </>
  )

  if (!celular) {
    return (
      <section className="config-pc">
        <h2>{t('Configurações')}</h2>
        <nav className="config-menu">{menu}</nav>
        <div className="config-pagina">{pagina}</div>
      </section>
    )
  }
  if (item) {
    return (
      <section className="config-sub">
        <h2>{t(item.nome)}</h2>
        <button className="voltar-conta" onClick={() => setAberta(null)}><IconeVoltar /><span>{t('Configurações')}</span></button>
        {pagina}
      </section>
    )
  }
  return (
    <section className="config-lista">
      <h2>{t('Configurações')}</h2>
      {menu}
    </section>
  )
}

// ---------- Perfil ----------
function Perfil({ conta }) {
  const atual = { nome: conta.perfil?.nome || '', idioma: conta.perfil?.idioma || 'pt-BR' }
  const [form, setForm] = useState(atual)
  const [editandoFoto, setEditandoFoto] = useState(false)
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const mudou = form.nome !== atual.nome || form.idioma !== atual.idioma

  async function salvar(e) {
    e.preventDefault()
    if (await conta.salvarPerfil(form)) aviso.ok(t('Perfil salvo.'))
  }

  const nomeVisto = form.nome.trim() || conta.email || ''
  return (
    <form onSubmit={salvar} className="pf">
      <div className="mc-perfil pf-topo">
        <button type="button" className="mc-foto" onClick={() => setEditandoFoto(true)} aria-label={t('Trocar foto')}>
          <Avatar perfil={conta.perfil} nome={nomeVisto} grande />
          <span className="mc-lapis"><IconeLapis /></span>
        </button>
        <b className="mc-nome">{nomeVisto}</b>
        {conta.email && conta.email !== nomeVisto && <small className="mc-email">{conta.email}</small>}
      </div>
      {editandoFoto && <EditarFoto perfil={conta.perfil} nome={nomeVisto} trocar={conta.trocarFoto} onFechar={() => setEditandoFoto(false)} />}

      <div className="pf-grupo">
        <h4 className="pf-h">{t('Dados pessoais')}</h4>
        <label>{t('Nome completo')}<input placeholder={t('Seu nome')} maxLength={60} {...campo('nome')} /></label>
        <div className="pf-linha">
          <span>{t('E-mail')}</span>
          <b className="quebra-linhas">{conta.email || '-'}</b>
        </div>
      </div>

      <div className="pf-grupo">
        <h4 className="pf-h">{t('Preferências')}</h4>
        <label>{t('Idioma')}
          <select {...campo('idioma')}>{IDIOMAS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        </label>
      </div>

      <button type="submit" className="pf-salvar" disabled={!mudou}>{mudou ? t('Salvar alterações') : t('Tudo salvo')}</button>
    </form>
  )
}

// ---------- Senha ----------
function Senha() {
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function salvar(e) {
    e.preventDefault()
    if (senha.length < SENHA_MINIMA) return aviso.alerta(t('A senha precisa ter pelo menos {n} caracteres.', { n: SENHA_MINIMA }))
    if (senha !== repetir) return aviso.alerta(t('As senhas não são iguais.'))
    setSalvando(true)
    try {
      await trocarSenha(senha)
      aviso.ok(t('Senha trocada.'))
      setSenha(''); setRepetir('')
    } catch { aviso.erro(t('Não foi possível trocar a senha. Verifique a internet e tente de novo.')) }
    setSalvando(false)
  }

  return (
    <form onSubmit={salvar} className="pf">
      <div className="pf-grupo">
        <h4 className="pf-h">{t('Nova senha')}</h4>
        <label>{t('Nova senha')}<input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
        <label>{t('Repita a nova senha')}<input type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} /></label>
        <small className="pf-dica">{t('Use pelo menos {n} caracteres.', { n: SENHA_MINIMA })}</small>
      </div>
      <button type="submit" className="pf-salvar" disabled={salvando || !senha}>{salvando ? t('Salvando...') : t('Trocar senha')}</button>
    </form>
  )
}

// ---------- App no celular ----------
function AppCelular() {
  const [convite, setConvite] = useState(() => window.__conviteInstalacao || null)
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)

  useEffect(() => {
    const atualizar = () => setConvite(window.__conviteInstalacao || null)
    window.addEventListener('instalacao-disponivel', atualizar)
    return () => window.removeEventListener('instalacao-disponivel', atualizar)
  }, [])

  async function instalar() {
    if (!convite) return
    convite.prompt()
    await convite.userChoice
    window.__conviteInstalacao = null
    setConvite(null)
  }

  return (
    <div className="painel">
      <p><b>{t('Instale o app para abrir o painel pelo ícone, como um aplicativo.')}</b></p>
      {instalado ? (
        <p className="ok">✓ {t('O app já está instalado neste aparelho.')}</p>
      ) : convite ? (
        <button onClick={instalar}>{t('Instalar app')}</button>
      ) : (
        <div className="instrucoes">
          <button disabled>{t('Instalar app')}</button>
          <small>
            {ios
              ? t('No iPhone: abra no Safari, toque em Compartilhar (□↑) e depois em "Adicionar à Tela de Início".')
              : t('Se o botão não liberar: no menu do navegador (⋮), toque em "Instalar app" ou "Adicionar à tela inicial".')}
          </small>
        </div>
      )}
    </div>
  )
}
