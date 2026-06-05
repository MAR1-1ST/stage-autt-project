import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { logsApi } from '../api/client'

const baseInput =
  'bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

const ACTION_VALUES = ['login', 'logout', 'create', 'update', 'delete']

function ActionBadge({ action, label }) {
  const styles = {
    create: 'bg-green-100 text-green-800',
    update: 'bg-blue-100 text-blue-800',
    delete: 'bg-red-100 text-red-800',
    login:  'bg-chip text-text/70',
    logout: 'bg-chip text-text/70',
  }
  const cls = styles[action] ?? 'bg-chip text-text/70'
  return (
    <span className={`inline-block text-xs font-medium rounded-full px-2 py-0.5 ${cls}`}>
      {label}
    </span>
  )
}

function formatDateTime(value, locale) {
  if (!value) return '—'
  try {
    const d = new Date(value)
    if (isNaN(d.getTime())) return value
    return d.toLocaleString(locale === 'ar' ? 'ar' : 'fr-FR')
  } catch {
    return value
  }
}

export default function Logs() {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [entite, setEntite] = useState('')
  const [dateDebut, setDateDebut] = useState('')
  const [dateFin, setDateFin] = useState('')
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await logsApi.list({
        search: search || undefined,
        action: action || undefined,
        entite: entite || undefined,
        date_debut: dateDebut || undefined,
        date_fin: dateFin || undefined,
        page,
      })
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? null)
    } catch (e) {
      setError(e.message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [search, action, entite, dateDebut, dateFin, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [search, action, entite, dateDebut, dateFin])

  const entites = useMemo(() => {
    const set = new Set()
    items.forEach((l) => { if (l.entite) set.add(l.entite) })
    return Array.from(set).sort()
  }, [items])

  const actionLabel = (value) => t(`action_log.${value}`, { defaultValue: value })

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-poppins text-2xl text-text">{t('nav.logs')}</h1>
      </div>

      <div className="bg-surface rounded-card p-4 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.search')}
            className={`${baseInput} flex-1 min-w-[180px]`}
          />
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className={baseInput}
          >
            <option value="">{t('logs.toutes_actions')}</option>
            {ACTION_VALUES.map((a) => (
              <option key={a} value={a}>{actionLabel(a)}</option>
            ))}
          </select>
          <select
            value={entite}
            onChange={(e) => setEntite(e.target.value)}
            className={baseInput}
          >
            <option value="">{t('common.all')}</option>
            {entites.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateDebut}
            onChange={(e) => setDateDebut(e.target.value)}
            className={baseInput}
            title={t('rapports.du')}
          />
          <input
            type="date"
            value={dateFin}
            onChange={(e) => setDateFin(e.target.value)}
            className={baseInput}
            title={t('rapports.au')}
          />
        </div>

        {error && (
          <div className="bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{error}</div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-muted text-xs uppercase tracking-wide">
                <th className="py-2 pe-3 text-start">{t('logs.col_date')}</th>
                <th className="py-2 pe-3 text-start">{t('logs.col_user')}</th>
                <th className="py-2 pe-3 text-start">{t('logs.col_action')}</th>
                <th className="py-2 pe-3 text-start">{t('logs.col_entite')}</th>
                <th className="py-2 pe-3 text-start">{t('logs.col_details')}</th>
                <th className="py-2 pe-3 text-start">{t('logs.col_ip')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="py-6 text-center text-muted">{t('common.loading')}</td></tr>
              )}
              {!loading && items.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-muted">{t('common.aucun_resultat')}</td></tr>
              )}
              {!loading && items.map((l) => (
                <tr key={l.id} className="border-t border-bg">
                  <td className="py-2.5 pe-3 text-text whitespace-nowrap">{formatDateTime(l.created_at, i18n.language)}</td>
                  <td className="py-2.5 pe-3 text-text">
                    {l.user ? `${l.user.prenom} ${l.user.nom}` : '—'}
                  </td>
                  <td className="py-2.5 pe-3"><ActionBadge action={l.action} label={actionLabel(l.action)} /></td>
                  <td className="py-2.5 pe-3 text-text">{l.entite ?? '—'}</td>
                  <td className="py-2.5 pe-3 text-text">{l.details ?? '—'}</td>
                  <td className="py-2.5 pe-3 text-muted">{l.ip ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="bg-bg text-text rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
            >
              {t('common.precedent')}
            </button>
            <span className="text-muted text-sm">
              {t('common.page_sur', { x: meta.current_page, y: meta.last_page })}
            </span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="bg-bg text-text rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
            >
              {t('common.suivant')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
