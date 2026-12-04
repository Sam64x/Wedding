import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import { commentLimit, nameLimit, validateNames } from './rsvp-validation'
import type { Category, Companion, Status } from './rsvp-validation'
import floralHeader from './assets/rsvp-floral-header.svg'
import flowerIcon from './assets/rsvp-flower.svg'
import heartIcon from './assets/rsvp-heart.svg'

const statuses: { value: Status; label: string }[] = [
  { value: 'yes', label: 'С радостью приду' },
  { value: 'no', label: 'К сожалению, не смогу' },
]

const drinks = [
  { value: 'wine', label: 'Вино' },
  { value: 'champagne', label: 'Шампанское' },
  { value: 'spirits', label: 'Крепкие напитки' },
  { value: 'non-alcoholic', label: 'Безалкогольные напитки' },
]

export function Rsvp() {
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
  if (closed) note = 'Срок приёма ответов завершился.'
  else if (!rsvpEndpoint || !rsvpDeadline) note = 'Приём ответов пока закрыт.'

  return (
    <section className="rsvp section" id="rsvp" aria-labelledby="rsvp-title" tabIndex={-1}>
      <div className="rsvp-inner">
        <header className="letter-head">
          <div className="letter-crest" aria-hidden="true">
            <img src={floralHeader} alt="" width={320} height={66} />
            <span className="letter-monogram">С &amp; С</span>
          </div>
          <h2 id="rsvp-title">Ваш ответ</h2>
          <p>Будем счастливы разделить с вами этот особенный день</p>
        </header>
        {enabled || import.meta.env.DEV
          ? <RsvpForm enabled={enabled} note={note} />
          : <p className="rsvp-message">{note}</p>}
      </div>
    </section>
  )
}

