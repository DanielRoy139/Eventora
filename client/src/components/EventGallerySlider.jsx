import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function useVisibleCount() {
  const [count, setCount] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches ? 3 : 2
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)')
    const update = () => setCount(mq.matches ? 3 : 2)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return count
}

export default function EventGallerySlider({ images = [], venueName = 'Venue' }) {
  const visible = useVisibleCount()
  const [index, setIndex] = useState(0)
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

  // Each slide is 100/total of the track; track is (total/visible)*100% of viewport
  const trackWidthPct = (total / visible) * 100
  const translatePct = total > 0 ? (index / total) * 100 : 0

  return (
    <div className="relative mt-4 px-1 sm:px-2">
      <div className="overflow-hidden rounded-xl">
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
                className="aspect-square w-full rounded-xl object-cover"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      {needsSlider && (
        <>
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            aria-label="Previous gallery images"
            className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-velvet-gold/30 bg-white/95 p-2 shadow-md transition hover:bg-velvet-cream disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5 text-velvet-burgundy" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={index >= maxIndex}
            aria-label="Next gallery images"
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-velvet-gold/30 bg-white/95 p-2 shadow-md transition hover:bg-velvet-cream disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5 text-velvet-burgundy" />
          </button>

          <div className="mt-4 flex items-center justify-center gap-2">
            {Array.from({ length: maxIndex + 1 }).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Gallery slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === index ? 'w-5 bg-velvet-burgundy' : 'w-2 bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
