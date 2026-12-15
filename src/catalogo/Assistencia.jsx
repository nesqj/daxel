// Página "Assistência Técnica" do catálogo, no estilo da Müller Delivery (e no visual Apple do catálogo):
// 01 escolha o aparelho → 02 escolha os reparos → 03 finalize. O orçamento fica ao lado (embaixo no celular),
// dá para pôr mais de um aparelho, e no fim o pedido vai pronto para o WhatsApp da loja.
// Sem preços (a loja responde o valor) e nada fica guardado: os dados do cliente só vão na mensagem.
import { useEffect, useRef, useState } from 'react'
import IconeCategoria from '../componentes/IconeCategoria.jsx'
import { linkWhatsapp } from '../dominio/catalogo.js'
import { TIPOS, nomeTipo, textoReparo, tipoPorId } from './assistencia.js'
import { idioma, t } from './textos.js'

const lingua = () => (idioma() === 'en-US' ? 'en' : 'pt')
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const novoId = () => Math.random().toString(36).slice(2, 9)

const Svg = ({ children, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
// desenhos que não existem nos ícones de categoria
const DESENHOS = {
  videogame: <><rect x="3" y="7" width="18" height="11" rx="2" /><path d="M7 12.5h3M8.5 11v3" /><circle cx="15.5" cy="11.5" r=".6" fill="currentColor" /><circle cx="17" cy="13.5" r=".6" fill="currentColor" /><path d="M7 18v1.5M17 18v1.5" /></>,
  controle: <path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 5.4l-.8 4a2.2 2.2 0 0 1-3.9.9L14.6 15H9.4l-1.6 2.3a2.2 2.2 0 0 1-3.9-.9l-.8-4A4.5 4.5 0 0 1 7.5 7ZM7 10.5v3M5.5 12h3M15.5 11h.01M17.5 13h.01" />,
  drone: <><rect x="9" y="10" width="6" height="4" rx="1.2" /><path d="M9 11 6 8M15 11l3-3M9 13l-3 3M15 13l3 3" /><path d="M3 7.5h5M16 7.5h5M3 16.5h5M16 16.5h5" /><path d="M12 14v2" /></>,
}
function IconeTipo({ id }) {
  if (DESENHOS[id]) return <Svg size={30}>{DESENHOS[id]}</Svg>
  return <IconeCategoria id={id} tamanho={30} />
}
const IconeSeta = () => <Svg size={16}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
const IconeVoltar = () => <Svg size={16}><path d="M19 12H5M11 6l-6 6 6 6" /></Svg>
const IconeCerto = () => <Svg size={18}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
const IconeLixo = () => <Svg size={18}><path d="M4 7h16M9.5 7V5h5v2M6.5 7l1 12h9l1-12" /></Svg>
const IconeLapis = () => <Svg size={18}><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" /></Svg>
const IconeMais = () => <Svg size={18}><path d="M12 5v14M5 12h14" /></Svg>
const IconeWhats = () => <Svg size={20}><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20Z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2L9 9.5Z" /></Svg>

export default function Assistencia({ loja, endereco, onWhats }) {
  const lg = lingua()
  // cada aparelho do orçamento: { id, tipo, modelo, reparos: [ids], detalhes }
  const [aparelhos, setAparelhos] = useState([])
  const [atual, setAtual] = useState(null) // id do aparelho sendo montado
  const [passo, setPasso] = useState(1) // 1 aparelho, 2 reparos, 3 finalizar
  const [tipoEscolhido, setTipoEscolhido] = useState(null) // no passo 1: tipo já tocado, falta o modelo
  const [modeloLivre, setModeloLivre] = useState('')
  const [dados, setDados] = useState({ nome: '', jeito: '', rua: '', numero: '', bairro: '', cidade: '' })
  const [aviso, setAviso] = useState('')
  const topo = useRef(null)
  const ap = aparelhos.find((a) => a.id === atual)
  const tipoAp = ap && tipoPorId(ap.tipo)
  const prontos = aparelhos.filter((a) => a.reparos.length > 0)

  // a cada passo, volta para o começo da página (como na Müller)
  useEffect(() => { window.scrollTo({ top: 0, behavior: semMovimento() ? 'auto' : 'smooth' }) }, [passo, tipoEscolhido])
  useEffect(() => { setAviso('') }, [passo, atual])

  function escolherModelo(tipo, modelo) {
    const id = novoId()
    setAparelhos((l) => [...l, { id, tipo: tipo.id, modelo, reparos: [], detalhes: '' }])
    setAtual(id); setTipoEscolhido(null); setModeloLivre(''); setPasso(2)
  }
  function escolherTipo(tipo) {
    setModeloLivre('')
    setTipoEscolhido(tipo.id)
  }
  const mudar = (id, f) => setAparelhos((l) => l.map((a) => (a.id === id ? f(a) : a)))
  const alternarReparo = (r) => mudar(atual, (a) => ({ ...a, reparos: a.reparos.includes(r) ? a.reparos.filter((x) => x !== r) : [...a.reparos, r] }))
  function tirar(id) {
    setAparelhos((l) => l.filter((a) => a.id !== id))
    if (id === atual) { setAtual(null); setPasso(1) }
  }
  function editar(id) { setAtual(id); setPasso(2) }
  function outroAparelho() {
    // aparelho sem reparo escolhido não fica no orçamento
    setAparelhos((l) => l.filter((a) => a.reparos.length > 0))
    setAtual(null); setTipoEscolhido(null); setPasso(1)
  }
  function finalizar() {
    if (!prontos.length) { setAviso(t('Escolha ao menos um reparo para o aparelho.')); return }
    setAparelhos(prontos); setAtual(null); setPasso(3)
  }

  // mensagem para o WhatsApp da loja, com tudo o que o cliente escolheu
  const nomeReparo = (tipo, id) => textoReparo(tipo.reparos.find((r) => r.id === id) || { pt: [id], en: [id] }, lg)[0]
  const linhas = prontos.flatMap((a, i) => {
    const tipo = tipoPorId(a.tipo)
    return [
      `*${t('Aparelho {n}', { n: i + 1 })}:* ${a.modelo}` + (tipo.modelos ? '' : ` (${nomeTipo(tipo, lg)})`),
      ...a.reparos.map((r) => `• ${nomeReparo(tipo, r)}`),
      a.detalhes.trim() ? `${t('Detalhes')}: ${a.detalhes.trim()}` : '',
      '',
    ]
  })
  const enderecoCliente = [dados.rua.trim() && `${dados.rua.trim()}${dados.numero.trim() ? ', ' + dados.numero.trim() : ''}`, dados.bairro.trim(), dados.cidade.trim()].filter(Boolean).join(' - ')
  const mensagem = [
    t('Olá, {loja}! Quero um orçamento de assistência técnica:', { loja: loja.nome }), '',
    ...linhas,
    `${t('Nome')}: ${dados.nome.trim()}`,
    dados.jeito === 'buscar' ? `${t('Preferência')}: ${t('buscar o aparelho no meu endereço')}` : dados.jeito === 'loja' ? `${t('Preferência')}: ${t('vou levar o aparelho na loja')}` : '',
    dados.jeito === 'buscar' && enderecoCliente ? `${t('Endereço')}: ${enderecoCliente}` : '',
    '', `${window.location.origin}/${endereco}`,
  ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i > 0)).join('\n')
  const faltaDados = !dados.nome.trim() || !dados.jeito || (dados.jeito === 'buscar' && (!dados.rua.trim() || !dados.numero.trim() || !dados.bairro.trim() || !dados.cidade.trim()))

  const tipoAberto = tipoEscolhido && tipoPorId(tipoEscolhido)
  const passos = [t('Escolha o aparelho'), t('Escolha os reparos'), t('Finalize o pedido')]

  const resumo = (
    <aside className={'cat-at-resumo' + (aparelhos.length ? '' : ' vazio')} aria-label={t('Seu orçamento')}>
      <h2>{t('Seu orçamento')} <span>({prontos.length})</span></h2>
      {aparelhos.length === 0 && <p className="cat-at-vazio">{t('Nenhum aparelho escolhido.')}</p>}
      {aparelhos.map((a, i) => {
        const tipo = tipoPorId(a.tipo)
        return (
          <div key={a.id} className={'cat-at-item' + (a.id === atual && passo === 2 ? ' atual' : '')}>
            <div className="cat-at-item-topo">
              <span><small>{t('Aparelho {n}', { n: i + 1 })}</small><b>{a.modelo}</b></span>
              {passo !== 3 && a.id !== atual && <button type="button" className="cat-icone" onClick={() => editar(a.id)} aria-label={t('Mudar os reparos')}><IconeLapis /></button>}
              <button type="button" className="cat-icone" onClick={() => tirar(a.id)} aria-label={t('Tirar do orçamento')}><IconeLixo /></button>
            </div>
            {a.reparos.length === 0
              ? <p className="cat-at-vazio">{t('Nenhum reparo escolhido.')}</p>
              : <ul>{a.reparos.map((r) => <li key={r}>{nomeReparo(tipo, r)}</li>)}</ul>}
          </div>
        )
      })}
      <p className="cat-at-total"><span>{t('Valor')}</span><b>{t('A loja informa pelo WhatsApp')}</b></p>
      {passo !== 3 && aparelhos.length > 0 && (
        <button type="button" className="cat-at-sec" onClick={outroAparelho}><IconeMais /> {t('Adicionar outro aparelho')}</button>
      )}
      {(passo === 2 || (passo === 1 && prontos.length > 0)) && (
        <>
          {aviso && <p className="cat-at-aviso" role="alert">{aviso}</p>}
          <button type="button" className="cat-at-botao" onClick={finalizar}>{t('Finalizar pedido')} <IconeSeta /></button>
        </>
      )}
    </aside>
  )

  return (
    <main className="cat-conteudo cat-at" ref={topo}>
      <p className="cat-at-sobre">{t('Assistência técnica especializada, com a experiência {loja}.', { loja: loja.nome })}</p>
      <h1 className="cat-at-titulo">{passo === 3 ? t('Finalize seu pedido.') : t('Assistência Técnica.')}</h1>
      <p className="cat-at-sub">{passo === 3 ? t('O valor do reparo vem pelo WhatsApp, antes de qualquer serviço.') : t('Seu aparelho em boas mãos.')}</p>

      {passo !== 3 && (
        <ol className="cat-at-passos">
          {passos.map((p, i) => <li key={p} className={passo === i + 1 ? 'on' : passo > i + 1 ? 'feito' : ''}><span>{String(i + 1).padStart(2, '0')}</span> {p}</li>)}
        </ol>
      )}

      <div className={'cat-at-corpo' + (passo === 3 ? ' fim' : '')}>
        <section className="cat-at-passo">
          {passo === 1 && !tipoAberto && (
            <>
              <h2 className="cat-at-pergunta">{t('Qual é o seu aparelho?')}</h2>
              <div className="cat-at-grade">
                {TIPOS.map((tipo) => (
                  <button key={tipo.id} type="button" className="cat-at-cartao" onClick={() => escolherTipo(tipo)}>
                    <span className="cat-at-icone"><IconeTipo id={tipo.icone} /></span>
                    <b>{nomeTipo(tipo, lg)}</b>
                    <IconeSeta />
                  </button>
                ))}
              </div>
            </>
          )}

          {passo === 1 && tipoAberto && (
            <>
              <button type="button" className="cat-at-voltar" onClick={() => setTipoEscolhido(null)}><IconeVoltar /> {t('Escolher outro aparelho')}</button>
              <h2 className="cat-at-pergunta">{tipoAberto.modelos ? t('Qual é o seu {aparelho}?', { aparelho: nomeTipo(tipoAberto, lg) }) : t('Qual é a marca e o modelo?')}</h2>
              {tipoAberto.modelos?.map(([grupo, lista]) => (
                <div key={grupo} className="cat-at-grupo">
                  {tipoAberto.modelos.length > 1 && <h3>{grupo}</h3>}
                  <div className="cat-at-grade">
                    {lista.map((m) => (
                      <button key={m} type="button" className="cat-at-cartao modelo" onClick={() => escolherModelo(tipoAberto, m)}>
                        <span className="cat-at-icone"><IconeTipo id={tipoAberto.icone} /></span>
                        <b>{m}</b>
                        <IconeSeta />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <form className="cat-at-livre" onSubmit={(e) => { e.preventDefault(); if (modeloLivre.trim()) escolherModelo(tipoAberto, modeloLivre.trim().slice(0, 80)) }}>
                <label>
                  <span>{tipoAberto.modelos ? t('Não achou o seu modelo? Escreva aqui') : t('Marca e modelo')}</span>
                  <input value={modeloLivre} onChange={(e) => setModeloLivre(e.target.value)} maxLength={80}
                    placeholder={tipoAberto.exemplo || t('Ex.: {exemplo}', { exemplo: nomeTipo(tipoAberto, lg) })} />
                </label>
                <button type="submit" className="cat-at-botao" disabled={!modeloLivre.trim()}>{t('Continuar')} <IconeSeta /></button>
              </form>
            </>
          )}

          {passo === 2 && ap && (
            <>
              <button type="button" className="cat-at-voltar" onClick={() => { tirar(ap.id); setTipoEscolhido(ap.tipo) }}><IconeVoltar /> {t('Escolher outro modelo')}</button>
              <h2 className="cat-at-pergunta">{ap.modelo}</h2>
              <p className="cat-at-dica">{t('Escolha um ou mais reparos. Se não souber, toque em "Outro problema" e conte o que aconteceu.')}</p>
              <div className="cat-at-grade reparos">
                {tipoAp.reparos.map((r) => {
                  const [nome, desc] = textoReparo(r, lg)
                  const on = ap.reparos.includes(r.id)
                  return (
                    <button key={r.id} type="button" role="checkbox" aria-checked={on} className={'cat-at-cartao reparo' + (on ? ' on' : '')} onClick={() => alternarReparo(r.id)}>
                      <span className="cat-at-marca">{on && <IconeCerto />}</span>
                      <b>{nome}</b>
                      <small>{desc}</small>
                    </button>
                  )
                })}
              </div>
              <label className="cat-at-detalhes">
                <span>{t('Detalhes (opcional)')}</span>
                <textarea rows={3} maxLength={400} value={ap.detalhes} onChange={(e) => mudar(ap.id, (a) => ({ ...a, detalhes: e.target.value }))}
                  placeholder={t('Ex.: caiu no chão e a tela ficou preta, mas ainda vibra.')} />
              </label>
            </>
          )}

          {passo === 3 && (
            <form className="cat-at-form" onSubmit={(e) => e.preventDefault()}>
              <button type="button" className="cat-at-voltar" onClick={() => { setAtual(prontos[prontos.length - 1]?.id || null); setPasso(prontos.length ? 2 : 1) }}><IconeVoltar /> {t('Voltar aos reparos')}</button>
              <h2 className="cat-at-pergunta">{t('Seus dados')}</h2>
              <label><span>{t('Nome')}</span><input value={dados.nome} onChange={(e) => setDados({ ...dados, nome: e.target.value })} maxLength={80} autoComplete="name" /></label>
              <fieldset className="cat-at-jeito">
                <legend>{t('Como prefere?')}</legend>
                {[['loja', t('Levo o aparelho na loja')], ['buscar', t('Busquem no meu endereço')]].map(([v, texto]) => (
                  <button key={v} type="button" role="radio" aria-checked={dados.jeito === v} className={dados.jeito === v ? 'on' : ''} onClick={() => setDados({ ...dados, jeito: v })}>{texto}</button>
                ))}
              </fieldset>
              {dados.jeito === 'loja' && loja.endereco_loja && <p className="cat-at-dica">{loja.endereco_loja}</p>}
              {dados.jeito === 'buscar' && (
                <div className="cat-at-endereco">
                  <label className="largo"><span>{t('Rua')}</span><input value={dados.rua} onChange={(e) => setDados({ ...dados, rua: e.target.value })} maxLength={120} autoComplete="address-line1" /></label>
                  <label><span>{t('Número')}</span><input value={dados.numero} onChange={(e) => setDados({ ...dados, numero: e.target.value })} maxLength={20} inputMode="numeric" /></label>
                  <label><span>{t('Bairro')}</span><input value={dados.bairro} onChange={(e) => setDados({ ...dados, bairro: e.target.value })} maxLength={80} /></label>
                  <label className="largo"><span>{t('Cidade')}</span><input value={dados.cidade} onChange={(e) => setDados({ ...dados, cidade: e.target.value })} maxLength={80} autoComplete="address-level2" /></label>
                </div>
              )}
              {faltaDados
                ? <button type="button" className="cat-at-botao" disabled>{t('Preencha seus dados')}</button>
                : <a className="cat-at-botao" href={linkWhatsapp(loja.whatsapp, mensagem)} onClick={onWhats} target="_blank" rel="noopener noreferrer"><IconeWhats /> {t('Enviar pedido pelo WhatsApp')}</a>}
              <p className="cat-at-dica centro">{t('Seus dados vão só na mensagem para a loja; nada fica guardado no site.')}</p>
            </form>
          )}
        </section>
        {resumo}
      </div>
    </main>
  )
}
