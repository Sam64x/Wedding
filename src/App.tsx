import guestProgram from './config/guest-program.json'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import seal from './assets/wax-seal.svg'
import envelope from './assets/envelope.svg'
import heart from './assets/heart.png'
import { dateFormatter, eventDate, photoUrl, rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import type { Photo } from './config/wedding'
import { Rsvp } from './Rsvp'
import { Carousel } from './Carousel'

const names = [wedding.couple.firstName?.trim(), wedding.couple.secondName?.trim()]
const hasNames = Boolean(names[0] && names[1])
const dateText = eventDate ? dateFormatter.format(eventDate) : ''
const shortDate = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: wedding.timeZone,
})
const couplePhotos = [wedding.photos.coupleHero, ...wedding.photos.coupleStory].filter((photo): photo is Photo => Boolean(photo))
const venuePhotos: (Photo & { thumbnail?: string })[] = [
  { file: 'crystal-garden-panorama.webp', width: 1680, height: 1120, alt: 'Панорамный зал Crystal Garden со стеклянной крышей и видом на воду' },
  { file: 'crystal-garden-facade-large.webp', thumbnail: 'crystal-garden-facade.webp', width: 1920, height: 1280, alt: 'Стеклянный фасад и белая пергола в саду' },
  { file: 'crystal-garden-staircase-large.webp', thumbnail: 'crystal-garden-staircase.jpeg', width: 1641, height: 1095, alt: 'Парадная лестница зала с цветочными гирляндами' },
  { file: 'crystal-garden-shore-large.webp', thumbnail: 'crystal-garden-shore.webp', width: 1500, height: 999, alt: 'Вид с берега на павильон и площадку у воды' },
  { file: 'crystal-garden-terrace.webp', width: 1152, height: 768, alt: 'Терраса у воды с белой беседкой в цветах' },
]
const showStory = Boolean(wedding.story || couplePhotos.length || import.meta.env.DEV)
const navigation = [
  { section: 'invitation', label: 'Приглашение' },
  ...(eventDate ? [{ section: 'date', label: 'Дата' }] : []),
  ...(showStory ? [{ section: 'story', label: 'История' }] : []),
  { section: 'venue', label: 'Место' },
  ...(guestProgram.length ? [{ section: 'schedule', label: 'Программа' }] : []),
  { section: 'dress-code', label: 'Дресс-код' },
  { section: 'details', label: 'Детали' },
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
        <SectionLink section="invitation" className="wordmark" aria-label="В начало приглашения">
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

function Envelope() {
  const initials = names.map((name) => Array.from(name ?? '')[0]).join('')
  return (
    <span className="envelope" aria-hidden="true">
      <span className="envelope-back" />
      <span className="envelope-letter">
        <span className="divider" />
        <em>Приглашение</em>
      </span>
      <svg className="envelope-pocket" viewBox="0 0 760 490">
        <defs>
          <linearGradient id="envelope-sides" x2="0" y2="1">
            <stop stopColor="#792534" />
            <stop offset="1" stopColor="#4A101B" />
          </linearGradient>
          <linearGradient id="envelope-front" x2=".2" y2="1">
            <stop stopColor="#7E2937" />
            <stop offset="1" stopColor="#581825" />
          </linearGradient>
        </defs>
        <path d="M16 16 380 266 744 16V462A12 12 0 0 1 732 474H28A12 12 0 0 1 16 462Z" fill="url(#envelope-sides)" />
        <path d="M20 470 364 226Q380 214 396 226L740 470A12 12 0 0 1 732 474H28A12 12 0 0 1 20 470Z" fill="url(#envelope-front)" />
        <path d="M20 470 364 226Q380 214 396 226L740 470" fill="none" stroke="#ECBEB1" strokeOpacity=".23" strokeWidth="2" />
      </svg>
      <img className="envelope-flap" src={envelope} width="760" height="490" alt="" draggable="false" />
      <span className="envelope-seal">
        <img src={seal} width="160" height="160" alt="" draggable="false" />
        {hasNames && <span>{initials}</span>}
      </span>
    </span>
  )
}

function Cover({ onOpen }: { onOpen: () => void }) {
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
        <span className="botanical cover-leaves" aria-hidden="true" />
        <div className="cover-copy">
          <p className="eyebrow">Свадебное приглашение</p>
          <h1 id="cover-title">
            {hasNames ? <>{names[0]} <i>&amp;</i> {names[1]}</> : 'Приглашаем на свадьбу'}
          </h1>
        </div>
        <button type="button" className="cover-open" aria-disabled={opening || undefined} onClick={open}>
          <Envelope />
          <span className="button button-primary">Открыть приглашение</span>
        </button>
      </div>
    </main>
  )
}

