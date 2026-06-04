import { useEffect, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { employesApi } from '../api/client'
import Modal from './Modal'

export default function ImportModal({ open, onClose, onImported }) {
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open) return
    setFile(null)
    setResult(null)
    setError(null)
    setSubmitting(false)
  }, [open])

  async function submit() {
    if (!file) {
      setError('Sélectionnez un fichier .xlsx, .xls ou .csv.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await employesApi.import(file)
      setResult(res)
      if ((res?.created ?? 0) > 0) onImported?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function dl() {
    try {
      await employesApi.downloadTemplate()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Modal
      open={open}
      title="Importer des employés"
      onClose={onClose}
      onSubmit={submit}
      submitting={submitting}
      submitLabel="Importer"
    >
      <button
        type="button"
        onClick={dl}
        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
      >
        <Download size={14} /> Télécharger le modèle
      </button>

      <label className="block">
        <span className="text-text text-sm font-medium block mb-1">Fichier</span>
        <div className="flex items-center gap-2 bg-bg rounded-lg px-3 py-2">
          <Upload size={16} className="text-muted" />
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="flex-1 text-sm text-text"
          />
        </div>
      </label>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <div className="bg-bg rounded-lg px-3 py-2 text-sm text-text">
            <span className="font-poppins text-primary">{result.created ?? 0}</span> employé(s) créé(s).
          </div>
          {Array.isArray(result.errors) && result.errors.length > 0 && (
            <div className="bg-primary-soft rounded-lg px-3 py-2 text-sm text-text max-h-40 overflow-y-auto">
              <p className="font-medium text-primary mb-1">
                {result.errors.length} erreur(s) :
              </p>
              <ul className="space-y-1">
                {result.errors.map((err, i) => (
                  <li key={i} className="text-xs">
                    Ligne {err.row} : {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
