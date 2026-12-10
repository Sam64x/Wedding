import guestProgram from './config/guest-program.json'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react'
import seal from './assets/wax-seal.svg'
import cosmosOutline from './assets/cosmos-outline.svg?no-inline'
import cosmos from './assets/cosmos-sprig.svg'
import paper from './assets/paper-texture.svg'
import heart from './assets/heart.png'
import farewellBride from './assets/farewell-bride.webp'
import farewellGroom from './assets/farewell-groom.webp'
import farewellHeartOutline from './assets/farewell-heart-outline.svg'
import guestGathering from './assets/timeline/guest-gathering.svg'
import weddingCeremony from './assets/timeline/wedding-ceremony.svg'
import banquet from './assets/timeline/banquet.svg'
import lastDance from './assets/timeline/last-dance.svg'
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
        <SectionLink section="childhood" className="wordmark" aria-label={copy.backToTop}>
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

const folds = [
  { side: 'left', edge: 'M0 0 L427 244 Q437 250 425 257 L0 490 Z', seam: 'M6 9 L422 250 L6 480', shade: '#70203b' },
  { side: 'right', edge: 'M760 0 L333 244 Q323 250 335 257 L760 490 Z', seam: 'M754 9 L338 250 L754 480', shade: '#55172c' },
  { side: 'bottom', edge: 'M0 490 L363 218 Q380 205 397 218 L760 490 Z', seam: 'M12 487 L368 224 Q380 215 392 224 L748 487', shade: '#76223c' },
  { side: 'top', edge: 'M0 0 H760 L397 277 Q380 290 363 277 Z', seam: 'M10 1 L367 269 Q380 279 393 269 L750 1', shade: '#842844' },
]

function Cover({ opening, onOpen, envelopeRef }: {
  opening: boolean
  onOpen: () => void
  envelopeRef: React.RefObject<HTMLButtonElement | null>
}) {
  const { copy, names } = useLanguage()
  return <main className={opening ? 'cover cover-opening' : 'cover'}>
    <button ref={envelopeRef} type="button" className="cover-open" aria-label={copy.openInvitation} aria-disabled={opening || undefined} onClick={onOpen}>
      <span className="envelope" aria-hidden="true">
        {folds.map(({ side, edge, seam, shade }) => <svg key={side} className={`fold fold-${side}`} viewBox="0 0 760 490">
          <defs>
            <clipPath id={`cut-${side}`}><path d={edge} /></clipPath>
            <linearGradient id={`ink-${side}`} x2=".28" y2="1">
              <stop stopColor={shade} /><stop offset=".58" stopColor={shade} /><stop offset="1" stopColor="#461124" />
            </linearGradient>
            <mask id={`flowers-${side}`} style={{ maskType: 'alpha' }}>
              <image href={cosmos} x="15" y="-62" width="192" height="255" transform="rotate(-35 100 50)" />
              <image href={cosmos} x="15" y="-62" width="192" height="255" transform="translate(760 0) scale(-1 1) rotate(-35 100 50)" />
            </mask>
          </defs>
          <g clipPath={`url(#cut-${side})`}>
            <path d={edge} fill={`url(#ink-${side})`} />
            <image href={paper} width="760" height="490" preserveAspectRatio="none" style={{ mixBlendMode: 'soft-light' }} opacity=".19" />
            <g transform={side === 'bottom' ? 'translate(0 490) scale(1 -1)' : undefined}>
              <rect width="760" height="220" fill="#e2bb8a" opacity=".8" mask={`url(#flowers-${side})`} />
            </g>
            <rect x="7" y="7" width="746" height="476" rx="3" fill="none" stroke="#dcaf81" opacity=".6" />
            <rect x="11" y="11" width="738" height="468" fill="none" stroke="#e1af87" strokeWidth=".8" strokeDasharray="2 3" opacity=".65" />
            <path d={edge} fill="none" stroke="#29091a" strokeWidth="4" />
            <path d={seam} fill="none" stroke="#e8c29a" strokeWidth="1.3" opacity=".85" />
            <path d={seam} transform="translate(0 3)" fill="none" stroke="#e0b48d" strokeWidth=".85" strokeDasharray="3 3" />
          </g>
        </svg>)}
        <span className="envelope-seal">
          <img src={seal} width="160" height="160" alt="" draggable="false" />
          {hasNames && <span>{names.map(name => Array.from(name ?? '')[0]).join(' & ')}</span>}
        </span>
      </span>
    </button>
  </main>
}

