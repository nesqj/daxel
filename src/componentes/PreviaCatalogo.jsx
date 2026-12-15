// Prévia pequena do catálogo (num celular desenhado), com a cor, o tema, o formato das fotos e a vitrine
// que a loja está escolhendo em Minha loja. Muda na hora, antes de salvar.
import { useEffect, useState } from 'react'
import { t } from '../i18n.js'
import { corAutomatica, fotoPequena, moeda, textoSobre } from '../dominio/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'

// segue o modo claro/escuro do aparelho (para mostrar o tema "Automático" como o cliente veria aqui)
function useModoClaro() {
  const [claro, setClaro] = useState(() => window.matchMedia('(prefers-color-scheme: light)').matches)
  useEffect(() => {
    const m = window.matchMedia('(prefers-color-scheme: light)')
    const mudar = () => setClaro(m.matches)
    m.addEventListener('change', mudar)
    return () => m.removeEventListener('change', mudar)
  }, [])
  return claro
}

// fatos: o que a loja informa (entrega, retirada, pagamento, horário), como na faixa de informações do catálogo
export default function PreviaCatalogo({ nome, cor: corEscolhida, logo, tema, formato, vitrine, produtos, categorias, idioma, aviso, fatos = [], banner = '', totalBanners = 0, destaque = null }) {
  const claroAqui = useModoClaro()
  const claro = tema === 'claro' || (tema === 'auto' && claroAqui)
  // cor automática: branca no tema escuro, preta no claro (as mesmas do catálogo)
  const cor = corAutomatica(corEscolhida) ? (claro ? '#131313' : '#f2f2f2') : corEscolhida
  // a primeira categoria que tem produto, como no catálogo (se nenhuma tiver, mostra os primeiros produtos)
  const primeira = categorias.find((c) => produtos.some((p) => p.categoria_id === c.id))
  const lista = (primeira ? produtos.filter((p) => p.categoria_id === primeira.id) : produtos).slice(0, 4)
  const letra = textoSobre(cor)
  // preço como o cliente vê (em promoção, o da promoção)
  // destaque: a parte que o campo em uso no painel muda ganha um contorno (e aparece de exemplo, se estiver vazia)
  const brilho = (area) => (destaque === area ? ' pv-brilha' : '')
  const preco = (p) => (p.mostrar_preco && p.preco_centavos != null ? moeda(p.promo_centavos ?? p.preco_centavos, idioma) : t('Consulte'))

  return (
    <div className={'pv-celular' + (claro ? ' pv-claro' : '') + brilho('tema')} style={{ '--pv-cor': cor, '--pv-letra': letra }} aria-hidden="true">
      <div className="pv-tela">
        {aviso ? <div className={'pv-anuncio' + brilho('aviso')}>{aviso}</div>
          : destaque === 'aviso' && <div className="pv-anuncio pv-exemplo pv-brilha">{t('Seu aviso aparece aqui')}</div>}
        <div className="pv-cab">
          <span className="pv-ic menu" />
          {/* com logo, só a logo; sem logo, o nome (como no catálogo) */}
          {logo ? <img className={'pv-cab-logo' + brilho('logo')} src={logo} alt="" /> : <b className={'pv-cab-nome' + brilho('logo')}>{nome || t('Nome da loja')}</b>}
          <span className="pv-ic" /><span className="pv-ic sacola"><i /></span>
        </div>
        <div className="pv-rola">
          {banner ? <span className={'pv-banner' + brilho('banner')}><img src={banner} alt="" />{totalBanners > 1 && <span className="pv-pontos">{Array.from({ length: totalBanners }, (_, i) => <i key={i} />)}</span>}</span>
            : destaque === 'banner' && <span className="pv-banner pv-exemplo pv-brilha">{t('Seu banner aparece aqui')}</span>}
          {fatos.length > 0 ? <div className={'pv-fatos' + brilho('fatos')}>{fatos.slice(0, 4).map((f) => <span key={f}>{f}</span>)}</div>
            : destaque === 'fatos' && <div className="pv-fatos pv-exemplo pv-brilha"><span>{t('Entrega')}</span><span>{t('Pagamento')}</span></div>}
          {primeira && <b className="pv-grupo">{primeira.nome}<i className="pv-traco" /></b>}
          <div className={'pv-grade pv-' + vitrine + ' pv-' + formato + (primeira ? '' : ' pv-sem-titulo') + brilho('produtos')}>
            {lista.length === 0 && <small className="pv-vazio">{t('Seus produtos aparecem aqui.')}</small>}
            {lista.map((p) => (
              <div key={p.id} className="pv-card">
                <span className="pv-foto">{p.fotos[0] && <img src={urlArquivo(fotoPequena(p.fotos[0]))} alt="" loading="lazy" decoding="async" />}<span className="pv-mais" /></span>
                <span className="pv-txt">
                  <b>{p.nome}</b>
                  {vitrine === 'lista' && p.descricao && <small>{p.descricao}</small>}
                  <i>{preco(p)}</i>
                </span>
              </div>
            ))}
          </div>
        </div>
        {lista.length > 0 && <div className={'pv-sacola' + brilho('sacola') + brilho('cor')}><span>{t('Ver sacolinha')}</span><span>{lista[0].mostrar_preco && lista[0].preco_centavos != null ? preco(lista[0]) : '1'}</span></div>}
      </div>
    </div>
  )
}
