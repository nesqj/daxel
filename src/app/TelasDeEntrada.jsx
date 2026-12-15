// Telas que aparecem antes da loja abrir (sem o menu): login, carregando, erro, loja suspensa e loja bloqueada por falta de pagamento.
import { lazy, Suspense } from 'react'
import { aviso } from '../componentes/avisos-tela.jsx'
import { supabaseConfigurado } from '../casos-de-uso/conta.js'
import Login from '../telas/Login.jsx'
import { t } from '../i18n.js'
import { logoDoSistema, marcaAtual, nomeDoSistema } from '../marca.js'

const CobrancaLoja = lazy(() => import('../telas/CobrancaLoja.jsx'))
const bloqueada = (o) => o?.cobranca === 'suspensa' || o?.cobranca === 'aguardando'

// tela de abertura enquanto carrega: só a logo no meio da tela
function TelaCarregando() {
  return (
    <div className="tela-carregando" role="status" aria-label={t('Carregando...')}>
      <img src={logoDoSistema()} alt="" />
    </div>
  )
}

// Caixa de aviso no meio da tela, com o botão de sair embaixo
function Aviso({ titulo, texto, children, sair }) {
  return (
    <div className="login-fundo"><div className="login-caixa">
      <img className="login-logo" src={logoDoSistema()} alt="" />
      <h1>{titulo}</h1>
      <p className="login-sub">{texto}</p>
      {children}
      <div className="login-rodape"><button className="link pequeno" onClick={sair}>{t('Sair')}</button></div>
    </div></div>
  )
}

// Devolve a tela a mostrar no lugar do app, ou null quando a loja (ou o painel) já pode abrir
export function telaDeEntrada({ conta, temaAtivo }) {
  const { sessao, recuperando, setRecuperando, erroCarga, modo, lojas, loja, dados, abrirLoja, carregarConta, entrou, sairSemPerguntar, adminPlataforma, setModo, pedido } = conta

  if (!supabaseConfigurado) {
    return <Aviso titulo={t('Banco de dados não configurado')} texto={t('Falta ligar o app ao banco de dados. Veja o passo a passo no arquivo README.')} />
  }
  if (recuperando) {
    return <Login tema={temaAtivo} modoInicial="novaSenha" onSenhaTrocada={() => { setRecuperando(false); aviso.ok(t('Senha alterada!')) }} />
  }
  if (sessao === undefined) return <TelaCarregando />
  if (!sessao) return <Login tema={temaAtivo} onEntrou={entrou} />

  if (erroCarga) {
    return (
      <Aviso titulo={t('Não foi possível carregar')} texto={erroCarga} sair={sairSemPerguntar}>
        <button className="login-botao" onClick={() => carregarConta(sessao)}>{t('Tentar de novo')}</button>
      </Aviso>
    )
  }
  if (modo === 'suspensa') {
    const outras = lojas.filter((o) => o.id !== loja?.id && !o.suspensa)
    return (
      <Aviso titulo={t('Loja suspensa')} sair={sairSemPerguntar}
        texto={loja ? t('A loja "{loja}" está suspensa e o catálogo dela está fora do ar. Fale com o suporte do Daxel.', { loja: loja.nome }) : t('Sua conta ainda não tem uma loja.')}>
        {outras.map((o) => <button key={o.id} className="login-botao" onClick={() => abrirLoja(o)}>{t('Abrir {loja}', { loja: o.nome })}</button>)}
        {adminPlataforma && <button className="login-botao sec" onClick={() => setModo('admin')}>{t('Admin Plataforma')}</button>}
      </Aviso>
    )
  }
  // loja bloqueada por falta de pagamento: o dono vê a cobrança e paga ali mesmo
  if (modo === 'cobranca') {
    const outras = lojas.filter((o) => o.id !== loja?.id && !o.suspensa && !bloqueada(o))
    return (
      <div className="login-fundo"><div className="login-caixa caixa-larga">
        <img className="login-logo" src={logoDoSistema()} alt="" />
        <h1>{loja?.cobranca === 'aguardando' ? t('Falta o primeiro pagamento') : t('Loja suspensa por falta de pagamento')}</h1>
        <p className="login-sub">{t('A loja "{loja}" volta a funcionar assim que o pagamento for confirmado. Enquanto isso, o catálogo fica fora do ar. Os dados continuam guardados.', { loja: loja?.nome })}</p>
        <Suspense fallback={<p className="vazio">{t('Carregando...')}</p>}><CobrancaLoja lojaId={loja.id} /></Suspense>
        <button className="login-botao" onClick={() => carregarConta(sessao)}>{t('Já paguei, verificar de novo')}</button>
        {outras.map((o) => <button key={o.id} className="login-botao sec" onClick={() => abrirLoja(o)}>{t('Abrir {loja}', { loja: o.nome })}</button>)}
        {adminPlataforma && <button className="login-botao sec" onClick={() => setModo('admin')}>{t('Admin Plataforma')}</button>}
        <div className="login-rodape"><button className="link pequeno" onClick={sairSemPerguntar}>{t('Sair')}</button></div>
      </div></div>
    )
  }
  // conta sem loja: pedido esperando aprovação, pedido recusado ou cadastro só por convite
  if (modo === 'sem-loja') {
    const whats = String(marcaAtual().whatsSuporte || '').replace(/\D/g, '')
    const textos = {
      pendente: [t('Pedido enviado'), t('Seu pedido de acesso foi recebido. Assim que for aprovado, a sua loja aparece aqui.')],
      recusado: [t('Pedido não aprovado'), t('Seu pedido de acesso não foi aprovado. Se achar que é um engano, fale com o suporte.')],
      convite: [t('Cadastro só por convite'), t('No momento o {nome} só aceita contas convidadas. Peça um convite ao suporte.', { nome: nomeDoSistema() })],
    }
    const [titulo, texto] = textos[pedido] || [t('Sem loja'), t('Sua conta ainda não tem uma loja.')]
    return (
      <Aviso titulo={titulo} texto={texto} sair={sairSemPerguntar}>
        <button className="login-botao" onClick={() => carregarConta(sessao)}>{t('Verificar de novo')}</button>
        {whats && <a className="login-botao sec" href={'https://wa.me/' + whats} target="_blank" rel="noopener noreferrer">{t('Falar com o suporte')}</a>}
      </Aviso>
    )
  }
  if (modo === 'carregando' || (modo === 'loja' && !dados)) return <TelaCarregando />
  return null
}
