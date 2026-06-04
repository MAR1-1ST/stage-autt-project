import { useTranslation } from 'react-i18next'

export default function LangSwitcher() {
  const { i18n } = useTranslation()
  const current = i18n.language?.startsWith('ar') ? 'ar' : 'fr'

  const btn = (active) =>
    [
      'px-3 py-1 text-xs font-medium rounded-full transition-colors',
      active ? 'bg-primary text-white' : 'text-muted hover:text-text',
    ].join(' ')

  return (
    <div className="flex items-center bg-surface rounded-full p-1">
      <button
        type="button"
        onClick={() => i18n.changeLanguage('fr')}
        className={btn(current === 'fr')}
        aria-label="Français"
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => i18n.changeLanguage('ar')}
        className={btn(current === 'ar')}
        aria-label="العربية"
      >
        ع
      </button>
    </div>
  )
}
