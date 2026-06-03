import { Check, Clock, X } from 'lucide-react'

const STATUT_BADGES = {
  en_attente: { label: 'En attente',  bg: 'bg-amber-100', text: 'text-amber-800' },
  approuvee:  { label: 'Approuvée',   bg: 'bg-green-100', text: 'text-green-800' },
  refusee:    { label: 'Refusée',     bg: 'bg-red-100',   text: 'text-red-800' },
  annulee:    { label: 'Annulée',     bg: 'bg-gray-200',  text: 'text-gray-700' },
}

function StatutBadge({ statut }) {
  const cfg = STATUT_BADGES[statut] ?? { label: statut, bg: 'bg-chip', text: 'text-text' }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  )
}

function NodeIcon({ decision }) {
  if (decision === 'approuve') {
    return (
      <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center shrink-0">
        <Check size={16} />
      </div>
    )
  }
  if (decision === 'refuse') {
    return (
      <div className="w-8 h-8 rounded-full bg-red-100 text-red-700 flex items-center justify-center shrink-0">
        <X size={16} />
      </div>
    )
  }
  return (
    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
      <Clock size={16} />
    </div>
  )
}

function formatDateTime(iso) {
  if (!iso) return null
  const d = new Date(iso)
  return d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

export default function DemandeDetail({ open, demande, onClose, children }) {
  if (!open || !demande) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-text/40" onClick={onClose} aria-hidden />
      <div className="relative bg-surface rounded-card w-full max-w-lg p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-poppins text-lg text-text">Demande de congé</h2>
            {demande.user && (
              <p className="text-muted text-sm">
                {demande.user.prenom} {demande.user.nom}
                {demande.user.service ? ` — ${demande.user.service.nom}` : ''}
              </p>
            )}
          </div>
          <StatutBadge statut={demande.statut} />
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mb-6">
          <div>
            <dt className="text-muted">Type</dt>
            <dd className="text-text font-medium capitalize">{demande.type}</dd>
          </div>
          <div>
            <dt className="text-muted">Jours</dt>
            <dd className="text-text font-medium">{demande.nb_jours}</dd>
          </div>
          <div>
            <dt className="text-muted">Du</dt>
            <dd className="text-text font-medium">{demande.date_debut}</dd>
          </div>
          <div>
            <dt className="text-muted">Au</dt>
            <dd className="text-text font-medium">{demande.date_fin}</dd>
          </div>
          {demande.motif && (
            <div className="col-span-2">
              <dt className="text-muted">Motif</dt>
              <dd className="text-text">{demande.motif}</dd>
            </div>
          )}
        </dl>

        <div>
          <h3 className="font-poppins text-sm text-text mb-3">Chaîne de validation</h3>
          {!demande.validations?.length && (
            <p className="text-muted text-sm">Aucune validation requise.</p>
          )}
          <ol className="relative">
            {demande.validations?.map((v, idx) => {
              const isLast = idx === demande.validations.length - 1
              return (
                <li key={v.id ?? `${v.niveau}-${idx}`} className="relative flex gap-3 pb-5 last:pb-0">
                  {!isLast && (
                    <span className="absolute left-4 top-8 bottom-0 w-px bg-chip" aria-hidden />
                  )}
                  <NodeIcon decision={v.decision} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-text font-medium">
                      Niveau {v.niveau}
                      {v.validateur && (
                        <span className="text-muted font-normal">
                          {' — '}
                          {v.validateur.prenom} {v.validateur.nom}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {v.decision === 'approuve' && 'Approuvé'}
                      {v.decision === 'refuse' && 'Refusé'}
                      {!v.decision && 'En attente'}
                      {v.date_decision && ` · ${formatDateTime(v.date_decision)}`}
                    </div>
                    {v.commentaire && (
                      <p className="text-sm text-text mt-1 bg-bg rounded-lg px-3 py-2">
                        {v.commentaire}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {children && <div className="mt-6">{children}</div>}

        <div className="flex justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="bg-chip text-text rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  )
}

export { StatutBadge }
