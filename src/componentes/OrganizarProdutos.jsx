// "Organizar": a ordem dos produtos no catálogo, categoria por categoria (é assim que o cliente vê).
// Setas para subir e descer; cada toque já grava. Destaques aparecem marcados com a estrela.
import { useState } from 'react'
import { t } from '../i18n.js'
import { fotoPequena, porOrdem } from '../dominio/catalogo.js'
import { moverProduto } from '../casos-de-uso/catalogo.js'
import { urlArquivo } from '../casos-de-uso/fotos.js'
import FolhaBase from './FolhaBase.jsx'
import { IconeDescer, IconeFechar, IconeFoto, IconeSubir } from './icones.jsx'

export default function OrganizarProdutos({ dados, executar, onFechar }) {
  const [ocupado, setOcupado] = useState(false)
  const grupos = [
    ...dados.categorias.map((c) => ({ id: c.id, nome: c.nome })),
    { id: null, nome: t('Sem categoria') },
  ]
    .map((g) => ({ ...g, lista: dados.produtos.filter((p) => (p.categoria_id || null) === g.id).sort(porOrdem) }))
    .filter((g) => g.lista.length > 0)

  async function mover(p, direcao) {
    setOcupado(true)
    await executar(moverProduto(dados, p, direcao))
    setOcupado(false)
  }

  return (
    <FolhaBase classeFolha="dv-folha" rotulo={t('Organizar produtos')} onFechar={onFechar}>{(fechar) => (
      <div className="dx-org">
        <div className="notif-topo"><button type="button" className="in-icone" onClick={() => fechar()} aria-label={t('Fechar')}><IconeFechar /></button></div>
        <h2 className="notif-titulo">{t('Organizar produtos')}</h2>
        <p className="notif-sub">{t('Escolha a ordem em que os produtos aparecem no catálogo, dentro de cada categoria. O primeiro aparece antes.')}</p>

        {grupos.map((g) => (
          <section key={g.id || 'sem'}>
            <h3 className="dv-secao">{g.nome}</h3>
            <div className="dx-org-lista">
              {g.lista.map((p, i) => (
                <div key={p.id} className="dx-org-linha">
                  <span className="dx-org-pos">{i + 1}</span>
                  <span className="dx-org-foto">{p.fotos[0] ? <img src={urlArquivo(fotoPequena(p.fotos[0]))} alt="" loading="lazy" /> : <IconeFoto />}</span>
                  <span className="dx-org-nome">
                    <b>{p.nome}</b>
                    {(p.destaque || p.promo_centavos != null) && (
                      <small>{[p.destaque && '★ ' + t('Destaque'), p.promo_centavos != null && t('Em promoção')].filter(Boolean).join(' · ')}</small>
                    )}
                  </span>
                  <span className="dx-org-setas">
                    <button type="button" className="icone-btn" disabled={ocupado || i === 0} onClick={() => mover(p, -1)} aria-label={t('Subir {nome}', { nome: p.nome })} title={t('Subir')}><IconeSubir /></button>
                    <button type="button" className="icone-btn" disabled={ocupado || i === g.lista.length - 1} onClick={() => mover(p, 1)} aria-label={t('Descer {nome}', { nome: p.nome })} title={t('Descer')}><IconeDescer /></button>
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
        {grupos.length === 0 && <p className="vazio">{t('Nenhum produto ainda.')}</p>}
        <button type="button" className="dx-salvar" onClick={() => fechar()}>{t('Pronto')}</button>
      </div>
    )}</FolhaBase>
  )
}
