import { useEffect, useState } from 'react'
import { aviso, confirmar, perguntar } from '../componentes/avisos-tela.jsx'
import * as P from '../casos-de-uso/plataforma.js'
import MarcaPlataforma from '../componentes/MarcaPlataforma.jsx'
import { ListaAuditoria } from '../componentes/ListaAuditoria.jsx'
import { t } from '../i18n.js'
import { norm } from '../dominio/catalogo.js'
import { dataTs, momento, numero } from '../formato.js'
import { linkDoCatalogo } from '../marca.js'
import * as C from '../casos-de-uso/cobranca.js'
import Cobranca from './Cobranca.jsx'
import CobrancaLoja from './CobrancaLoja.jsx'

// Painel "Admin Plataforma": só para administradores da plataforma (o banco confere).
// Telas: dashboard, auditoria, usuários (as lojas, cada uma com o seu dono), administradores, uso, cobrança, marca e cadastro.
export default function Plataforma({ tela, irPara, meuId, email, aoMudarLojas, aoMudarMarca }) {
  const [lojaSel, setLojaSel] = useState(null) // loja aberta em Usuários
  const abrirLoja = (id) => { setLojaSel(id); irPara('orgs') }
  // saiu de Usuários pelo menu: ao voltar, abre a lista (e não a última loja aberta)
  useEffect(() => { if (tela !== 'orgs') setLojaSel(null) }, [tela])
  if (tela === 'marca') return <MarcaPlataforma onSalvou={aoMudarMarca} />
  if (tela === 'cobranca') return <Cobranca abrirLoja={abrirLoja} email={email} />
  const Tela = { dashboard: Dashboard, orgs: Lojas, admins: Administradores, uso: Uso, auditoria: Auditoria, cadastro: Cadastro }[tela] || Dashboard
  return <Tela irPara={irPara} meuId={meuId} aoMudarLojas={aoMudarLojas} lojaSel={lojaSel} setLojaSel={setLojaSel} abrirLoja={abrirLoja} />
}

// Carrega dados de uma função; devolve [dados, erro, recarregar]
function useCarga(fn, deps = []) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  async function recarregar() {
    setErro('')
    try { setDados(await fn()) } catch (e) { setErro(e.message) }
  }
  useEffect(() => { recarregar() }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return [dados, erro, recarregar]
}

const Estado = ({ erro, recarregar }) => erro
  ? <div className="painel"><p className="bad">{erro}</p><button className="sec" onClick={recarregar}>{t('Tentar de novo')}</button></div>
  : <p className="vazio">{t('Carregando...')}</p>

const Situacao = ({ suspensa }) => <span className={suspensa ? 'bad' : 'ok'}>{suspensa ? t('Suspensa') : t('Ativa')}</span>
const LinkCatalogo = ({ slug }) => <a className="pequeno" href={linkDoCatalogo(slug)} target="_blank" rel="noopener noreferrer">/{slug}</a>
const acessoDe = (u) => (!u.confirmado ? t('e-mail não confirmado') : u.ultimo_acesso ? t('último acesso {quando}', { quando: momento(u.ultimo_acesso) }) : t('Nunca entrou'))