function RsvpForm({ enabled, note }: { enabled: boolean; note: string }) {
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
  const [errors, setErrors] = useState<string[]>([])
  const [submitError, setSubmitError] = useState('')
  const requestId = useRef<HTMLInputElement>(null)
  const showCompanions = status === 'yes'

  function resetRequestId() {
    if (requestId.current) requestId.current.value = ''
    setSubmitError('')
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
    setSubmitError('')
    const activeCompanions = showCompanions ? companions.slice(0, count) : []
    const problems = validateNames(respondent, activeCompanions)
    const firstError = problems.findIndex(Boolean)
    if (!enabled || !rsvpDeadline || Date.now() > rsvpDeadline.getTime() || !requestId.current) {
      event.preventDefault()
      setSubmitError('Приём ответов закрыт. Пожалуйста, свяжитесь с организатором.')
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
        location.assign(import.meta.env.BASE_URL + 'sending.html#' + key)
      } catch {
        event.currentTarget.submit()
      }
    }
  }

  return (
    <form className="rsvp-form" action={enabled ? rsvpEndpoint ?? undefined : undefined}
      method="post" encType="application/x-www-form-urlencoded" onChange={resetRequestId} onSubmit={submit}>
      {invite && <input type="hidden" name="invite" value={invite} />}
      <input type="hidden" name="party" value={count ? 'with' : 'solo'} />
      {note && <p className="form-notice">{note}</p>}
      <input type="hidden" name="requestId" ref={requestId} />
      <div className="field">
        <label htmlFor="respondent">Имя и фамилия</label>
        <input id="respondent" type="text" name="respondentName" autoComplete="name" placeholder="Как к вам обращаться?" required
          minLength={2} maxLength={nameLimit} value={respondent} aria-invalid={Boolean(errors[0])}
          aria-describedby={errors[0] ? 'respondent-error' : undefined}
          onChange={(event) => { setRespondent(event.target.value); setErrors([]) }} />
        {errors[0] && <span className="field-error" id="respondent-error">{errors[0]}</span>}
      </div>
      <fieldset>
        <legend>Сможете ли вы разделить с нами этот день?</legend>
        <div className="choices">
          {statuses.map(({ value, label }) => <label className="choice" key={value}>
            <img src={value === 'yes' ? flowerIcon : heartIcon} alt="" width={40} height={40} />
            {label}
            <input type="radio" name="status" value={value} checked={status === value} onChange={() => selectStatus(value)} required />
          </label>)}
        </div>
      </fieldset>
      <div className="guest-reveal" data-open={showCompanions} inert={!showCompanions}>
        <div><fieldset disabled={!showCompanions} className="guest-section">
          <legend>Кто ещё разделит с нами этот день?</legend>
          <div className="guest-count">{Array.from({ length: limit + 1 }).map((_, n) =>
            <label key={n}><input type="radio" name="guestCount" checked={count === n}
              onChange={() => { previousCount.current = count; setCount(n); setErrors([]) }} value={n} /><span>{n ? '+' + n : '0'}</span></label>
          )}</div>
          <p aria-live="polite">Вместе с вами — {count + 1} {['гость', 'гостя', 'гостя', 'гостя', 'гостей'][count]}</p>
        {companions.map((companion, index) => {
          const field = `companion-${companion.id}`
          const error = errors[index + 1]
          return <div key={companion.id} className="guest-reveal" data-open={index < count} style={{ transitionDelay: index < count ? Math.max(0, index - previousCount.current) * 60 + 'ms' : '0ms' }} inert={index >= count}><div><fieldset disabled={index >= count} className="place-card">
            <div className="field">
              <label htmlFor={field}>Гость №{index + 2} · Сопровождающий</label>
              <input id={field} placeholder="Имя и фамилия" type="text" name="companionName" minLength={2} maxLength={nameLimit} required
                value={companion.name} aria-invalid={Boolean(error)} aria-describedby={error ? `${field}-error` : undefined}
                onChange={(event) => updateCompanion(companion.id, { name: event.target.value })} />
              {error && <span className="field-error" id={`${field}-error`}>{error}</span>}
            </div>
            {wedding.rsvp.allowChildren && <div className="field">
              <label htmlFor={`${field}-category`}>Категория <span>(необязательно)</span></label>
              <select id={`${field}-category`} name="companionCategory" value={companion.category}
                onChange={(event) => updateCompanion(companion.id, { category: event.target.value as Category })}>
                <option value="">Не указана</option><option value="adult">Взрослый</option><option value="child">Ребёнок</option>
              </select>
            </div>}
          </fieldset></div></div>
        })}
          <p className="seat-summary">Для вас {count + 1} {['место', 'места', 'места', 'места', 'мест'][count]} за праздничным столом</p>
        </fieldset></div>
      </div>
      {status === 'yes' && <div className="rsvp-preferences">
        <div className="field">
          <label htmlFor="menu-preference">Предпочтения по меню <span>(по желанию)</span></label>
          <select id="menu-preference" name="menuPreference" defaultValue="">
            <option value="">Не выбрано</option>
            <option value="meat">Мясное</option>
            <option value="vegetarian">Вегетарианское</option>
          </select>
        </div>
        <fieldset>
          <legend>Предпочтения по бару <span>(можно выбрать несколько)</span></legend>
          <div className="choices">
            {drinks.map(({ value, label }) => <label className="bar-choice" key={value}>
              <input type="checkbox" name="barPreference" value={value} />
              {label}
            </label>)}
          </div>
        </fieldset>
      </div>}
      <div className="field">
        <label htmlFor="comment">Несколько слов для нас <span>(по желанию)</span></label>
        <textarea id="comment" name="comment" rows={3} placeholder="Пожелания, комментарии или важные детали..." value={comment} onChange={event => setComment(event.target.value)} maxLength={commentLimit} aria-describedby="comment-limit" />
        <small id="comment-limit">{comment.length} / {commentLimit}</small>
      </div>
      {submitError && <p className="form-notice" role="alert">{submitError}</p>}
      <button type="submit" className="button button-primary" disabled={!enabled}>
        <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        Отправить ответ
      </button>
    </form>
  )
}
