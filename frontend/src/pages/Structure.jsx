import { useCallback, useEffect, useState } from 'react'
import { Pencil, Trash2, Plus } from 'lucide-react'
import {
  departementsApi,
  divisionsApi,
  servicesApi,
} from '../api/client'
import Modal from '../components/Modal'

function Column({ title, children }) {
  return (
    <div className="bg-surface rounded-card p-4 flex flex-col min-h-[70vh]">
      <h2 className="font-poppins text-lg text-text mb-4">{title}</h2>
      {children}
    </div>
  )
}

function CountChip({ count, label }) {
  return (
    <span className="text-muted text-xs">
      {count} {label}
    </span>
  )
}

function Row({ active, onClick, primary, secondary, onEdit, onDelete }) {
  return (
    <div
      onClick={onClick}
      className={[
        'flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors',
        active ? 'bg-primary-soft' : 'hover:bg-chip',
      ].join(' ')}
    >
      <div className="flex-1 min-w-0">
        <div className={['text-sm font-medium truncate', active ? 'text-primary' : 'text-text'].join(' ')}>
          {primary}
        </div>
        {secondary}
      </div>
      <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onEdit?.()
          }}
          className="p-1.5 rounded-md hover:bg-surface text-muted hover:text-text"
          aria-label="Modifier"
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete?.()
          }}
          className="p-1.5 rounded-md hover:bg-surface text-muted hover:text-primary"
          aria-label="Supprimer"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )
}

function AddButton({ onClick, disabled, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-3 flex items-center justify-center gap-2 bg-primary text-white rounded-lg py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Plus size={16} /> {label}
    </button>
  )
}

function Field({ label, children, error }) {
  return (
    <label className="block">
      <span className="text-text text-sm font-medium block mb-1">{label}</span>
      {children}
      {error && <span className="text-primary text-xs mt-1 block">{error}</span>}
    </label>
  )
}

