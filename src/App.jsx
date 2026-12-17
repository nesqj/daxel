// Painel do lojista: junta a conta (login e loja), a aparência, o menu e a tela aberta.
// As peças ficam em src/app/; as telas em src/telas/. O catálogo público é outra página (src/catalogo/).
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Inicio from './telas/Inicio.jsx'
import Produtos from './telas/Produtos.jsx'
import MinhaConta from './telas/MinhaConta.jsx'
import { observarTabelas } from './componentes/tabelasResponsivas.js'
import { aoCarregarIdioma, t } from './i18n.js'
import { useConta } from './app/useConta.js'
import { useAparencia } from './app/useAparencia.js'
import { telaDeEntrada } from './app/TelasDeEntrada.jsx'
import { gruposDoMenu, itemDaTela, itemDoAdmin } from './app/menu.js'
import MenuLateral from './app/MenuLateral.jsx'
import BarraTopo from './app/BarraTopo.jsx'
import BarraLoja from './app/BarraLoja.jsx'
import BarraBaixo from './app/BarraBaixo.jsx'
import { useMenuArrastavel } from './app/useMenuArrastavel.js'
import PuxarAtualizar from './app/PuxarAtualizar.jsx'
import { guardarTela, telaGuardada, temVersaoNova } from './app/versaoNova.js'
import { aviso } from './componentes/avisos-tela.jsx'
import { salvarPerfil, trocarFoto } from './casos-de-uso/catalogo.js'
import { nomeDoSistema } from './marca.js'
import { IconeVoltar } from './componentes/icones.jsx'
import FaixaCobranca from './app/FaixaCobranca.jsx'

// telas menos usadas ficam em arquivos à parte (o painel abre mais leve)
const Categorias = lazy(() => import('./telas/Categorias.jsx'))
const Loja = lazy(() => import('./telas/Loja.jsx'))
const Temas = lazy(() => import('./telas/Temas.jsx'))
const Informacoes = lazy(() => import('./telas/Informacoes.jsx'))
const Plataforma = lazy(() => import('./telas/Plataforma.jsx'))
const Divulgar = lazy(() => import('./telas/Divulgar.jsx'))
const Configuracoes = lazy(() => import('./telas/Configuracoes.jsx'))
const Termos = lazy(() => import('./telas/Termos.jsx'))
const CobrancaLoja = lazy(() => import('./telas/CobrancaLoja.jsx'))
const Indicacao = lazy(() => import('./telas/Indicacao.jsx'))

// telas que não ficam no menu (abrem pela Minha conta)
const FORA_DO_MENU = { config: 'Configurações', termos: 'Termos e políticas', plano: 'Plano e cobrança', indicacao: 'Indique e ganhe' }

