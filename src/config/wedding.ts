import defaults from '../../config/wedding.example.json'
import overrides from '../../config/wedding.json'

export type Photo = {
  file: string
  alt: string
  width: number
  height: number
  variants?: { file: string; width: number }[]
}

type WeddingConfig = {
  locale: string
  timeZone: string
  couple: { firstName: string | null; secondName: string | null }
  event: { dateTime: string | null; rsvpDeadline: string | null }
  venue: Omit<typeof defaults.venue, 'arrivalInstructions' | 'parkingInstructions'> & {
    arrivalInstructions: string | null
    parkingInstructions: string | null
  }
  schedule: { time: string; title: string; description?: string }[]
  story?: string
  photos: {
    coupleHero: Photo | null
    coupleStory: Photo[]
    venueExterior: Photo | null
    venueInterior: Photo | null
    venueCeremony: Photo | null
  }
  contacts: { label: string; value: string; href: string }[]
  wishes: string | null
  rsvp: { endpoint: string | null; allowChildren: boolean | null }
  palette: typeof defaults.palette
}

type WeddingOverrides = Partial<Omit<WeddingConfig, 'couple' | 'event' | 'venue' | 'photos' | 'rsvp' | 'palette'>> & {
  couple?: Partial<WeddingConfig['couple']>
  event?: Partial<WeddingConfig['event']>
  venue?: Partial<WeddingConfig['venue']>
  photos?: Partial<WeddingConfig['photos']>
  rsvp?: Partial<WeddingConfig['rsvp']>
  palette?: Partial<WeddingConfig['palette']>
}

const changes: WeddingOverrides = overrides

export const wedding: WeddingConfig = {
  ...defaults,
  ...changes,
  couple: { ...defaults.couple, ...changes.couple },
  event: { ...defaults.event, ...changes.event },
  venue: { ...defaults.venue, ...changes.venue },
  photos: { ...defaults.photos, ...changes.photos },
  rsvp: { ...defaults.rsvp, ...changes.rsvp },
  palette: { ...defaults.palette, ...changes.palette },
}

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

export const dateFormatter = new Intl.DateTimeFormat(wedding.locale, {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: wedding.timeZone,
})

export const deadlineFormatter = new Intl.DateTimeFormat(wedding.locale, {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: wedding.timeZone,
})

const localEndpoint = import.meta.env.DEV ? import.meta.env.VITE_RSVP_ENDPOINT : undefined
const endpoint = (localEndpoint || wedding.rsvp.endpoint || import.meta.env.VITE_RSVP_ENDPOINT || '').trim()
export const rsvpEndpoint = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint) ? endpoint : null

export function photoUrl(file: string) {
  return `${import.meta.env.BASE_URL}photos/${file.split('/').map(encodeURIComponent).join('/')}`
}
