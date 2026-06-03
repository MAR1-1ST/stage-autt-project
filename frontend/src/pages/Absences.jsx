import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Check } from 'lucide-react'
import { absencesApi, retardsApi, usersApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Modal from '../components/Modal'

function hasRole(user, role) {
  return user?.roles?.includes(role)
}

const baseInput =
  'w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-text text-sm font-medium block mb-1">{label}</span>
      {children}
      {error && <span className="text-primary text-xs mt-1 block">{error}</span>}
    </label>
  )
}

function YesNoBadge({ value }) {
  return (
    <span
      className={[
        'inline-block text-xs font-medium rounded-full px-2 py-0.5',
        value ? 'bg-green-100 text-green-800' : 'bg-chip text-text/70',
      ].join(' ')}
    >
      {value ? 'Justifié' : 'Non justifié'}
    </span>
  )
}

function TypeBadge({ type }) {
  const justified = type === 'justifiee'
  return (
    <span
      className={[
        'inline-block text-xs font-medium rounded-full px-2 py-0.5',
        justified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800',
      ].join(' ')}
    >
      {justified ? 'Justifiée' : 'Non justifiée'}
    </span>
  )
}

function RetardsTab({ canManage, showUserCol }) {
  const [date, setDate] = useState('')
  const [justifie, setJustifie] = useState('')
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await retardsApi.list({
        date: date || undefined,
        justifie: justifie === '' ? undefined : justifie,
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
  }, [date, justifie, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [date, justifie])

  async function justifier(r) {
    if (!window.confirm('Marquer ce retard comme justifié ?')) return
    try {
      await retardsApi.justifier(r.id)
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="bg-surface rounded-card p-4 space-y-4">
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
        />
        <select
          value={justifie}
          onChange={(e) => setJustifie(e.target.value)}
          className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="">Tous</option>
          <option value="true">Justifiés</option>
          <option value="false">Non justifiés</option>
        </select>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{error}</div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted text-xs uppercase tracking-wide">
              <th className="py-2 pr-3">Date</th>
              {showUserCol && <th className="py-2 pr-3">Employé</th>}
              <th className="py-2 pr-3">Durée</th>
              <th className="py-2 pr-3">Statut</th>
              {canManage && <th className="py-2 pr-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="py-6 text-center text-muted">Chargement…</td></tr>
            )}
            {!loading && items.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-muted">Aucun retard.</td></tr>
            )}
            {!loading && items.map((r) => (
              <tr key={r.id} className="border-t border-bg">
                <td className="py-2.5 pr-3 text-text">{r.date}</td>
                {showUserCol && (
                  <td className="py-2.5 pr-3 text-text">
                    {r.user ? `${r.user.prenom} ${r.user.nom}` : '—'}
                  </td>
                )}
                <td className="py-2.5 pr-3 font-poppins text-text">{r.duree_min} min</td>
                <td className="py-2.5 pr-3"><YesNoBadge value={r.justifie} /></td>
                {canManage && (
                  <td className="py-2.5 pr-3 text-right">
                    {!r.justifie && (
                      <button
                        type="button"
                        onClick={() => justifier(r)}
                        className="inline-flex items-center gap-1 text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200 rounded-lg px-3 py-1.5"
                      >
                        <Check size={14} /> Justifier
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <Pagination page={page} meta={meta} setPage={setPage} />
      )}
    </div>
  )
}

function AbsencesTab({ canManage, showUserCol }) {
  const [date, setDate] = useState('')
  const [type, setType] = useState('')
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [users, setUsers] = useState([])

  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ user_id: '', date: '', type: 'non_justifiee', motif: '' })
  const [addErrors, setAddErrors] = useState({})
  const [addSubmitting, setAddSubmitting] = useState(false)

  const [justifyTarget, setJustifyTarget] = useState(null)
  const [justifyMotif, setJustifyMotif] = useState('')
  const [justifyErr, setJustifyErr] = useState(null)
  const [justifySubmitting, setJustifySubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await absencesApi.list({
        date: date || undefined,
        type: type || undefined,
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
  }, [date, type, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [date, type])

  useEffect(() => {
    if (!canManage) return
    let cancelled = false
    usersApi.list()
      .then((data) => { if (!cancelled) setUsers(data ?? []) })
      .catch(() => { /* silent */ })
    return () => { cancelled = true }
  }, [canManage])

  function openAdd() {
    setAddForm({ user_id: '', date: '', type: 'non_justifiee', motif: '' })
    setAddErrors({})
    setAddOpen(true)
  }

  async function submitAdd() {
    setAddSubmitting(true)
    setAddErrors({})
    try {
      await absencesApi.create(addForm)
      setAddOpen(false)
      await load()
    } catch (e) {
      if (e.errors) setAddErrors(e.errors)
      else setError(e.message)
    } finally {
      setAddSubmitting(false)
    }
  }

  function openJustify(a) {
    setJustifyTarget(a)
    setJustifyMotif(a.motif ?? '')
    setJustifyErr(null)
  }

  async function submitJustify() {
    if (!justifyTarget) return
    setJustifySubmitting(true)
    setJustifyErr(null)
    try {
      await absencesApi.justifier(justifyTarget.id, justifyMotif)
      setJustifyTarget(null)
      await load()
    } catch (e) {
      setJustifyErr(e.message)
    } finally {
      setJustifySubmitting(false)
    }
  }

  return (
    <div className="bg-surface rounded-card p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="bg-bg rounded-lg px-3 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">Tous types</option>
            <option value="justifiee">Justifiée</option>
            <option value="non_justifiee">Non justifiée</option>
          </select>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            <Plus size={16} /> Ajouter
          </button>
        )}
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{error}</div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted text-xs uppercase tracking-wide">
              <th className="py-2 pr-3">Date</th>
              {showUserCol && <th className="py-2 pr-3">Employé</th>}
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Motif</th>
              {canManage && <th className="py-2 pr-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="py-6 text-center text-muted">Chargement…</td></tr>
            )}
            {!loading && items.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-muted">Aucune absence.</td></tr>
            )}
            {!loading && items.map((a) => (
              <tr key={a.id} className="border-t border-bg">
                <td className="py-2.5 pr-3 text-text">{a.date}</td>
                {showUserCol && (
                  <td className="py-2.5 pr-3 text-text">
                    {a.user ? `${a.user.prenom} ${a.user.nom}` : '—'}
                  </td>
                )}
                <td className="py-2.5 pr-3"><TypeBadge type={a.type} /></td>
                <td className="py-2.5 pr-3 text-text">{a.motif ?? '—'}</td>
                {canManage && (
                  <td className="py-2.5 pr-3 text-right">
                    {a.type !== 'justifiee' && (
                      <button
                        type="button"
                        onClick={() => openJustify(a)}
                        className="inline-flex items-center gap-1 text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200 rounded-lg px-3 py-1.5"
                      >
                        <Check size={14} /> Justifier
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <Pagination page={page} meta={meta} setPage={setPage} />
      )}

      <Modal
        open={addOpen}
        title="Ajouter une absence"
        onClose={() => setAddOpen(false)}
        onSubmit={submitAdd}
        submitting={addSubmitting}
      >
        <Field label="Employé" error={addErrors.user_id?.[0]}>
          <select
            value={addForm.user_id}
            onChange={(e) => setAddForm((f) => ({ ...f, user_id: e.target.value }))}
            className={baseInput}
          >
            <option value="">— choisir —</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.prenom} {u.nom} ({u.matricule})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date" error={addErrors.date?.[0]}>
          <input
            type="date"
            value={addForm.date}
            onChange={(e) => setAddForm((f) => ({ ...f, date: e.target.value }))}
            className={baseInput}
          />
        </Field>
        <Field label="Type" error={addErrors.type?.[0]}>
          <select
            value={addForm.type}
            onChange={(e) => setAddForm((f) => ({ ...f, type: e.target.value }))}
            className={baseInput}
          >
            <option value="non_justifiee">Non justifiée</option>
            <option value="justifiee">Justifiée</option>
          </select>
        </Field>
        <Field label="Motif (optionnel)" error={addErrors.motif?.[0]}>
          <textarea
            value={addForm.motif}
            onChange={(e) => setAddForm((f) => ({ ...f, motif: e.target.value }))}
            rows={2}
            className={baseInput}
          />
        </Field>
      </Modal>

      <Modal
        open={!!justifyTarget}
        title="Justifier l'absence"
        onClose={() => setJustifyTarget(null)}
        onSubmit={submitJustify}
        submitting={justifySubmitting}
        submitLabel="Justifier"
      >
        {justifyErr && (
          <div className="bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">{justifyErr}</div>
        )}
        <Field label="Motif">
          <textarea
            value={justifyMotif}
            onChange={(e) => setJustifyMotif(e.target.value)}
            rows={3}
            className={baseInput}
            autoFocus
          />
        </Field>
      </Modal>
    </div>
  )
}

function Pagination({ page, meta, setPage }) {
  return (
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
  )
}

export default function Absences() {
  const { user } = useAuth()
  const canManage = hasRole(user, 'Admin') || hasRole(user, 'RH')
  const showUserCol = canManage || hasRole(user, 'Responsable')

  const [tab, setTab] = useState('retards')

  const tabs = useMemo(() => ([
    { key: 'retards', label: 'Retards' },
    { key: 'absences', label: 'Absences' },
  ]), [])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-poppins text-2xl text-text">Absences & Retards</h1>
        <p className="text-muted text-sm">Suivi des retards et des absences.</p>
      </div>

      <div className="bg-surface rounded-full p-1 flex w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={[
              'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              tab === t.key ? 'bg-primary text-white' : 'text-text/70 hover:text-text',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'retards' && (
        <RetardsTab canManage={canManage} showUserCol={showUserCol} />
      )}
      {tab === 'absences' && (
        <AbsencesTab canManage={canManage} showUserCol={showUserCol} />
      )}
    </div>
  )
}
