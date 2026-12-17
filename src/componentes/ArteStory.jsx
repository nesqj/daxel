// Folha com a prévia da arte para Story de um produto: baixar a imagem ou mandar direto (celular).
import { useEffect, useState } from 'react'
import { idioma, t } from '../i18n.js'
import { condicoesDoProduto, condicoesPreco, ehGrupoDeArmazenamento, ehGrupoDeCondicao, extraDe, moeda, opcaoMaisBarata, totalNoCartao, valorDaParcela, variacoesDe } from '../dominio/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import { aviso } from './avisos-tela.jsx'
import { desenharStory } from './arteStory.js'
import FolhaBase from './FolhaBase.jsx'
import { IconeBaixar, IconeCompartilhar, IconeCopiar, IconeFechar } from './icones.jsx'

// nome de arquivo simples: "story-bolo-de-cenoura.png"
const arquivo = (nome) => 'story-' + (nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'produto') + '.png'

// linha de baixo da arte: a loja escreve uma vez e fica guardada neste aparelho
const CHAVE_RODAPE = 'daxel-story-rodape'
const lerRodape = () => { try { return localStorage.getItem(CHAVE_RODAPE) ?? '' } catch { return '' } }

export default function ArteStory({ loja, produto: p, link, onFechar }) {
  const [imagem, setImagem] = useState(null) // { blob, url }
  const [rodape, setRodape] = useState(lerRodape)
  const [rodapeArte, setRodapeArte] = useState(lerRodape) // o que vai na arte (atualiza um instante depois de parar de digitar)
  useEffect(() => {
    const id = setTimeout(() => { setRodapeArte(rodape.trim()); try { localStorage.setItem(CHAVE_RODAPE, rodape) } catch { /* sem espaço */ } }, 400)
    return () => clearTimeout(id)
  }, [rodape])
  const [erro, setErro] = useState(false)
  const nomeArquivo = arquivo(p.nome)

  useEffect(() => {
    let vivo = true, url = null
    const mostra = p.preco_centavos != null && p.mostrar_preco
    const promo = mostra && p.promo_centavos != null && p.promo_centavos < p.preco_centavos
    const grupos = variacoesDe(p)
    // preço da opção mais em conta (o preço cadastrado é o do Pix) e as parcelas com a taxa da maquininha
    const base = mostra ? grupos.reduce((s, g) => s + Math.min(...g.opcoes.map((o) => extraDe(g, o))), promo ? p.promo_centavos : p.preco_centavos) : null
    const aPartir = mostra && grupos.some((g) => g.opcoes.some((o) => extraDe(g, o) > 0))
    const cond = condicoesPreco(loja), n = cond.parcelas, taxa = (k) => cond.taxas_cartao[k - 1] || 0
    const semCentavos = (c) => moeda(c, idioma()).replace(/[,.]00$/, '')
    // o preço cadastrado é o do Pix: aparece sempre "no Pix"
    const pix = base != null
    const parcelas = base == null ? '' : n > 1 ? t('ou {n}x de {valor} no cartão', { n, valor: moeda(valorDaParcela(base, n, taxa(n)), idioma()) })
      : totalNoCartao(base, taxa(1)) > base ? t('ou {valor} no cartão', { valor: moeda(totalNoCartao(base, taxa(1)), idioma()) }) : ''
    // condição (só quando é uma só) e os detalhes: as opções únicas e o armazenamento mais em conta
    const condicoes = condicoesDoProduto(p)
    const detalhes = grupos.filter((g) => !ehGrupoDeCondicao(g))
      .map((g) => (g.opcoes.length === 1 ? g.opcoes[0] : ehGrupoDeArmazenamento(g) ? opcaoMaisBarata(g) : '')).filter(Boolean).join(' · ')
    desenharStory({
      loja: loja.nome, logo: loja.logo ? urlArquivo(loja.logo) : null,
      foto: p.fotos[0] ? urlArquivo(p.fotos[0]) : null, nome: p.nome,
      rotulo: condicoes.length === 1 ? t(condicoes[0]) : '', detalhes,
      preco: base != null ? semCentavos(base) : null, aPartir, noPix: pix, parcelas, consulte: t('Consulte'),
      chamada: t('Toque no link para comprar'), rodape: rodapeArte,
    })
      .then((blob) => { if (!vivo) return; url = URL.createObjectURL(blob); setImagem({ blob, url }) })
      .catch(() => { if (vivo) setErro(true) })
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [loja, p, link, rodapeArte])

  const arquivoPronto = imagem && new File([imagem.blob], nomeArquivo, { type: 'image/png' })
  const podeMandar = !!(arquivoPronto && navigator.canShare?.({ files: [arquivoPronto] }))

  function baixar() {
    const a = document.createElement('a')
    a.href = imagem.url; a.download = nomeArquivo; a.click()
    aviso.ok(t('Imagem salva!'))
  }
  async function mandar() {
    try { await navigator.share({ files: [arquivoPronto] }) } catch { /* cancelou */ }
  }
  async function copiarLink() {
    try { await navigator.clipboard.writeText(link); aviso.ok(t('Link copiado!')) } catch { aviso.info(link) }
  }

  return (
    <FolhaBase classeFolha="dv-folha dg-story-folha" rotulo={t('Arte para Story')} onFechar={onFechar}>{(fechar) => (
      <div className="dg-story">
        <div className="notif-topo"><button type="button" className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
        <h2 className="notif-titulo">{t('Arte para Story')}</h2>
        <p className="notif-sub">{t('Pronta para os Stories do Instagram e o status do WhatsApp.')}</p>

        <div className="dg-story-previa">
          {erro ? <p className="vazio">{t('Não foi possível montar a imagem. Tente de novo.')}</p>
            : imagem ? <img src={imagem.url} alt={t('Arte para Story de {nome}', { nome: p.nome })} />
              : <span className="dg-story-carregando" aria-label={t('Carregando...')} />}
        </div>

        <label className="dg-story-rodape">{t('Texto embaixo (opcional)')}
          <input value={rodape} maxLength={60} placeholder={t('Ex.: Garantia de 90 dias · Testado · Nota fiscal')} onChange={(e) => setRodape(e.target.value)} />
          <small>{t('Fica guardado para as próximas artes.')}</small>
        </label>

        <div className="dg-botoes dg-story-botoes">
          {podeMandar && <button type="button" onClick={mandar}><IconeCompartilhar /> {t('Mandar')}</button>}
          <button type="button" className={podeMandar ? 'sec' : ''} onClick={baixar} disabled={!imagem}><IconeBaixar /> {t('Baixar imagem')}</button>
        </div>

        <div className="dg-story-dica">
          <p>{t('No Instagram, use a figurinha "Link" com o endereço abaixo: quem tocar já cai neste produto no catálogo.')}</p>
          <button type="button" className="sec" onClick={copiarLink}><IconeCopiar /> {t('Copiar link do produto')}</button>
        </div>
      </div>
    )}</FolhaBase>
  )
}