export default function App() {
  // as traduções em inglês chegam depois (só para quem usa inglês): redesenha a tela quando chegarem
  const [, setTraducoes] = useState(0)
  useEffect(() => aoCarregarIdioma(() => setTraducoes((n) => n + 1)), [])
  const [aba, setAba] = useState(() => telaGuardada() || 'inicio')
  const [fechados, setFechados] = useState({})       // grupos recolhidos
  const [recolhida, setRecolhida] = useState(false)  // barra lateral só com ícones
  const [menuAberto, setMenuAberto] = useState(false) // menu no celular
  useMenuArrastavel(menuAberto, () => setMenuAberto(false))
  const [contaAberta, setContaAberta] = useState(false)
  const [telaAdmin, setTelaAdmin] = useState('dashboard') // tela aberta no painel da plataforma
  const [novoProduto, setNovoProduto] = useState(0) // muda a cada toque em "+ Produto": a tela de Produtos abre o formulário (volta a 0 ao trocar de aba)

  const conta = useConta({ setAba })
  const { dados, sessao, loja, perfil, modo, setModo, executar } = conta
  const trocarTema = (tema) => salvarPerfil(sessao?.usuario?.id, { tema })
  const { temaAtivo, alternarTema, marca, setMarca } = useAparencia({ perfil, mudarPerfil: conta.mudarPerfil, trocarTema })

  useEffect(() => observarTabelas(), [])
  useEffect(() => { document.title = modo === 'admin' ? `${nomeDoSistema()} · ${t('Admin Plataforma')}` : nomeDoSistema() }, [modo, marca])

  // aba de onde a Minha conta foi aberta: o voltar das telas da conta (Configurações, Termos) reabre a conta por cima dela
  const origemConta = useRef('inicio')
  const [daConta, setDaConta] = useState(false) // a tela atual foi aberta pela Minha conta? (só aí aparece o voltar)
  function irPara(id, pelaConta = false) {
    setMenuAberto(false)
    setContaAberta(false)
    setDaConta(pelaConta)
    setNovoProduto(0) // ir para uma aba não abre o formulário de produto novo (só o "+" abre)
    setAba(id)
    window.scrollTo(0, 0)
  }
  function irParaAdmin(id) {
    setMenuAberto(false)
    setTelaAdmin(id)
    window.scrollTo(0, 0)
  }
  function abrirConta() {
    if (!FORA_DO_MENU[aba]) origemConta.current = aba
    setContaAberta(true)
  }
  function voltarParaConta() {
    setAba(origemConta.current)
    setDaConta(false)
    setContaAberta(true)
    window.scrollTo(0, 0)
  }
  // busca da barra do alto: abre Produtos já filtrado pelo texto
  const [buscas, setBuscas] = useState(0)
  function buscarProduto(texto) {
    try { sessionStorage.setItem('produtos-busca', texto) } catch { /* sem acesso */ }
    irPara('produtos')
    setBuscas((n) => n + 1)
  }
  function criarProduto() {
    irPara('produtos')
    setNovoProduto(Date.now())
  }

  const noAdmin = modo === 'admin'
  const grupos = gruposDoMenu(noAdmin)
  const itemAtual = itemDaTela(aba)
  // Catálogo: o título é a parte aberta (Produtos ou Categorias), como na Shopify
  const titulo = noAdmin ? t(itemDoAdmin(telaAdmin)?.nome || 'Dashboard') : aba === 'produtos' ? t('Produtos') : aba === 'categorias' ? t('Categorias')
    : aba === 'temas' ? t('Temas') : aba === 'informacoes' ? t('Informações')
    : itemAtual ? t(itemAtual.nome) : FORA_DO_MENU[aba] ? t(FORA_DO_MENU[aba]) : ''
  const nomeUsuario = perfil?.nome || sessao?.usuario?.nome || sessao?.usuario?.email || ''

  // puxar para atualizar (celular): se há versão nova do app publicada, recarrega na mesma tela; senão, busca os dados de novo
  async function atualizarTudo() {
    if (await temVersaoNova()) {
      guardarTela(aba)
      window.location.reload()
      return new Promise(() => {})
    }
    try { await conta.recarregar() } catch { aviso.erro(t('Não foi possível concluir. Verifique a internet e tente de novo.')) }
  }

  const entrada = telaDeEntrada({ conta, temaAtivo })
  if (entrada) return entrada

  const comum = { dados, executar, irPara }
  const uid = sessao?.usuario?.id
  // perfil: muda na tela na hora e grava (nome, idioma, tema e foto)
  const contaDaPessoa = {
    perfil, nome: nomeUsuario, email: sessao?.usuario?.email,
    salvarPerfil: (campos) => conta.mudarPerfil(campos, salvarPerfil(uid, campos)),
    trocarFoto: (foto) => conta.mudarPerfil({ avatar: foto }, trocarFoto(uid, foto)),
  }
  return (
    <div className={'layout' + (recolhida ? ' recolhida' : '') + (menuAberto ? ' menu-aberto' : '') + (noAdmin ? '' : ' modo-loja') + (!noAdmin ? ' sem-topo-celular' : '')}>
      {!noAdmin && (
        <BarraLoja nomeDaLoja={dados?.loja?.nome || loja?.nome || ''} perfil={perfil} nomeUsuario={nomeUsuario} escuro={temaAtivo === 'dark'}
          alternarTema={alternarTema} abrirConta={abrirConta} buscar={buscarProduto} />
      )}
      <MenuLateral noAdmin={noAdmin} grupos={grupos} atual={noAdmin ? telaAdmin : aba} aoEscolher={noAdmin ? irParaAdmin : irPara}
        fechados={fechados} setFechados={setFechados} recolhida={recolhida} setRecolhida={setRecolhida}
        nomeDaLoja={dados?.loja?.nome || loja?.nome || ''} sair={conta.sairDoSistema} novoProduto={noAdmin ? null : criarProduto}
        voltarParaLoja={loja && dados ? () => { setModo('loja'); setMenuAberto(false) } : null} />

      <div className="fundo-menu" onClick={() => setMenuAberto(false)} />

      <div className="conteudo">
        <BarraTopo noAdmin={noAdmin} titulo={titulo} escuro={temaAtivo === 'dark'} alternarTema={alternarTema}
          nomeUsuario={nomeUsuario} perfil={perfil} abrirMenu={() => setMenuAberto(true)} abrirConta={() => (noAdmin ? null : abrirConta())} />

        {!noAdmin && conta.faixa && aba !== 'plano' && <FaixaCobranca faixa={conta.faixa} adminDaLoja verPlano={() => irPara('plano')} />}
        <main><Suspense fallback={null}>
          {!noAdmin && daConta && FORA_DO_MENU[aba] && (
            <button className="voltar-conta so-celular" onClick={voltarParaConta} aria-label={t('Voltar')}><IconeVoltar /><span>{t('Minha conta')}</span></button>
          )}
          {noAdmin && <Plataforma tela={telaAdmin} irPara={irParaAdmin} meuId={uid} email={sessao?.usuario?.email} aoMudarLojas={conta.atualizarLojas} aoMudarMarca={setMarca} />}
          {!noAdmin && aba === 'inicio' && <Inicio {...comum} nome={nomeUsuario} perfil={perfil} abrirConta={abrirConta} novoProduto={criarProduto} />}
          {/* Catálogo: Produtos e Categorias na mesma aba, com as abinhas no topo (ficam montadas: a marca desliza) */}
          {!noAdmin && (aba === 'produtos' || aba === 'categorias') && (
            <div className="dx-cat-cabeca so-celular-bloco">
              <h2>{t('Catálogo')}</h2>
              <div className="abas" role="tablist">
                {[['produtos', 'Produtos'], ['categorias', 'Categorias']].map(([id, nome]) => (
                  <button key={id} role="tab" aria-selected={aba === id} className={'aba' + (aba === id ? ' ativa' : '')} onClick={() => aba !== id && irPara(id)}>{t(nome)}</button>
                ))}
              </div>
            </div>
          )}
          {!noAdmin && aba === 'produtos' && <Produtos key={buscas} {...comum} novo={novoProduto} semTitulo />}
          {!noAdmin && aba === 'categorias' && <Categorias {...comum} semTitulo />}
          {!noAdmin && aba === 'divulgar' && <Divulgar {...comum} />}
          {/* Minha loja: Temas (com o Personalizar, que abre o editor) e Informações, com as abinhas no topo no celular */}
          {!noAdmin && (aba === 'temas' || aba === 'informacoes') && (
            <div className="dx-cat-cabeca so-celular-bloco">
              <h2>{t('Minha loja')}</h2>
              <div className="abas" role="tablist">
                {[['temas', 'Temas'], ['informacoes', 'Informações']].map(([id, nome]) => (
                  <button key={id} role="tab" aria-selected={aba === id} className={'aba' + (aba === id ? ' ativa' : '')} onClick={() => aba !== id && irPara(id)}>{t(nome)}</button>
                ))}
              </div>
            </div>
          )}
          {!noAdmin && aba === 'temas' && <Temas {...comum} />}
          {!noAdmin && aba === 'informacoes' && <Informacoes {...comum} aoSalvar={conta.atualizarLojas} />}
          {!noAdmin && aba === 'loja' && <Loja {...comum} aoSalvar={conta.atualizarLojas} />}
          {!noAdmin && aba === 'config' && <Configuracoes conta={contaDaPessoa} />}
          {!noAdmin && aba === 'termos' && <Termos />}
          {!noAdmin && aba === 'plano' && loja && (
            <section className="dx-plano"><h2>{t('Plano e cobrança')}</h2><CobrancaLoja lojaId={loja.id} onMudou={conta.atualizarLojas} /></section>
          )}
          {!noAdmin && aba === 'indicacao' && loja && <section><h2>{t('Indique e ganhe')}</h2><Indicacao lojaId={loja.id} pagina /></section>}
          {!noAdmin && contaAberta && (
            <MinhaConta perfil={perfil} nome={nomeUsuario} email={sessao?.usuario?.email} escuro={temaAtivo === 'dark'} onAlternarTema={alternarTema}
              loja={loja} nomeDaLoja={dados?.loja?.nome} logoDaLoja={dados?.loja?.logo} lojas={conta.lojas} adminPlataforma={conta.adminPlataforma}
              trocarFoto={contaDaPessoa.trocarFoto} irPara={(id) => irPara(id, true)}
              onFechar={() => setContaAberta(false)} onTrocarLoja={(o) => { setContaAberta(false); conta.abrirLoja(o) }}
              onAdmin={() => { setContaAberta(false); setModo('admin') }} onSair={conta.sairDoSistema} />
          )}
        </Suspense></main>
        {!noAdmin && <BarraBaixo aba={aba} irPara={irPara} novoProduto={criarProduto} />}
        {!noAdmin && dados && <PuxarAtualizar aoAtualizar={atualizarTudo} />}
      </div>
    </div>
  )
}
