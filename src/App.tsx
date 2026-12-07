import guestProgram from './config/guest-program.json'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import seal from './assets/wax-seal.svg'
import envelope from './assets/envelope.svg'
import envelopePocket from './assets/envelope-pocket.svg'
import heart from './assets/heart.png'
import { eventDate, photoUrl, rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import type { Photo } from './config/wedding'
import { Rsvp } from './Rsvp'
import { Carousel } from './Carousel'
import { LanguageSwitch, useLanguage } from './Language'
import { dateFormat } from './i18n'
import type { Copy, Language } from './i18n'

const shortDate = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: wedding.timeZone,
})

const hasNames = Boolean(wedding.couple.firstName?.trim() && wedding.couple.secondName?.trim())

const getVenuePhotos = (copy: Copy): (Photo & { thumbnail?: string })[] => [
  { file: 'crystal-garden-panorama.webp', width: 1680, height: 1120, alt: copy.photoPanorama },
  { file: 'crystal-garden-facade-large.webp', thumbnail: 'crystal-garden-facade.webp', width: 1920, height: 1280, alt: copy.photoFacade },
  { file: 'crystal-garden-staircase-large.webp', thumbnail: 'crystal-garden-staircase.jpeg', width: 1641, height: 1095, alt: copy.photoStaircase },
  { file: 'crystal-garden-shore-large.webp', thumbnail: 'crystal-garden-shore.webp', width: 1500, height: 999, alt: copy.photoShore },
  { file: 'crystal-garden-terrace.webp', width: 1152, height: 768, alt: copy.photoTerrace },
]

const getNavigation = (copy: Copy) => [
  { section: 'invitation', label: copy.invitation },
  ...(eventDate ? [{ section: 'date', label: copy.date }] : []),
  { section: 'venue', label: copy.venue },
  ...(guestProgram.length ? [{ section: 'schedule', label: copy.schedule }] : []),
  { section: 'dress-code', label: copy.dressCode },
  { section: 'details', label: copy.details },
  { section: 'rsvp', label: copy.reply },
]

function navigateTo(section: string) {
  const target = document.getElementById(section)
  if (!target) return
  if (location.hash !== `#${section}`) history.pushState(null, '', `#${section}`)
  target.focus({ preventScroll: true })
  target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

function isSimpleClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
}

function SectionLink({ section, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { section: string; children: ReactNode }) {
  return <a {...props} href={`#${section}`} onClick={(event) => {
    props.onClick?.(event)
    if (!isSimpleClick(event) || event.defaultPrevented) return
    event.preventDefault()
    navigateTo(section)
  }}>{children}</a>
}

function Navigation() {
  const { copy, names } = useLanguage()
  const navigation = getNavigation(copy)
  const drawer = useRef<HTMLDialogElement>(null)
  return (
    <header className="site-header">
      <SectionLink className="skip-link button" section="invitation">{copy.skip}</SectionLink>
      <div className="header-inner">
        <SectionLink section="invitation" className="wordmark" aria-label={copy.backToTop}>
          {hasNames ? `${names[0]} & ${names[1]}` : copy.wedding}
        </SectionLink>
        <nav className="nav-inline" aria-label={copy.navigation}>
          {navigation.map(({ section, label }) => <SectionLink section={section} key={section}>{label}</SectionLink>)}
        </nav>
        <div className="header-controls">
          <LanguageSwitch />
          <button className="menu-toggle" type="button" aria-haspopup="dialog" aria-controls="menu"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              drawer.current?.showModal()
            }}><span className="menu-icon" aria-hidden="true" />{copy.menu}</button>
        </div>
      </div>
      <dialog ref={drawer} id="menu" className="drawer" aria-labelledby="menu-title" onClick={(event) => {
        if (event.target === event.currentTarget) drawer.current?.close()
      }}>
        <div className="drawer-content">
          <div className="drawer-top">
            <h2 id="menu-title">{copy.invitation}</h2>
            <button type="button" className="menu-close" autoFocus aria-label={copy.closeMenu} onClick={() => drawer.current?.close()}>×</button>
          </div>
          <nav aria-label={copy.navigation}>
            {navigation.map(({ section, label }) => <a href={`#${section}`} key={section} onClick={(event) => {
              if (!isSimpleClick(event)) return
              event.preventDefault()
              drawer.current?.close()
              requestAnimationFrame(() => navigateTo(section))
            }}>{label}</a>)}
          </nav>
          <span className="botanical drawer-botanical" aria-hidden="true" />
        </div>
      </dialog>
    </header>
  )
}

