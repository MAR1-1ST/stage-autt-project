import { useCallback, useEffect, useMemo, useState } from 'react'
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

const STATUT_LABELS = {
  en_attente: 'En attente',
  approuvee: 'Approuvée',
  refusee: 'Refusée',
  annulee: 'Annulée',
}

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
        {suffix && <span className="text-base text-muted ml-1">{suffix}</span>}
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
      statut: STATUT_LABELS[k] ?? k,
      count: v,
    }))
  }, [stats])

  const absencesPie = useMemo(() => {
    if (!stats) return []
    return [
      { name: 'Justifiées', value: stats.absences.justifiee },
      { name: 'Non justifiées', value: stats.absences.non_justifiee },
    ]
  }, [stats])

  const parMoisData = useMemo(() => stats?.par_mois ?? [], [stats])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-poppins text-2xl text-text">Rapports</h1>
        <p className="text-muted text-sm">Statistiques et exports PDF / Excel.</p>
      </div>

      <form
        onSubmit={applyFilters}
        className="bg-surface rounded-card p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex items-center gap-2 text-muted text-xs uppercase tracking-wide mr-2">
          <Filter size={14} /> Filtres
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">Du</span>
          <input
            type="date"
            value={filters.date_debut}
            onChange={(e) => onFieldChange('date_debut', e.target.value)}
            className={baseInput}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">Au</span>
          <input
            type="date"
            value={filters.date_fin}
            onChange={(e) => onFieldChange('date_fin', e.target.value)}
            className={baseInput}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">Département</span>
          <select
            value={filters.departement_id}
            onChange={(e) => onFieldChange('departement_id', e.target.value)}
            className={baseInput}
          >
            <option value="">Tous</option>
            {departements.map((d) => (
              <option key={d.id} value={d.id}>{d.nom}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted text-xs">Service</span>
          <select
            value={filters.service_id}
            onChange={(e) => onFieldChange('service_id', e.target.value)}
            disabled={!filters.departement_id}
            className={`${baseInput} disabled:opacity-50`}
          >
            <option value="">Tous</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.nom}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={resetFilters}
            className="bg-chip text-text rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            Réinitialiser
          </button>
          <button
            type="submit"
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            Appliquer
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      {loading && !stats && (
        <div className="bg-surface rounded-card p-8 text-center text-muted flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin" /> Chargement…
        </div>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Demandes en attente" value={stats.kpis.demandes_en_attente} />
            <KpiCard label="Taux d'approbation" value={stats.kpis.taux_approbation} suffix="%" />
            <KpiCard label="Absences (période)" value={stats.kpis.absences_periode} />
            <KpiCard label="Retards (période)" value={stats.kpis.retards_periode} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Congés par statut">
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

            <ChartCard title="Absences : justifiées vs non justifiées">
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

          <ChartCard title="Absences & retards par mois">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={parMoisData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#F5F5F5" vertical={false} />
                <XAxis dataKey="mois" tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#939597', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: '#FAEBE5' }} />
                <Legend verticalAlign="top" iconType="circle" />
                <Bar dataKey="absences" name="Absences" fill="#EB5A29" radius={[6, 6, 0, 0]} />
                <Bar dataKey="retards" name="Retards" fill="#1F2430" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </>
      )}

      <div className="bg-surface rounded-card p-5">
        <h3 className="font-poppins text-base text-text mb-1 flex items-center gap-2">
          <FileText size={18} className="text-primary" />
          Exporter un rapport
        </h3>
        <p className="text-muted text-sm mb-4">
          Le rapport reprend les filtres appliqués ci-dessus.
        </p>

        <div className="flex items-end gap-3 flex-wrap">
          <label className="flex flex-col gap-1">
            <span className="text-muted text-xs">Type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={baseInput}
            >
              <option value="conges">Congés</option>
              <option value="absences">Absences</option>
              <option value="retards">Retards</option>
              <option value="pointages">Pointages</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={!!exporting}
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          >
            {exporting === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Exporter PDF
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            disabled={!!exporting}
            className="bg-text text-white rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          >
            {exporting === 'excel' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Exporter Excel
          </button>
        </div>

        {exportError && (
          <div className="mt-3 bg-primary-soft text-primary rounded-lg px-4 py-2 text-sm">{exportError}</div>
        )}
      </div>
    </div>
  )
}