// ---------- Dashboard
function Dashboard({ irPara, setLojaSel }) {
  const [dados, erro, recarregar] = useCarga(async () => {
    const [lojas, usuarios, eventos, pedidos] = await Promise.all([P.usoDasLojas(), P.listarUsuarios(), P.auditoria({ limite: 8 }), P.listarPedidos()])
    return { lojas, usuarios, eventos, pedidos }
  })
  if (!dados) return <Estado erro={erro} recarregar={recarregar} />
  const { lojas, usuarios, eventos, pedidos } = dados
  const pedidosPendentes = pedidos.filter((p) => p.situacao === 'pendente').length
  const soma = (k) => lojas.reduce((s, o) => s + Number(o[k] || 0), 0)
  const semLoja = usuarios.filter((u) => !u.lojas.length).length

  return (
    <section>
      <div className="cards">
        <div className="card"><small>{t('Lojas ativas')}</small><b>{lojas.filter((o) => !o.suspensa).length}</b></div>
        <div className="card"><small>{t('Lojas suspensas')}</small><b className={lojas.some((o) => o.suspensa) ? 'bad' : ''}>{lojas.filter((o) => o.suspensa).length}</b></div>
        <div className="card"><small>{t('Usuários')}</small><b>{usuarios.length}</b></div>
        <button className="card card-botao" onClick={() => { try { sessionStorage.setItem('orgs-filtro', 'semloja') } catch { /* sem acesso */ } setLojaSel(null); irPara('orgs') }}><small>{t('Usuários sem loja')}</small><b className={semLoja ? 'bad' : ''}>{semLoja}</b></button>
        <div className="card"><small>{t('Convites pendentes')}</small><b>{lojas.filter((o) => o.convite).length}</b></div>
        <button className="card card-botao" onClick={() => irPara('cadastro')}><small>{t('Pedidos de cadastro')}</small><b className={pedidosPendentes ? 'bad' : ''}>{pedidosPendentes}</b></button>
        <div className="card"><small>{t('Visitas (30 dias)')}</small><b>{numero(soma('visitas_30d'))}</b></div>
        <div className="card"><small>{t('Pedidos no WhatsApp (30 dias)')}</small><b>{numero(soma('pedidos_30d'))}</b></div>
      </div>

      <div className="linha-titulo"><h3>{t('Lojas mais visitadas (30 dias)')}</h3><button className="link pequeno" onClick={() => irPara('uso')}>{t('Ver uso completo')} →</button></div>
      <div className="tw">
        <table>
          <thead><tr><th>{t('Loja')}</th><th className="n">{t('Visitas')}</th><th className="n">{t('Pedidos')}</th><th>{t('Última alteração')}</th></tr></thead>
          <tbody>
            {lojas.length === 0 && <tr><td colSpan="4" className="vazio">{t('Nenhuma loja ainda.')}</td></tr>}
            {[...lojas].sort((a, b) => b.visitas_30d - a.visitas_30d).slice(0, 5).map((o) => (
              <tr key={o.id}><td>{o.nome}</td><td className="n">{numero(o.visitas_30d)}</td><td className="n">{numero(o.pedidos_30d)}</td><td>{momento(o.atualizado_em)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="linha-titulo"><h3>{t('Atividade recente')}</h3><button className="link pequeno" onClick={() => irPara('auditoria')}>{t('Ver auditoria')} →</button></div>
      <ListaAuditoria eventos={eventos} mostrarLoja />
    </section>
  )
}

// ---------- Usuários (as lojas e o dono de cada uma)
const FILTROS = [
  { id: '', nome: 'Todas' },
  { id: 'ativa', nome: 'Ativas' },
  { id: 'suspensa', nome: 'Suspensas' },
  { id: 'pendente', nome: 'Pagamento pendente' },
  { id: 'semloja', nome: 'Contas sem loja' },
]
const PENDENTE = ['atrasada', 'suspensa', 'aguardando']

// As lojas e, junto de cada uma, o usuário dela (cada loja tem um único dono).
// "Contas sem loja" mostra quem tem login mas ainda não tem nenhuma loja.
function Lojas({ aoMudarLojas, lojaSel, setLojaSel, abrirLoja }) {
  const [dados, erro, recarregar] = useCarga(async () => {
    const [lojas, contas, resumo, planos] = await Promise.all([P.usoDasLojas(), P.listarUsuarios(), C.cobrancaResumo(), C.listarPlanos()])
    return {
      lojas: lojas.map((o) => ({ ...o, contas: contas.filter((u) => u.lojas.some((l) => l.id === o.id)), cob: resumo.find((r) => r.loja_id === o.id) })),
      contas, planos,
    }
  })
  const [contaSel, setContaSel] = useState(null) // conta aberta
  const [form, setForm] = useState({ nome: '', email: '', plano: '' })
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState(() => { try { const f = sessionStorage.getItem('orgs-filtro'); sessionStorage.removeItem('orgs-filtro'); return f || '' } catch { return '' } })
  const [enviando, setEnviando] = useState(false)

  async function criar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const id = await P.criarLoja(form.nome.trim(), form.email.trim())
      // plano escolhido (sem escolher: a loja fica com o plano padrão, ou isenta se não houver)
      if (form.plano) await C.trocarPlano(id, form.plano).catch((er) => aviso.erro(er.message))
      setForm({ nome: '', email: '', plano: '' })
      await recarregar()
      aoMudarLojas?.()
      setLojaSel(id)
    } catch (er) {
      aviso.erro(er.message)
    } finally {
      setEnviando(false)
    }
  }

  if (!dados) return <Estado erro={erro} recarregar={recarregar} />
  const conta = dados.contas.find((u) => u.id === contaSel)
  if (conta) return <FichaUsuario u={conta} voltar={() => setContaSel(null)} abrirLoja={(id) => { setContaSel(null); abrirLoja(id) }} />
  const loja = dados.lojas.find((o) => o.id === lojaSel)
  if (loja) return <DetalheLoja loja={loja} voltar={() => setLojaSel(null)} recarregar={async () => { await recarregar(); aoMudarLojas?.() }} />

  const semLoja = dados.contas.filter((u) => !u.lojas.length && norm(u.email + ' ' + (u.nome || '')).includes(norm(busca)))
  const lista = dados.lojas.filter((o) => norm([o.nome, o.slug, o.convite, ...o.contas.map((u) => u.email + ' ' + (u.nome || ''))].join(' ')).includes(norm(busca)) &&
    (!filtro || (filtro === 'ativa' && !o.suspensa) || (filtro === 'suspensa' && o.suspensa) || (filtro === 'pendente' && PENDENTE.includes(o.cob?.situacao))))
  return (
    <section>
      <div className="linha-titulo"><h3>{t('Nova loja')}</h3></div>
      <form onSubmit={criar}>
        <label>{t('Nome da loja')}<input required maxLength={60} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
        <label>{t('E-mail do dono da loja (opcional)')}
          <input type="email" placeholder={t('voce@empresa.com')} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <small>{t('Se a pessoa ainda não tem conta, a loja fica esperando: passa a ser dela quando ela criar a conta com este e-mail.')}</small>
        </label>
        {dados.planos.length > 0 && (
          <label>{t('Plano')}
            <select value={form.plano} onChange={(e) => setForm({ ...form, plano: e.target.value })}>
              <option value="">{t('Padrão do cadastro')}</option>
              {dados.planos.map((p) => <option key={p.id} value={p.id}>{p.nome}{!p.visivel ? ' · ' + t('só você atribui') : ''}</option>)}
            </select>
          </label>
        )}
        <button type="submit" disabled={enviando}>{enviando ? t('Aguarde...') : t('Criar loja')}</button>
      </form>

      <div className="linha-titulo"><h3>{t('Lojas')} ({dados.lojas.length})</h3></div>
      <div className="linha-titulo">
        <input className="busca" placeholder={t('Buscar loja, endereço ou e-mail...')} value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="chips">
          {FILTROS.map((f) => <button key={f.id} className={'filtro' + (filtro === f.id ? ' ativo' : '')} onClick={() => setFiltro(f.id)}>{t(f.nome)}</button>)}
        </div>
      </div>
      {filtro === 'semloja' ? (
        <div className="tw">
          <table>
            <thead><tr><th>{t('Nome')}</th><th>{t('E-mail')}</th><th>{t('Criada em')}</th><th>{t('Último acesso')}</th></tr></thead>
            <tbody>
              {semLoja.length === 0 && <tr><td colSpan="4" className="vazio">{t('Todas as contas têm uma loja.')}</td></tr>}
              {semLoja.map((u) => (
                <tr key={u.id} className="clicavel" onClick={() => setContaSel(u.id)}>
                  <td><button className="link" onClick={() => setContaSel(u.id)}>{u.nome || t('Usuário sem nome')}</button>{u.admin_plataforma && <span className="tag">{t('Admin plataforma')}</span>}</td>
                  <td>{u.email}{!u.confirmado && <small className="bad"> ({t('e-mail não confirmado')})</small>}{u.pedido && <small className={u.pedido === 'recusado' ? 'bad' : ''}> · {u.pedido === 'recusado' ? t('Pedido recusado') : t('Pedido aguardando')}</small>}</td>
                  <td>{dataTs(u.criado_em)}</td>
                  <td>{u.ultimo_acesso ? momento(u.ultimo_acesso) : t('Nunca entrou')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
      <div className="tw">
        <table>
          <thead><tr><th>{t('Loja')}</th><th>{t('Usuário')}</th><th>{t('Situação')}</th><th>{t('Plano')}</th><th>{t('Cobrança')}</th><th className="n">{t('Produtos')}</th><th className="n">{t('Visitas (30 dias)')}</th><th>{t('Criada em')}</th><th></th></tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan="9" className="vazio">{dados.lojas.length ? t('Nada encontrado.') : t('Nenhuma loja ainda. Crie a primeira acima.')}</td></tr>}
            {lista.map((o) => (
              <tr key={o.id}>
                <td><button className="link" onClick={() => setLojaSel(o.id)}>{o.nome}</button><br /><LinkCatalogo slug={o.slug} /></td>
                <td className="quebra">{o.contas.length ? o.contas.map((u) => (
                  <span key={u.id} className="conta-linha"><button className="link pequeno" onClick={() => setContaSel(u.id)}>{u.email}</button>
                    <small className={u.confirmado ? '' : 'bad'}>{acessoDe(u)}</small></span>
                )) : <small className={o.convite ? '' : 'bad'}>{o.convite ? t('Convite para {email}', { email: o.convite }) : t('Sem usuário')}</small>}</td>
                <td><Situacao suspensa={o.suspensa} /></td>
                <td>{o.cob?.plano && !o.cob.isenta ? o.cob.plano : '-'}</td>
                <td><span className={C.SITUACOES[o.cob?.situacao]?.classe}>{C.nomeSituacao(o.cob?.situacao || 'isenta')}</span></td>
                <td className="n">{numero(o.produtos)}</td>
                <td className="n">{numero(o.visitas_30d)}</td>
                <td>{dataTs(o.criada_em)}</td>
                <td className="n">
                  <button className="edit" onClick={() => setLojaSel(o.id)}>{t('Gerenciar')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </section>
  )
}

const ABAS_LOJA = [
  { id: 'geral', nome: 'Visão geral' },
  { id: 'cadastro', nome: 'Cadastro' },
  { id: 'cobranca', nome: 'Cobrança' },
  { id: 'atividade', nome: 'Atividade' },
]

function DetalheLoja({ loja, voltar, recarregar }) {
  const [aba, setAba] = useState('geral')
  const [atividade] = useCarga(() => P.auditoria({ loja: loja.id, limite: 100 }), [loja.id])

  async function fazer(fn) {
    try { await fn(); await recarregar(); return true } catch (e) { aviso.erro(e.message); return false }
  }
  async function excluir() {
    const digitado = await perguntar(t('Isto apaga a loja "{nome}" e TODOS os dados dela (categorias, produtos, fotos e números do catálogo). Não dá para desfazer.\n\nPara confirmar, digite o nome da loja:', { nome: loja.nome }), '', { botao: t('Excluir'), perigo: true })
    if (digitado == null) return
    if (await fazer(() => P.excluirLoja(loja.id, digitado))) { aviso.ok(t('Loja excluída.')); voltar() }
  }

  return (
    <section>
      <button className="voltar" onClick={voltar}>← {t('Usuários')}</button>
      <div className="linha-titulo">
        <h3>{loja.nome} · <Situacao suspensa={loja.suspensa} /></h3>
      </div>
      <div className="abas">
        {ABAS_LOJA.map((a) => <button key={a.id} className={'aba' + (aba === a.id ? ' ativa' : '')} onClick={() => setAba(a.id)}>{t(a.nome)}</button>)}
      </div>

      {aba === 'geral' && (
        <>
          <div className="cards">
            <div className="card"><small>{t('Usuário da loja')}</small><b className="card-email">{loja.contas.map((u) => u.email).join(', ') || t('Nenhum ainda')}</b>
              {loja.contas.map((u) => <small key={u.id} className={u.confirmado ? '' : 'bad'}>{acessoDe(u)}</small>)}
              {loja.convite && <small>{t('Convite para {email}, aguardando a pessoa criar a conta', { email: loja.convite })}</small>}</div>
            <div className="card"><small>{t('Endereço do catálogo')}</small><b className="card-email"><LinkCatalogo slug={loja.slug} /></b></div>
            <div className="card"><small>{t('Produtos')}</small><b>{numero(loja.produtos)}</b></div>
            <div className="card"><small>{t('Categorias')}</small><b>{numero(loja.categorias)}</b></div>
            <div className="card"><small>{t('Visitas (30 dias)')}</small><b>{numero(loja.visitas_30d)}</b></div>
            <div className="card"><small>{t('Visitas no total')}</small><b>{numero(loja.visitas)}</b></div>
            <div className="card"><small>{t('Pedidos no WhatsApp (30 dias)')}</small><b>{numero(loja.pedidos_30d)}</b></div>
            <div className="card"><small>{t('Pedidos no total')}</small><b>{numero(loja.pedidos)}</b></div>
            <div className="card"><small>{t('Criada em')}</small><b>{dataTs(loja.criada_em)}</b></div>
            <div className="card"><small>{t('Última alteração')}</small><b>{momento(loja.atualizado_em)}</b></div>
          </div>

          <div className="painel zona-perigo">
            <p><b>{t('Zona de perigo')}</b></p>
            <p><small>{loja.suspensa
              ? t('Loja suspensa: o catálogo está fora do ar e o dono não consegue alterar nada. Os dados continuam guardados.')
              : t('Suspender tira o catálogo do ar e bloqueia as alterações do dono, sem apagar nada. Dá para reativar quando quiser.')}</small></p>
            <div className="botoes">
              {loja.suspensa
                ? <button className="sec" onClick={() => fazer(() => P.suspenderLoja(loja.id, false))}>{t('Reativar loja')}</button>
                : <button className="del" onClick={async () => await confirmar(t('Suspender a loja "{nome}"? O catálogo sai do ar e o dono não consegue alterar nada até você reativar.', { nome: loja.nome }), { botao: t('Suspender'), perigo: true }) && fazer(() => P.suspenderLoja(loja.id, true))}>{t('Suspender loja')}</button>}
              {loja.suspensa && <button className="del" onClick={excluir}>{t('Excluir loja e todos os dados')}</button>}
            </div>
            {!loja.suspensa && <p><small>{t('Para excluir a loja, suspenda primeiro.')}</small></p>}
          </div>
        </>
      )}
      {aba === 'cadastro' && <CadastroLoja lojaId={loja.id} conta={loja.contas?.[0]} />}
      {aba === 'cobranca' && <CobrancaLoja lojaId={loja.id} admin onMudou={recarregar} />}
      {aba === 'atividade' && (atividade ? <ListaAuditoria eventos={atividade} /> : <p className="vazio">{t('Carregando...')}</p>)}
    </section>
  )
}

// Cadastro do cliente (a loja): só o necessário para controlar e falar com ele.
// Nome e e-mail já vêm preenchidos com os da conta do dono da loja (é só salvar ou trocar).
const CAMPOS_CADASTRO = [
  { k: 'contato_nome', nome: 'Nome do responsável', largo: true },
  { k: 'contato_email', nome: 'E-mail', tipo: 'email' },
  { k: 'contato_telefone', nome: 'Telefone / WhatsApp', tipo: 'tel' },
  { k: 'cnpj', nome: 'CPF ou CNPJ', modo: 'numeric', largo: true },
  { k: 'cidade', nome: 'Cidade' },
  { k: 'uf', nome: 'UF', max: 2 },
]
function CadastroLoja({ lojaId, conta }) {
  const [atual, setAtual] = useState(null)
  const [form, setForm] = useState({})
  useEffect(() => {
    P.buscarCadastroLoja(lojaId).then((c) => {
      setAtual(c)
      // campos vazios: usa o nome e o e-mail da conta do dono da loja
      setForm({ ...c, contato_nome: c.contato_nome || conta?.nome || '', contato_email: c.contato_email || conta?.email || '' })
    }, (e) => aviso.erro(e.message))
  }, [lojaId]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!atual) return <p className="vazio">{t('Carregando...')}</p>
  const limpar = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v || '').trim()]).filter(([, v]) => v))
  const mudou = JSON.stringify(limpar(form)) !== JSON.stringify(limpar(atual))
  const daConta = (k) => !atual[k] && form[k] && form[k] === (k === 'contato_nome' ? conta?.nome : conta?.email)
  async function salvar(e) {
    e.preventDefault()
    const limpo = limpar(form)
    if (limpo.uf) limpo.uf = limpo.uf.toUpperCase()
    try { await P.salvarCadastroLoja(lojaId, limpo); setAtual(limpo); setForm(limpo); aviso.ok(t('Cadastro salvo.')) } catch (er) { aviso.erro(er.message) }
  }
  return (
    <form onSubmit={salvar} className="form-config">
      {CAMPOS_CADASTRO.map((c) => (
        <label key={c.k} className={c.largo ? 'largo' : ''}>{t(c.nome)}
          <input type={c.tipo || 'text'} inputMode={c.modo} maxLength={c.max || 120} value={form[c.k] || ''} onChange={(e) => setForm({ ...form, [c.k]: e.target.value })} />
          {daConta(c.k) && <small>{t('Preenchido com a conta do dono da loja.')}</small>}
        </label>
      ))}
      <label className="largo">{t('Observações')}
        <textarea rows={3} maxLength={500} placeholder={t('Ex: como conheceu, combinados, melhor horário para falar...')} value={form.observacoes || ''} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
      </label>
      <p className="largo"><small>{t('Só o administrador da plataforma vê e altera este cadastro. O dono da loja não vê.')}</small></p>
      <div className="acoes-form largo"><button type="submit" disabled={!mudou}>{t('Salvar')}</button></div>
    </form>
  )
}

// ---------- Ficha de uma conta (aberta pela lista de lojas ou por "Contas sem loja")
function FichaUsuario({ u, voltar, abrirLoja }) {
  const [eventos] = useCarga(() => P.auditoria({ pessoa: u.id, limite: 50 }), [u.id])
  return (
    <section>
      <button className="voltar" onClick={voltar}>← {t('Usuários')}</button>
      <div className="linha-titulo"><h3>{u.nome || t('Usuário sem nome')}{u.admin_plataforma && <span className="tag">{t('Admin plataforma')}</span>}</h3></div>
      <div className="painel">
        <p><b>{t('Informações do usuário')}</b></p>
        <dl className="ficha">
          <dt>{t('E-mail')}</dt><dd>{u.email}</dd>
          <dt>{t('E-mail confirmado')}</dt><dd className={u.confirmado ? 'ok' : 'bad'}>{u.confirmado ? t('Sim') : t('Não')}</dd>
          <dt>{t('Criada em')}</dt><dd>{momento(u.criado_em)}</dd>
          <dt>{t('Último acesso')}</dt><dd>{u.ultimo_acesso ? momento(u.ultimo_acesso) : t('Nunca entrou')}</dd>
          {u.pedido && <><dt>{t('Pedido de cadastro')}</dt><dd className={u.pedido === 'recusado' ? 'bad' : ''}>{u.pedido === 'recusado' ? t('Recusado') : t('Aguardando aprovação')}</dd></>}
        </dl>
      </div>
      <div className="linha-titulo"><h3>{t('Lojas')}</h3></div>
      <div className="tw">
        <table>
          <thead><tr><th>{t('Loja')}</th><th></th></tr></thead>
          <tbody>
            {u.lojas.length === 0 && <tr><td colSpan="2" className="vazio">{t('Não tem nenhuma loja.')}</td></tr>}
            {u.lojas.map((l) => (
              <tr key={l.id}><td>{l.nome}</td><td className="n"><button className="edit" onClick={() => abrirLoja(l.id)}>{t('Gerenciar')}</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="linha-titulo"><h3>{t('Atividade recente')}</h3></div>
      {eventos ? <ListaAuditoria eventos={eventos} mostrarLoja /> : <p className="vazio">{t('Carregando...')}</p>}
    </section>
  )
}

// ---------- Administradores da plataforma
function Administradores({ meuId }) {
  const [admins, erro, recarregar] = useCarga(() => P.listarAdmins())
  const [email, setEmail] = useState('')
  if (!admins) return <Estado erro={erro} recarregar={recarregar} />

  async function fazer(fn) {
    try { await fn(); await recarregar(); return true } catch (e) { aviso.erro(e.message); return false }
  }

  return (
    <section>
      <div className="painel">
        <p><small>{t('Administradores da plataforma veem e administram todas as lojas, todos os usuários e este painel. Dê este poder só a quem precisa.')}</small></p>
        <p><small>{t('O administrador principal (o dono do sistema) não pode ser removido: nem por outro administrador, nem por ele mesmo.')}</small></p>
      </div>
      <form onSubmit={async (e) => { e.preventDefault(); if (await fazer(() => P.adicionarAdmin(email))) setEmail('') }}>
        <label>{t('E-mail de quem já tem conta')}<input type="email" required placeholder={t('voce@empresa.com')} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button type="submit">{t('Tornar administrador')}</button>
      </form>
      <div className="tw">
        <table>
          <thead><tr><th>{t('Nome')}</th><th>{t('E-mail')}</th><th>{t('Desde')}</th><th></th></tr></thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.user_id}>
                <td>{a.nome || '-'}{a.principal && <span className="tag">{t('Principal')}</span>}{a.user_id === meuId && <span className="tag">{t('você')}</span>}</td>
                <td>{a.email}</td>
                <td>{dataTs(a.criado_em)}</td>
                <td className="n">
                  {a.principal ? <small>{t('Não pode ser removido')}</small> : (
                  <button className="del" onClick={async () => await confirmar(a.user_id === meuId
                    ? t('Tirar o SEU acesso de administrador da plataforma? Você deixa de ver este painel.')
                    : t('Tirar o acesso de administrador da plataforma de {email}?', { email: a.email }), { botao: t('Remover'), perigo: true })
                    && fazer(async () => { await P.removerAdmin(a.user_id); if (a.user_id === meuId) window.location.reload() })}>{t('Remover')}</button>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// ---------- Uso
function Uso() {
  const [lojas, erro, recarregar] = useCarga(() => P.usoDasLojas())
  if (!lojas) return <Estado erro={erro} recarregar={recarregar} />
  return (
    <section>
      <p><small>{t('O quanto cada loja usa o sistema. "30 dias" conta a partir de hoje. Pedidos são os toques em "Enviar pedido pelo WhatsApp".')}</small></p>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>{t('Loja')}</th><th className="n">{t('Produtos')}</th><th className="n">{t('Categorias')}</th>
              <th className="n">{t('Visitas (30 dias)')}</th><th className="n">{t('Visitas no total')}</th>
              <th className="n">{t('Pedidos (30 dias)')}</th><th className="n">{t('Pedidos no total')}</th>
              <th className="n">{t('Outros cliques no WhatsApp (30 dias)')}</th><th>{t('Última alteração')}</th>
            </tr>
          </thead>
          <tbody>
            {lojas.length === 0 && <tr><td colSpan="9" className="vazio">{t('Nenhuma loja ainda.')}</td></tr>}
            {lojas.map((o) => (
              <tr key={o.id}>
                <td>{o.nome}{o.suspensa && <small className="bad"> ({t('Suspensa')})</small>}</td>
                <td className="n">{numero(o.produtos)}</td><td className="n">{numero(o.categorias)}</td>
                <td className="n">{numero(o.visitas_30d)}</td><td className="n">{numero(o.visitas)}</td>
                <td className="n">{numero(o.pedidos_30d)}</td><td className="n">{numero(o.pedidos)}</td>
                <td className="n">{numero(o.whats_30d)}</td>
                <td>{momento(o.atualizado_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// ---------- Auditoria
function Auditoria() {
  const [limite, setLimite] = useState(300)
  const [eventos, erro, recarregar] = useCarga(() => P.auditoria({ limite }), [limite])
  const [busca, setBusca] = useState('')
  const [loja, setLoja] = useState('')
  const [acao, setAcao] = useState('')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [aberto, setAberto] = useState(null)
  if (!eventos) return <Estado erro={erro} recarregar={recarregar} />

  const lojas = [...new Map(eventos.filter((e) => e.loja_id).map((e) => [e.loja_id, e.loja_nome || e.loja_id])).entries()]
  const acoes = [...new Set(eventos.map((e) => e.acao))].sort((a, b) => P.nomeAcao(a).localeCompare(P.nomeAcao(b)))
  const dia = (ts) => new Date(ts).toLocaleDateString('sv')
  const lista = eventos.filter((e) =>
    norm([e.loja_nome, e.email, P.nomeAcao(e.acao), e.detalhe].join(' ')).includes(norm(busca)) &&
    (!loja || (loja === '-' ? !e.loja_id : e.loja_id === loja)) && (!acao || e.acao === acao) &&
    (!de || dia(e.criado_em) >= de) && (!ate || dia(e.criado_em) <= ate))
  const ev = eventos.find((e) => e.id === aberto)

  return (
    <section>
      <p><small>{t('Quem fez o quê e quando, em todas as lojas. Os registros não podem ser alterados nem apagados pelo app.')}</small></p>
      <div className="filtros-auditoria">
        <input className="busca" placeholder={t('Buscar por loja, pessoa ou ação...')} value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className="sel-pequeno" value={loja} onChange={(e) => setLoja(e.target.value)} aria-label={t('Filtrar por loja')}>
          <option value="">{t('Todas as lojas')}</option>
          <option value="-">{t('Plataforma')}</option>
          {lojas.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
        </select>
        <select className="sel-pequeno" value={acao} onChange={(e) => setAcao(e.target.value)} aria-label={t('Filtrar por ação')}>
          <option value="">{t('Todas as ações')}</option>
          {acoes.map((a) => <option key={a} value={a}>{P.nomeAcao(a)}</option>)}
        </select>
        <label className="data-filtro">{t('De')}<input type="date" value={de} onChange={(e) => setDe(e.target.value)} /></label>
        <label className="data-filtro">{t('Até')}<input type="date" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
        <button className="sec" onClick={recarregar}>{t('Atualizar')}</button>
      </div>

      {ev && (
        <div className="painel detalhe-evento">
          <div className="linha-titulo"><b>{P.nomeAcao(ev.acao)}</b><button className="sec" onClick={() => setAberto(null)}>{t('Fechar')}</button></div>
          <dl className="ficha">
            <dt>{t('Quando')}</dt><dd>{momento(ev.criado_em)}</dd>
            <dt>{t('Loja')}</dt><dd>{ev.loja_nome || (ev.loja_id ? '-' : t('Plataforma'))}</dd>
            <dt>{t('Quem')}</dt><dd>{ev.email || t('Sistema')}</dd>
            <dt>{t('Ação')}</dt><dd>{P.nomeAcao(ev.acao)}</dd>
            <dt>{t('Detalhe')}</dt><dd className="quebra">{ev.detalhe || '-'}</dd>
            <dt>{t('Registro nº')}</dt><dd>{ev.id}</dd>
          </dl>
        </div>
      )}

      <ListaAuditoria eventos={lista} mostrarLoja onAbrir={setAberto} />
      <p><small>{t('Mostrando {n} de {total} registros carregados.', { n: lista.length, total: eventos.length })}</small>{' '}
        {eventos.length >= limite && <button className="link pequeno" onClick={() => setLimite(limite + 300)}>{t('Carregar mais')}</button>}</p>
    </section>
  )
}

// ---------- Cadastro (quem pode criar conta)
function Cadastro() {
  const [config, erro, recarregar] = useCarga(() => P.configPlataforma())
  const [pedidos, erroPedidos, recarregarPedidos] = useCarga(() => P.listarPedidos())
  const [nomes, setNomes] = useState({}) // nome da loja de cada pedido, antes de aprovar
  const [ocupado, setOcupado] = useState(false)
  if (!config) return <Estado erro={erro} recarregar={recarregar} />

  const soConvite = config.somente_convite
  const comAprovacao = config.aprovacao
  async function mudar(novoConvite, novaAprovacao) {
    setOcupado(true)
    try { await P.definirCadastro(novoConvite, novaAprovacao); await recarregar() } catch (e) { aviso.erro(e.message) } finally { setOcupado(false) }
  }
  async function decidir(fn) {
    try { await fn(); await recarregarPedidos() } catch (e) { aviso.erro(e.message) }
  }
  const nomeDe = (p) => nomes[p.user_id] ?? t('Loja de {nome}', { nome: p.nome || p.email.split('@')[0] })
  const pendentes = (pedidos || []).filter((p) => p.situacao === 'pendente')
  const recusados = (pedidos || []).filter((p) => p.situacao === 'recusado')

  return (
    <section>
      <p className="subtitulo-tela">{t('Quem pode criar uma conta no sistema.')}</p>
      <div className="painel cadastro-bloco">
        <p><b>{t('Quem pode criar conta')}</b></p>
        <p><small>{t('Vale para o sistema inteiro, não para uma loja só. Quem já tem loja continua entrando normalmente.')}</small></p>

        <div className="opcao-chave">
          <div>
            <b>{t('Cadastro apenas por convite')}</b>
            <small>{soConvite
              ? t('Ligado: só ganha loja quem você convidou (em Usuários → Nova loja, com o e-mail da pessoa). Quem chega sem convite vê um aviso para pedir acesso.')
              : comAprovacao
                ? t('Desligado: quem chega sem convite pode criar conta, e a loja espera a sua aprovação.')
                : t('Desligado: quem chega sem convite pode criar conta e ganha uma loja própria na hora.')}</small>
          </div>
          <Chave ligada={soConvite} desativada={ocupado} rotulo={t('Cadastro apenas por convite')} onMudar={(v) => mudar(v, comAprovacao)} />
        </div>

        <div className={'opcao-chave' + (soConvite ? ' sem-efeito' : '')}>
          <div>
            <b>{t('Cadastro com aprovação')}</b>
            <small>{soConvite
              ? t('Só vale com o cadastro apenas por convite desligado.')
              : comAprovacao
                ? t('Ligado: quem cria conta sem convite pede a loja, e ela só é criada quando você aprova o pedido nesta tela.')
                : t('Desligado: quem cria conta sem convite ganha a loja na hora, sem passar por você.')}</small>
          </div>
          <Chave ligada={comAprovacao} desativada={ocupado || soConvite} rotulo={t('Cadastro com aprovação')} onMudar={(v) => mudar(soConvite, v)} />
        </div>
      </div>

      <div className="painel cadastro-bloco">
        <p><b>{t('Pedidos aguardando aprovação')}</b></p>
        <p><small>{t('Aprovar cria a loja e libera o acesso de quem pediu.')}</small></p>
        {!pedidos ? <Estado erro={erroPedidos} recarregar={recarregarPedidos} />
          : pendentes.length === 0 ? <p><small>{t('Nenhum pedido aguardando.')}</small></p>
            : (
              <div className="tw">
                <table>
                  <thead><tr><th>{t('Nome')}</th><th>{t('E-mail')}</th><th>{t('Pedido em')}</th><th>{t('Nome da loja')}</th><th></th></tr></thead>
                  <tbody>
                    {pendentes.map((p) => (
                      <tr key={p.user_id}>
                        <td>{p.nome || '-'}</td>
                        <td>{p.email}</td>
                        <td>{momento(p.criado_em)}</td>
                        <td><input className="sel-pequeno" maxLength={60} value={nomeDe(p)} onChange={(e) => setNomes({ ...nomes, [p.user_id]: e.target.value })} aria-label={t('Nome da loja')} /></td>
                        <td className="n">
                          <button className="edit" disabled={!nomeDe(p).trim()} onClick={() => decidir(() => P.aprovarPedido(p.user_id, nomeDe(p).trim()))}>{t('Aprovar')}</button>{' '}
                          <button className="del" onClick={async () => await confirmar(t('Recusar o pedido de {email}? A pessoa continua sem acesso.', { email: p.email }), { botao: t('Recusar'), perigo: true }) && decidir(() => P.recusarPedido(p.user_id))}>{t('Recusar')}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        {recusados.length > 0 && (
          <>
            <p style={{ marginTop: 14 }}><b>{t('Recusados')}</b></p>
            <div className="tw">
              <table>
                <thead><tr><th>{t('Nome')}</th><th>{t('E-mail')}</th><th>{t('Recusado em')}</th><th></th></tr></thead>
                <tbody>
                  {recusados.map((p) => (
                    <tr key={p.user_id}>
                      <td>{p.nome || '-'}</td>
                      <td>{p.email}</td>
                      <td>{momento(p.decidido_em)}</td>
                      <td className="n"><button className="sec" onClick={() => decidir(() => P.aprovarPedido(p.user_id, nomeDe(p).trim()))}>{t('Aprovar mesmo assim')}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

// Interruptor liga/desliga
function Chave({ ligada, desativada, rotulo, onMudar }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} disabled={desativada}
      className={'chave' + (ligada ? ' ligada' : '')} onClick={() => onMudar(!ligada)}>
      <span />
    </button>
  )
}