function AlbumDoodle({ flower, index }: { flower: boolean; index: number }) {
  if (flower) return <svg viewBox="-66 -66 132 132">
    <use href={cosmosOutline + '#bloom'} />
  </svg>

  const heartOutline = 'M49 89 C39 75 9 55 9 32 C8 11 31 5 48 32 C60 3 90 8 91 29 C94 48 67 72 49 89Z'
  const hatchId = 'album-hatch-' + index
  return <svg viewBox="0 0 100 100" strokeLinecap="round" strokeLinejoin="round">
    <defs><clipPath id={hatchId}><path d={heartOutline} /></clipPath></defs>
    <path d={heartOutline} fill="none" stroke="#e3ae9f" strokeWidth="1.4" />
    <g clipPath={'url(#' + hatchId + ')'} stroke="#d49b8f" strokeWidth=".95" fill="none">
      <path d="M47 81 C27 63 13 48 14 31 C15 18 29 15 42 30 M54 31 C65 12 86 15 86 30 C86 45 70 66 54 80" />
      {index === 1 && <path d="M11 45q9-4 18-15 M14 52q11-5 19-17 M19 59q10-6 19-18 M24 65q10-6 18-19 M30 70q7-4 13-13" />}
      {index === 5 && <path d="M88 43q-10-4-16-13 M84 50q-10-5-17-16 M78 57q-9-5-15-15 M72 63q-9-5-14-13 M64 70q-7-4-12-11 M70 53l6-9 m-12 5 6-10" />}
    </g>
  </svg>
}

const albumSparkles = [
  ['diamond', 3, 38, 21], ['dot', 6, 34, 4], ['dot', 1, 44, 3],
  ['star', 32, 13, 19], ['dot', 35, 10, 4], ['rays', 44, 4, 13],
  ['dot', 74, 14, 5], ['diamond', 81, 19, 23], ['dot', 84, 16, 3],
  ['rays', 95, 39, 19], ['dot', 91, 44, 5], ['diamond', 97, 60, 12],
  ['star', 70, 91, 16], ['dot', 73, 87, 4], ['dot', 75, 96, 3],
  ['rays', 24, 76, 17], ['dot', 19, 71, 4], ['diamond', 7, 68, 13],
] as const

const farewellScatter = [
  ['petals', 8, 24, 58, -26], ['dot', 12, 19, 5, 0],
  ['twinkle', 23, 12, 20, 12], ['heart', 41, 18, 24, -19],
  ['dot', 45, 16, 4, 0], ['profile', 68, 11, 40, 24],
  ['twinkle', 83, 24, 15, -12], ['heart', 92, 33, 33, 17],
  ['dot', 89, 39, 5, 0], ['twinkle', 5, 53, 15, -9],
  ['bloom', 94, 64, 52, 33], ['dot', 90, 68, 4, 0],
  ['heart', 13, 69, 29, -24], ['twinkle', 17, 75, 12, 18],
  ['bloom', 28, 86, 51, -14], ['dot', 33, 89, 5, 0],
  ['twinkle', 51, 79, 24, 7], ['profile', 63, 91, 28, -35],
  ['heart', 78, 82, 23, 14], ['dot', 81, 79, 4, 0],
] as const

const timelineIcons: Record<string, string> = {
  'guest-gathering': guestGathering,
  'wedding-ceremony': weddingCeremony,
  banquet,
  'last-dance': lastDance,
}