function Envelope() {
  const { copy, names } = useLanguage()
  const initials = names.map((name) => Array.from(name ?? '')[0]).join('')
  return (
    <span className="envelope" aria-hidden="true">
      <span className="envelope-back" />
      <span className="envelope-letter">
        <span className="divider" />
        <em>{copy.invitation}</em>
      </span>
      <img className="envelope-pocket" src={envelopePocket} width="760" height="490" alt="" draggable="false" />
      <img className="envelope-flap" src={envelope} width="760" height="490" alt="" draggable="false" />
      <span className="envelope-seal">
        <img src={seal} width="160" height="160" alt="" draggable="false" />
        {hasNames && <span>{initials}</span>}
      </span>
    </span>
  )
}

function Cover({ onOpen }: { onOpen: () => void }) {
  const { copy, names } = useLanguage()
  const [opening, setOpening] = useState(false)

  function open() {
    if (opening) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) onOpen()
    else setOpening(true)
  }

  return (
    <main className={`cover${opening ? ' cover-opening' : ''}`} aria-labelledby="cover-title" onAnimationEnd={(event) => {
      if (event.target === event.currentTarget && opening) onOpen()
    }}>
      <div className="cover-frame">
        <LanguageSwitch className="cover-languages" />
        <span className="botanical cover-leaves" aria-hidden="true" />
        <div className="cover-copy">
          <p className="eyebrow">{copy.weddingInvitation}</p>
          <h1 id="cover-title">
            {hasNames ? <>{names[0]} <i>&amp;</i> {names[1]}</> : copy.youreInvited}
          </h1>
        </div>
        <button type="button" className="cover-open" aria-disabled={opening || undefined} onClick={open}>
          <Envelope />
          <span className="button button-primary">{copy.openInvitation}</span>
        </button>
      </div>
    </main>
  )
}

function Heart({ className }: { className: string }) {
  return <img className={className} src={heart} width="1254" height="1254" alt="" decoding="async" />
}

function WeddingCalendar({ date }: { date: Date }) {
  const { language, copy } = useLanguage()
  const dateText = dateFormat(language, wedding.timeZone).format(date)
  const isoDay = new Intl.DateTimeFormat('sv-SE', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: wedding.timeZone,
  }).format(date)
  const localDay = new Date(`${isoDay}T00:00:00Z`)
  const weddingWeekday = (localDay.getUTCDay() + 6) % 7
  const month = new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' }).format(localDay)
  const weekdays = language === 'ru' ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return <section className="wedding-calendar" id="date" aria-labelledby="calendar-title" tabIndex={-1}>
    <h2 id="calendar-title">{language === 'ru' ? localDay.getUTCFullYear() + ' ' + month : month + ' ' + localDay.getUTCFullYear()}</h2>
    <table aria-label={`${copy.weddingWeek} ${dateText}`}>
      <thead><tr>{weekdays.map((day) => <th scope="col" key={day}>{day}</th>)}</tr></thead>
      <tbody><tr>{weekdays.map((day, index) => {
        const calendarDay = new Date(localDay)
        calendarDay.setUTCDate(localDay.getUTCDate() + index - weddingWeekday)
        return <td key={day}>
          <time dateTime={calendarDay.toISOString().slice(0, 10)}>{calendarDay.getUTCDate()}</time>
          {index === weddingWeekday && <Heart className="calendar-heart" />}
        </td>
      })}</tr></tbody>
    </table>
    <span className="calendar-note" lang="en">Save the date</span>
  </section>
}

const plurals = { ru: new Intl.PluralRules('ru'), en: new Intl.PluralRules('en') }
const timeLabels: Record<Language, string[][]> = {
  ru: [
    ['день', 'дня', 'дней'], ['час', 'часа', 'часов'], ['минута', 'минуты', 'минут'], ['секунда', 'секунды', 'секунд'],
  ],
  en: [['day', 'days', 'days'], ['hour', 'hours', 'hours'], ['minute', 'minutes', 'minutes'], ['second', 'seconds', 'seconds']],
}

function Countdown({ date }: { date: Date }) {
  const { language, copy } = useLanguage()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (date.getTime() <= Date.now()) return
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= date.getTime()) window.clearInterval(timer)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [date])

  const seconds = Math.max(0, Math.ceil((date.getTime() - now) / 1000))
  const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
  if (!seconds) return null
  return <section className="countdown-section section" id="countdown" aria-labelledby="countdown-title" tabIndex={-1}>
    <div className="top-cosmos" aria-hidden="true" />
    <h2 id="countdown-title">{copy.countdown}</h2>
    <dl className="countdown">
      {units.map((unit, index) => {
        const group = plurals[language].select(unit)
        return <div key={index}><dt>{timeLabels[language][index][group === 'one' ? 0 : group === 'few' ? 1 : 2]}</dt><dd>{String(unit).padStart(2, '0')}</dd></div>
      })}
    </dl>
  </section>
}

