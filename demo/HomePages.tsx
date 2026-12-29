import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { GlassPageControl } from '../src'

type Props = {
  page: number
  setPage: (page: number) => void
  search: () => void
  reduced: boolean
  children: [ReactNode, ReactNode]
}

export function HomePages({ page, setPage, search, reduced, children }: Props) {
  const [paging, show] = useState(false)
  const [dot, setDot] = useState(page)
  const track = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const wheelEnd = useRef(0)
  const drag = useRef<{
    id: number
    start: number
    y: number
    width: number
    last: number
    time: number
    vx: number
    active: boolean
  } | null>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  function settle(next: number) {
    drag.current = null
    const slider = track.current!
    slider.style.removeProperty('transition')
    slider.style.removeProperty('transform')
    setPage(next)
    setDot(next)
    show(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const indicator = track.current?.nextElementSibling
      const focused = indicator?.contains(document.activeElement)
      show(false)
      if (focused)
        requestAnimationFrame(() => indicator?.querySelector('button')?.focus({ preventScroll: true }))
    }, 1050)
  }
  return (
    <>
      <div
        className="gp-pages"
        data-reduced={reduced}
        ref={track}
        data-page={page}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          drag.current = {
            id: e.pointerId,
            start: e.clientX,
            y: e.clientY,
            width: e.currentTarget.getBoundingClientRect().width,
            last: e.clientX,
            time: e.timeStamp,
            vx: 0,
            active: false,
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          const dx = e.clientX - d.start,
            dy = e.clientY - d.y
          if (!d.active) {
            if (Math.abs(dy) > 6 && Math.abs(dx) < Math.abs(dy)) {
              drag.current = null
              return
            }
            if (Math.abs(dx) < 5) return
            e.currentTarget.setPointerCapture(e.pointerId)
            d.active = true
            clearTimeout(timer.current)
            show(true)
            e.currentTarget.style.transition = 'none'
          }
          d.vx = (e.clientX - d.last) / Math.max(8, e.timeStamp - d.time)
          d.last = e.clientX
          d.time = e.timeStamp
          const raw = page - dx / d.width
          const position =
            raw < 0 ? -0.15 * Math.tanh(-raw * 2) : raw > 1 ? 1 + 0.15 * Math.tanh((raw - 1) * 2) : raw
          setDot(Math.round(position))
          e.currentTarget.style.transform = `translate3d(${-position * 100}%,0,0)`
        }}
        onPointerUp={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          drag.current = null
          if (!d.active) return
          const projected = e.clientX - d.start + (e.timeStamp - d.time < 85 ? d.vx * 130 : 0)
          settle(Math.abs(projected) > d.width * 0.23 ? Number(projected < 0) : page)
        }}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget && drag.current?.active) settle(page)
        }}
        onPointerCancel={() => {
          if (drag.current?.active) settle(page)
          drag.current = null
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) < Math.max(5, Math.abs(e.deltaY))) return
          if (e.timeStamp > wheelEnd.current) settle(Number(e.deltaX > 0))
          wheelEnd.current = e.timeStamp + 160
        }}
      >
        {children.map((child, i) => (
          <div key={i} className="gp-page" aria-hidden={page !== i} inert={page !== i}>
            {child}
          </div>
        ))}
      </div>
      <div
        className="gp-indicator"
        data-paging={paging}
        onKeyDown={(e) => {
          if (!paging && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.preventDefault()
            settle(Number(e.key === 'ArrowRight'))
            requestAnimationFrame(() =>
              track.current?.nextElementSibling?.querySelector('input')?.focus({ preventScroll: true }),
            )
          }
        }}
      >
        {paging ? (
          <GlassPageControl count={2} value={dot} onValueChange={settle} label="Home Screen page" />
        ) : (
          <button type="button" className="gp-search" onClick={search} aria-label="Search apps">
            <Search size={14} strokeWidth={2.6} />
            Search
          </button>
        )}
      </div>
    </>
  )
}
