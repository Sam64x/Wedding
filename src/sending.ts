import { rsvpEndpoint, wedding } from './config/wedding'
import { readLanguage, translations, coupleNames } from './i18n'

const language = readLanguage()
const copy = translations[language]
const key = 'rsvp-send:' + location.hash.slice(1)
const returnUrl = new URL(import.meta.env.BASE_URL, location.origin)
returnUrl.search = location.search
returnUrl.hash = 'rsvp'
const heading = document.querySelector('h1')!
const returnLink = document.querySelector('a')!

document.documentElement.lang = language
document.title = copy.sendingTitle
heading.textContent = copy.sendingStatus
returnLink.textContent = copy.sendingReturn
returnLink.href = returnUrl.href
document.querySelector('.answer i')!.textContent = copy.sendingLabel
const initials = coupleNames(language, wedding.couple).map(name => Array.from(name ?? '')[0])
document.querySelector('.crest span')!.textContent = initials.join(' & ')
document.querySelector('.seal')!.textContent = initials.join('·')

function showReturn() {
  document.body.classList.add('idle')
  heading.textContent = copy.sendingIdle
  returnLink.hidden = false
}

function send() {
  try {
    const saved = sessionStorage.getItem(key)
    if (!saved || !rsvpEndpoint) return showReturn()
    const fields: [string, string][] = JSON.parse(saved)
    const values = new Map(fields)
    document.getElementById('name')!.textContent = values.get('respondentName') ?? ''
    document.querySelector('.decision')!.textContent = values.get('status') === 'yes'
      ? copy.rsvpYes : copy.rsvpNo
    const form = document.createElement('form')
    form.method = 'post'
    form.action = rsvpEndpoint
    for (const [name, value] of fields) {
      const field = document.createElement('input')
      field.type = 'hidden'
      field.name = name
      field.value = value
      form.append(field)
    }
    document.body.append(form)
    document.body.classList.add('sending')
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2400
    const timer = window.setTimeout(() => {
      sessionStorage.removeItem(key)
      form.submit()
    }, duration)
    window.addEventListener('pagehide', () => {
      clearTimeout(timer)
      sessionStorage.removeItem(key)
    }, { once: true })
  } catch {
    showReturn()
  }
}

window.addEventListener('pageshow', event => {
  if (event.persisted) showReturn()
})
requestAnimationFrame(() => requestAnimationFrame(send))
