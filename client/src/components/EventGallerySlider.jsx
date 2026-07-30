import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function useVisibleCount() {
  const [count, setCount] = useState(() => {
    if (typeof window === 'undefined') return 1
    if (window.matchMedia('(min-width: 640px)').matches) return 3
    return 1
  })

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)')
    const update = () => setCount(mq.matches ? 3 : 1)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return count
}

export default function EventGallerySlider({ images = [], venueName = 'Venue' }) {
  const visible = useVisibleCount()
  const [index, setIndex] = useState(0)
  const touchStartX = useRef(null)
  const total = images.length
  const needsSlider = total > visible
  const maxIndex = Math.max(0, total - visible)

  useEffect(() => {
    setIndex(0)
  }, [images, visible])

  useEffect(() => {
    setIndex((i) => Math.min(i, maxIndex))
  }, [maxIndex])

  if (!total) {
    return (
      <p className="mt-4 text-sm text-gray-500">No gallery photos uploaded by the venue owner yet.</p>
    )
  }

  const goPrev = () => setIndex((i) => Math.max(0, i - 1))
  const goNext = () => setIndex((i) => Math.min(maxIndex, i + 1))

  const onTouchStart = (event) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null
  }

  const onTouchEnd = (event) => {
    if (touchStartX.current == null) return
    const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < 40) return
    if (delta < 0) goNext()
    else goPrev()
  }

  const trackWidthPct = (total / visible) * 100
  const translatePct = total > 0 ? (index / total) * 100 : 0

  return (
    <div className="relative mt-4">
      <div
        className="overflow-hidden rounded-xl"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="flex will-change-transform"
          style={{
            width: `${trackWidthPct}%`,
            transform: `translate3d(-${translatePct}%, 0, 0)`,
            transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {images.map((img, i) => (
            <div
              key={`${img}-${i}`}
              className="shrink-0 px-1.5"
              style={{ width: `${100 / total}%` }}
            >
              <img
                src={img}
                alt={`${venueName} gallery ${i + 1}`}
                className="aspect-[4/3] w-full rounded-xl object-cover sm:aspect-square"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      {needsSlider && (
        <>
          <div className="absolute -top-12 right-0 hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0}
              aria-label="Previous gallery images"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={index >= maxIndex}
              aria-label="Next gallery images"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 sm:justify-center">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0}
              aria-label="Previous gallery images"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35 sm:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Gallery slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    i === index ? 'w-6 bg-velvet-burgundy' : 'w-2.5 bg-gray-300 hover:bg-gray-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={goNext}
              disabled={index >= maxIndex}
              aria-label="Next gallery images"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-sm transition hover:bg-velvet-burgundy-dark disabled:cursor-not-allowed disabled:opacity-35 sm:hidden"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