const timelineDecorations = [
  [
    ['bloom', 91, 23, 'min(10.5%, 64px)', 13], ['petals', 95, 47, 'min(5.5%, 40px)', -19],
    ['star', 94, 5, '10px', 17], ['star', 77, 29, '7px', -8],
    ['dot', 91, 28, '3px'], ['dot', 80, 8, '4px'], ['dot', 94, 56, '3px'],
  ],
  [
    ['profile', 9, 24, 'min(10.5%, 62px)', -27], ['bloom', 7, 61, 'min(6.3%, 44px)', 19], ['petals', 16, 86, 'min(5.5%, 36px)', 11],
    ['star', 23, 14, '11px', -11], ['star', 12, 86, '7px', 21],
    ['dot', 4, 38, '4px'], ['dot', 17, 69, '3px'],
  ],
  [
    ['petals', 91.5, 69, 'min(10.5%, 62px)', 27], ['profile', 83, 85, 'min(6.5%, 39px)', -19], ['bloom', 91, 20, 'min(6.8%, 46px)', 16],
    ['star', 79, 69, '11px', -14], ['star', 93, 91, '7px', 20],
    ['dot', 86, 32, '3px'], ['dot', 96, 59, '4px'], ['dot', 84, 95, '3px'],
  ],
  [
    ['bloom', 8.5, 75, 'min(10.5%, 64px)', -24], ['petals', 16.5, 86, 'min(5.5%, 38px)', 14], ['profile', 7, 36, 'min(6.5%, 46px)', 24],
    ['star', 21, 64, '13px', 15], ['star', 6, 95, '7px', -13],
    ['dot', 13, 61, '3px'], ['dot', 19, 95, '4px'], ['dot', 29, 75, '3px'],
  ],
] as const

