import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Check, X, Ban } from 'lucide-react'
import { congesApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Modal from '../components/Modal'
import DemandeDetail, { StatutBadge } from '../components/DemandeDetail'

const TYPES = [
  { value: 'annuel',      label: 'Annuel' },
  { value: 'maladie',     label: 'Maladie' },
  { value: 'exceptionnel',label: 'Exceptionnel' },
  { value: 'maternite',   label: 'Maternité' },
  { value: 'sans_solde',  label: 'Sans solde' },
]

const STATUTS = [
  { value: '',           label: 'Tous statuts' },
  { value: 'en_attente', label: 'En attente' },
  { value: 'approuvee',  label: 'Approuvée' },
  { value: 'refusee',    label: 'Refusée' },
  { value: 'annulee',    label: 'Annulée' },
]

function hasPerm(user, perm) {
  return user?.permissions?.includes(perm)
}

function diffDaysInclusive(start, end) {
  if (!start || !end) return 0
  const a = new Date(start)
  const b = new Date(end)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  if (b < a) return 0
  return Math.floor((b - a) / 86_400_000) + 1
}

function formatRange(d1, d2) {
  return `${d1} → ${d2}`
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-text text-sm font-medium block mb-1">{label}</span>
      {children}
      {error && <span className="text-primary text-xs mt-1 block">{error}</span>}
    </label>
  )
}

const baseInput =
  'w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

