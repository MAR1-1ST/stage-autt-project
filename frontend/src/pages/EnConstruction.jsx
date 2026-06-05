import { useTranslation } from 'react-i18next'

export default function EnConstruction({ titleKey, title }) {
  const { t } = useTranslation()
  const displayTitle = titleKey ? t(titleKey) : title
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-surface rounded-card p-10 w-full max-w-md text-center">
        <h1 className="font-poppins text-2xl text-text mb-2">{displayTitle}</h1>
        <p className="text-muted text-sm">{t('common.en_construction')}</p>
      </div>
    </div>
  )
}
