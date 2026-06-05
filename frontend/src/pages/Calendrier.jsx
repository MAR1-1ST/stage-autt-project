import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { calendrierApi } from '../api/client'

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function toISODate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function parseISODate(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addMonths(d, n) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1)
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export default function Calendrier() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === 'ar' ? 'ar' : 'fr-FR'

  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  const [cursor, setCursor] = useState(() => startOfMonth(new Date()))
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)

  const moisParam = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}`

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await calendrierApi.list(moisParam)
      setLeaves(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
      setLeaves([])
    } finally {
      setLoading(false)
    }
  }, [moisParam])

  useEffect(() => { load() }, [load])
  useEffect(() => { setSelectedDay(null) }, [moisParam])

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(cursor)
  }, [cursor, locale])

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    const labels = []
    const ref = new Date(2024, 0, 1)
    for (let i = 0; i < 7; i++) {
      const d = new Date(ref)
      d.setDate(ref.getDate() + i)
      labels.push(fmt.format(d))
    }
    return labels
  }, [locale])

  const monthStart = cursor
  const monthEnd = useMemo(
    () => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0),
    [cursor],
  )
  const daysInMonth = monthEnd.getDate()
  const leadingBlanks = (monthStart.getDay() + 6) % 7

  const leavesByDay = useMemo(() => {
    const map = new Map()
    for (const lv of leaves) {
      if (!lv?.date_debut || !lv?.date_fin || !lv?.user) continue
      const start = parseISODate(lv.date_debut)
      const end = parseISODate(lv.date_fin)
      const cur = new Date(Math.max(start.getTime(), monthStart.getTime()))
      const stop = new Date(Math.min(end.getTime(), monthEnd.getTime()))
      while (cur <= stop) {
        const key = toISODate(cur)
        if (!map.has(key)) map.set(key, [])
        map.get(key).push(lv)
        cur.setDate(cur.getDate() + 1)
      }
    }
    return map
  }, [leaves, monthStart, monthEnd])

  function fullName(u) {
    if (!u) return ''
    return `${u.prenom ?? ''} ${u.nom ?? ''}`.trim()
  }

  function goPrev() { setCursor(addMonths(cursor, -1)) }
  function goNext() { setCursor(addMonths(cursor, 1)) }
  function goToday() { setCursor(startOfMonth(new Date())) }

  const cells = []
  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({ key: `b-${i}`, blank: true })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(cursor.getFullYear(), cursor.getMonth(), d)
    const iso = toISODate(date)
    cells.push({ key: iso, blank: false, date, iso, dayLeaves: leavesByDay.get(iso) ?? [] })
  }

  const selectedLeaves = selectedDay ? (leavesByDay.get(selectedDay) ?? []) : []

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-card p-4 sm:p-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label={t('calendrier.mois_precedent')}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-chip text-text hover:bg-bg"
        >
          <ChevronLeft size={18} className="rtl:rotate-180" />
        </button>
        <div className="flex items-center gap-3">
          <h1 className="font-poppins text-xl sm:text-2xl text-text capitalize">{monthTitle}</h1>
          <button
            type="button"
            onClick={goToday}
            className="text-sm font-medium bg-primary-soft text-primary rounded-lg px-3 py-1.5 hover:opacity-90"
          >
            {t('calendrier.aujourdhui')}
          </button>
        </div>
        <button
          type="button"
          onClick={goNext}
          aria-label={t('calendrier.mois_suivant')}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-chip text-text hover:bg-bg"
        >
          <ChevronRight size={18} className="rtl:rotate-180" />
        </button>
      </div>

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="bg-surface rounded-card p-4 sm:p-5">
        <div className="grid grid-cols-7 gap-2 mb-2">
          {weekdayLabels.map((label, i) => (
            <div key={i} className="text-center text-xs font-semibold text-muted uppercase tracking-wide py-1">
              {label}
            </div>
          ))}
        </div>

        {loading ? (
          <p className="text-muted text-sm py-10 text-center">{t('common.loading')}</p>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {cells.map((cell) => {
              if (cell.blank) {
                return <div key={cell.key} className="min-h-[96px] rounded-lg bg-bg/50" />
              }
              const isToday = sameDay(cell.date, today)
              const isSelected = selectedDay === cell.iso
              const visible = cell.dayLeaves.slice(0, 2)
              const extra = cell.dayLeaves.length - visible.length
              return (
                <button
                  type="button"
                  key={cell.key}
                  onClick={() => setSelectedDay(isSelected ? null : cell.iso)}
                  className={[
                    'min-h-[96px] rounded-lg bg-bg p-2 text-start flex flex-col gap-1 transition-colors',
                    isSelected ? 'ring-2 ring-primary' : 'hover:bg-chip',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'inline-flex items-center justify-center text-xs font-semibold w-7 h-7 rounded-full self-start',
                      isToday ? 'ring-2 ring-primary text-primary bg-primary-soft' : 'text-text',
                    ].join(' ')}
                  >
                    {cell.date.getDate()}
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {visible.map((lv) => (
                      <span
                        key={`${cell.iso}-${lv.id}`}
                        className="truncate text-[11px] font-medium bg-primary-soft text-primary rounded-md px-1.5 py-0.5"
                        title={fullName(lv.user)}
                      >
                        {fullName(lv.user)}
                      </span>
                    ))}
                    {extra > 0 && (
                      <span className="self-start text-[11px] font-semibold bg-chip text-muted rounded-md px-1.5 py-0.5">
                        +{extra}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {selectedDay && (
        <div className="bg-surface rounded-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-poppins text-lg text-text">
              {new Intl.DateTimeFormat(locale, {
                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
              }).format(parseISODate(selectedDay))}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="text-muted text-sm hover:text-text"
            >
              {t('common.cancel')}
            </button>
          </div>
          {selectedLeaves.length === 0 ? (
            <p className="text-muted text-sm">{t('calendrier.aucun_conge')}</p>
          ) : (
            <ul className="divide-y divide-bg">
              {selectedLeaves.map((lv) => (
                <li key={lv.id} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-text">{fullName(lv.user)}</span>
                  <span className="text-xs font-medium bg-primary-soft text-primary rounded-md px-2 py-1">
                    {t(`type_conge.${lv.type}`, lv.type)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
