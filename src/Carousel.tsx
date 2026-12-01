import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export function Carousel({ title, slides, className = '' }: { title: string; slides: { label: string; content: ReactNode }[]; className?: string }) {
  const [active, setActive] = useState(0)
  const track = useRef<HTMLUListElement>(null)
  const titleId = useId()
  const trackId = useId()
  const last = slides.length - 1

  function go(index: number) {
    const list = track.current
    if (!list) return
    const slide = Math.min(last, Math.max(0, index))
    list.scrollTo({
      left: list.clientWidth * slide,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return <section className={`carousel ${className}`} aria-labelledby={titleId}>
    <h3 id={titleId}>{title}</h3>
    <ul className="carousel-track" id={trackId} ref={track} tabIndex={0} aria-labelledby={titleId}
      onScroll={(event) => {
        const { scrollLeft, clientWidth } = event.currentTarget
        if (clientWidth) setActive(Math.min(last, Math.max(0, Math.round(scrollLeft / clientWidth))))
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        go(active + (event.key === 'ArrowLeft' ? -1 : 1))
      }}>
      {slides.map(({ label, content }) => <li key={label}>{content}</li>)}
    </ul>
    <div className="carousel-controls">
      <button type="button" className="carousel-arrow" aria-label="Предыдущий слайд" aria-controls={trackId} aria-disabled={active === 0} onClick={() => go(active - 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7" /></svg>
      </button>
      <div className="carousel-dots">
        {slides.map(({ label }, index) => <button type="button" key={label} aria-label={label} aria-controls={trackId}
          aria-current={active === index ? 'true' : undefined} onClick={() => go(index)} />)}
      </div>
      <button type="button" className="carousel-arrow" aria-label="Следующий слайд" aria-controls={trackId} aria-disabled={active === last} onClick={() => go(active + 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7" /></svg>
      </button>
    </div>
  </section>
}
