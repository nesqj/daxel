// Minha loja → Informações: os dados da loja que não são visuais (contato, atendimento, entrega, Buyback,
// idioma, link e termos), numa página simples, no mesmo jeito de Pagamentos. O visual fica em Temas → Personalizar.
import { useEffect, useState } from 'react'
import { IDIOMAS, t } from '../i18n.js'
import { LIMITES_INFO, condicoesDaLoja, enderecoValido, lerWhatsapp, limparEndereco } from '../dominio/catalogo.js'
import { salvarLoja, salvarPagamentos } from '../casos-de-uso/catalogo.js'
import { POLITICAS } from '../dominio/politicas.js'
import { linkDoCatalogo } from '../marca.js'
import { abrirCatalogo, copiarLink } from '../componentes/LinkDoCatalogo.jsx'
import { IconeAbrir, IconeCopiar, IconeDireita } from '../componentes/icones.jsx'
import EditarPoliticas from './EditarPoliticas.jsx'
import { formDaLoja } from './formLoja.js'
import { QuadroCartao, formPagamentos } from './Pagamentos.jsx'

// quadro que abre e fecha: fechado, mostra só o título e um resumo
function Quadro({ titulo, resumo, aberto, alternar, children }) {
  return (
    <div className={'pf-grupo pg-quadro' + (aberto ? ' aberto' : '')}>
      <button type="button" className="pg-quadro-topo" aria-expanded={aberto} onClick={alternar}>
        <span><b className="pg-titulo">{titulo}</b><small>{resumo}</small></span>
        <IconeDireita />
      </button>
      {aberto && <div className="pg-quadro-corpo">{children}</div>}
    </div>
  )
}

