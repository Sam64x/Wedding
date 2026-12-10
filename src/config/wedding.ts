import config from '../../config/wedding.json'

export type Photo = {
  file: string
  alt: string
  width: number
  height: number
}

export const wedding = config

const moscowDate = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?\+03:00$/

function parseDate(value: string | null) {
  const parts = value?.match(moscowDate)
  if (!parts) return null
  const localTime = `${parts[1]}:${parts[2] ?? '00'}`
  const moscowAsUtc = Date.parse(`${localTime}Z`)
  if (!Number.isFinite(moscowAsUtc) || new Date(moscowAsUtc).toISOString().slice(0, 19) !== localTime) return null
  return new Date(moscowAsUtc - 3 * 60 * 60 * 1000)
}

export const eventDate = parseDate(wedding.event.dateTime)
const configuredDeadline = parseDate(wedding.event.rsvpDeadline)
export const rsvpDeadline = configuredDeadline && (!eventDate || configuredDeadline <= eventDate) ? configuredDeadline : null

const localEndpoint = import.meta.env.DEV ? import.meta.env.VITE_RSVP_ENDPOINT : undefined
const endpoint = (localEndpoint || wedding.rsvp.endpoint || import.meta.env.VITE_RSVP_ENDPOINT || '').trim()
export const rsvpEndpoint = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint) ? endpoint : null

export function photoUrl(file: string) {
  return `${import.meta.env.BASE_URL}photos/${file.split('/').map(encodeURIComponent).join('/')}`
}
