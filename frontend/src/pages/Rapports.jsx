import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { FileText, Download, Filter, Loader2 } from 'lucide-react'
import {
  statistiquesApi,
  rapportsApi,
  departementsApi,
  servicesApi,
} from '../api/client'

const PIE_COLORS = ['#EB5A29', '#1F2430']

const baseInput =
  'bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

function defaultRange() {
  const now = new Date()
  const debut = new Date(now.getFullYear(), now.getMonth(), 1)
  const fmt = (d) => d.toISOString().slice(0, 10)
  return { date_debut: fmt(debut), date_fin: fmt(now) }
}

function KpiCard({ label, value, suffix }) {
  return (
    <div className="bg-surface rounded-card p-5">
      <div className="text-muted text-xs uppercase tracking-wide">{label}</div>
      <div className="mt-2 font-poppins text-3xl text-primary">
        {value}
        {suffix && <span className="text-base text-muted ms-1">{suffix}</span>}
      </div>
    </div>
  )
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-surface rounded-card p-5">
      <h3 className="font-poppins text-base text-text mb-4">{title}</h3>
      <div className="h-64">{children}</div>
    </div>
  )
}

export default function Rapports() {
  const { t } = useTranslation()
  const initial = defaultRange()
  const [filters, setFilters] = useState({
    date_debut: initial.date_debut,
    date_fin: initial.date_fin,
    departement_id: '',
    service_id: '',
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)

  const [departements, setDepartements] = useState([])
  const [services, setServices] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [type, setType] = useState('conges')
  const [exporting, setExporting] = useState(null)
  const [exportError, setExportError] = useState(null)

  useEffect(() => {
    departementsApi.list().then(setDepartements).catch(() => {})
  }, [])

  useEffect(() => {
    if (!filters.departement_id) {
      setServices([])
      return
    }
    servicesApi.list({ departement_id: filters.departement_id }).then(setServices).catch(() => {})
  }, [filters.departement_id])

  const queryParams = useMemo(() => {
    const p = { ...appliedFilters }
    if (!p.departement_id) delete p.departement_id
    if (!p.service_id) delete p.service_id
    return p
  }, [appliedFilters])

  const fetchStats = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await statistiquesApi.get(queryParams)
      setStats(data)
    } catch (e) {
      setError(e.message)
      setStats(null)
    } finally {
      setLoading(false)
    }
  }, [queryParams])

  useEffect(() => { fetchStats() }, [fetchStats])

  function onFieldChange(name, value) {
    setFilters((f) => {
      const next = { ...f, [name]: value }
      if (name === 'departement_id') next.service_id = ''
      return next
    })
  }

  function applyFilters(e) {
    e.preventDefault()
    setAppliedFilters(filters)
  }

  function resetFilters() {
    const d = defaultRange()
    const reset = { date_debut: d.date_debut, date_fin: d.date_fin, departement_id: '', service_id: '' }
    setFilters(reset)
    setAppliedFilters(reset)
  }

  async function handleExport(format) {
    setExportError(null)
    setExporting(format)
    try {
      await rapportsApi.export({ type, format, ...queryParams })
    } catch (e) {
      setExportError(e.message)
    } finally {
      setExporting(null)
    }
  }

  const congesStatutData = useMemo(() => {
    if (!stats) return []
    return Object.entries(stats.conges_par_statut).map(([k, v]) => ({
      statut: t(`statut.${k}`, { defaultValue: k }),
      count: v,
    }))
  }, [stats, t])

  const absencesPie = useMemo(() => {
    if (!stats) return []
    return [
      { name: t('absences.justifiee'), value: stats.absences.justifiee },
      { name: t('absences.non_justifiee'), value: stats.absences.non_justifiee },
    ]
  }, [stats, t])

  const parMoisData = useMemo(() => stats?.par_mois ?? [], [stats])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">{t('nav.rapports')}</h1>
      </div>

      <form
        onSubmit={applyFilters}
        className="bg-surface rounded-card p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex items-center gap-2 text-muted text-xs uppercase tracking-wide me-2">
          <Filter size={14} /> {t('common.filter')}
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">{t('rapports.du')}</span>
          <input
            type="date"
            value={filters.date_debut}
            onChange={(e) => onFieldChange('date_debut', e.target.value)}
            className={baseInput}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">{t('rapports.au')}</span>
          <input
            type="date"
            value={filters.date_fin}
            onChange={(e) => onFieldChange('date_fin', e.target.value)}
            className={baseInput}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">{t('fields.departement')}</span>
          <select
            value={filters.departement_id}
            onChange={(e) => onFieldChange('departement_id', e.target.value)}
            className={baseInput}
          >
            <option value="">{t('common.all')}</option>
            {departements.map((d) => (
              <option key={d.id} value={d.id}>{d.nom}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">{t('fields.service')}</span>
          <select
            value={filters.service_id}
            onChange={(e) => onFieldChange('service_id', e.target.value)}
            disabled={!filters.departement_id}
            className={`${baseInput} disabled:opacity-50`}
          >
            <option value="">{t('common.all')}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.nom}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 ms-auto">
          <button
            type="button"
            onClick={resetFilters}
            className="bg-chip text-text rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            {t('rapports.appliquer')}
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      {loading && !stats && (
        <div className="bg-surface rounded-card p-8 text-center text-muted flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin" /> {t('common.loading')}
        </div>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label={t('dashboard.demandes_attente')} value={stats.kpis.demandes_en_attente} />
            <KpiCard label={t('rapports.taux_approbation')} value={stats.kpis.taux_approbation} suffix="%" />
            <KpiCard label={t('rapports.absences_periode')} value={stats.kpis.absences_periode} />
            <KpiCard label={t('rapports.retards_periode')} value={stats.kpis.retards_periode} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title={t('dashboard.conges_par_statut')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={congesStatutData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#F5F5F5" vertical={false} />
                  <XAxis dataKey="statut" tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#FAEBE5' }} />
                  <Bar dataKey="count" fill="#EB5A29" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title={t('rapports.chart_absences')}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={absencesPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {absencesPie.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard title={t('rapports.chart_mois')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={parMoisData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#F5F5F5" vertical={false} />
                <XAxis dataKey="mois" tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#FAEBE5' }} />
                <Legend verticalAlign="top" iconType="circle" />
                <Bar dataKey="absences" name={t('absences.onglet_absences')} fill="#EB5A29" radius={[6, 6, 0, 0]} />
                <Bar dataKey="retards" name={t('absences.onglet_retards')} fill="#1F2430" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}

      <div className="bg-surface rounded-card p-5">
        <h3 className="font-poppins text-base text-text mb-4 flex items-center gap-2">
          <FileText size={18} className="text-primary" />
          {t('rapports.type_rapport')}
        </h3>

        <div className="flex items-end gap-3 flex-wrap">
          <label className="flex flex-col gap-1">
            <span className="text-muted text-xs">{t('rapports.type_rapport')}</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={baseInput}
            >
              <option value="conges">{t('rapports.r_conges')}</option>
              <option value="absences">{t('rapports.r_absences')}</option>
              <option value="retards">{t('rapports.r_retards')}</option>
              <option value="pointages">{t('rapports.r_pointages')}</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={!!exporting}
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          >
            {exporting === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {t('rapports.exporter_pdf')}
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            disabled={!!exporting}
            className="bg-text text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          >
            {exporting === 'excel' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {t('rapports.exporter_excel')}
          </button>
        </div>

        {exportError && (
          <div className="mt-3 bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{exportError}</div>
        )}
      </div>
    </div>
  )
}
