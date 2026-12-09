import { useLanguage } from './Language'
import { useId, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent, ReactNode } from 'react'

export function Carousel({ title, slides }: { title: string; slides: { label: string; color: string; content: ReactNode }[] }) {
  const { copy } = useLanguage()
  const [active, setActive] = useState(0)
  const [displacement, setDisplacement] = useState<number | null>(null)
  const drag = useRef<{ pointerId: number; x: number; y: number; horizontal: boolean } | null>(null)
  const trackId = useId()
  const count = slides.length
  const middle = Math.floor(count / 2)

  function positionOf(index: number) {
    return (index - active + count + middle) % count - middle
  }

  function go(index: number) {
    setActive((index + count) % count)
  }

  function finish(event: PointerEvent<HTMLUListElement>) {
    const gesture = drag.current
    if (gesture?.pointerId !== event.pointerId) return
    drag.current = null
    if (!gesture.horizontal) return
    setDisplacement(null)
    const distance = event.clientX - gesture.x
    if (event.type === 'pointerup' && Math.abs(distance) >= 42) go(active + (distance < 0 ? 1 : -1))
  }

  return <section className="carousel" aria-label={title} aria-roledescription={copy.carousel}>
    <ul className="dress-palette" aria-label={copy.palette}>
      {slides.map(({ label, color }, index) => <li key={index} style={{ gridColumn: positionOf(index) + middle + 1 }}>
        <button type="button" className="dress-swatch" style={{ backgroundColor: color }}
          title={label} aria-label={label} aria-controls={trackId}
          aria-current={index === active ? 'true' : undefined} onClick={() => go(index)} />
      </li>)}
    </ul>
    <ul className="carousel-track" id={trackId} tabIndex={0} aria-label={title}
      data-dragging={displacement !== null ? '' : undefined}
      style={{ '--drag-x': `${displacement ?? 0}px` } as CSSProperties}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || drag.current) return
        drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false }
      }}
      onPointerMove={(event) => {
        const gesture = drag.current
        if (gesture?.pointerId !== event.pointerId) return
        const dx = event.clientX - gesture.x
        if (!gesture.horizontal) {
          const dy = Math.abs(event.clientY - gesture.y)
          if (Math.abs(dx) < 8 || Math.abs(dx) < dy * 1.25) {
            if (dy >= 8) drag.current = null
            return
          }
          gesture.horizontal = true
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        const limit = event.currentTarget.clientWidth * .32
        setDisplacement(Math.max(-limit, Math.min(limit, dx)))
      }}
      onPointerUp={finish} onPointerCancel={finish}
      onLostPointerCapture={(event) => { if (event.target === event.currentTarget) finish(event) }}
      onPointerLeave={(event) => { if (!drag.current?.horizontal) finish(event) }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        go(active + (event.key === 'ArrowLeft' ? -1 : 1))
      }}>
      {slides.map(({ content }, index) => {
        const position = positionOf(index)
        return <li key={index} data-position={position} aria-hidden={position !== 0}
          style={{ '--position': position } as CSSProperties}>{content}</li>
      })}
    </ul>
    <div className="carousel-controls">
      <button type="button" className="carousel-arrow" aria-label={copy.previousColor} aria-controls={trackId} onClick={() => go(active - 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7" /></svg>
      </button>
      <div className="carousel-dots">
        {slides.map(({ label }, index) => <button type="button" key={label} aria-label={label} aria-controls={trackId}
          aria-current={active === index ? 'true' : undefined} onClick={() => go(index)} />)}
      </div>
      <button type="button" className="carousel-arrow" aria-label={copy.nextColor} aria-controls={trackId} onClick={() => go(active + 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7" /></svg>
      </button>
    </div>
    <span className="carousel-status" aria-live="polite">{slides[active].label}</span>
  </section>
}
