import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export default function useDirection() {
  const { i18n } = useTranslation()

  useEffect(() => {
    const apply = (lng) => {
      const dir = lng === 'ar' ? 'rtl' : 'ltr'
      document.documentElement.dir = dir
      document.documentElement.lang = lng
    }
    apply(i18n.language)
    i18n.on('languageChanged', apply)
    return () => i18n.off('languageChanged', apply)
  }, [i18n])
}
