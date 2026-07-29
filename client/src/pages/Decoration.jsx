import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { Star, BadgeCheck } from 'lucide-react'
import { formatPrice } from '../utils/format'
import SmoothCardSlider from '../components/SmoothCardSlider'

export default function Decoration() {
  const [themes, setThemes] = useState([])

  useEffect(() => {
    api.getDecoration().then((d) => setThemes(d.themes)).catch(() => {})
  }, [])

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <h1 className="section-title">Decoration Themes</h1>
        <p className="mt-2 text-gray-500">Mehndi, Barat, Walima, Birthday & Corporate decoration packages</p>

        <SmoothCardSlider emptyMessage="No decoration themes yet.">
          {themes.map((theme) => (
            <article
              key={theme.id}
              className="group h-full overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white shadow-none transition-shadow hover:shadow-none"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={theme.image_url || theme.image}
                  alt={theme.name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                  draggable={false}
                />
                <span className="absolute left-3 top-3 z-10 rounded-full bg-velvet-burgundy/90 px-3 py-1 text-xs font-medium text-white">
                  {theme.theme_type || theme.type}
                </span>
                {theme.verified && (
                  <span className="badge-verified absolute right-3 top-3 z-10 bg-white/90">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold">{theme.name}</h3>
                <p className="text-sm text-gray-500">{theme.decorator}</p>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm">
                    <Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" />
                    {theme.rating}
                  </div>
                  <p className="font-semibold text-velvet-burgundy">{formatPrice(theme.price)}</p>
                </div>
              </div>
            </article>
          ))}
        </SmoothCardSlider>
      </div>
    </div>
  )
}