function VenueGallery() {
  const { copy } = useLanguage()
  const venuePhotos = getVenuePhotos(copy)
  const [active, setActive] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const count = venuePhotos.length
  const move = (step: number) => setActive(index => (index + step + count) % count)

  return <div className="venue-photos" role="group" aria-label={copy.venuePhotos}
    onTouchStart={({ touches }) => {
      swiped.current = false
      start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null
    }}
    onTouchCancel={() => { start.current = null }}
    onTouchEnd={({ changedTouches }) => {
      if (!start.current) return
      const dx = changedTouches[0].clientX - start.current.x
      const dy = changedTouches[0].clientY - start.current.y
      start.current = null
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy)) {
        swiped.current = true
        move(dx < 0 ? 1 : -1)
      }
    }}
    onClickCapture={event => {
      if (swiped.current && event.detail > 0) event.stopPropagation()
      swiped.current = false
    }}
    onPointerDown={() => { swiped.current = false }}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
    <div className="venue-feature" aria-live="polite">
      {venuePhotos.map((photo, index) => <img key={photo.file} src={photoUrl(photo.file)}
        alt={photo.alt} width={photo.width} height={photo.height} loading="lazy"
        aria-hidden={index !== active} draggable={false} />)}
    </div>
    <div className="venue-thumbnails">
      {Array.from({ length: count - 1 }, (_, slot) => {
        const index = (active + slot + 1) % count
        const photo = venuePhotos[index]
        return <button type="button" key={slot} aria-label={copy.showPhoto + photo.alt} onClick={() => setActive(index)}>
          <img src={photoUrl(photo.thumbnail ?? photo.file)} alt="" loading="lazy" draggable={false} />
        </button>
      })}
    </div>
  </div>
}

const getShades = (copy: Copy) => [
  { name: copy.burgundy, color: wedding.palette.burgundy, file: 'burgundy', men: copy.burgundyMen, women: copy.burgundyWomen },
  { name: copy.dustyRose, color: wedding.palette.wine, file: 'dusty-rose', men: copy.dustyRoseMen, women: copy.dustyRoseWomen },
  { name: copy.blush, color: wedding.palette.rose, file: 'blush', men: copy.blushMen, women: copy.blushWomen },
  { name: copy.olive, color: wedding.palette.forest, file: 'olive', men: copy.oliveMen, women: copy.oliveWomen },
  { name: copy.ivory, color: wedding.palette.ivory, file: 'ivory', men: copy.ivoryMen, women: copy.ivoryWomen },
]

