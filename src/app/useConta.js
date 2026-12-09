// Conta e loja de quem está usando: login, lista de lojas, abrir uma loja, carregar e gravar os dados.
// Faz parte da montagem do app (junto com o App.jsx): é o único lugar, além dele, que fala com a infra.
import { useEffect, useRef, useState } from 'react'
import { aviso, confirmar } from '../componentes/avisos-tela.jsx'
import * as Banco from '../infra/banco.js'
import * as Imagem from '../infra/imagem.js'
import * as Auth from '../infra/auth.js'
import { supabaseConfigurado } from '../infra/supabase.js'
import { t } from '../i18n.js'
import { usarIndicacaoGuardada } from './indicacao.js'

// repositório que as ações (src/casos-de-uso) recebem para gravar
const R = { ...Banco, ...Imagem }

// Falha de conexão (o iPhone mostra "Load failed"; outros navegadores "Failed to fetch"): vale tentar de novo
const TENTATIVAS = 2
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const falhaDeRede = (e) => /load failed|failed to fetch|networkerror|network request failed|abort|verifique a internet/i.test(`${e?.name || ''} ${e?.message || ''}`)
const mensagemDeCarga = (e) => (falhaDeRede(e)
  ? t('Não conseguimos falar com o servidor. Confira a internet e toque em Tentar de novo.')
  : t('Não foi possível carregar os dados.'))

const chaveLoja = (uid) => 'daxel-loja-' + uid

