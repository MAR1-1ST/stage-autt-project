import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parametresApi } from '../api/client'

const DAY_KEYS = [
  { value: 1, key: 'lun' },
  { value: 2, key: 'mar' },
  { value: 3, key: 'mer' },
  { value: 4, key: 'jeu' },
  { value: 5, key: 'ven' },
  { value: 6, key: 'sam' },
  { value: 0, key: 'dim' },
]

const baseInput =
  'bg-bg rounded-lg px-3 py-2 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30'

export default function Parametres() {
  const { t } = useTranslation()

  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [form, setForm] = useState({
    pointage_heure_debut: '08:30',
    pointage_tolerance_min: '15',
    jours: new Set([1, 2, 3, 4, 5]),
  })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    let cancelled = false
    parametresApi
      .get()
      .then((data) => {
        if (cancelled) return
        const map = data ?? {}
        const joursRaw = (map.pointage_jours_travail ?? '1,2,3,4,5').toString()
        const jours = new Set(
          joursRaw
            .split(',')
            .map((s) => Number.parseInt(s, 10))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6),
        )
        setForm({
          pointage_heure_debut: (map.pointage_heure_debut ?? '08:30').toString(),
          pointage_tolerance_min: (map.pointage_tolerance_min ?? '15').toString(),
          jours,
        })
      })
      .catch((e) => {
        if (cancelled) return
        if (e?.status === 403) setForbidden(true)
        else setLoadError(e.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(id)
  }, [toast])

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="font-poppins text-2xl text-text">{t('nav.parametres')}</h1>
        <div className="bg-surface rounded-card p-6">
          <p className="text-muted text-sm">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-surface rounded-card p-10 w-full max-w-md text-center">
          <h1 className="font-poppins text-2xl text-text mb-2">{t('nav.parametres')}</h1>
          <p className="text-muted text-sm">{t('parametres.acces_reserve')}</p>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <h1 className="font-poppins text-2xl text-text">{t('nav.parametres')}</h1>
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{loadError}</div>
      </div>
    )
  }

  function toggleDay(value) {
    setForm((f) => {
      const jours = new Set(f.jours)
      if (jours.has(value)) jours.delete(value)
      else jours.add(value)
      return { ...f, jours }
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setError(null)
    setFormErrors({})
    setSubmitting(true)
    const joursOrdered = [...form.jours].sort((a, b) => a - b)
    const payload = {
      pointage_heure_debut: form.pointage_heure_debut,
      pointage_tolerance_min: Number.parseInt(form.pointage_tolerance_min, 10) || 0,
      pointage_jours_travail: joursOrdered.join(','),
    }
    try {
      await parametresApi.update(payload)
      setToast(t('parametres.enregistre'))
    } catch (err) {
      if (err.errors) setFormErrors(err.errors)
      else setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="font-poppins text-2xl text-text">{t('nav.parametres')}</h1>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      {toast && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{toast}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-surface rounded-card p-6 space-y-5 max-w-2xl">
        <h2 className="font-poppins text-lg text-text">{t('parametres.section_pointage')}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-text text-sm font-medium block mb-1">
              {t('parametres.heure_debut')}
            </span>
            <input
              type="time"
              value={form.pointage_heure_debut}
              onChange={(e) =>
                setForm((f) => ({ ...f, pointage_heure_debut: e.target.value }))
              }
              className={`${baseInput} w-full`}
              required
            />
            {formErrors.pointage_heure_debut?.[0] && (
              <span className="text-primary text-xs mt-1 block">
                {formErrors.pointage_heure_debut[0]}
              </span>
            )}
          </label>

          <label className="block">
            <span className="text-text text-sm font-medium block mb-1">
              {t('parametres.tolerance')}
            </span>
            <input
              type="number"
              min="0"
              max="240"
              value={form.pointage_tolerance_min}
              onChange={(e) =>
                setForm((f) => ({ ...f, pointage_tolerance_min: e.target.value }))
              }
              className={`${baseInput} w-full`}
              required
            />
            {formErrors.pointage_tolerance_min?.[0] && (
              <span className="text-primary text-xs mt-1 block">
                {formErrors.pointage_tolerance_min[0]}
              </span>
            )}
          </label>
        </div>

        <div>
          <span className="text-text text-sm font-medium block mb-2">
            {t('parametres.jours_travail')}
          </span>
          <div className="flex flex-wrap gap-2">
            {DAY_KEYS.map((d) => {
              const checked = form.jours.has(d.value)
              return (
                <label
                  key={d.value}
                  className={[
                    'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors',
                    checked
                      ? 'bg-primary-soft text-primary'
                      : 'bg-chip text-text hover:bg-bg',
                  ].join(' ')}
                >
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={checked}
                    onChange={() => toggleDay(d.value)}
                  />
                  {t(`parametres.${d.key}`)}
                </label>
              )
            })}
          </div>
          {formErrors.pointage_jours_travail?.[0] && (
            <span className="text-primary text-xs mt-1 block">
              {formErrors.pointage_jours_travail[0]}
            </span>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="bg-primary text-white rounded-lg px-5 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('common.save')}
          </button>
        </div>
      </form>
    </div>
  )
}
