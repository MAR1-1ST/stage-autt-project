import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Check, X, Ban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { congesApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Modal from '../components/Modal'
import DemandeDetail, { StatutBadge } from '../components/DemandeDetail'

const TYPE_VALUES = ['annuel', 'maladie', 'exceptionnel', 'maternite', 'sans_solde']
const STATUT_VALUES = ['en_attente', 'approuvee', 'refusee', 'annulee']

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
  const { t } = useTranslation()

  const tabs = useMemo(() => {
    const tabsArr = [{ key: 'mine', label: t('conges.mes_demandes') }]
    if (hasPerm(user, 'conges.validate')) tabsArr.push({ key: 'to_validate', label: t('conges.a_valider') })
    if (hasPerm(user, 'conges.view_all')) tabsArr.push({ key: 'all', label: t('conges.toutes') })
    return tabsArr
  }, [user, t])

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
  const [actionModal, setActionModal] = useState(null)
  const [actionCommentaire, setActionCommentaire] = useState('')
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    if (!tabs.find((tab) => tab.key === scope)) {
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
    if (!window.confirm(t('common.confirm') + ' ?')) return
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
          <h1 className="font-poppins text-2xl text-text">{t('nav.conges')}</h1>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            <Plus size={16} /> {t('conges.nouvelle')}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="bg-surface rounded-full p-1 flex">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setScope(tab.key)}
              className={[
                'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
                scope === tab.key ? 'bg-primary text-white' : 'text-text/70 hover:text-text',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <select
          value={statut}
          onChange={(e) => setStatut(e.target.value)}
          className="bg-surface rounded-full px-4 py-1.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="">{t('common.all')}</option>
          {STATUT_VALUES.map((s) => (
            <option key={s} value={s}>{t(`statut.${s}`)}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-surface rounded-card overflow-hidden">
        {loading && (
          <p className="text-muted text-sm py-8 text-center">{t('common.loading')}</p>
        )}
        {!loading && items.length === 0 && (
          <p className="text-muted text-sm py-8 text-center">{t('conges.aucune_demande')}</p>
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
                      <span className="font-poppins text-text">{t(`type_conge.${d.type}`, d.type)}</span>
                      <StatutBadge statut={d.statut} />
                    </div>
                    <div className="text-sm text-muted mt-1">
                      {formatRange(d.date_debut, d.date_fin)} · {t('conges.jours', { count: d.nb_jours })}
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
                          <Check size={14} /> {t('conges.approuver')}
                        </button>
                        <button
                          type="button"
                          onClick={() => openAction('refuser', d)}
                          className="inline-flex items-center gap-1 text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200 rounded-lg px-3 py-1.5"
                        >
                          <X size={14} /> {t('conges.refuser')}
                        </button>
                      </>
                    )}
                    {scope === 'mine' && d.statut === 'en_attente' && (
                      <button
                        type="button"
                        onClick={() => annuler(d)}
                        className="inline-flex items-center gap-1 text-xs font-medium bg-chip text-text hover:bg-bg rounded-lg px-3 py-1.5"
                      >
                        <Ban size={14} /> {t('common.cancel')}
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

      <Modal
        open={createOpen}
        title={t('conges.nouvelle')}
        onClose={() => setCreateOpen(false)}
        onSubmit={submitCreate}
        submitting={submitting}
      >
        <Field label={t('fields.type')} error={formErrors.type?.[0]}>
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            className={baseInput}
          >
            {TYPE_VALUES.map((tv) => (
              <option key={tv} value={tv}>{t(`type_conge.${tv}`)}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('fields.date_debut')} error={formErrors.date_debut?.[0]}>
            <input
              type="date"
              value={form.date_debut}
              onChange={(e) => setForm((f) => ({ ...f, date_debut: e.target.value }))}
              className={baseInput}
            />
          </Field>
          <Field label={t('fields.date_fin')} error={formErrors.date_fin?.[0]}>
            <input
              type="date"
              value={form.date_fin}
              onChange={(e) => setForm((f) => ({ ...f, date_fin: e.target.value }))}
              className={baseInput}
            />
          </Field>
        </div>
        <div className="text-muted text-sm">
          <span className="text-text font-medium">
            {t('conges.jours', { count: previewJours })}
          </span>
        </div>
        <Field label={t('fields.motif')} error={formErrors.motif?.[0]}>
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
              <X size={14} /> {t('conges.refuser')}
            </button>
            <button
              type="button"
              onClick={() => openAction('valider', detail)}
              className="inline-flex items-center gap-1 text-sm font-medium bg-green-100 text-green-800 hover:bg-green-200 rounded-lg px-3 py-2"
            >
              <Check size={14} /> {t('conges.approuver')}
            </button>
          </div>
        )}
      </DemandeDetail>

      <Modal
        open={!!actionModal}
        title={actionModal?.kind === 'valider' ? t('conges.approuver') : t('conges.refuser')}
        onClose={() => setActionModal(null)}
        onSubmit={submitAction}
        submitLabel={actionModal?.kind === 'valider' ? t('conges.approuver') : t('conges.refuser')}
      >
        {actionError && (
          <div className="bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">
            {actionError}
          </div>
        )}
        <Field label={t('common.comment')}>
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
