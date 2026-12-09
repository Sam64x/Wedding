import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../config/design-tokens.css'
import './styles.css'
import { App } from './App'
import { LanguageProvider } from './Language'
import { coupleNames, readLanguage, translations } from './i18n'
import { wedding } from './config/wedding'

const root = createRoot(document.getElementById('root')!)
const language = readLanguage()
const copy = translations[language]
const names = coupleNames(language, wedding.couple)

void Promise.allSettled([
  ...(language === 'en' ? [document.fonts.load('1rem "Marck Script"', 'Wedding')] : []),
  document.fonts.load('600 1rem Manrope', `${copy.weddingInvitation} ${copy.openInvitation} RU EN`),
  document.fonts.load('500 1rem "Cormorant Garamond"', names.filter(Boolean).join(' ') || copy.youreInvited),
  document.fonts.load('600 1rem "Cormorant Garamond"', names.map(name => Array.from(name ?? '')[0]).join('')),
  document.fonts.load('1rem "Amsterdam Handwriting"', `& ${copy.invitation}`),
]).then(() => root.render(<StrictMode><LanguageProvider><App /></LanguageProvider></StrictMode>))
