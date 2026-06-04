import { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock, ScanLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { pointageApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'

function hasRole(user, role) {
  return user?.roles?.includes(role)
}

function formatClock(d, lang) {
  return d.toLocaleTimeString(lang === 'ar' ? 'ar' : 'fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatDate(d, lang) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(d)
}

const baseInput =
  'w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

export default function Pointage() {
  const { user } = useAuth()
  const { t, i18n } = useTranslation()
  const isRhOrAdmin = hasRole(user, 'Admin') || hasRole(user, 'RH')
  const isResponsable = hasRole(user, 'Responsable')
  const showUserCol = isRhOrAdmin || isResponsable

  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const [statut, setStatut] = useState(null)
  const [statutLoading, setStatutLoading] = useState(true)
  const [statutErr, setStatutErr] = useState(null)
  const [pointing, setPointing] = useState(false)

  const refreshStatut = useCallback(async () => {
    setStatutErr(null)
    try {
      const data = await pointageApi.monStatut()
      setStatut(data)
    } catch (e) {
      setStatutErr(e.message)
    } finally {
      setStatutLoading(false)
    }
  }, [])

  useEffect(() => { refreshStatut() }, [refreshStatut])

  const buttonState = useMemo(() => {
    if (!statut) return { label: t('pointage.pointer_entree'), disabled: false, kind: 'entree' }
    if (statut.heure_entree && !statut.heure_sortie) {
      return { label: t('pointage.pointer_sortie'), disabled: false, kind: 'sortie' }
    }
    return { label: t('pointage.journee_terminee'), disabled: true, kind: 'done' }
  }, [statut, t])

  async function handlePointer() {
    if (buttonState.disabled) return
    setPointing(true)
    setStatutErr(null)
    try {
      await pointageApi.pointer()
      await refreshStatut()
      await loadHistory()
    } catch (e) {
      setStatutErr(e.message)
    } finally {
      setPointing(false)
    }
  }

  const [matricule, setMatricule] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState(null)
  const [scanErr, setScanErr] = useState(null)

  async function handleScan(e) {
    e.preventDefault()
    if (!matricule.trim()) return
    setScanning(true)
    setScanMsg(null)
    setScanErr(null)
    try {
      const res = await pointageApi.scan(matricule.trim())
      const nom = res?.user ? `${res.user.prenom} ${res.user.nom}` : ''
      const heure = res?.sens === 'entree' ? res.heure_entree : res.heure_sortie
      const tplKey = res?.sens === 'entree' ? 'pointage.entre_a' : 'pointage.sorti_a'
      setScanMsg(`${nom} — ${t(tplKey, { time: heure })}`)
      setMatricule('')
      await loadHistory()
    } catch (e) {
      setScanErr(e.message)
    } finally {
      setScanning(false)
    }
  }

  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [histLoading, setHistLoading] = useState(false)
  const [histErr, setHistErr] = useState(null)

  const loadHistory = useCallback(async () => {
    setHistLoading(true)
    setHistErr(null)
    try {
      const res = await pointageApi.list({
        date: date || undefined,
        search: search || undefined,
        page,
      })
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? null)
    } catch (e) {
      setHistErr(e.message)
      setItems([])
    } finally {
      setHistLoading(false)
    }
  }, [date, search, page])

  useEffect(() => { loadHistory() }, [loadHistory])
  useEffect(() => { setPage(1) }, [date, search])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">{t('nav.pointage')}</h1>
      </div>

      <div className="bg-surface rounded-card p-8 flex flex-col items-center gap-4">
        <div className="text-muted text-sm capitalize">{formatDate(now, i18n.language)}</div>
        <div className="font-poppins text-5xl text-text flex items-center gap-3">
          <Clock size={36} className="text-primary" />
          {formatClock(now, i18n.language)}
        </div>

        <div className="flex items-center gap-6 mt-2 text-sm">
          <div>
            <span className="text-muted">{t('fields.entree')} : </span>
            <span className="font-poppins text-text">{statut?.heure_entree ?? '—'}</span>
          </div>
          <div>
            <span className="text-muted">{t('fields.sortie')} : </span>
            <span className="font-poppins text-text">{statut?.heure_sortie ?? '—'}</span>
          </div>
        </div>

        {statutErr && (
          <div className="bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{statutErr}</div>
        )}

        <button
          type="button"
          onClick={handlePointer}
          disabled={buttonState.disabled || pointing || statutLoading}
          className="mt-2 bg-primary text-white rounded-lg px-6 py-3 text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          {pointing ? '…' : buttonState.label}
        </button>
      </div>

      {isRhOrAdmin && (
        <div className="bg-surface rounded-card p-6">
          <h2 className="font-poppins text-lg text-text mb-3 flex items-center gap-2">
            <ScanLine size={18} className="text-primary" />
            {t('pointage.simuler_badge')}
          </h2>
          <form onSubmit={handleScan} className="flex items-end gap-3 flex-wrap">
            <label className="flex-1 min-w-[200px]">
              <span className="text-text text-sm font-medium block mb-1">{t('fields.matricule')}</span>
              <input
                type="text"
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                placeholder="EMP001"
                className={baseInput}
              />
            </label>
            <button
              type="submit"
              disabled={scanning || !matricule.trim()}
              className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {scanning ? '…' : t('pointage.simuler_badge')}
            </button>
          </form>
          {scanMsg && (
            <div className="mt-3 bg-green-100 text-green-800 rounded-lg px-4 py-2 text-sm">{scanMsg}</div>
          )}
          {scanErr && (
            <div className="mt-3 bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{scanErr}</div>
          )}
        </div>
      )}

      <div className="bg-surface rounded-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-poppins text-lg text-text">{t('pointage.historique')}</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
            />
            {showUserCol && (
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search')}
                className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
              />
            )}
          </div>
        </div>

        {histErr && (
          <div className="bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{histErr}</div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-muted text-xs uppercase tracking-wide">
                <th className="py-2 pe-3 text-start">{t('fields.date')}</th>
                {showUserCol && <th className="py-2 pe-3 text-start">{t('fields.prenom')}</th>}
                <th className="py-2 pe-3 text-start">{t('fields.entree')}</th>
                <th className="py-2 pe-3 text-start">{t('fields.sortie')}</th>
              </tr>
            </thead>
            <tbody>
              {histLoading && (
                <tr><td colSpan={showUserCol ? 4 : 3} className="py-6 text-center text-muted">{t('common.loading')}</td></tr>
              )}
              {!histLoading && items.length === 0 && (
                <tr><td colSpan={showUserCol ? 4 : 3} className="py-6 text-center text-muted">{t('common.aucun_resultat')}</td></tr>
              )}
              {!histLoading && items.map((p) => (
                <tr key={p.id} className="border-t border-bg">
                  <td className="py-2.5 pe-3 text-text">{p.date}</td>
                  {showUserCol && (
                    <td className="py-2.5 pe-3 text-text">
                      {p.user ? `${p.user.prenom} ${p.user.nom}` : '—'}
                    </td>
                  )}
                  <td className="py-2.5 pe-3 font-poppins text-text">{p.heure_entree ?? '—'}</td>
                  <td className="py-2.5 pe-3 font-poppins text-text">{p.heure_sortie ?? '—'}</td>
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
            <span className="text-muted text-sm">Page {meta.current_page} / {meta.last_page}</span>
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
