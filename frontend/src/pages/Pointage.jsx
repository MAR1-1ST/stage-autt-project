import { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock, ScanLine } from 'lucide-react'
import { pointageApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'

function hasRole(user, role) {
  return user?.roles?.includes(role)
}

function formatClock(d) {
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatDate(d) {
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

const baseInput =
  'w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

export default function Pointage() {
  const { user } = useAuth()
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
    if (!statut) return { label: "Pointer l'entrée", disabled: false, kind: 'entree' }
    if (statut.heure_entree && !statut.heure_sortie) {
      return { label: 'Pointer la sortie', disabled: false, kind: 'sortie' }
    }
    return { label: 'Journée terminée', disabled: true, kind: 'done' }
  }, [statut])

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

  // Scan (RH/Admin)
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
      const sens = res?.sens === 'sortie' ? 'sortie' : 'entrée'
      const nom = res?.user ? `${res.user.prenom} ${res.user.nom}` : 'employé'
      setScanMsg(`${nom} — ${sens} enregistrée à ${res.heure_entree && res.sens === 'entree' ? res.heure_entree : res.heure_sortie}`)
      setMatricule('')
      await loadHistory()
    } catch (e) {
      setScanErr(e.message)
    } finally {
      setScanning(false)
    }
  }

  // History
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
        <h1 className="font-poppins text-2xl text-text">Pointage</h1>
        <p className="text-muted text-sm">Entrée / sortie quotidienne.</p>
      </div>

      <div className="bg-surface rounded-card p-8 flex flex-col items-center gap-4">
        <div className="text-muted text-sm capitalize">{formatDate(now)}</div>
        <div className="font-poppins text-5xl text-text flex items-center gap-3">
          <Clock size={36} className="text-primary" />
          {formatClock(now)}
        </div>

        <div className="flex items-center gap-6 mt-2 text-sm">
          <div>
            <span className="text-muted">Entrée : </span>
            <span className="font-poppins text-text">{statut?.heure_entree ?? '—'}</span>
          </div>
          <div>
            <span className="text-muted">Sortie : </span>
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
            Simuler un badge
          </h2>
          <form onSubmit={handleScan} className="flex items-end gap-3 flex-wrap">
            <label className="flex-1 min-w-[200px]">
              <span className="text-text text-sm font-medium block mb-1">Matricule</span>
              <input
                type="text"
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                placeholder="Ex: EMP001"
                className={baseInput}
              />
            </label>
            <button
              type="submit"
              disabled={scanning || !matricule.trim()}
              className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {scanning ? '…' : 'Scanner'}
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
          <h2 className="font-poppins text-lg text-text">Historique</h2>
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
                placeholder="Rechercher employé…"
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
              <tr className="text-left text-muted text-xs uppercase tracking-wide">
                <th className="py-2 pr-3">Date</th>
                {showUserCol && <th className="py-2 pr-3">Employé</th>}
                <th className="py-2 pr-3">Entrée</th>
                <th className="py-2 pr-3">Sortie</th>
              </tr>
            </thead>
            <tbody>
              {histLoading && (
                <tr><td colSpan={showUserCol ? 4 : 3} className="py-6 text-center text-muted">Chargement…</td></tr>
              )}
              {!histLoading && items.length === 0 && (
                <tr><td colSpan={showUserCol ? 4 : 3} className="py-6 text-center text-muted">Aucun pointage.</td></tr>
              )}
              {!histLoading && items.map((p) => (
                <tr key={p.id} className="border-t border-bg">
                  <td className="py-2.5 pr-3 text-text">{p.date}</td>
                  {showUserCol && (
                    <td className="py-2.5 pr-3 text-text">
                      {p.user ? `${p.user.prenom} ${p.user.nom}` : '—'}
                    </td>
                  )}
                  <td className="py-2.5 pr-3 font-poppins text-text">{p.heure_entree ?? '—'}</td>
                  <td className="py-2.5 pr-3 font-poppins text-text">{p.heure_sortie ?? '—'}</td>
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
              Précédent
            </button>
            <span className="text-muted text-sm">Page {meta.current_page} / {meta.last_page}</span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="bg-bg text-text rounded-lg px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