function Heart({ className }: { className: string }) {
  return <img className={className} src={heart} width="1254" height="1254" alt="" decoding="async" />
}

function WeddingCalendar({ date }: { date: Date }) {
  const isoDay = new Intl.DateTimeFormat('sv-SE', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: wedding.timeZone,
  }).format(date)
  const localDay = new Date(`${isoDay}T00:00:00Z`)
  const weddingWeekday = (localDay.getUTCDay() + 6) % 7
  const month = new Intl.DateTimeFormat(wedding.locale, { month: 'long', timeZone: 'UTC' }).format(localDay)
  const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

  return <section className="wedding-calendar" id="date" aria-labelledby="calendar-title" tabIndex={-1}>
    <h2 id="calendar-title">{"2027 " + month}</h2>
    <table aria-label={`Неделя свадьбы. ${dateText}`}>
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
  if (!seconds) return null
  return <section className="countdown-section section" id="countdown" aria-labelledby="countdown-title" tabIndex={-1}>
    <div className="top-cosmos" aria-hidden="true" />
    <h2 id="countdown-title">До свадьбы осталось</h2>
    <dl className="countdown">
      {units.map((unit, index) => {
        const group = plural.select(unit)
        return <div key={index}><dt>{timeLabels[index][group === 'one' ? 0 : group === 'few' ? 1 : 2]}</dt><dd>{String(unit).padStart(2, '0')}</dd></div>
      })}
    </dl>
  </section>
}

function VenueGallery() {
  const [active, setActive] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const count = venuePhotos.length
  const move = (step: number) => setActive(index => (index + step + count) % count)

  return <div className="venue-photos" role="group" aria-label="Фотографии Crystal Garden"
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
        return <button type="button" key={slot} aria-label={'Показать фото: ' + photo.alt} onClick={() => setActive(index)}>
          <img src={photoUrl(photo.thumbnail ?? photo.file)} alt="" loading="lazy" draggable={false} />
        </button>
      })}
    </div>
  </div>
}

const shades = [
  { name: 'Бордовый', color: wedding.palette.burgundy, file: 'burgundy', men: 'Бордовый пиджак', women: 'Бордовое платье' },
  { name: 'Пыльная роза', color: wedding.palette.wine, file: 'dusty-rose', men: 'Костюм оттенка пыльной розы', women: 'Платье оттенка пыльной розы' },
  { name: 'Нежно-розовый', color: wedding.palette.rose, file: 'blush', men: 'Нежно-розовый пиджак', women: 'Нежно-розовое платье' },
  { name: 'Оливковый', color: wedding.palette.forest, file: 'olive', men: 'Оливковый костюм', women: 'Оливковое платье' },
  { name: 'Слоновая кость', color: wedding.palette.ivory, file: 'ivory', men: 'Костюм цвета слоновой кости', women: 'Топ и брюки цвета слоновой кости' },
]

