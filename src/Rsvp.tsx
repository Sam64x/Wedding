import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import { commentLimit, nameLimit, nameProblems } from './rsvp-validation'
import type { Category, Companion, NameProblem, Status } from './rsvp-validation'
import floralHeader from './assets/rsvp-floral-header.svg'
import flowerIcon from './assets/rsvp-flower.svg'
import heartIcon from './assets/rsvp-heart.svg'
import { useLanguage } from './Language'
import type { Copy } from './i18n'

const getStatuses = (copy: Copy): { value: Status; label: string }[] => [
  { value: 'yes', label: copy.rsvpYes },
  { value: 'no', label: copy.rsvpNo },
]

const getDrinks = (copy: Copy) => [
  { value: 'wine', label: copy.wine },
  { value: 'champagne', label: copy.champagne },
  { value: 'spirits', label: copy.spirits },
  { value: 'non-alcoholic', label: copy.alcoholFree },
]

export function Rsvp() {
  const { copy, names } = useLanguage()
  const [closed, setClosed] = useState(() => Boolean(rsvpDeadline && Date.now() > rsvpDeadline.getTime()))

  useEffect(() => {
    if (!rsvpDeadline) return
    const deadline = rsvpDeadline.getTime()
    let timer: number | undefined

    function checkDeadline() {
      window.clearTimeout(timer)
      const remaining = deadline - Date.now() + 1
      setClosed(remaining <= 0)
      if (remaining > 0) timer = window.setTimeout(checkDeadline, Math.min(remaining, 2_147_483_647))
    }

    checkDeadline()
    window.addEventListener('pageshow', checkDeadline)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pageshow', checkDeadline)
    }
  }, [])

  const enabled = Boolean(rsvpEndpoint && rsvpDeadline && !closed)
  let note = ''
  if (closed) note = copy.rsvpClosed
  else if (!rsvpEndpoint || !rsvpDeadline) note = copy.rsvpUnavailable

  return (
    <section className="rsvp section" id="rsvp" aria-labelledby="rsvp-title" tabIndex={-1}>
      <div className="rsvp-inner">
        <header className="letter-head">
          <div className="letter-crest" aria-hidden="true">
            <img src={floralHeader} alt="" width={320} height={66} />
            <span className="letter-monogram">{names.map(name => Array.from(name ?? '')[0]).join(' & ')}</span>
          </div>
          <h2 id="rsvp-title">{copy.rsvpTitle}</h2>
          <p>{copy.rsvpSubtitle}</p>
        </header>
        {enabled || import.meta.env.DEV
          ? <RsvpForm enabled={enabled} note={note} />
          : <p className="rsvp-message">{note}</p>}
      </div>
    </section>
  )
}