export default function Informacoes({ dados, executar, aoSalvar }) {
  const l = dados.loja
  const [form, setForm] = useState(() => formDaLoja(l))
  const [salvando, setSalvando] = useState(false)
  const [aberto, setAberto] = useState(null)
  const alternar = (q) => setAberto((a) => (a === q ? null : q))
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const [pag, setPag] = useState(() => formPagamentos(dados)) // cartão de crédito (parcelas e taxas da maquininha)
  // as parcelas e taxas são do quadro do cartão (pag): ficam fora da comparação dos dados da loja
  const semCartao = ({ parcelas, taxas_cartao, ...resto }) => resto // eslint-disable-line no-unused-vars
  const lojaMudou = JSON.stringify(semCartao(form)) !== JSON.stringify(semCartao(formDaLoja(l)))
  const pagMudou = JSON.stringify(pag) !== JSON.stringify(formPagamentos(dados))
  const mudou = lojaMudou || pagMudou
  const enderecoOk = enderecoValido(form.slug)
  const idiomaNome = IDIOMAS.find((i) => i.id === form.idioma)?.nome || ''
  const politicasProprias = POLITICAS.filter((p) => (form['pol_' + p.id] || '').trim()).length

  // fechar ou recarregar a página com alteração por salvar: o navegador pergunta antes
  useEffect(() => {
    if (!mudou) return
    const avisar = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [mudou])

  async function salvar(e) {
    e?.preventDefault()
    if (!form.nome.trim()) { setAberto('dados'); return }
    if (!enderecoOk) { setAberto('link'); return }
    setSalvando(true)
    // salva só o que mudou: os dados da loja e/ou o cartão
    const casos = [lojaMudou && salvarLoja(dados, form), pagMudou && salvarPagamentos(dados, pag)].filter(Boolean)
    const erro = casos.find((c) => c.erro)
    const ok = await executar(erro || { aplicar: async (R) => { for (const c of casos) await c.aplicar(R) } }, t('Informações salvas.'))
    setSalvando(false)
    if (ok) aoSalvar?.()
  }

  const chave = (k, titulo, dica) => (
    <label className="chave dx-ajuste">
      <input type="checkbox" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
      <span className="trilho" />
      <span className="chave-texto">{titulo}<small>{dica}</small></span>
    </label>
  )

  return (
    <section className="tela-registro dx-pagamentos dx-informacoes">
      <div className="pag-acoes">
        <button type="button" className="botao-novo" disabled={!mudou || salvando} onClick={salvar}>{salvando ? t('Salvando...') : t('Salvar')}</button>
      </div>
      <p className="texto-precos">{t('Os dados da loja que aparecem para o cliente. O visual (logo, banners, cores) fica em Temas.')}</p>

      <form className="pf" onSubmit={salvar} noValidate>
        <Quadro titulo={t('Dados da loja')} resumo={[form.nome.trim(), form.whatsapp].filter(Boolean).join(' · ') || t('Preencha os dados da loja')}
          aberto={aberto === 'dados'} alternar={() => alternar('dados')}>
          <label>{t('Nome da loja')}
            <input maxLength={60} {...campo('nome')} aria-invalid={!form.nome.trim() || undefined} />
            {!form.nome.trim()
              ? <small className="pf-dica bad">{t('Dê um nome à loja.')}</small>
              : <small className="pf-dica">{t('Sem logo, o nome aparece no cabeçalho do catálogo.')}</small>}
          </label>
          <label>{t('WhatsApp da loja')}
            <input type="tel" inputMode="tel" placeholder="(11) 98888-7777" {...campo('whatsapp')} />
            <small className="pf-dica">{t('Os pedidos dos clientes chegam neste número.')}</small>
          </label>
          <label>{t('Instagram')}
            <input placeholder="@sualoja" autoCapitalize="none" {...campo('instagram')} />
          </label>
        </Quadro>

        <Quadro titulo={t('Atendimento')} resumo={form.horario.trim() || form.endereco_loja.trim() || t('Horário e endereço')}
          aberto={aberto === 'atendimento'} alternar={() => alternar('atendimento')}>
          <small className="pf-dica">{t('Aparecem em "Informações da loja", no topo do catálogo. Respondem as perguntas que todo cliente faz.')}</small>
          <label>{t('Horário de atendimento')}
            <textarea rows={2} maxLength={LIMITES_INFO.horario} placeholder={t('Ex: Seg a Sex: 9h às 18h. Sábado: 9h às 13h')} {...campo('horario')} />
          </label>
          <label>{t('Endereço')}
            <input maxLength={LIMITES_INFO.endereco_loja} placeholder={t('Ex: Rua das Flores, 123 - Centro, Fortaleza - CE')} {...campo('endereco_loja')} />
            <small className="pf-dica">{t('Coloque a cidade e o estado para o mapa achar a loja. Se você só vende online, deixe vazio.')}</small>
          </label>
        </Quadro>

        <Quadro titulo={t('Entrega e retirada')}
          resumo={[form.entrega && t('Faço entrega'), form.retirada && t('Retirada')].filter(Boolean).join(' · ') || t('Nenhuma')}
          aberto={aberto === 'entrega'} alternar={() => alternar('entrega')}>
          {chave('entrega', t('Faço entrega'), t('O cliente pode pedir para receber em casa.'))}
          {form.entrega && (
            <label>{t('Sobre a entrega')}
              <input maxLength={LIMITES_INFO.entrega_info} placeholder={t('Ex: Grátis no centro. Outros bairros: R$ 10,00')} {...campo('entrega_info')} />
            </label>
          )}
          {chave('retirada', t('O cliente pode retirar'), t('Na sacolinha, o cliente escolhe entre entrega e retirada.'))}
        </Quadro>

        <QuadroCartao Quadro={Quadro} form={pag} setForm={setPag} aberto={aberto === 'cartao'} alternar={() => alternar('cartao')} />

        <Quadro titulo={t('Buyback')} resumo={form.aceita_troca ? t('Ligado') : t('Desligado')} aberto={aberto === 'buyback'} alternar={() => alternar('buyback')}>
          {chave('aceita_troca', t('Aceito Buyback (aparelho na troca)'), t('Nos aparelhos (iPhone, iPad, Mac, relógio, celular), o cliente escolhe "Com Buyback" e diz qual aparelho tem. Isso vai junto no pedido do WhatsApp.'))}
        </Quadro>

        <Quadro titulo={t('Idioma do catálogo')} resumo={idiomaNome} aberto={aberto === 'idioma'} alternar={() => alternar('idioma')}>
          <label className="dx-sem-rotulo">
            <select aria-label={t('Idioma do catálogo')} {...campo('idioma')}>
              {IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
            </select>
            <small className="pf-dica">{t('Os textos do catálogo (botões, sacolinha, avisos) aparecem neste idioma.')}</small>
          </label>
        </Quadro>

        <Quadro titulo={t('Link do catálogo')} resumo={linkDoCatalogo(form.slug).replace(/^https?:\/\//, '')} aberto={aberto === 'link'} alternar={() => alternar('link')}>
          <label>{t('Endereço do catálogo')}
            <span className="dx-endereco">
              <span>{linkDoCatalogo('').replace(/^https?:\/\//, '')}</span>
              <input maxLength={40} value={form.slug} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={!enderecoOk || undefined}
                onChange={(e) => setForm({ ...form, slug: limparEndereco(e.target.value) })} />
            </span>
            {!enderecoOk
              ? <small className="pf-dica bad">{t('Use de 3 a 40 letras minúsculas, números e hífen (sem hífen no começo ou no fim).')}</small>
              : form.slug !== l.slug
                ? <small className="pf-dica warn">{t('Atenção: o link antigo para de funcionar. Mande o novo para seus clientes.')}</small>
                : <small className="pf-dica">{t('É o link que você manda para os clientes.')}</small>}
          </label>
          <div className="dx-pf-botoes">
            <button type="button" className="sec" onClick={() => copiarLink(l.slug)}><IconeCopiar /> {t('Copiar link')}</button>
            <button type="button" className="sec" onClick={() => abrirCatalogo(l.slug)}><IconeAbrir /> {t('Abrir catálogo')}</button>
          </div>
        </Quadro>

        <Quadro titulo={t('Termos e políticas')} resumo={politicasProprias ? t('{n} com texto seu', { n: politicasProprias }) : t('Textos prontos')}
          aberto={aberto === 'politicas'} alternar={() => alternar('politicas')}>
          <small className="pf-dica">{t('Aparecem no rodapé do catálogo. Os textos prontos já usam o nome, o WhatsApp, o endereço e o jeito de vender da sua loja. Leia e ajuste ao seu jeito; em caso de dúvida, peça ajuda a um contador ou advogado.')}</small>
          <EditarPoliticas form={form} setForm={setForm} loja={{ ...l, ...form, whatsapp: lerWhatsapp(form.whatsapp) }}
            seminovos={condicoesDaLoja(dados.produtos).some((c) => !/^novo$/i.test(c))} />
        </Quadro>

        <button type="submit" className="pf-salvar so-celular" disabled={!mudou || salvando}>{salvando ? t('Salvando...') : t('Salvar')}</button>
      </form>
    </section>
  )
}
