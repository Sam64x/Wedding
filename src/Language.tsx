import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { wedding } from './config/wedding'
import { coupleNames, readLanguage, translations } from './i18n'
import type { Language } from './i18n'

const LanguageContext = createContext<{
  language: Language
  changeLanguage: (language: Language) => void
}>({ language: 'ru', changeLanguage: () => {} })

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(() => readLanguage())
  const copy = translations[language]

  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.title = copy.weddingInvitation
    document.querySelector('meta[name="description"]')?.setAttribute('content', copy.metaDescription)
  }, [language, copy])

  useEffect(() => {
    const sync = () => setLanguage(readLanguage())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function changeLanguage(next: Language) {
    history.pushState(null, '', languageUrl(next))
    setLanguage(next)
  }

  return <LanguageContext.Provider value={{ language, changeLanguage }}>{children}</LanguageContext.Provider>
}

function languageUrl(language: Language) {
  const url = new URL(location.href)
  url.searchParams.set('lang', language)
  return url
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  return { ...context, copy: translations[context.language], names: coupleNames(context.language, wedding.couple) }
}

const languageOptions = [
  { code: 'ru', name: 'Русский' }, { code: 'en', name: 'English' },
] as const

export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { language, copy, changeLanguage } = useLanguage()
  return <nav className={`language-switch ${className}`} aria-label={copy.languageSwitch}>
    {languageOptions.map(({ code, name }) => <a key={code} href={languageUrl(code).href} lang={code} hrefLang={code}
      aria-current={language === code ? 'true' : undefined} aria-label={name} onClick={(event) => {
        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        if (code !== language) changeLanguage(code)
      }}>{code.toUpperCase()}</a>)}
  </nav>
}