function RsvpForm({ enabled, note }: { enabled: boolean; note: string }) {
  const { language, copy } = useLanguage()
  const [status, setStatus] = useState<Status | ''>('')
  const [respondent, setRespondent] = useState('')
  const params = new URLSearchParams(location.search)
  const invite = params.get('invite')
  const seats = params.get('seats') ?? ''
  const limit = invite && /^[0-4]$/.test(seats) ? Number(seats) : 4
  const [count, setCount] = useState(0)
  const previousCount = useRef(0)
  const [comment, setComment] = useState('')
  const [companions, setCompanions] = useState(() => Array.from({ length: limit }, (_, index) => ({
    id: index + 1, name: '', category: '' as Category,
  })))
  const [errors, setErrors] = useState<(NameProblem | '')[]>([])
  const [submitError, setSubmitError] = useState(false)
  const requestId = useRef<HTMLInputElement>(null)
  const showCompanions = status === 'yes'

  function resetRequestId() {
    if (requestId.current) requestId.current.value = ''
    setSubmitError(false)
  }

  function selectStatus(value: Status) {
    setStatus(value)

    setErrors([])
  }

  function updateCompanion(id: number, patch: Partial<Companion>) {
    setCompanions((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
    setErrors([])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    setSubmitError(false)
    const activeCompanions = showCompanions ? companions.slice(0, count) : []
    const problems = nameProblems(respondent, activeCompanions)
    const firstError = problems.findIndex(Boolean)
    if (!enabled || !rsvpDeadline || Date.now() > rsvpDeadline.getTime() || !requestId.current) {
      event.preventDefault()
      setSubmitError(true)
    } else if (firstError >= 0) {
      event.preventDefault()
      setErrors(problems)
      const fieldId = firstError === 0 ? 'respondent' : `companion-${activeCompanions[firstError - 1].id}`
      requestAnimationFrame(() => document.getElementById(fieldId)?.focus())
    } else {
      event.preventDefault()
      requestId.current.value ||= crypto.randomUUID()
      const key = requestId.current.value
      const fields = Array.from(new FormData(event.currentTarget).entries())
      try {
        sessionStorage.setItem('rsvp-send:' + key, JSON.stringify(fields))
        const sendingUrl = new URL(import.meta.env.BASE_URL + 'sending.html', location.origin)
        sendingUrl.search = location.search
        sendingUrl.searchParams.set('lang', language)
        sendingUrl.hash = key
        location.assign(sendingUrl)
      } catch {
        event.currentTarget.submit()
      }
    }
  }

  return (
    <form className="rsvp-form" action={enabled ? rsvpEndpoint ?? undefined : undefined}
      method="post" encType="application/x-www-form-urlencoded" onChange={resetRequestId} onSubmit={submit}>
      {language === 'en' && <input type="hidden" name="lang" value="en" />}
      {invite && <input type="hidden" name="invite" value={invite} />}
      <input type="hidden" name="party" value={count ? 'with' : 'solo'} />
      {note && <p className="form-notice">{note}</p>}
      <input type="hidden" name="requestId" ref={requestId} />
      <div className="field">
        <label htmlFor="respondent">{copy.fullName}</label>
        <input id="respondent" type="text" name="respondentName" autoComplete="name" placeholder={copy.namePlaceholder} required
          minLength={2} maxLength={nameLimit} value={respondent} aria-invalid={Boolean(errors[0])}
          aria-describedby={errors[0] ? 'respondent-error' : undefined}
          onChange={(event) => { setRespondent(event.target.value); setErrors([]) }} />
        {errors[0] && <span className="field-error" id="respondent-error">{copy[errors[0]]}</span>}
      </div>
      <fieldset>
        <legend>{copy.attending}</legend>
        <div className="choices">
          {getStatuses(copy).map(({ value, label }) => <label className="choice" key={value}>
            <img src={value === 'yes' ? flowerIcon : heartIcon} alt="" width={40} height={40} />
            {label}
            <input type="radio" name="status" value={value} checked={status === value} onChange={() => selectStatus(value)} required />
          </label>)}
        </div>
      </fieldset>
      <div className="guest-reveal" data-open={showCompanions} inert={!showCompanions}>
        <div><fieldset disabled={!showCompanions} className="guest-section">
          <legend>{copy.companions}</legend>
          <div className="guest-count">{Array.from({ length: limit + 1 }).map((_, n) =>
            <label key={n}><input type="radio" name="guestCount" checked={count === n}
              onChange={() => { previousCount.current = count; setCount(n); setErrors([]) }} value={n} /><span>{n ? '+' + n : '0'}</span></label>
          )}</div>
          <p aria-live="polite">{language === 'ru'
            ? 'Вместе с вами — ' + (count + 1) + ' ' + ['гость', 'гостя', 'гостя', 'гостя', 'гостей'][count]
            : (count + 1) + (count ? ' guests' : ' guest') + ' including you'}</p>
        {companions.map((companion, index) => {
          const field = `companion-${companion.id}`
          const error = errors[index + 1]
          return <div key={companion.id} className="guest-reveal" data-open={index < count} style={{ transitionDelay: index < count ? Math.max(0, index - previousCount.current) * 60 + 'ms' : '0ms' }} inert={index >= count}><div><fieldset disabled={index >= count} className="place-card">
            <div className="field">
              <label htmlFor={field}>{copy.guest} {index + 2} · {copy.companionLabel}</label>
              <input id={field} placeholder={copy.fullName} type="text" name="companionName" minLength={2} maxLength={nameLimit} required
                value={companion.name} aria-invalid={Boolean(error)} aria-describedby={error ? `${field}-error` : undefined}
                onChange={(event) => updateCompanion(companion.id, { name: event.target.value })} />
              {error && <span className="field-error" id={`${field}-error`}>{copy[error]}</span>}
            </div>
            {wedding.rsvp.allowChildren && <div className="field">
              <label htmlFor={`${field}-category`}>{copy.guestCategory} <span>{copy.optional}</span></label>
              <select id={`${field}-category`} name="companionCategory" value={companion.category}
                onChange={(event) => updateCompanion(companion.id, { category: event.target.value as Category })}>
                <option value="">{copy.unspecified}</option><option value="adult">{copy.adult}</option><option value="child">{copy.child}</option>
              </select>
            </div>}
          </fieldset></div></div>
        })}
          <p className="seat-summary">{language === 'ru'
            ? 'Для вас ' + (count + 1) + ' ' + ['место', 'места', 'места', 'места', 'мест'][count] + ' за праздничным столом'
            : (count + 1) + (count ? ' places' : ' place') + ' reserved for your party'}</p>
        </fieldset></div>
      </div>
      {status === 'yes' && <div className="rsvp-preferences">
        <div className="field">
          <label htmlFor="menu-preference">{copy.mealPreference} <span>{copy.ifYouLike}</span></label>
          <select id="menu-preference" name="menuPreference" defaultValue="">
            <option value="">{copy.noPreference}</option>
            <option value="meat">{copy.meat}</option>
            <option value="vegetarian">{copy.vegetarian}</option>
          </select>
        </div>
        <fieldset>
          <legend>{copy.barPreference} <span>{copy.multipleChoices}</span></legend>
          <div className="choices">
            {getDrinks(copy).map(({ value, label }) => <label className="bar-choice" key={value}>
              <input type="checkbox" name="barPreference" value={value} />
              {label}
            </label>)}
          </div>
        </fieldset>
      </div>}
      <div className="field">
        <label htmlFor="comment">{copy.comment} <span>{copy.ifYouLike}</span></label>
        <textarea id="comment" name="comment" rows={3} placeholder={copy.commentPlaceholder} value={comment} onChange={event => setComment(event.target.value)} maxLength={commentLimit} aria-describedby="comment-limit" />
        <small id="comment-limit">{comment.length} / {commentLimit}</small>
      </div>
      {submitError && <p className="form-notice" role="alert">{copy.rsvpSubmitClosed}</p>}
      <button type="submit" className="button button-primary" disabled={!enabled}>
        <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        {copy.sendReply}
      </button>
    </form>
  )
}