export function App() {
  const { language, copy, names } = useLanguage()
  const dateText = eventDate ? dateFormat(language, wedding.timeZone).format(eventDate) : ''
  const [opened, setOpened] = useState(false)
  useLayoutEffect(() => {
    if (!opened) return
    const anchor = document.getElementById(location.hash.slice(1))
    const target = anchor ?? document.getElementById('invitation')
    target?.focus({ preventScroll: true })
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [opened])

  if (!opened) return <Cover onOpen={() => setOpened(true)} />

  const detailsMissing = !hasNames || !eventDate || !rsvpDeadline || !rsvpEndpoint
  return <>
    <Navigation />
    <main>
      <section className="invitation section" id="invitation" aria-labelledby="invitation-title" tabIndex={-1}>
        <div className="invitation-copy">
          <span className="stitched-corners" aria-hidden="true"><span /><span /><span /><span /></span>
          <h1 id="invitation-title">{copy.greetingFirst}<br />{copy.greetingSecond}</h1>
          <p>{copy.inviteBody}{eventDate ? copy.inviteDateSuffix : '.'}</p>
          {detailsMissing && <p className="configuration-note">{copy.detailsPending}</p>}
          {eventDate && <time className="invitation-date" dateTime={eventDate.toISOString()}>{language === 'ru' ? shortDate.format(eventDate) : dateText}</time>}
        </div>
        {eventDate && <WeddingCalendar date={eventDate} />}
      </section>
      <section className="venue section" id="venue" aria-labelledby="venue-title" tabIndex={-1}>
        <div className="top-cosmos" aria-hidden="true" />
        <div className="venue-inner">
          <div className="venue-heading">
            <h2 id="venue-title">{copy.venueTitle}</h2>
          </div>
          <div className="venue-info">
            <h3>{wedding.venue.name}</h3>
            <p className="venue-address">{language === 'ru' ? wedding.venue.address : copy.venueAddress}</p>
            <p>{language === 'ru' ? wedding.venue.description : copy.venueDescription}</p>
            {wedding.venue.arrivalInstructions && <p>{wedding.venue.arrivalInstructions}</p>}
            {wedding.venue.parkingInstructions && <p>{wedding.venue.parkingInstructions}</p>}
            <a className="button button-outline" href={wedding.venue.mapUrl} rel="noreferrer" target="_blank">{copy.openMap}</a>
          </div>
          <VenueGallery />
        </div>
      </section>
      {guestProgram.length > 0 && <section className="schedule section floral-paper" id="schedule" aria-labelledby="schedule-title" tabIndex={-1}>
        <div className="schedule-sheet">
          <h2 id="schedule-title">{copy.scheduleTitle}</h2>
          <ol className="timeline">
            {guestProgram.map(({ time, title, description }) => <li key={time}>
              <div className="route-stop">
                <time dateTime={time}>{time}</time>
                <h3>{title[language]}</h3>
                <p>{description[language]}</p>
              </div>
            </li>)}
          </ol>
        </div>
      </section>}
      <section className="dress-code section" id="dress-code" aria-labelledby="dress-title" tabIndex={-1}>
        <div className="top-cosmos" aria-hidden="true" />
        <h2 id="dress-title">{copy.dressCode}</h2>
        <p>{copy.dressIntro}</p>
        <Carousel title={copy.paletteAndOutfits} slides={getShades(copy).map(({ name, color, file, men, women }) => ({
          label: name,
          color,
          content: <article className="color-card">
            <header className="color-card-header">
              <span style={{ backgroundColor: color }} aria-hidden="true" />
              <h3>{name}</h3>
            </header>
            <figure className="outfit">
              <img src={photoUrl(`men-${file}.webp`)} alt={men} width="543" height="724" loading="lazy" decoding="async" draggable={false} />
            </figure>
            <figure className="outfit">
              <img src={photoUrl(`women-${file}.webp`)} alt={women} width="543" height="724" loading="lazy" decoding="async" draggable={false} />
            </figure>
          </article>,
        }))} />
      </section>
      <section className="details section floral-paper" id="details" aria-labelledby="details-title" tabIndex={-1}>
        <h2 id="details-title">{copy.details}</h2>
        <div className="detail-cards">
          <article className="detail-card detail-card--atmosphere">
            <h3>{copy.atmosphere}</h3>
            <p>{copy.atmosphereBody}</p>
          </article>
          <article className="detail-card detail-card--flowers">
            <h3>{copy.flowers}</h3>
            <p>{copy.flowersBody}</p>
          </article>
          <article className="detail-card detail-card--little-guests" id="little-guests" aria-labelledby="little-guests-title" tabIndex={-1}>
            <h3 id="little-guests-title">{copy.littleGuests}</h3>
            <p>{copy.littleGuestsBody}</p>
          </article>
          <article className="detail-card detail-card--rsvp">
            <h3>{copy.questionnaire}</h3>
            <p>{copy.questionnaireDeadline}</p>
            <SectionLink section="rsvp" className="button button-primary detail-cta">{copy.questionnaireButton}</SectionLink>
          </article>

        </div>
        {wedding.wishes && <p>{wedding.wishes}</p>}
        {wedding.contacts.length > 0 && <address>{wedding.contacts.map((contact) => <a key={`${contact.label}-${contact.href}`} href={contact.href}>{contact.label} · {contact.value}</a>)}</address>}
      </section>
      {eventDate && <Countdown date={eventDate} />}
      <section className="farewell section" id="farewell" aria-labelledby="farewell-title" tabIndex={-1}>
        <div className="farewell-letter">
          <h2 id="farewell-title">{copy.farewell}</h2>
          <p className="farewell-signature">{copy.withLove} <span>{copy.signature}</span></p>
          <div className="farewell-flourish" aria-hidden="true"><Heart className="signature-heart" /></div>
        </div>
      </section>
      <Rsvp />
    </main>
    <footer className="footer">
      <span className="divider" aria-hidden="true" />
      <SectionLink section="invitation">{hasNames ? names.join(' & ') : copy.seeYou}</SectionLink>
      {eventDate && <time dateTime={eventDate.toISOString()}>{dateText}</time>}
    </footer>
  </>
}
