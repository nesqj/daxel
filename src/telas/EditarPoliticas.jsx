import { t } from '../i18n.js'
import { POLITICAS, MAX_POLITICA, textoPadraoPolitica } from '../dominio/politicas.js'

// Termos e políticas da loja (Minha loja > Vendas): cada um abre e mostra o texto que vai para o catálogo.
// Começa com o texto pronto (montado com os dados da loja); se o lojista mexer, vira o texto dele.
// No form, cada texto fica em pol_<id>: '' = usa o pronto.
export default function EditarPoliticas({ form, setForm, loja, seminovos }) {
  return (
    <div className="dx-politicas">
      {POLITICAS.map(({ id, nome }) => {
        const k = 'pol_' + id
        const pronto = textoPadraoPolitica(id, loja, { seminovos })
        const proprio = !!form[k].trim()
        const valor = proprio ? form[k] : pronto
        return (
          <details key={id} className="dx-politica">
            <summary>
              <span>{t(nome)}</span>
              <small className={proprio ? 'proprio' : ''}>{proprio ? t('Texto seu') : t('Texto pronto')}</small>
            </summary>
            <textarea rows={12} maxLength={MAX_POLITICA} value={valor} aria-label={t(nome)}
              onChange={(e) => setForm({ ...form, [k]: e.target.value.trim() === pronto.trim() ? '' : e.target.value })} />
            <div className="dx-politica-pe">
              <small className="pf-dica">{t('{n} de {max} letras. Deixe uma linha em branco entre os parágrafos; uma linha curta sozinha vira título.', { n: valor.length, max: MAX_POLITICA })}</small>
              {proprio && <button type="button" className="dx-link-pequeno" onClick={() => setForm({ ...form, [k]: '' })}>{t('Voltar ao texto pronto')}</button>}
            </div>
          </details>
        )
      })}
    </div>
  )
}
