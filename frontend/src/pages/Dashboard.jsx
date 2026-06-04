import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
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

const STATUT_COLORS = {
  en_attente: '#F59E0B',
  approuvee: '#22C55E',
  refusee: '#EF4444',
  annulee: '#9CA3AF',
}

const NAME_MARKER = '__NAME__'

function formatDateLong(d, lang) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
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
  const { t, i18n } = useTranslation()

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
      return { label: t('pointage.pas_pointe'), action: t('pointage.pointer_entree'), canPoint: true }
    }
    if (pointageJour.heure_entree && !pointageJour.heure_sortie) {
      return {
        label: t('pointage.entre_a', { time: pointageJour.heure_entree }),
        action: t('pointage.pointer_sortie'),
        canPoint: true,
      }
    }
    return {
      label: t('pointage.sorti_a', { time: pointageJour.heure_sortie }),
      action: t('pointage.journee_terminee'),
      canPoint: false,
    }
  }, [pointageJour, t])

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
      name: t(`statut.${k}`, k),
      value: v,
      key: k,
    }))
  }, [data, t])

  if (loading) {
    return (
      <div className="bg-surface rounded-card p-8 text-center text-muted flex items-center justify-center gap-2">
        <Loader2 size={16} className="animate-spin" /> {t('common.loading')}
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
  const [greetBefore, greetAfter] = t('dashboard.greeting', { name: NAME_MARKER }).split(NAME_MARKER)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">
          {greetBefore}
          <span className="text-primary">{user?.prenom}</span>
          {greetAfter}
        </h1>
        <p className="text-muted text-sm capitalize">{formatDateLong(new Date(), i18n.language)}</p>
      </div>

      {global && (
        <section className="space-y-3">
          <h2 className="font-poppins text-sm text-muted uppercase tracking-wide">
            {t('dashboard.vue_ensemble')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={Users} label={t('dashboard.total_employes')} value={global.total_employes} />
            <KpiCard icon={Hourglass} label={t('dashboard.demandes_attente')} value={global.demandes_en_attente} />
            <KpiCard icon={CalendarX} label={t('dashboard.absences_auj')} value={global.absences_aujourdhui} />
            <KpiCard icon={AlertTriangle} label={t('dashboard.retards_auj')} value={global.retards_aujourdhui} />
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-poppins text-sm text-muted uppercase tracking-wide">
          {t('dashboard.mon_activite')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard icon={Hourglass} label={t('dashboard.demandes_attente')} value={mesStats.demandes_en_attente} />
          <KpiCard icon={CalendarCheck} label={t('dashboard.jours_conge_mois')} value={mesStats.jours_approuves_mois} />
          <KpiCard icon={AlertTriangle} label={t('dashboard.retards_mois')} value={mesStats.retards_mois} />
          <KpiCard icon={CalendarX} label={t('dashboard.absences_mois')} value={mesStats.absences_mois} />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface rounded-card p-5 flex flex-col">
          <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
            <Clock size={18} className="text-primary" />
            {t('dashboard.pointage_jour')}
          </h3>
          <div className="font-poppins text-2xl text-text">{pointageStatus.label}</div>
          <div className="mt-2 flex items-center gap-4 text-sm">
            <div>
              <span className="text-muted">{t('fields.entree')} : </span>
              <span className="font-poppins text-text">{pointageJour?.heure_entree ?? '—'}</span>
            </div>
            <div>
              <span className="text-muted">{t('fields.sortie')} : </span>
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
              <Plus size={14} /> {t('conges.nouvelle')}
            </Link>
          </div>
        </div>

        {hasAValider && (
          <div className="bg-surface rounded-card p-5 flex flex-col">
            <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
              <CheckCircle2 size={18} className="text-primary" />
              {t('dashboard.a_valider')}
            </h3>
            <div className="font-poppins text-3xl text-primary">
              {data.a_valider_count}
            </div>
            <p className="text-muted text-sm">
              {t('dashboard.a_valider_sub')}
            </p>

            {aValider.length === 0 ? (
              <p className="text-muted text-sm mt-4">{t('conges.aucune_demande')}</p>
            ) : (
              <ul className="mt-4 divide-y divide-bg flex-1">
                {aValider.map((d) => (
                  <li key={d.id} className="py-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-poppins text-text text-sm">{t(`type_conge.${d.type}`, d.type)}</span>
                      <span className="text-muted text-xs">·</span>
                      <span className="text-text text-sm">
                        {d.user ? `${d.user.prenom} ${d.user.nom}` : '—'}
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {d.date_debut} → {d.date_fin} · {t('conges.jours', { count: d.nb_jours })}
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
                {t('dashboard.traiter')} <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-surface rounded-card p-5">
        <h3 className="font-poppins text-base text-text mb-3 flex items-center gap-2">
          <Calendar size={18} className="text-primary" />
          {t('dashboard.mes_dernieres')}
        </h3>
        {mesDemandes.length === 0 ? (
          <p className="text-muted text-sm">{t('conges.aucune_demande')}</p>
        ) : (
          <ul className="divide-y divide-bg">
            {mesDemandes.map((d) => (
              <li key={d.id} className="py-3 flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-poppins text-text">{t(`type_conge.${d.type}`, d.type)}</span>
                    <StatutBadge statut={d.statut} />
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {d.date_debut} → {d.date_fin} · {t('conges.jours', { count: d.nb_jours })}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {statutPie.length > 0 && (
        <div className="bg-surface rounded-card p-5">
          <h3 className="font-poppins text-base text-text mb-4">{t('dashboard.conges_par_statut')}</h3>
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
