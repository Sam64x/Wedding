import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { deadlineFormatter, rsvpDeadline, rsvpEndpoint, wedding } from './config/wedding'
import { commentLimit, inviteFromSearch, maxCompanions, nameLimit, validateNames } from './rsvp-validation'
import type { Category, Companion, Status } from './rsvp-validation'

const statuses: { value: Status; label: string }[] = [
  { value: 'yes', label: 'С радостью приду' },
  { value: 'no', label: 'К сожалению, не смогу' },
  { value: 'undecided', label: 'Пока не определился(ась)' },
]

function ContactNote() {
  const contact = wedding.contacts[0]
  return contact
    ? <a href={contact.href}>{contact.label} · {contact.value}</a>
    : <>Свяжитесь с организатором там, где получили приглашение.</>
}

export function Rsvp() {
  const token = inviteFromSearch(window.location.search)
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

  const enabled = Boolean(rsvpEndpoint && token && rsvpDeadline && !closed)
  let note = ''
  if (closed) note = 'Срок приёма ответов завершился.'
  else if (!rsvpEndpoint || !rsvpDeadline) note = 'Приём ответов пока закрыт.'
  else if (!token) note = 'Откройте персональную ссылку из приглашения, чтобы отправить ответ.'

  return (
    <section className="rsvp section" id="rsvp" aria-labelledby="rsvp-title" tabIndex={-1}>
      <div className="rsvp-inner">
        <div className="rsvp-heading">
          <span className="section-index">RSVP</span>
          <h2 id="rsvp-title">Будем рады<br />вашему ответу</h2>
          {rsvpDeadline && <p>Пожалуйста, ответьте до <time dateTime={rsvpDeadline.toISOString()}>{deadlineFormatter.format(rsvpDeadline)}</time> по Москве.</p>}
          {enabled && <p>Если форма недоступна, сообщите нам о своём решении. <ContactNote /></p>}
        </div>
        {enabled || import.meta.env.DEV
          ? <RsvpForm enabled={enabled} token={token} note={note} />
          : <div className="rsvp-paper rsvp-message"><h3>{note}</h3><p><ContactNote /></p></div>}
      </div>
    </section>
  )
}

function RsvpForm({ enabled, token, note }: { enabled: boolean; token: string; note: string }) {
  const [status, setStatus] = useState<Status | ''>('')
  const [party, setParty] = useState<'solo' | 'with' | ''>('')
  const [respondent, setRespondent] = useState('')
  const [companions, setCompanions] = useState<(Companion & { id: number })[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [submitError, setSubmitError] = useState('')
  const nextId = useRef(1)
  const requestId = useRef<HTMLInputElement>(null)
  const showCompanions = status === 'yes' && party === 'with'

  function resetRequestId() {
    if (requestId.current) requestId.current.value = ''
    setSubmitError('')
  }

  function addCompanion(focus: boolean) {
    const id = nextId.current++
    setCompanions((current) => [...current, { id, name: '', category: '' }])
    resetRequestId()
    if (focus) requestAnimationFrame(() => document.getElementById(`companion-${id}`)?.focus())
  }

  function selectStatus(value: Status) {
    setStatus(value)
    if (value !== 'yes') {
      setParty('')
      setCompanions([])
    }
    setErrors([])
  }

  function selectParty(value: 'solo' | 'with') {
    setParty(value)
    setErrors([])
    if (value === 'solo') setCompanions([])
    else if (!companions.length) addCompanion(false)
  }

  function updateCompanion(id: number, patch: Partial<Companion>) {
    setCompanions((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
    setErrors([])
  }

  function removeCompanion(id: number) {
    setCompanions((current) => current.filter((item) => item.id !== id))
    setErrors([])
    resetRequestId()
    requestAnimationFrame(() => document.getElementById('add-companion')?.focus())
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    setSubmitError('')
    const activeCompanions = showCompanions ? companions : []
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
    } else if (showCompanions && !activeCompanions.length) {
      event.preventDefault()
      setSubmitError('Добавьте сопровождающего или выберите «Приду один/одна».')
      document.getElementById('add-companion')?.focus()
    } else if (!requestId.current.value) {
      requestId.current.value = crypto.randomUUID()
    }
  }

  return (
    <form className="rsvp-paper rsvp-form" action={enabled ? rsvpEndpoint ?? undefined : undefined}
      method="post" encType="application/x-www-form-urlencoded" onChange={resetRequestId} onSubmit={submit}>
      {note && <p className="form-notice">{note} <ContactNote /></p>}
      <input type="hidden" name="invite" value={token} />
      <input type="hidden" name="requestId" ref={requestId} />
      <div className="field">
        <label htmlFor="respondent">Ваше имя и фамилия</label>
        <input id="respondent" type="text" name="respondentName" autoComplete="name" required
          minLength={2} maxLength={nameLimit} value={respondent} aria-invalid={Boolean(errors[0])}
          aria-describedby={errors[0] ? 'respondent-error' : undefined}
          onChange={(event) => { setRespondent(event.target.value); setErrors([]) }} />
        {errors[0] && <span className="field-error" id="respondent-error">{errors[0]}</span>}
      </div>
      <fieldset>
        <legend>Вы сможете прийти?</legend>
        <div className="choices">
          {statuses.map(({ value, label }) => <label className="choice" key={value}>
            <input type="radio" name="status" value={value} checked={status === value} onChange={() => selectStatus(value)} required />
            {label}
          </label>)}
        </div>
      </fieldset>
      {status === 'yes' && <fieldset>
        <legend>Кто будет с вами?</legend>
        <div className="choices">
          <label className="choice"><input type="radio" name="party" value="solo" checked={party === 'solo'} onChange={() => selectParty('solo')} required />Приду один/одна</label>
          <label className="choice"><input type="radio" name="party" value="with" checked={party === 'with'} onChange={() => selectParty('with')} required />Приду с сопровождающими</label>
        </div>
      </fieldset>}
      {showCompanions && <div className="companion-list">
        {companions.map((companion, index) => {
          const field = `companion-${companion.id}`
          const error = errors[index + 1]
          return <div key={companion.id} className="companion">
            <div className="field">
              <label htmlFor={field}>Имя и фамилия сопровождающего {index + 1}</label>
              <input id={field} type="text" name="companionName" minLength={2} maxLength={nameLimit} required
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
            <button type="button" className="text-button" aria-label={`Удалить сопровождающего ${index + 1}`} onClick={() => removeCompanion(companion.id)}>Удалить</button>
          </div>
        })}
        <button id="add-companion" type="button" className="button button-outline" disabled={companions.length >= maxCompanions} onClick={() => addCompanion(true)}>Добавить сопровождающего</button>
      </div>}
      <div className="field">
        <label htmlFor="comment">Комментарий <span>(необязательно)</span></label>
        <textarea id="comment" name="comment" rows={3} maxLength={commentLimit} aria-describedby="comment-limit" />
        <small id="comment-limit">До {commentLimit} символов.</small>
      </div>
      <p className="privacy">Мы используем ответы для составления списка гостей. Чтобы удалить свои данные, обратитесь к организатору. <ContactNote /></p>
      {submitError && <p className="form-notice" role="alert">{submitError}</p>}
      <button type="submit" className="button button-primary" disabled={!enabled}>Отправить ответ</button>
    </form>
  )
}
