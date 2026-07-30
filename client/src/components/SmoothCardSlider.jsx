import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function useVisibleCount() {
  const [count, setCount] = useState(() => {
    if (typeof window === 'undefined') return 3
    if (window.matchMedia('(min-width: 1024px)').matches) return 3
    if (window.matchMedia('(min-width: 640px)').matches) return 2
    return 1
  })

  useEffect(() => {
    const mqLg = window.matchMedia('(min-width: 1024px)')
    const mqSm = window.matchMedia('(min-width: 640px)')
    const update = () => {
      if (mqLg.matches) setCount(3)
      else if (mqSm.matches) setCount(2)
      else setCount(1)
    }
    update()
    mqLg.addEventListener('change', update)
    mqSm.addEventListener('change', update)
    return () => {
      mqLg.removeEventListener('change', update)
      mqSm.removeEventListener('change', update)
    }
  }, [])

  return count
}

/**
 * Card carousel with next-card peek so it clearly reads as a slider on load.
 */
export default function SmoothCardSlider({
  children,
  autoPlay = false,
  interval = 5000,
  emptyMessage = 'Nothing to show yet.',
}) {
  const items = useMemo(() => (Array.isArray(children) ? children : [children]).filter(Boolean), [children])
  const visible = useVisibleCount()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef(null)
  const total = items.length
  const needsSlider = total > visible
  const maxIndex = Math.max(0, total - visible)

  useEffect(() => {
    setIndex(0)
  }, [total, visible])

  useEffect(() => {
    setIndex((i) => Math.min(i, maxIndex))
  }, [maxIndex])

  useEffect(() => {
    if (!autoPlay || !needsSlider || paused || total <= 1) return undefined
    const id = window.setInterval(() => {
      setIndex((i) => (i >= maxIndex ? 0 : i + 1))
    }, interval)
    return () => window.clearInterval(id)
  }, [autoPlay, needsSlider, paused, maxIndex, interval, total])

  if (!total) {
    return <p className="mt-10 text-center text-sm text-gray-500">{emptyMessage}</p>
  }

  const goPrev = () => setIndex((i) => Math.max(0, i - 1))
  const goNext = () => setIndex((i) => Math.min(maxIndex, i + 1))

  // Peek: viewport fits slightly less than N cards so the next card peeks (~12%)
  const peekFactor = needsSlider ? 0.88 : 1
  const slideBasis = visible / peekFactor
  const trackWidthPct = (total / slideBasis) * 100
  const translatePct = total > 0 ? (index / total) * 100 : 0

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
  }
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) < 40) return
    if (dx > 0) goPrev()
    else goNext()
  }

  return (
    <div
      className="mt-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Framed carousel — makes slider purpose obvious */}
      <div className="relative rounded-2xl border border-velvet-gold/25 bg-gradient-to-b from-white/80 to-velvet-cream/40 px-4 pb-6 pt-6 shadow-sm sm:px-6 sm:pb-8 sm:pt-7">
        {needsSlider && (
          <div className="mb-6 flex items-center justify-between gap-3 sm:mb-7">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-velvet-burgundy/70">
              Slide to explore
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={index === 0}
                aria-label="Previous"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={index >= maxIndex}
                aria-label="Next"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div
          className="overflow-hidden py-2"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div
            className="flex will-change-transform"
            style={{
              width: `${trackWidthPct}%`,
              transform: `translate3d(-${translatePct}%, 0, 0)`,
              transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {items.map((child, i) => (
              <div
                key={child.key ?? i}
                className="shrink-0 px-2 sm:px-2.5"
                style={{ width: `${100 / total}%` }}
              >
                <div className="h-full">{child}</div>
              </div>
            ))}
          </div>
        </div>

        {needsSlider && (
          <div className="mt-7 flex items-center justify-center gap-3 sm:mt-8">
            {Array.from({ length: maxIndex + 1 }).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => setIndex(i)}
                className={`rounded-full transition-all duration-300 ${
                  i === index
                    ? 'h-2.5 w-8 bg-velvet-burgundy'
                    : 'h-2.5 w-2.5 bg-velvet-gold/35 hover:bg-velvet-gold/60'
                }`}
              />
            ))}
            <span className="ml-1 font-display text-xs text-gray-500">
              {index + 1} of {maxIndex + 1}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
