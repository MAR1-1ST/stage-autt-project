import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import {
  Users,
  Clock,
  Calendar,
  AlertTriangle,
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  Hourglass,
  Plus,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import { dashboardApi, pointageApi } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { StatutBadge } from '../components/DemandeDetail'

const STATUT_LABELS = {
  en_attente: 'En attente',
  approuvee: 'Approuvée',
  refusee: 'Refusée',
  annulee: 'Annulée',
}

const STATUT_COLORS = {
  en_attente: '#F59E0B',
  approuvee: '#22C55E',
  refusee: '#EF4444',
  annulee: '#9CA3AF',
}

function formatDateLong(d) {
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function KpiCard({ icon: Icon, label, value }) {
  return (
    <div className="bg-surface rounded-card p-5">
      <div className="flex items-center gap-2 text-muted text-xs uppercase tracking-wide">
        {Icon && <Icon size={14} />}
        {label}
      </div>
      <div className="mt-2 font-poppins text-3xl text-primary">{value ?? 0}</div>
    </div>
  )
}

function unwrapList(value) {
  if (!value) return []
  if (Array.isArray(value)) return value
  if (Array.isArray(value.data)) return value.data
  return []
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pointing, setPointing] = useState(false)
  const [pointageErr, setPointageErr] = useState(null)

  const fetchDashboard = useCallback(async () => {
    setError(null)
    try {
      const res = await dashboardApi.get()
      setData(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDashboard() }, [fetchDashboard])

  const pointageJour = data?.pointage_du_jour ?? null

  const pointageStatus = useMemo(() => {
    if (!pointageJour) {
      return { label: 'Pas encore pointé', action: "Pointer l'entrée", canPoint: true }
    }
    if (pointageJour.heure_entree && !pointageJour.heure_sortie) {
      return {
        label: `Entré à ${pointageJour.heure_entree}`,
        action: 'Pointer la sortie',
        canPoint: true,
      }
    }
    return {
      label: `Sorti à ${pointageJour.heure_sortie}`,
      action: 'Journée terminée',
      canPoint: false,
    }
  }, [pointageJour])

  async function handlePointer() {
    if (!pointageStatus.canPoint) return
    setPointing(true)
    setPointageErr(null)
    try {
      await pointageApi.pointer()
      await fetchDashboard()
    } catch (e) {
      setPointageErr(e.message)
    } finally {
      setPointing(false)
    }
  }

  const mesDemandes = unwrapList(data?.mes_demandes_recentes)
  const aValider = unwrapList(data?.a_valider)
  const hasAValider = data?.a_valider_count !== undefined

  const statutPie = useMemo(() => {
    if (!data?.conges_par_statut) return []
    return Object.entries(data.conges_par_statut).map(([k, v]) => ({
      name: STATUT_LABELS[k] ?? k,
      value: v,
      key: k,
    }))
  }, [data])

  if (loading) {
    return (
      <div className="bg-surface rounded-card p-8 text-center text-muted flex items-center justify-center gap-2">
        <Loader2 size={16} className="animate-spin" /> Chargement…
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">
        {error}
      </div>
    )
  }

  const mesStats = data?.mes_stats ?? {}
  const global = data?.global

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">
          Bonjour, <span className="text-primary">{user?.prenom}</span>
        </h1>
        <p className="text-muted text-sm capitalize">{formatDateLong(new Date())}</p>
      </div>

      {global && (
        <section className="space-y-3">
          <h2 className="font-poppins text-sm text-muted uppercase tracking-wide">
            Vue d'ensemble
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={Users} label="Total employés" value={global.total_employes} />
            <KpiCard icon={Hourglass} label="Demandes en attente" value={global.demandes_en_attente} />
            <KpiCard icon={CalendarX} label="Absences aujourd'hui" value={global.absences_aujourdhui} />
            <KpiCard icon={AlertTriangle} label="Retards aujourd'hui" value={global.retards_aujourdhui} />
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-poppins text-sm text-muted uppercase tracking-wide">
          Mon activité
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard icon={Hourglass} label="Demandes en attente" value={mesStats.demandes_en_attente} />
          <KpiCard icon={CalendarCheck} label="Jours de congé (mois)" value={mesStats.jours_approuves_mois} />
          <KpiCard icon={AlertTriangle} label="Retards (mois)" value={mesStats.retards_mois} />
          <KpiCard icon={CalendarX} label="Absences (mois)" value={mesStats.absences_mois} />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface rounded-card p-5 flex flex-col">
          <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
            <Clock size={18} className="text-primary" />
            Pointage du jour
          </h3>
          <div className="font-poppins text-2xl text-text">{pointageStatus.label}</div>
          <div className="mt-2 flex items-center gap-4 text-sm">
            <div>
              <span className="text-muted">Entrée : </span>
              <span className="font-poppins text-text">{pointageJour?.heure_entree ?? '—'}</span>
            </div>
            <div>
              <span className="text-muted">Sortie : </span>
              <span className="font-poppins text-text">{pointageJour?.heure_sortie ?? '—'}</span>
            </div>
          </div>
          {pointageErr && (
            <div className="mt-3 bg-primary-soft text-primary rounded-lg px-3 py-2 text-sm">
              {pointageErr}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePointer}
              disabled={!pointageStatus.canPoint || pointing}
              className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {pointing ? '…' : pointageStatus.action}
            </button>
            <Link
              to="/conges"
              className="inline-flex items-center gap-2 bg-chip text-text rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              <Plus size={14} /> Nouvelle demande
            </Link>
          </div>
        </div>

        {hasAValider && (
          <div className="bg-surface rounded-card p-5 flex flex-col">
            <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
              <CheckCircle2 size={18} className="text-primary" />
              Demandes à valider
            </h3>
            <div className="font-poppins text-3xl text-primary">
              {data.a_valider_count}
            </div>
            <p className="text-muted text-sm">
              demande{data.a_valider_count > 1 ? 's' : ''} en attente de votre décision
            </p>

            {aValider.length === 0 ? (
              <p className="text-muted text-sm mt-4">Aucune demande à traiter.</p>
            ) : (
              <ul className="mt-4 divide-y divide-bg flex-1">
                {aValider.map((d) => (
                  <li key={d.id} className="py-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-poppins text-text text-sm capitalize">{d.type}</span>
                      <span className="text-muted text-xs">·</span>
                      <span className="text-text text-sm">
                        {d.user ? `${d.user.prenom} ${d.user.nom}` : '—'}
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {d.date_debut} → {d.date_fin} · {d.nb_jours} jour{d.nb_jours > 1 ? 's' : ''}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4">
              <button
                type="button"
                onClick={() => navigate('/conges')}
                className="inline-flex items-center gap-2 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
              >
                Traiter les demandes <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-surface rounded-card p-5">
        <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
          <Calendar size={18} className="text-primary" />
          Mes dernières demandes
        </h3>
        {mesDemandes.length === 0 ? (
          <p className="text-muted text-sm">Aucune demande pour le moment.</p>
        ) : (
          <ul className="divide-y divide-bg">
            {mesDemandes.map((d) => (
              <li key={d.id} className="py-3 flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-poppins text-text capitalize">{d.type}</span>
                    <StatutBadge statut={d.statut} />
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {d.date_debut} → {d.date_fin} · {d.nb_jours} jour{d.nb_jours > 1 ? 's' : ''}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {statutPie.length > 0 && (
        <div className="bg-surface rounded-card p-5">
          <h3 className="font-poppins text-base text-text mb-4">Congés par statut</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statutPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {statutPie.map((entry) => (
                    <Cell key={entry.key} fill={STATUT_COLORS[entry.key] ?? '#EB5A29'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
