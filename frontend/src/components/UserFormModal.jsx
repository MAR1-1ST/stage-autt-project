import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Check } from 'lucide-react'
import {
  departementsApi,
  divisionsApi,
  servicesApi,
  rolesApi,
  usersApi,
  employesApi,
} from '../api/client'
import Modal from './Modal'

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-text text-sm font-medium block mb-1">{label}</span>
      {children}
      {error && <span className="text-primary text-xs mt-1 block">{error}</span>}
    </label>
  )
}

const inputCls =
  'w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

export default function UserFormModal({ open, mode = 'create', user, onClose, onSaved }) {
  const { t } = useTranslation()
  const isEdit = mode === 'edit'

  const [form, setForm] = useState({
    matricule: '',
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    date_embauche: '',
    role: '',
    departement_id: '',
    division_id: '',
    service_id: '',
    responsable_id: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [tempPassword, setTempPassword] = useState(null)
  const [copied, setCopied] = useState(false)

  const [roles, setRoles] = useState([])
  const [departements, setDepartements] = useState([])
  const [divisions, setDivisions] = useState([])
  const [services, setServices] = useState([])
  const [responsables, setResponsables] = useState([])

  useEffect(() => {
    if (!open) return
    setErrors({})
    setTempPassword(null)
    setCopied(false)

    Promise.all([rolesApi.list(), departementsApi.list(), usersApi.list()])
      .then(([r, d, u]) => {
        setRoles(r ?? [])
        setDepartements(d ?? [])
        setResponsables(u ?? [])
      })
      .catch(() => { /* ignore */ })

    if (isEdit && user) {
      setForm({
        matricule: user.matricule ?? '',
        nom: user.nom ?? '',
        prenom: user.prenom ?? '',
        email: user.email ?? '',
        telephone: user.telephone ?? '',
        date_embauche: user.date_embauche ?? '',
        role: user.role ?? '',
        departement_id: user.departement?.id ?? '',
        division_id: user.division?.id ?? '',
        service_id: user.service?.id ?? '',
        responsable_id: user.responsable?.id ?? '',
      })
    } else {
      setForm({
        matricule: '',
        nom: '',
        prenom: '',
        email: '',
        telephone: '',
        date_embauche: '',
        role: '',
        departement_id: '',
        division_id: '',
        service_id: '',
        responsable_id: '',
      })
    }
  }, [open, isEdit, user])

  useEffect(() => {
    if (!form.departement_id) {
      setDivisions([])
      return
    }
    divisionsApi
      .list({ departement_id: form.departement_id })
      .then((d) => setDivisions(d ?? []))
      .catch(() => setDivisions([]))
  }, [form.departement_id])

  useEffect(() => {
    if (!form.division_id) {
      setServices([])
      return
    }
    servicesApi
      .list({ division_id: form.division_id })
      .then((s) => setServices(s ?? []))
      .catch(() => setServices([]))
  }, [form.division_id])

  function update(key, value) {
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'departement_id') {
        next.division_id = ''
        next.service_id = ''
      } else if (key === 'division_id') {
        next.service_id = ''
      }
      return next
    })
  }

  async function submit() {
    setSubmitting(true)
    setErrors({})
    try {
      const payload = {
        matricule: form.matricule,
        nom: form.nom,
        prenom: form.prenom,
        email: form.email,
        telephone: form.telephone || null,
        date_embauche: form.date_embauche || null,
        role: form.role,
        service_id: form.service_id || null,
        responsable_id: form.responsable_id || null,
      }
      if (isEdit) {
        const updated = await employesApi.update(user.id, payload)
        onSaved?.(updated)
        onClose?.()
      } else {
        const res = await employesApi.create(payload)
        setTempPassword(res?.temp_password ?? null)
        onSaved?.(res?.user ?? null, { skipClose: true })
      }
    } catch (e) {
      if (e.errors) setErrors(e.errors)
      else setErrors({ _: [e.message] })
    } finally {
      setSubmitting(false)
    }
  }

  function copyPwd() {
    if (!tempPassword) return
    navigator.clipboard?.writeText(tempPassword)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (tempPassword) {
    return (
      <Modal
        open={open}
        title={t('employes.ajouter_titre')}
        onClose={onClose}
        onSubmit={onClose}
        submitLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
      >
        <p className="text-sm text-text">
          {t('employes.temp_password')} :
        </p>
        <div className="flex items-center gap-2 bg-bg rounded-lg px-3 py-2">
          <code className="font-poppins text-lg text-primary flex-1 break-all">
            {tempPassword}
          </code>
          <button
            type="button"
            onClick={copyPwd}
            className="p-2 rounded-md hover:bg-chip text-muted"
            aria-label={t('common.copier')}
          >
            {copied ? <Check size={16} className="text-primary" /> : <Copy size={16} />}
          </button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      title={isEdit ? t('employes.modifier_titre') : t('employes.ajouter_titre')}
      onClose={onClose}
      onSubmit={submit}
      submitting={submitting}
      submitLabel={t('common.save')}
      cancelLabel={t('common.cancel')}
    >
      {errors._ && (
        <div className="bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">
          {errors._[0]}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={t('fields.matricule')} error={errors.matricule?.[0]}>
          <input
            type="text"
            value={form.matricule}
            onChange={(e) => update('matricule', e.target.value)}
            className={inputCls}
            autoFocus
          />
        </Field>
        <Field label={t('fields.email')} error={errors.email?.[0]}>
          <input
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={t('fields.nom')} error={errors.nom?.[0]}>
          <input
            type="text"
            value={form.nom}
            onChange={(e) => update('nom', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={t('fields.prenom')} error={errors.prenom?.[0]}>
          <input
            type="text"
            value={form.prenom}
            onChange={(e) => update('prenom', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={t('fields.telephone')} error={errors.telephone?.[0]}>
          <input
            type="text"
            value={form.telephone}
            onChange={(e) => update('telephone', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={t('fields.date_embauche')} error={errors.date_embauche?.[0]}>
          <input
            type="date"
            value={form.date_embauche}
            onChange={(e) => update('date_embauche', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={t('fields.role')} error={errors.role?.[0]}>
          <select
            value={form.role}
            onChange={(e) => update('role', e.target.value)}
            className={inputCls}
          >
            <option value="">—</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label={t('fields.responsable')} error={errors.responsable_id?.[0]}>
          <select
            value={form.responsable_id}
            onChange={(e) => update('responsable_id', e.target.value)}
            className={inputCls}
          >
            <option value="">—</option>
            {responsables
              .filter((u) => u.id !== user?.id)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.prenom} {u.nom} ({u.matricule})
                </option>
              ))}
          </select>
        </Field>
        <Field label={t('fields.departement')}>
          <select
            value={form.departement_id}
            onChange={(e) => update('departement_id', e.target.value)}
            className={inputCls}
          >
            <option value="">—</option>
            {departements.map((d) => (
              <option key={d.id} value={d.id}>{d.nom}</option>
            ))}
          </select>
        </Field>
        <Field label={t('fields.division')}>
          <select
            value={form.division_id}
            onChange={(e) => update('division_id', e.target.value)}
            className={inputCls}
            disabled={!form.departement_id}
          >
            <option value="">—</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>{d.nom}</option>
            ))}
          </select>
        </Field>
        <Field label={t('fields.service')} error={errors.service_id?.[0]}>
          <select
            value={form.service_id}
            onChange={(e) => update('service_id', e.target.value)}
            className={inputCls}
            disabled={!form.division_id}
          >
            <option value="">—</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.nom}</option>
            ))}
          </select>
        </Field>
      </div>
    </Modal>
  )
}