export default function Conges() {
  const { user } = useAuth()

  const tabs = useMemo(() => {
    const t = [{ key: 'mine', label: 'Mes demandes' }]
    if (hasPerm(user, 'conges.validate')) t.push({ key: 'to_validate', label: 'À valider' })
    if (hasPerm(user, 'conges.view_all')) t.push({ key: 'all', label: 'Toutes' })
    return t
  }, [user])

  const [scope, setScope] = useState(tabs[0]?.key ?? 'mine')
  const [statut, setStatut] = useState('')
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ type: 'annuel', date_debut: '', date_fin: '', motif: '' })
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const [detail, setDetail] = useState(null)
  const [actionModal, setActionModal] = useState(null) // { kind: 'valider'|'refuser', demande }
  const [actionCommentaire, setActionCommentaire] = useState('')
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    if (!tabs.find((t) => t.key === scope)) {
      setScope(tabs[0]?.key ?? 'mine')
    }
  }, [tabs, scope])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await congesApi.list({ scope, statut: statut || undefined, page })
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? null)
    } catch (e) {
      setError(e.message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [scope, statut, page])

  useEffect(() => { load() }, [load])

  useEffect(() => { setPage(1) }, [scope, statut])

  function openCreate() {
    setForm({ type: 'annuel', date_debut: '', date_fin: '', motif: '' })
    setFormErrors({})
    setCreateOpen(true)
  }

  async function submitCreate() {
    setSubmitting(true)
    setFormErrors({})
    try {
      await congesApi.create(form)
      setCreateOpen(false)
      setScope('mine')
      await load()
    } catch (e) {
      if (e.errors) setFormErrors(e.errors)
      else setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function openDetail(demande) {
    try {
      const fresh = await congesApi.get(demande.id)
      setDetail(fresh)
    } catch (e) {
      setError(e.message)
    }
  }

  function openAction(kind, demande) {
    setActionModal({ kind, demande })
    setActionCommentaire('')
    setActionError(null)
  }

  async function submitAction() {
    if (!actionModal) return
    setActionError(null)
    try {
      const { kind, demande } = actionModal
      const payload = { commentaire: actionCommentaire || null }
      if (kind === 'valider') await congesApi.valider(demande.id, payload)
      if (kind === 'refuser') await congesApi.refuser(demande.id, payload)
      setActionModal(null)
      setDetail(null)
      await load()
      window.dispatchEvent(new Event('autt:notifications:refresh'))
    } catch (e) {
      setActionError(e.message)
    }
  }

  async function annuler(demande) {
    if (!window.confirm('Annuler cette demande ?')) return
    try {
      await congesApi.annuler(demande.id)
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  const previewJours = diffDaysInclusive(form.date_debut, form.date_fin)
  const canCreate = hasPerm(user, 'conges.create')
  const showRequester = scope !== 'mine'

  const detailIsCurrentValidator = (() => {
    if (!detail) return false
    const pending = detail.validations?.find((v) => !v.decision)
    return pending && pending.validateur?.id === user?.id
  })()

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-poppins text-2xl text-text">Congés</h1>
          <p className="text-muted text-sm">Demandes de congé et validations.</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            <Plus size={16} /> Nouvelle demande
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="bg-surface rounded-full p-1 flex">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setScope(t.key)}
              className={[
                'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
                scope === t.key ? 'bg-primary text-white' : 'text-text/70 hover:text-text',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select
          value={statut}
          onChange={(e) => setStatut(e.target.value)}
          className="bg-surface rounded-full px-4 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
        >
          {STATUTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-surface rounded-card overflow-hidden">
        {loading && (
          <p className="text-muted text-sm py-8 text-center">Chargement…</p>
        )}
        {!loading && items.length === 0 && (
          <p className="text-muted text-sm py-8 text-center">Aucune demande.</p>
        )}
        {!loading && items.length > 0 && (
          <ul className="divide-y divide-bg">
            {items.map((d) => {
              const pending = d.validations?.find((v) => !v.decision)
              const iAmCurrent = pending && pending.validateur?.id === user?.id
              return (
                <li
                  key={d.id}
                  onClick={() => openDetail(d)}
                  className="px-5 py-4 cursor-pointer hover:bg-chip/40 flex items-center gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-poppins text-text capitalize">{d.type}</span>
                      <StatutBadge statut={d.statut} />
                    </div>
                    <div className="text-sm text-muted mt-1">
                      {formatRange(d.date_debut, d.date_fin)} · {d.nb_jours} jour{d.nb_jours > 1 ? 's' : ''}
                      {showRequester && d.user && (
                        <span> · {d.user.prenom} {d.user.nom}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {scope === 'to_validate' && iAmCurrent && (
                      <>
                        <button
                          type="button"
                          onClick={() => openAction('valider', d)}
                          className="inline-flex items-center gap-1 text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200 rounded-lg px-3 py-1.5"
                        >
                          <Check size={14} /> Approuver
                        </button>
                        <button
                          type="button"
                          onClick={() => openAction('refuser', d)}
                          className="inline-flex items-center gap-1 text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200 rounded-lg px-3 py-1.5"
                        >
                          <X size={14} /> Refuser
                        </button>
                      </>
                    )}
                    {scope === 'mine' && d.statut === 'en_attente' && (
                      <button
                        type="button"
                        onClick={() => annuler(d)}
                        className="inline-flex items-center gap-1 text-xs font-medium bg-chip text-text hover:bg-bg rounded-lg px-3 py-1.5"
                      >
                        <Ban size={14} /> Annuler
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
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
            Précédent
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
            Suivant
          </button>
        </div>
      )}

      <Modal
        open={createOpen}
        title="Nouvelle demande"
        onClose={() => setCreateOpen(false)}
        onSubmit={submitCreate}
        submitting={submitting}
      >
        <Field label="Type" error={formErrors.type?.[0]}>
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            className={baseInput}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Du" error={formErrors.date_debut?.[0]}>
            <input
              type="date"
              value={form.date_debut}
              onChange={(e) => setForm((f) => ({ ...f, date_debut: e.target.value }))}
              className={baseInput}
            />
          </Field>
          <Field label="Au" error={formErrors.date_fin?.[0]}>
            <input
              type="date"
              value={form.date_fin}
              onChange={(e) => setForm((f) => ({ ...f, date_fin: e.target.value }))}
              className={baseInput}
            />
          </Field>
        </div>
        <div className="text-muted text-sm">
          Durée :{' '}
          <span className="text-text font-medium">
            {previewJours} jour{previewJours > 1 ? 's' : ''}
          </span>
        </div>
        <Field label="Motif (optionnel)" error={formErrors.motif?.[0]}>
          <textarea
            value={form.motif}
            onChange={(e) => setForm((f) => ({ ...f, motif: e.target.value }))}
            rows={3}
            className={baseInput}
          />
        </Field>
      </Modal>

      <DemandeDetail open={!!detail} demande={detail} onClose={() => setDetail(null)}>
        {detail && scope === 'to_validate' && detailIsCurrentValidator && (
          <div className="flex justify-end gap-2 border-t border-bg pt-4">
            <button
              type="button"
              onClick={() => openAction('refuser', detail)}
              className="inline-flex items-center gap-1 text-sm font-medium bg-red-100 text-red-800 hover:bg-red-200 rounded-lg px-3 py-2"
            >
              <X size={14} /> Refuser
            </button>
            <button
              type="button"
              onClick={() => openAction('valider', detail)}
              className="inline-flex items-center gap-1 text-sm font-medium bg-green-100 text-green-800 hover:bg-green-200 rounded-lg px-3 py-2"
            >
              <Check size={14} /> Approuver
            </button>
          </div>
        )}
      </DemandeDetail>

      <Modal
        open={!!actionModal}
        title={actionModal?.kind === 'valider' ? 'Approuver la demande' : 'Refuser la demande'}
        onClose={() => setActionModal(null)}
        onSubmit={submitAction}
        submitLabel={actionModal?.kind === 'valider' ? 'Approuver' : 'Refuser'}
      >
        {actionError && (
          <div className="bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">
            {actionError}
          </div>
        )}
        <Field label="Commentaire (optionnel)">
          <textarea
            value={actionCommentaire}
            onChange={(e) => setActionCommentaire(e.target.value)}
            rows={3}
            className={baseInput}
            autoFocus
          />
        </Field>
      </Modal>
    </div>
  )
}
