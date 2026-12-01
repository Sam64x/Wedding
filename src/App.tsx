import { useEffect, useRef, useState } from 'react'
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import seal from './assets/wax-seal.svg'
import envelope from './assets/envelope.svg'
import { dateFormatter, eventDate, photoUrl, rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import type { Photo } from './config/wedding'
import { Rsvp } from './Rsvp'

const names = [wedding.couple.firstName?.trim(), wedding.couple.secondName?.trim()]
const hasNames = Boolean(names[0] && names[1])
const dateText = eventDate ? dateFormatter.format(eventDate) : ''
const couplePhotos = [wedding.photos.coupleHero, ...wedding.photos.coupleStory].filter((photo): photo is Photo => Boolean(photo))
const venuePhotos = [wedding.photos.venueInterior, wedding.photos.venueExterior, wedding.photos.venueCeremony].filter((photo): photo is Photo => Boolean(photo))
const showStory = Boolean(wedding.story || couplePhotos.length || import.meta.env.DEV)
const showDetails = Boolean(wedding.wishes || wedding.contacts.length)
const navigation = [
  { section: 'invitation', label: 'Приглашение' },
  ...(eventDate ? [{ section: 'date', label: 'Дата' }] : []),
  ...(showStory ? [{ section: 'story', label: 'История' }] : []),
  { section: 'venue', label: 'Место' },
  ...(wedding.schedule.length ? [{ section: 'schedule', label: 'Программа' }] : []),
  { section: 'dress-code', label: 'Дресс-код' },
  ...(showDetails ? [{ section: 'details', label: 'Детали' }] : []),
  { section: 'rsvp', label: 'Ответить' },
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
  const drawer = useRef<HTMLDialogElement>(null)
  return (
    <header className="site-header">
      <SectionLink className="skip-link button" section="invitation">Перейти к приглашению</SectionLink>
      <div className="header-inner">
        <SectionLink section="cover" className="wordmark" aria-label="В начало приглашения">
          {hasNames ? `${names[0]} & ${names[1]}` : 'Свадьба'}
        </SectionLink>
        <nav className="nav-inline" aria-label="Разделы приглашения">
          {navigation.map(({ section, label }) => <SectionLink section={section} key={section}>{label}</SectionLink>)}
        </nav>
        <button className="menu-toggle" type="button" aria-haspopup="dialog" aria-controls="menu"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            drawer.current?.showModal()
          }}><span className="menu-icon" aria-hidden="true" />Меню</button>
      </div>
      <dialog ref={drawer} id="menu" className="drawer" aria-labelledby="menu-title" onClick={(event) => {
        if (event.target === event.currentTarget) drawer.current?.close()
      }}>
        <div className="drawer-content">
          <div className="drawer-top">
            <h2 id="menu-title">Приглашение</h2>
            <button type="button" className="menu-close" autoFocus aria-label="Закрыть меню" onClick={() => drawer.current?.close()}>×</button>
          </div>
          <nav aria-label="Разделы приглашения">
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

function Envelope({ opened }: { opened: boolean }) {
  const initials = names.map((name) => Array.from(name ?? '')[0]).join('')
  return (
    <div className={`envelope${opened ? ' envelope-open' : ''}`} aria-hidden="true">
      <div className="envelope-shadow" />
      <div className="envelope-back" />
      <div className="envelope-letter"><span className="divider" /><em>{hasNames ? names.join(' & ') : 'Приглашение'}</em></div>
      <svg className="envelope-pocket" viewBox="0 0 760 490" fill="none">
        <path d="M16 16L380 288 744 16V466Q744 474 736 474H24Q16 474 16 466Z" fill="#691F2B" />
        <path d="M24 474 380 205 736 474Z" fill="#4A111B" stroke="#A75559" strokeOpacity=".48" />
      </svg>
      <div className="envelope-flap"><img src={envelope} width="760" height="490" alt="" draggable="false" /></div>
      <div className="envelope-seal">
        <img src={seal} width="160" height="160" alt="" draggable="false" />
        {hasNames && <span>{initials}</span>}
      </div>
    </div>
  )
}

function Cover() {
  const [opened, setOpened] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function open() {
    window.clearTimeout(timer.current)
    if (opened || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOpened(true)
      navigateTo('invitation')
      return
    }
    setOpened(true)
    timer.current = window.setTimeout(() => navigateTo('invitation'), 750)
  }

  return (
    <section className="cover" id="cover" aria-labelledby="cover-title" tabIndex={-1}>
      <div className="cover-frame">
        <div className="cover-copy">
          <p className="eyebrow">Свадебное приглашение</p>
          <h1 id="cover-title" className={hasNames || import.meta.env.DEV ? 'cover-names' : undefined}>
            {hasNames || import.meta.env.DEV ? <>{names[0] || 'Имя'} <i>&amp;</i> {names[1] || 'Имя'}</> : 'Приглашаем на свадьбу'}
          </h1>
          <span className="divider cover-divider" aria-hidden="true" />
          {eventDate ? <time className="cover-date" dateTime={eventDate.toISOString()}>{dateText}</time> : import.meta.env.DEV && <p className="cover-date">Дата уточняется</p>}
        </div>
        <div className="cover-art">
          <span className="botanical cover-leaves" aria-hidden="true" />
          <Envelope opened={opened} />
        </div>
        <div className="cover-actions">
          <button type="button" className="button button-primary" onClick={open}>Открыть приглашение</button>
          <SectionLink section="invitation" className="skip-envelope" onClick={() => window.clearTimeout(timer.current)}>Пропустить анимацию</SectionLink>
        </div>
      </div>
    </section>
  )
}

const timeLabels = [
  ['день', 'дня', 'дней'], ['час', 'часа', 'часов'], ['минута', 'минуты', 'минут'], ['секунда', 'секунды', 'секунд'],
]
const plural = new Intl.PluralRules('ru')

function Countdown({ date }: { date: Date }) {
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
  return <section className="date-section section" id="date" aria-labelledby="date-title" tabIndex={-1}>
    <span className="eyebrow">День свадьбы</span>
    <h2 id="date-title"><time dateTime={date.toISOString()}>{dateText}</time></h2>
    {seconds > 0 && <dl className="countdown">
      {units.map((unit, index) => {
        const group = plural.select(unit)
        return <div key={index}><dt>{timeLabels[index][group === 'one' ? 0 : group === 'few' ? 1 : 2]}</dt><dd>{String(unit).padStart(2, '0')}</dd></div>
      })}
    </dl>}
  </section>
}

function Gallery({ photos, className = '' }: { photos: Photo[]; className?: string }) {
  return <div className={`gallery ${className}`}>
    {photos.map((photo) => <figure key={photo.file} style={{ aspectRatio: photo.width / photo.height }}>
      <img src={photoUrl(photo.file)} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async"
        srcSet={photo.variants?.map(({ file, width }) => `${photoUrl(file)} ${width}w`).join(', ')} sizes="(max-width: 700px) 90vw, 560px" />
    </figure>)}
  </div>
}

const shades = [
  { name: 'Бордовый', color: wedding.palette.burgundy },
  { name: 'Пыльная роза', color: wedding.palette.wine },
  { name: 'Нежно-розовый', color: wedding.palette.rose },
  { name: 'Оливковый', color: wedding.palette.forest },
  { name: 'Слоновая кость', color: wedding.palette.ivory },
]

const outfits = [
  { title: 'Женские образы', alt: 'Три вечерних платья в бордовом, пыльно-розовом и нежно-розовом цветах' },
  { title: 'Мужские образы', alt: 'Оливковый костюм, бордовый пиджак и светлый костюм цвета слоновой кости' },
]

export function App() {
  useEffect(() => {
    const anchor = location.hash.slice(1)
    if (!anchor) return
    const frame = requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [])

  const detailsMissing = !hasNames || !eventDate || !rsvpDeadline || !rsvpEndpoint
  return <>
    <Navigation />
    <main>
      <Cover />
      <section className="invitation section" id="invitation" aria-labelledby="invitation-title" tabIndex={-1}>
        <div className="invitation-inner">
          <span className="botanical invitation-leaves" aria-hidden="true" />
          <h2 id="invitation-title">Дорогие наши<br />родные и друзья!</h2>
          <p>В нашей жизни наступает особенный день, и мы хотим разделить его с вами. Будем счастливы видеть вас на нашей свадьбе и вместе создать воспоминания, которые останутся с нами навсегда.</p>
          {detailsMissing && <p className="configuration-note">Некоторые детали приглашения ещё уточняются.</p>}
          <span className="divider" aria-hidden="true" />
        </div>
      </section>
      {eventDate && <Countdown date={eventDate} />}
      {showStory && <section className="story section" id="story" aria-labelledby="story-title" tabIndex={-1}>
        <h2 id="story-title">Наша история</h2>
        {wedding.story && <p>{wedding.story}</p>}
        {couplePhotos.length ? <Gallery photos={couplePhotos} /> : import.meta.env.DEV && !wedding.story && <p className="photo-placeholder">Здесь появятся фотографии и история пары.</p>}
      </section>}
      <section className="venue section" id="venue" aria-labelledby="venue-title" tabIndex={-1}>
        <div className="venue-inner">
          <div className="venue-heading">
            <h2 id="venue-title">Место нашей встречи</h2>
            <span className="divider" aria-hidden="true" />
          </div>
          <div className="venue-info">
            <h3>{wedding.venue.name}</h3>
            <p className="venue-address">{wedding.venue.address}</p>
            <p>{wedding.venue.description}</p>
            {wedding.venue.arrivalInstructions && <p>{wedding.venue.arrivalInstructions}</p>}
            {wedding.venue.parkingInstructions && <p>{wedding.venue.parkingInstructions}</p>}
            <a className="button button-outline" href={wedding.venue.mapUrl} rel="noreferrer" target="_blank">Открыть карту</a>
          </div>
          {venuePhotos.length ? <Gallery photos={venuePhotos} className="venue-photos" /> : import.meta.env.DEV && <p className="photo-placeholder venue-photos">Здесь появятся согласованные фотографии площадки.</p>}
          {venuePhotos.length > 0 && <a className="venue-photo-credit" href={wedding.venue.website} rel="noreferrer" target="_blank">Фото Crystal Garden</a>}
        </div>
      </section>
      {wedding.schedule.length > 0 && <section className="schedule section" id="schedule" aria-labelledby="schedule-title" tabIndex={-1}>
        <h2 id="schedule-title">Программа дня</h2>
        <ol className="timeline">{wedding.schedule.map(({ time, title, description }, index) => <li key={`${time}-${index}`}>
          <time dateTime={time}>{time}</time><div><h3>{title}</h3>{description && <p>{description}</p>}</div>
        </li>)}</ol>
      </section>}
      <section className="dress-code section" id="dress-code" aria-labelledby="dress-title" tabIndex={-1}>
        <h2 id="dress-title">Дресс-код</h2>
        <p>Будем рады, если в своих образах вы поддержите цветовую палитру нашего торжества.</p>
        <ul className="swatches">{shades.map(({ name, color }) => <li key={name}><span style={{ backgroundColor: color }} aria-hidden="true" />{name}</li>)}</ul>
        <div className="outfit-examples">
          {outfits.map(({ title, alt }) => <figure key={title}>
            <div className="outfit-photo"><img src={photoUrl('dress-code.webp')} alt={alt} width="1536" height="1024" loading="lazy" decoding="async" /></div>
            <figcaption>{title}</figcaption>
          </figure>)}
        </div>
      </section>
      {showDetails && <section className="details section" id="details" aria-labelledby="details-title" tabIndex={-1}>
        <h2 id="details-title">Детали</h2>
        {wedding.wishes && <p>{wedding.wishes}</p>}
        {wedding.contacts.length > 0 && <address>{wedding.contacts.map((contact) => <a key={`${contact.label}-${contact.href}`} href={contact.href}>{contact.label} · {contact.value}</a>)}</address>}
      </section>}
      <Rsvp />
    </main>
    <footer className="footer">
      <span className="divider" aria-hidden="true" />
      <SectionLink section="cover">{hasNames ? names.join(' & ') : 'До встречи!'}</SectionLink>
      {eventDate && <time dateTime={eventDate.toISOString()}>{dateText}</time>}
    </footer>
  </>
}
