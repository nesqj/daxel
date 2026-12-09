// Registros de atividade (quem fez o quê e quando), em tabela. Usada no painel da plataforma.
import { nomeAcao } from '../casos-de-uso/plataforma.js'
import { t } from '../i18n.js'
import { momento } from '../formato.js'

export function ListaAuditoria({ eventos, mostrarLoja, onAbrir }) {
  return (
    <div className="tw">
      <table>
        <thead><tr><th>{t('Quando')}</th>{mostrarLoja && <th>{t('Loja')}</th>}<th>{t('Quem')}</th><th>{t('Ação')}</th><th>{t('Detalhe')}</th></tr></thead>
        <tbody>
          {eventos.length === 0 && <tr><td colSpan={mostrarLoja ? 5 : 4} className="vazio">{t('Nenhum registro.')}</td></tr>}
          {eventos.map((e) => (
            <tr key={e.id} className={onAbrir ? 'clicavel' : ''} onClick={onAbrir ? () => onAbrir(e.id) : undefined}>
              <td>{momento(e.criado_em)}</td>
              {mostrarLoja && <td>{e.loja_nome || (e.loja_id ? '-' : t('Plataforma'))}</td>}
              <td>{e.email || t('Sistema')}</td>
              <td>{nomeAcao(e.acao)}</td>
              <td className="quebra">{e.detalhe || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
