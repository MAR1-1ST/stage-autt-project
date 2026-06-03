import { useAuth } from '../auth/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function HomePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg font-inter">
      <div className="bg-surface rounded-card p-8 w-full max-w-md shadow-sm">
        <h1 className="font-poppins text-2xl text-text mb-2">
          Bonjour, <span className="text-primary">{user?.prenom}</span>
        </h1>
        <p className="text-muted text-sm mb-4">{user?.email}</p>

        <div className="flex flex-wrap gap-2 mb-6">
          {(user?.roles ?? []).map((r) => (
            <span
              key={r}
              className="text-xs px-3 py-1 rounded-full bg-primary-soft text-primary font-medium"
            >
              {r}
            </span>
          ))}
        </div>

        <button
          onClick={onLogout}
          className="w-full bg-primary text-white rounded-lg py-2.5 font-medium hover:opacity-90"
        >
          Déconnexion
        </button>
      </div>
    </div>
  )
}
