import { useAuth } from '../auth/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">
          Bonjour, <span className="text-primary">{user?.prenom}</span>
        </h1>
        <p className="text-muted text-sm">{user?.email}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(user?.roles ?? []).map((r) => (
          <span
            key={r}
            className="text-xs px-3 py-1 rounded-full bg-primary-soft text-primary font-medium"
          >
            {r}
          </span>
        ))}
      </div>

      <div className="bg-surface rounded-card p-8">
        <h2 className="font-poppins text-lg text-text mb-2">Tableau de bord</h2>
        <p className="text-muted text-sm">
          Les indicateurs et graphiques seront disponibles prochainement.
        </p>
      </div>
    </div>
  )
}
