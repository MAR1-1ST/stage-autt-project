import { useCallback, useEffect, useState } from 'react'
import { CheckCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { notificationsApi } from '../api/client'

export default function Notifications() {
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await notificationsApi.list({ page })
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  async function markRead(n) {
    if (n.lu) return
    try {
      await notificationsApi.lire(n.id)
      setItems((arr) => arr.map((x) => (x.id === n.id ? { ...x, lu: true } : x)))
      window.dispatchEvent(new Event('autt:notifications:refresh'))
    } catch (e) {
      setError(e.message)
    }
  }

  async function markAll() {
    try {
      await notificationsApi.lireTout()
      setItems((arr) => arr.map((x) => ({ ...x, lu: true })))
      window.dispatchEvent(new Event('autt:notifications:refresh'))
    } catch (e) {
      setError(e.message)
    }
  }

  const hasUnread = items.some((n) => !n.lu)

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-poppins text-2xl text-text">{t('notifications.titre')}</h1>
        </div>
        <button
          type="button"
          onClick={markAll}
          disabled={!hasUnread}
          className="inline-flex items-center gap-2 bg-chip text-text rounded-lg px-3 py-2 text-sm font-medium hover:bg-bg disabled:opacity-50"
        >
          <CheckCheck size={16} /> {t('notifications.tout_lu')}
        </button>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-surface rounded-card overflow-hidden">
        {loading && (
          <p className="text-muted text-sm py-8 text-center">{t('common.loading')}</p>
        )}
        {!loading && items.length === 0 && (
          <p className="text-muted text-sm py-8 text-center">{t('notifications.aucune')}</p>
        )}
        {!loading && items.length > 0 && (
          <ul className="divide-y divide-bg">
            {items.map((n) => (
              <li
                key={n.id}
                onClick={() => markRead(n)}
                className={[
                  'px-5 py-4 cursor-pointer transition-colors flex items-start gap-3',
                  n.lu ? 'hover:bg-chip/40' : 'bg-primary-soft hover:bg-primary-soft/80',
                ].join(' ')}
              >
                <div className={[
                  'mt-1.5 w-2 h-2 rounded-full shrink-0',
                  n.lu ? 'bg-transparent' : 'bg-primary',
                ].join(' ')} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={['text-sm', n.lu ? 'text-text/80' : 'text-text font-semibold'].join(' ')}>
                      {n.titre}
                    </span>
                    <span className="text-xs text-muted shrink-0">{n.created_at}</span>
                  </div>
                  <p className="text-sm text-muted mt-0.5">{n.message}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="bg-surface text-text rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
          >
            {t('common.precedent')}
          </button>
          <span className="text-muted text-sm">
            Page {meta.current_page} / {meta.last_page}
          </span>
          <button
            type="button"
            disabled={page >= meta.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="bg-surface text-text rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
          >
            {t('common.suivant')}
          </button>
        </div>
      )}
    </div>
  )
}
