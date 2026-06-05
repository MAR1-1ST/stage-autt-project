import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Plus,
  Upload,
  SlidersHorizontal,
  Search,
  Mail,
  Phone,
  MoreHorizontal,
} from 'lucide-react'
import { employesApi, rolesApi } from '../api/client'
import UserFormModal from '../components/UserFormModal'
import ImportModal from '../components/ImportModal'

function initials(user) {
  const a = (user?.prenom || '').trim()[0] || ''
  const b = (user?.nom || '').trim()[0] || ''
  return (a + b).toUpperCase() || '?'
}

function formatDate(d, locale) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString(locale === 'ar' ? 'ar' : 'fr-FR')
  } catch {
    return d
  }
}

function UserCard({ user, onEdit, onToggle, onReset }) {
  const { t, i18n } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function onDoc(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [menuOpen])

  return (
    <div className="bg-surface rounded-card p-5 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="relative">
          {user.photo ? (
            <img
              src={user.photo}
              alt=""
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-primary-soft text-primary font-poppins font-medium flex items-center justify-center">
              {initials(user)}
            </div>
          )}
          <span
            className={[
              'absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full border-2 border-surface',
              user.actif ? 'bg-green-500' : 'bg-muted',
            ].join(' ')}
            aria-label={user.actif ? t('common.actifs') : t('common.inactifs')}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-poppins font-medium text-text truncate">
            {user.prenom} {user.nom}
          </div>
          <div className="text-muted text-xs truncate">
            {user.role || '—'} · {user.matricule}
          </div>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="p-1.5 rounded-md hover:bg-chip text-muted hover:text-text"
            aria-label={t('common.edit')}
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <div className="absolute end-0 top-9 z-20 bg-surface rounded-lg shadow-lg py-1 min-w-[200px] border border-chip">
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onEdit?.() }}
                className="w-full text-start px-3 py-2 text-sm text-text hover:bg-chip"
              >
                {t('common.edit')}
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggle?.() }}
                className="w-full text-start px-3 py-2 text-sm text-text hover:bg-chip"
              >
                {user.actif ? t('employes.desactiver') : t('employes.activer')}
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onReset?.() }}
                className="w-full text-start px-3 py-2 text-sm text-text hover:bg-chip"
              >
                {t('employes.reset_password')}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-bg rounded-lg px-3 py-2 grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-muted">{t('fields.departement')}</div>
          <div className="text-text truncate">{user.departement?.nom || '—'}</div>
        </div>
        <div>
          <div className="text-muted">{t('fields.date_embauche')}</div>
          <div className="text-text">{formatDate(user.date_embauche, i18n.language)}</div>
        </div>
      </div>

      <div className="space-y-1.5 text-sm">
        <div className="flex items-center gap-2 text-muted truncate">
          <Mail size={14} />
          <span className="truncate">{user.email || '—'}</span>
        </div>
        <div className="flex items-center gap-2 text-muted">
          <Phone size={14} />
          <span>{user.telephone || '—'}</span>
        </div>
      </div>
    </div>
  )
}

export default function Employes() {
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [role, setRole] = useState('')
  const [actif, setActif] = useState('')
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(true)

  const [roles, setRoles] = useState([])
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState('create')
  const [editing, setEditing] = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [resetPwd, setResetPwd] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    setPage(1)
  }, [debounced, role, actif])

  const params = useMemo(() => {
    const p = { page }
    if (debounced) p.search = debounced
    if (role) p.role = role
    if (actif === 'actifs') p.actif = 1
    else if (actif === 'inactifs') p.actif = 0
    return p
  }, [page, debounced, role, actif])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await employesApi.list(params)
      setItems(res?.data ?? [])
      setMeta(res?.meta ?? null)
    } catch (e) {
      setError(e.message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [params])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    rolesApi.list().then((r) => setRoles(r ?? [])).catch(() => { /* ignore */ })
  }, [])

  function openCreate() {
    setEditing(null)
    setFormMode('create')
    setFormOpen(true)
  }

  function openEdit(user) {
    setEditing(user)
    setFormMode('edit')
    setFormOpen(true)
  }

  async function handleToggle(user) {
    try {
      await employesApi.toggleActif(user.id)
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleReset(user) {
    if (!window.confirm(`${t('employes.reset_password')} — ${user.prenom} ${user.nom} ?`)) return
    try {
      const res = await employesApi.resetPassword(user.id)
      setResetPwd({ user, temp_password: res?.temp_password })
    } catch (e) {
      setError(e.message)
    }
  }

  const total = meta?.total ?? items.length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-poppins text-2xl text-text">
          <span className="text-primary text-3xl font-poppins">{total}</span>{' '}
          {t('employes.count', { count: total }).replace(/^\d+\s*/, '')}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 bg-chip text-text rounded-full px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            <Upload size={14} /> {t('employes.importer')}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={[
              'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium',
              showFilters ? 'bg-primary-soft text-primary' : 'bg-chip text-text',
            ].join(' ')}
          >
            <SlidersHorizontal size={14} /> {t('common.filter')}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-primary text-white rounded-full px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            <Plus size={14} /> {t('common.add')}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              size={16}
              className="absolute start-4 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('topbar.search')}
              className="w-full bg-surface rounded-full ps-10 pe-4 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="bg-surface rounded-full px-4 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">{t('common.all')}</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select
            value={actif}
            onChange={(e) => setActif(e.target.value)}
            className="bg-surface rounded-full px-4 py-2.5 text-sm text-text outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">{t('common.all')}</option>
            <option value="actifs">{t('common.actifs')}</option>
            <option value="inactifs">{t('common.inactifs')}</option>
          </select>
        </div>
      )}

      {error && (
        <div className="bg-primary-soft text-primary rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-muted text-sm">{t('common.loading')}</div>
      ) : items.length === 0 ? (
        <div className="bg-surface rounded-card p-10 text-center text-muted text-sm">
          {t('employes.aucun')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              onEdit={() => openEdit(u)}
              onToggle={() => handleToggle(u)}
              onReset={() => handleReset(u)}
            />
          ))}
        </div>
      )}

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between bg-surface rounded-card px-4 py-3 text-sm">
          <button
            type="button"
            disabled={meta.current_page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="bg-chip text-text rounded-lg px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('common.precedent')}
          </button>
          <span className="text-muted">
            {t('common.page_sur', { x: meta.current_page, y: meta.last_page })}
          </span>
          <button
            type="button"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="bg-chip text-text rounded-lg px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('common.suivant')}
          </button>
        </div>
      )}

      <UserFormModal
        open={formOpen}
        mode={formMode}
        user={editing}
        onClose={() => setFormOpen(false)}
        onSaved={async (_, opts) => {
          await load()
          if (!opts?.skipClose) setFormOpen(false)
        }}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => load()}
      />

      {resetPwd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-text/40" onClick={() => setResetPwd(null)} />
          <div className="relative bg-surface rounded-card w-full max-w-md p-6 shadow-lg space-y-4">
            <h2 className="font-poppins text-lg text-text">{t('employes.reset_password')}</h2>
            <p className="text-sm text-text">
              {t('employes.temp_password')} — {resetPwd.user.prenom} {resetPwd.user.nom}
            </p>
            <div className="bg-bg rounded-lg px-3 py-2">
              <code className="font-poppins text-lg text-primary break-all">
                {resetPwd.temp_password}
              </code>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setResetPwd(null)}
                className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium"
              >
                {t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
