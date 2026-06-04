import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard,
  Bell,
  Calendar,
  Users,
  FileText,
  Clock,
  AlertCircle,
  Network,
  BarChart3,
  History,
  Settings,
  Search,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { notificationsApi } from '../api/client'
import LangSwitcher from '../components/LangSwitcher'

const GROUPS = [
  {
    labelKey: 'sections.principal',
    items: [
      { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/notifications', labelKey: 'nav.notifications', icon: Bell },
      { to: '/calendrier', labelKey: 'nav.calendrier', icon: Calendar },
    ],
  },
  {
    labelKey: 'sections.gestion',
    items: [
      { to: '/employes', labelKey: 'nav.employes', icon: Users },
      { to: '/conges', labelKey: 'nav.conges', icon: FileText },
      { to: '/pointage', labelKey: 'nav.pointage', icon: Clock },
      { to: '/absences', labelKey: 'nav.absences', icon: AlertCircle },
    ],
  },
  {
    labelKey: 'sections.organisation',
    items: [
      { to: '/structure', labelKey: 'nav.structure', icon: Network },
      { to: '/rapports', labelKey: 'nav.rapports', icon: BarChart3 },
      { to: '/logs', labelKey: 'nav.logs', icon: History },
      { to: '/parametres', labelKey: 'nav.parametres', icon: Settings },
    ],
  },
]

function NavItem({ to, labelKey, icon: Icon, end }) {
  const { t } = useTranslation()
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
          isActive
            ? 'bg-primary-soft text-primary'
            : 'text-text/70 hover:bg-chip',
        ].join(' ')
      }
    >
      <Icon size={18} strokeWidth={2} />
      <span>{t(labelKey)}</span>
    </NavLink>
  )
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [unread, setUnread] = useState(0)

  const refreshUnread = useCallback(async () => {
    try {
      const count = await notificationsApi.unreadCount()
      setUnread(count)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    refreshUnread()
    const id = setInterval(refreshUnread, 30_000)
    const onCustom = () => refreshUnread()
    window.addEventListener('autt:notifications:refresh', onCustom)
    return () => {
      clearInterval(id)
      window.removeEventListener('autt:notifications:refresh', onCustom)
    }
  }, [refreshUnread])

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const initials =
    `${user?.prenom?.[0] ?? ''}${user?.nom?.[0] ?? ''}`.toUpperCase() || 'U'

  return (
    <div className="min-h-screen bg-bg font-inter flex">
      <aside className="w-64 shrink-0 bg-bg px-4 py-6 flex flex-col gap-6">
        <div className="px-3">
          <span className="font-poppins font-bold text-primary text-2xl">AUTT</span>
        </div>

        <nav className="flex-1 flex flex-col gap-6 overflow-y-auto">
          {GROUPS.map((group) => (
            <div key={group.labelKey} className="flex flex-col gap-1">
              <div className="px-3 mb-1 text-muted text-xs uppercase tracking-wide">
                {t(group.labelKey)}
              </div>
              {group.items.map((item) => (
                <NavItem key={item.to} {...item} />
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center px-8 gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute start-4 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              placeholder={t('topbar.search')}
              className="w-full bg-surface rounded-full ps-10 pe-4 py-2.5 text-sm text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex-1" />

          <LangSwitcher />

          <button
            type="button"
            onClick={() => navigate('/notifications')}
            className="relative w-10 h-10 rounded-full bg-surface flex items-center justify-center text-muted hover:text-text"
            aria-label={t('nav.notifications')}
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-poppins font-semibold flex items-center justify-center">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center font-poppins font-semibold text-sm">
              {initials}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="text-sm font-medium text-text/70 hover:text-primary"
            >
              {t('topbar.logout')}
            </button>
          </div>
        </header>

        <main className="flex-1 px-8 py-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