function ChildhoodAlbum({ onArranged, opening, envelopeRef }: {
  onArranged: () => void
  opening: boolean
  envelopeRef: React.RefObject<HTMLButtonElement | null>
}) {
  const cutout = new URLSearchParams(location.search).get('album') !== 'polaroid'
  const { language } = useLanguage()
  const album = useRef<HTMLElement>(null)
  const ru = language === 'ru'
  useLayoutEffect(() => {
    if (!opening || !album.current || !envelopeRef.current) return
    const envelope = envelopeRef.current.getBoundingClientRect()
    const centerX = envelope.left + envelope.width / 2
    const centerY = envelope.top + envelope.height / 2
    const pieces = Array.from(album.current.querySelectorAll<HTMLElement>('[data-piece]'))
    const animations = pieces.map(piece => {
      const rect = piece.getBoundingClientRect()
      const x = centerX - rect.left - rect.width / 2
      const y = centerY - rect.top - rect.height / 2
      const decoration = Boolean(piece.closest('.album-decor'))
      const bend = (Math.random() < .5 ? -1 : 1) * (.22 + Math.random() * .55)
      const angle = (Math.random() - .5) * (decoration ? 180 : 32)
      const radians = Math.abs(angle) * Math.PI / 180
      const rotatedWidth = rect.width * Math.cos(radians) + rect.height * Math.sin(radians)
      const rotatedHeight = rect.height * Math.cos(radians) + rect.width * Math.sin(radians)
      const initialScale = decoration ? .45 : Math.min(.65, .72 * envelope.width / rotatedWidth, .72 * envelope.height / rotatedHeight)
      const start = .26 + Math.random() * .18
      const travel = .31 + Math.random() * .24
      const flight = Array.from({ length: 19 }, (_, step) => {
        const time = step / 18
        const t = time * time * (3 - 2 * time)
        const arc = 4 * t * (1 - t) * bend
        const dx = x * (1 - t) - y * arc
        const dy = y * (1 - t) + x * arc
        const scale = initialScale + (1 - initialScale) * t
        return { offset: start + travel * time,
          transform: `translate(${dx}px, ${dy}px) rotate(${angle * (1 - t)}deg) scale(${scale})` }
      })
      return piece.animate([{ ...flight[0], offset: 0 }, ...flight, { offset: 1, transform: 'none' }],
        { duration: 5400, fill: 'both' })
    })
    animations[0].onfinish = onArranged
    return () => animations.forEach(animation => animation.cancel())
  }, [opening, onArranged, envelopeRef])
  return <section ref={album} className="childhood" id="childhood" aria-labelledby="childhood-title" tabIndex={-1}>
    <svg className="album-svg-definitions" width="0" height="0" aria-hidden="true">
      <defs><filter id="album-ornament-ink">
        <feFlood floodColor="var(--album-ink)" />
        <feComposite operator="in" in2="SourceAlpha" />
      </filter></defs>
    </svg>
    <div className="album-layout">
      <div className={cutout ? 'album-cutout' : 'album-photos'}>
        {cutout ? <div className="album-cutout-pair" data-piece>
          <img className="cutout-groom" src={photoUrl('cutout-groom.webp')} width={713} height={1169} alt={ru ? 'Сёма в детстве' : 'Syoma as a child'} />
          <img className="cutout-bride" src={photoUrl('cutout-bride.webp')} width={930} height={940} alt={ru ? 'Софа в детстве' : 'Sofa as a child'} />
        </div> : [
          { file: 'childhood-groom.webp', label: ru ? 'Жених' : 'Groom', alt: ru ? 'Сёма в детстве в парке' : 'Syoma as a child in the park' },
          { file: 'childhood-bride.webp', label: ru ? 'Невеста' : 'Bride', alt: ru ? 'Софа в детстве в красно-золотом платье' : 'Sofa as a child in a red and gold dress' },
        ].map(({ file, label, alt }) =>
          <div className="album-photo" data-piece key={file}>
            <figure>
              <img src={photoUrl(file)} alt={alt} width={768} height={768} />
              <figcaption>{label}</figcaption>
            </figure>
          </div>)}
        <div className="album-announcement"><strong>{ru ? 'Мы женимся!' : 'We’re getting married!'}</strong></div>
      </div>
      <div className="album-decor" aria-hidden="true">
        {['flower', 'heart', 'flower', 'heart', 'flower', 'heart', 'heart'].map((shape, index) =>
          <span className="album-sticker" data-piece key={index}><AlbumDoodle flower={shape === 'flower'} index={index} /></span>)}
        {albumSparkles.map(([shape, x, y, size], i) =>
          <span className="album-sparkle" data-piece key={`spark-${i}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `clamp(${size * .68}px, ${size / 8}vw, ${size}px)` }}>
            <svg viewBox="0 0 24 24" style={{ rotate: `${(i * 17) % 39 - 19}deg` }}>
              {shape === 'dot' && <circle cx="12" cy="12" r="9" fill="currentColor" />}
              {shape === 'diamond' && <path d="M12 1Q13 10 21 12Q14 13 12 23Q11 14 3 12Q10 10 12 1Z" />}
              {shape === 'star' && <path d="m12 2 2.8 6.7 7.2.9-5.3 5.2 1.1 7-6.1-3.5-6.3 3.2 1.5-7L2 9l7.2-.5Z" />}
              {shape === 'rays' && <path d="m12 2-.4 19M3 11l18 1M6 4l12 15M5 18 18 5" />}
            </svg>
          </span>)}
      </div>
      <div className="album-note">
        <h1 id="childhood-title">{ru ? 'Узнали?' : 'Recognize us?'}
          <svg viewBox="0 0 140 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6 Q12 0 23 5 T44 5 Q54 0 65 5 T87 5 Q99 0 109 4 T138 3" /></svg>
        </h1>
        <p>{ru ? 'Да-да, это мы!' : 'Yes, that’s us!'}</p>
      </div>
    </div>
    <span className="album-edge album-edge-left" aria-hidden="true" />
    <span className="album-edge album-edge-right" aria-hidden="true" />
    <span className="album-edge album-edge-bottom album-edge-left" aria-hidden="true" />
    <span className="album-edge album-edge-bottom album-edge-right" aria-hidden="true" />
  </section>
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
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>('closed')
  const envelopeRef = useRef<HTMLButtonElement>(null)
  const finishOpening = useCallback(() => setPhase('open'), [])
  const opened = phase === 'open'
  useLayoutEffect(() => {
    if (!opened) return
    const anchor = document.getElementById(location.hash.slice(1))
    const target = anchor ?? document.getElementById('childhood')
    target?.focus({ preventScroll: true })
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [opened])


  const detailsMissing = !hasNames || !eventDate || !rsvpDeadline || !rsvpEndpoint
  return <>
    {!opened && <Cover envelopeRef={envelopeRef} opening={phase === 'opening'} onOpen={() => {
      if (phase === 'closed') setPhase(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'open' : 'opening')
    }} />}
    {phase !== 'closed' && <div className={opened ? undefined : 'invitation-entering'} inert={!opened}>
    <Navigation />
    <main>
      <ChildhoodAlbum opening={!opened} onArranged={finishOpening} envelopeRef={envelopeRef} />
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
        <div className="schedule-sticker">
          <div className="schedule-sheet">
            <h2 id="schedule-title">{copy.scheduleTitle}</h2>
            <ol className="timeline">
              {guestProgram.map(({ time, title, description, icon }, index) => <li key={time}>
                <svg className="timeline-route" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
                  <path vectorEffect="non-scaling-stroke" d="M300 0C370 18 510 36 510 100S370 182 300 200" />
                </svg>
                <div className="timeline-decoration" aria-hidden="true">
                  {timelineDecorations[index % timelineDecorations.length].map(([shape, x, y, width, angle]) =>
                    <span key={`${x}-${y}`} data-shape={shape} style={{ left: `${x}%`, top: `${y}%`, width, rotate: angle === undefined ? undefined : `${angle}deg` }} />)}
                </div>
                <div className="route-stop">
                  <div className="route-stop-copy">
                    <time dateTime={time}>{time}</time>
                    <h3>{title[language]}</h3>
                    <p>{description[language]}</p>
                  </div>
                  <span className="route-stop-icon" style={{ maskImage: `url("${timelineIcons[icon]}")` }} aria-hidden="true" />
                </div>
              </li>)}
            </ol>
          </div>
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
        <div className="farewell-scatter" aria-hidden="true">
          {farewellScatter.map(([shape, x, y, size, angle]) =>
            <i key={x} className={`farewell-mark mark-${shape}`} style={{
              left: `${x}%`, top: `${y}%`, rotate: `${angle}deg`,
              width: `clamp(${size}px, ${size / 5}vw, ${size * 2}px)`,
            }} />)}
        </div>
        <div className="farewell-composition">
          <div className="farewell-corner farewell-bride">
            <img className="farewell-photo" src={farewellBride} loading="lazy" alt={language === 'ru' ? 'Софа в детстве' : 'Sofa as a child'} />
            <span className="farewell-confetti" aria-hidden="true">&#10023;</span>
          </div>
          <div className="farewell-letter">
            <h2 id="farewell-title">{copy.farewell}</h2>
            <p className="farewell-signature">{copy.withLove} <span>{copy.signature}</span></p>
            <div className="farewell-flourish" aria-hidden="true"><img className="signature-heart" src={farewellHeartOutline} alt="" /></div>
          </div>
          <div className="farewell-corner farewell-groom">
            <img className="farewell-photo" src={farewellGroom} loading="lazy" alt={language === 'ru' ? 'Сёма в детстве' : 'Syoma as a child'} />
            <span className="farewell-confetti" aria-hidden="true">&#10023;</span>
          </div>
        </div>
      </section>
      <Rsvp />
    </main>
    <footer className="footer">
      <span className="divider" aria-hidden="true" />
      <SectionLink section="invitation">{hasNames ? names.join(' & ') : copy.seeYou}</SectionLink>
      {eventDate && <time dateTime={eventDate.toISOString()}>{dateText}</time>}
    </footer>
    </div>}
  </>
}