export function useConta({ setAba }) {
  // login: undefined = verificando, null = sem sessão, objeto = logado
  const [sessao, setSessao] = useState(undefined)
  const [recuperando, setRecuperando] = useState(false) // abriu o link de "esqueci minha senha"
  const [erroCarga, setErroCarga] = useState('')
  const [perfil, setPerfil] = useState(null)
  const [lojas, setLojas] = useState([])       // lojas de quem está logado
  const [loja, setLoja] = useState(null)       // loja aberta { id, nome, slug, suspensa }
  const [dados, setDados] = useState(null)     // { loja, categorias, produtos }
  const [adminPlataforma, setAdminPlataforma] = useState(false)
  // sem loja: 'pendente' / 'recusado' (pedido de cadastro) ou 'convite' (cadastro só por convite)
  const [pedido, setPedido] = useState(null)
  // 'carregando' | 'loja' | 'admin' (painel da plataforma) | 'suspensa' | 'cobranca' (bloqueada por falta de pagamento) | 'sem-loja'
  const [modo, setModo] = useState('carregando')
  const [faixa, setFaixa] = useState(null) // aviso de cobrança no topo: { tipo: 'atrasada' | 'teste', dias }
  const lojaAberta = useRef(null)

  async function abrirLoja(o, s = sessao, tentativa = 0) {
    setErroCarga('')
    setLoja(o)
    lojaAberta.current = o
    setFaixa(null)
    if (o.suspensa) { setDados(null); setModo('suspensa'); return }
    // bloqueada por falta de pagamento: o dono vê a cobrança para pagar
    if (o.cobranca === 'suspensa' || o.cobranca === 'aguardando') { setDados(null); setModo('cobranca'); return }
    setModo('carregando')
    try {
      try { localStorage.setItem(chaveLoja(s.usuario.id), o.id) } catch { /* sem acesso */ }
      const d = await Banco.carregarLoja(o.id)
      if (lojaAberta.current?.id !== o.id) return // trocou de loja enquanto carregava
      setDados(d)
      setModo('loja')
      verFaixa(o)
    } catch (e) {
      if (falhaDeRede(e) && tentativa < TENTATIVAS) { await esperar(1500 * (tentativa + 1)); return abrirLoja(o, s, tentativa + 1) }
      setErroCarga(mensagemDeCarga(e))
    }
  }

  // Faixa de cobrança: pagamento em atraso, ou fim do teste grátis chegando (3 dias)
  async function verFaixa(o) {
    if (o.cobranca === 'atrasada') return setFaixa({ tipo: 'atrasada' })
    if (o.cobranca !== 'teste') return
    try {
      const c = await Banco.cobrancaDaLoja(o.id)
      const dias = Math.ceil((new Date(c.teste_ate) - Date.now()) / 86400000)
      if (dias <= 3 && !c.tem_assinatura && lojaAberta.current?.id === o.id) setFaixa({ tipo: 'teste', dias: Math.max(dias, 0) })
    } catch { /* sem faixa */ }
  }

  // Depois do login: entra na plataforma (cria a loja de quem ainda não tem), busca as lojas e abre a última usada
  async function carregarConta(s, tentativa = 0) {
    setErroCarga('')
    setModo('carregando')
    try {
      const info = await Banco.entrar()
      setAdminPlataforma(!!info?.admin)
      setPedido(info?.pedido || null)
      const [lista, p] = await Promise.all([Banco.minhasLojas(), Banco.perfil(s.usuario.id)])
      setPerfil(p)
      setLojas(lista)
      let salva = null
      try { salva = localStorage.getItem(chaveLoja(s.usuario.id)) } catch { /* sem acesso */ }
      const alvo = lista.find((o) => o.id === salva) || lista.find((o) => !o.suspensa) || lista[0]
      // voltou da página de pagamento do provedor
      if (new URLSearchParams(window.location.search).get('cobranca') === 'ok') {
        window.history.replaceState(null, '', window.location.pathname)
        aviso.ok(t('Pagamento enviado! A confirmação do provedor chega em instantes; se a loja ainda aparecer bloqueada, toque em "Já paguei, verificar de novo" daqui a pouco.'))
      }
      if (!alvo) { setModo(info?.admin ? 'admin' : 'sem-loja'); return }
      await abrirLoja(alvo, s)
      usarIndicacaoGuardada(alvo)
    } catch (e) {
      if (falhaDeRede(e) && tentativa < TENTATIVAS) { await esperar(1500 * (tentativa + 1)); return carregarConta(s, tentativa + 1) }
      setErroCarga(mensagemDeCarga(e))
    }
  }

  useEffect(() => {
    if (!supabaseConfigurado) return setSessao(null)
    // se a checagem do login não responder (ex.: Safari travado), mostra a tela de entrar em vez de "Carregando..." sem fim
    let respondeu = false
    const limite = setTimeout(() => { if (!respondeu) setSessao((x) => (x === undefined ? null : x)) }, 10000)
    Auth.obterSessao()
      .then((s) => { respondeu = true; clearTimeout(limite); setSessao(s); if (s) carregarConta(s) })
      .catch(() => { respondeu = true; clearTimeout(limite); setSessao(null) })
    return Auth.aoMudar((evento, s) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
      if (evento === 'SIGNED_OUT') limpar()
      if (evento === 'TOKEN_REFRESHED' || evento === 'USER_UPDATED') setSessao(s)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function limpar() {
    setDados(null); setSessao(null); setLoja(null); setLojas([]); setPerfil(null); lojaAberta.current = null
  }

  // busca de novo o que está no banco (pode ter mudado em outro aparelho)
  async function recarregar() {
    const o = lojaAberta.current
    if (!o || o.suspensa) return
    const d = await Banco.carregarLoja(o.id)
    if (lojaAberta.current?.id === o.id) setDados(d)
  }

  // ao voltar para o app (outra aba, celular desbloqueado), busca o que mudou
  useEffect(() => {
    if (modo !== 'loja') return
    let ocupado = false
    const aoVoltar = async () => {
      if (document.visibilityState !== 'visible' || ocupado) return
      ocupado = true
      try { await recarregar() } catch { /* tenta na próxima */ } finally { ocupado = false }
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [modo]) // eslint-disable-line react-hooks/exhaustive-deps

  function entrou(s) {
    setSessao(s)
    setAba('inicio')
    carregarConta(s)
  }

  async function sairDoSistema() {
    if (!await confirmar(t('Sair do sistema?'))) return
    await Auth.sair()
    limpar()
  }

  // Executa uma ação (de src/casos-de-uso) e recarrega os dados.
  // caso: { erro } ou { aplicar }; msgOk (opcional): aviso de sucesso no canto da tela
  async function executar(caso, msgOk) {
    if (!caso) return false
    if (caso.erro) { aviso.alerta(caso.erro); return false }
    if (!caso.aplicar) return false
    try {
      await caso.aplicar(R)
      if (msgOk) aviso.ok(msgOk)
    } catch (e) {
      // mensagens já preparadas para a pessoa (vêm do src/infra/banco.js); nada técnico aparece na tela
      aviso.erro(e?.message && !/[{}<>]|fetch|undefined|null/i.test(e.message) ? e.message : t('Não foi possível concluir. Verifique a internet e tente de novo.'))
      try { await recarregar() } catch { /* sem internet */ }
      return false
    }
    try { await recarregar() } catch { /* fica com o que tem; atualiza na próxima */ }
    return true
  }

  // perfil (nome, tema, idioma): muda na tela na hora e grava
  async function mudarPerfil(campos, caso) {
    const antes = perfil
    setPerfil((p) => ({ ...p, ...campos }))
    if (caso.erro) { aviso.alerta(caso.erro); setPerfil(antes); return false }
    try { await caso.aplicar(R); return true } catch {
      setPerfil(antes)
      aviso.erro(t('Não foi possível concluir. Verifique a internet e tente de novo.'))
      return false
    }
  }

  async function atualizarLojas() {
    try { setLojas(await Banco.minhasLojas()) } catch { /* atualiza na próxima entrada */ }
  }

  return {
    sessao, recuperando, setRecuperando, erroCarga, perfil, lojas, loja, dados, adminPlataforma, pedido, modo, setModo, faixa,
    abrirLoja, carregarConta, entrou, sairDoSistema, executar, mudarPerfil, recarregar, atualizarLojas,
    sairSemPerguntar: () => Auth.sair(),
  }
}