export default function Structure() {
  const [departements, setDepartements] = useState([])
  const [divisions, setDivisions] = useState([])
  const [services, setServices] = useState([])

  const [selectedDept, setSelectedDept] = useState(null)
  const [selectedDiv, setSelectedDiv] = useState(null)

  const [error, setError] = useState(null)

  const [modal, setModal] = useState(null) // { kind, mode, entity? }
  const [form, setForm] = useState({ nom: '', code: '' })
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const loadDepartements = useCallback(async () => {
    const data = await departementsApi.list()
    setDepartements(data)
  }, [])

  const loadDivisions = useCallback(async (deptId) => {
    if (!deptId) {
      setDivisions([])
      return
    }
    const data = await divisionsApi.list({ departement_id: deptId })
    setDivisions(data)
  }, [])

  const loadServices = useCallback(async (divId) => {
    if (!divId) {
      setServices([])
      return
    }
    const data = await servicesApi.list({ division_id: divId })
    setServices(data)
  }, [])

  useEffect(() => {
    loadDepartements().catch((e) => setError(e.message))
  }, [loadDepartements])

  useEffect(() => {
    setSelectedDiv(null)
    setServices([])
    loadDivisions(selectedDept?.id).catch((e) => setError(e.message))
  }, [selectedDept, loadDivisions])

  useEffect(() => {
    loadServices(selectedDiv?.id).catch((e) => setError(e.message))
  }, [selectedDiv, loadServices])

  function openCreate(kind) {
    setForm({ nom: '', code: '' })
    setFormErrors({})
    setModal({ kind, mode: 'create' })
  }

  function openEdit(kind, entity) {
    setForm({ nom: entity.nom ?? '', code: entity.code ?? '' })
    setFormErrors({})
    setModal({ kind, mode: 'edit', entity })
  }

  function closeModal() {
    setModal(null)
    setForm({ nom: '', code: '' })
    setFormErrors({})
    setSubmitting(false)
  }

  async function submitModal() {
    if (!modal) return
    setError(null)
    setFormErrors({})
    setSubmitting(true)
    try {
      if (modal.kind === 'departement') {
        const payload = { nom: form.nom, code: form.code }
        if (modal.mode === 'create') await departementsApi.create(payload)
        else await departementsApi.update(modal.entity.id, payload)
        await loadDepartements()
      } else if (modal.kind === 'division') {
        const payload = { nom: form.nom, departement_id: selectedDept.id }
        if (modal.mode === 'create') await divisionsApi.create(payload)
        else await divisionsApi.update(modal.entity.id, payload)
        await Promise.all([loadDivisions(selectedDept.id), loadDepartements()])
      } else if (modal.kind === 'service') {
        const payload = { nom: form.nom, division_id: selectedDiv.id }
        if (modal.mode === 'create') await servicesApi.create(payload)
        else await servicesApi.update(modal.entity.id, payload)
        await Promise.all([loadServices(selectedDiv.id), loadDivisions(selectedDept.id)])
      }
      closeModal()
    } catch (e) {
      if (e.errors) setFormErrors(e.errors)
      else setError(e.message)
      setSubmitting(false)
    }
  }

  async function handleDelete(kind, entity) {
    const labels = {
      departement: 'ce département',
      division: 'cette division',
      service: 'ce service',
    }
    if (!window.confirm(`Supprimer ${labels[kind]} « ${entity.nom} » ?`)) return
    setError(null)
    try {
      if (kind === 'departement') {
        await departementsApi.remove(entity.id)
        if (selectedDept?.id === entity.id) setSelectedDept(null)
        await loadDepartements()
      } else if (kind === 'division') {
        await divisionsApi.remove(entity.id)
        if (selectedDiv?.id === entity.id) setSelectedDiv(null)
        await Promise.all([loadDivisions(selectedDept.id), loadDepartements()])
      } else if (kind === 'service') {
        await servicesApi.remove(entity.id)
        await Promise.all([loadServices(selectedDiv.id), loadDivisions(selectedDept.id)])
      }
    } catch (e) {
      setError(e.message)
    }
  }

  const modalTitle = (() => {
    if (!modal) return ''
    const noun = { departement: 'département', division: 'division', service: 'service' }[modal.kind]
    return `${modal.mode === 'create' ? 'Nouveau' : 'Modifier'} ${noun}`
  })()

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-poppins text-2xl text-text">Structure</h1>
        <p className="text-muted text-sm">
          Gérez l'organigramme : départements, divisions et services.
        </p>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Column title="Départements">
          <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
            {departements.length === 0 && (
              <p className="text-muted text-sm py-4 text-center">Aucun département.</p>
            )}
            {departements.map((d) => (
              <Row
                key={d.id}
                active={selectedDept?.id === d.id}
                primary={
                  <span className="flex items-center gap-2">
                    {d.nom}
                    <span className="text-muted text-xs">({d.code})</span>
                  </span>
                }
                secondary={<CountChip count={d.divisions_count} label="divisions" />}
                onClick={() => setSelectedDept(d)}
                onEdit={() => openEdit('departement', d)}
                onDelete={() => handleDelete('departement', d)}
              />
            ))}
          </div>
          <AddButton onClick={() => openCreate('departement')} label="Ajouter un département" />
        </Column>

        <Column title="Divisions">
          <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
            {!selectedDept && (
              <p className="text-muted text-sm py-4 text-center">
                Sélectionnez un département.
              </p>
            )}
            {selectedDept && divisions.length === 0 && (
              <p className="text-muted text-sm py-4 text-center">Aucune division.</p>
            )}
            {selectedDept &&
              divisions.map((d) => (
                <Row
                  key={d.id}
                  active={selectedDiv?.id === d.id}
                  primary={d.nom}
                  secondary={<CountChip count={d.services_count} label="services" />}
                  onClick={() => setSelectedDiv(d)}
                  onEdit={() => openEdit('division', d)}
                  onDelete={() => handleDelete('division', d)}
                />
              ))}
          </div>
          <AddButton
            onClick={() => openCreate('division')}
            disabled={!selectedDept}
            label="Ajouter une division"
          />
        </Column>

        <Column title="Services">
          <div className="flex-1 flex flex-col gap-1 overflow-y-auto">
            {!selectedDiv && (
              <p className="text-muted text-sm py-4 text-center">
                Sélectionnez une division.
              </p>
            )}
            {selectedDiv && services.length === 0 && (
              <p className="text-muted text-sm py-4 text-center">Aucun service.</p>
            )}
            {selectedDiv &&
              services.map((s) => (
                <Row
                  key={s.id}
                  primary={s.nom}
                  secondary={<CountChip count={s.users_count} label="employés" />}
                  onClick={() => {}}
                  onEdit={() => openEdit('service', s)}
                  onDelete={() => handleDelete('service', s)}
                />
              ))}
          </div>
          <AddButton
            onClick={() => openCreate('service')}
            disabled={!selectedDiv}
            label="Ajouter un service"
          />
        </Column>
      </div>

      <Modal
        open={!!modal}
        title={modalTitle}
        onClose={closeModal}
        onSubmit={submitModal}
        submitting={submitting}
      >
        <Field label="Nom" error={formErrors.nom?.[0]}>
          <input
            type="text"
            value={form.nom}
            onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))}
            className="w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
            autoFocus
          />
        </Field>
        {modal?.kind === 'departement' && (
          <Field label="Code" error={formErrors.code?.[0]}>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              className="w-full bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>
        )}
      </Modal>
    </div>
  )
}