export function App() {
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
          <h1 id="invitation-title">Дорогие наши<br />родные и друзья!</h1>
          <p>В нашей жизни наступает особенный день. Мы приглашаем вас разделить с нами свадебное торжество{eventDate ? ', которое состоится' : '.'}</p>
          {detailsMissing && <p className="configuration-note">Некоторые детали приглашения ещё уточняются.</p>}
          {eventDate && <time className="invitation-date" dateTime={eventDate.toISOString()}>{shortDate.format(eventDate)}</time>}
        </div>
        {eventDate && <WeddingCalendar date={eventDate} />}
      </section>
      <section className="venue section" id="venue" aria-labelledby="venue-title" tabIndex={-1}>
        <div className="top-cosmos" aria-hidden="true" />
        <div className="venue-inner">
          <div className="venue-heading">
            <h2 id="venue-title">Место нашей встречи</h2>
          </div>
          <div className="venue-info">
            <h3>{wedding.venue.name}</h3>
            <p className="venue-address">{wedding.venue.address}</p>
            <p>{wedding.venue.description}</p>
            {wedding.venue.arrivalInstructions && <p>{wedding.venue.arrivalInstructions}</p>}
            {wedding.venue.parkingInstructions && <p>{wedding.venue.parkingInstructions}</p>}
            <a className="button button-outline" href={wedding.venue.mapUrl} rel="noreferrer" target="_blank">Открыть карту</a>
          </div>
          <VenueGallery />
        </div>
      </section>
      {guestProgram.length > 0 && <section className="schedule section floral-paper" id="schedule" aria-labelledby="schedule-title" tabIndex={-1}>
        <div className="schedule-sheet">
          <h2 id="schedule-title">Программа дня</h2>
          <ol className="timeline">
            {guestProgram.map(({ time, title, description }) => <li key={time}>
              <div className="route-stop">
                <time dateTime={time}>{time}</time>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>)}
          </ol>
        </div>
      </section>}
      <section className="dress-code section" id="dress-code" aria-labelledby="dress-title" tabIndex={-1}>
        <div className="top-cosmos" aria-hidden="true" />
        <h2 id="dress-title">Дресс-код</h2>
        <p>Будем рады, если в своих образах вы поддержите цветовую палитру нашего торжества.</p>
        <Carousel title="Палитра и образы" slides={shades.map(({ name, color, file, men, women }) => ({
          label: name,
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
        <h2 id="details-title">Детали</h2>
        <div className="detail-cards">
          <article className="detail-card detail-card--atmosphere">
            <h3>Атмосфера</h3>
            <p>От всего сердца просим вас воздержаться от криков «Горько» и сохранить атмосферу семейного праздника.</p>
          </article>
          <article className="detail-card detail-card--flowers">
            <h3>Цветы</h3>
            <p>Пожалуйста, не дарите нам живые цветы. Мы не успеем насладиться их красотой до отъезда в свадебное путешествие.</p>
          </article>
          <article className="detail-card detail-card--rsvp">
            <h3>Анкета</h3>
            <p>Просим подтвердить ваше присутствие до 29 апреля 2027 года. Для этого <SectionLink section="rsvp">заполните анкету</SectionLink>.</p>
          </article>
          <article className="detail-card detail-card--little-guests" id="little-guests" aria-labelledby="little-guests-title" tabIndex={-1}>
            <h3 id="little-guests-title">Маленькие гости</h3>
            <p>Мы будем рады видеть на свадьбе и маленьких гостей. Если вы придёте с детьми, пожалуйста, укажите их имена в <SectionLink section="rsvp">анкете</SectionLink>. Так мы сможем всё подготовить к их приходу.</p>
          </article>
        </div>
        {wedding.wishes && <p>{wedding.wishes}</p>}
        {wedding.contacts.length > 0 && <address>{wedding.contacts.map((contact) => <a key={`${contact.label}-${contact.href}`} href={contact.href}>{contact.label} · {contact.value}</a>)}</address>}
      </section>
      {eventDate && <Countdown date={eventDate} />}
      <section className="farewell section" id="farewell" aria-labelledby="farewell-title" tabIndex={-1}>
        <div className="farewell-letter">
          <h2 id="farewell-title">Ждём встречи!</h2>
          <p className="farewell-signature">С любовью, <span>Сёма и Софа</span></p>
          <div className="farewell-flourish" aria-hidden="true"><Heart className="signature-heart" /></div>
        </div>
      </section>
      <Rsvp />
    </main>
    <footer className="footer">
      <span className="divider" aria-hidden="true" />
      <SectionLink section="invitation">{hasNames ? names.join(' & ') : 'До встречи!'}</SectionLink>
      {eventDate && <time dateTime={eventDate.toISOString()}>{dateText}</time>}
    </footer>
  </>
}
