import { rsvpEndpoint } from './config/wedding'

const key = 'rsvp-send:' + location.hash.slice(1)

function showReturn() {
  document.body.classList.add('idle')
  document.querySelector('h1')!.textContent = 'Чтобы отправить ответ, откройте приглашение'
  document.querySelector('a')!.hidden = false
}

function send() {
  try {
    const saved = sessionStorage.getItem(key)
    if (!saved || !rsvpEndpoint) return showReturn()
    const fields: [string, string][] = JSON.parse(saved)
    const values = new Map(fields)
    document.getElementById('name')!.textContent = values.get('respondentName') ?? ''
    document.querySelector('.decision')!.textContent = values.get('status') === 'yes'
      ? 'С радостью приду' : 'К сожалению, не смогу'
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
