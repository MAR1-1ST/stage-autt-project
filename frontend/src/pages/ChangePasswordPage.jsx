import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function ChangePasswordPage() {
  const { changePassword } = useAuth()
  const navigate = useNavigate()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (next !== confirm) {
      setError('La confirmation ne correspond pas.')
      return
    }
    setSubmitting(true)
    try {
      await changePassword(current, next)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Erreur lors du changement de mot de passe')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg font-inter">
      <form onSubmit={onSubmit} className="bg-surface rounded-card p-8 w-full max-w-sm shadow-sm">
        <div className="mb-6 text-center">
          <div className="font-poppins font-bold text-3xl text-primary">AUTT</div>
          <div className="text-muted text-sm mt-1">Nouveau mot de passe</div>
        </div>

        <label className="block mb-3">
          <span className="text-sm text-muted">Mot de passe actuel</span>
          <input
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            className="w-full rounded-lg border border-[#ECECEE] px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 mt-1"
          />
        </label>

        <label className="block mb-3">
          <span className="text-sm text-muted">Nouveau mot de passe</span>
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
            minLength={8}
            className="w-full rounded-lg border border-[#ECECEE] px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 mt-1"
          />
        </label>

        <label className="block mb-4">
          <span className="text-sm text-muted">Confirmer</span>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            className="w-full rounded-lg border border-[#ECECEE] px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 mt-1"
          />
        </label>

        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-primary text-white rounded-lg py-2.5 font-medium hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? 'Enregistrement…' : 'Mettre à jour'}
        </button>
      </form>
    </div>
  )
}
