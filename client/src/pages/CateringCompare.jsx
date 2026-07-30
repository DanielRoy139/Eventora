import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { formatPrice } from '../utils/format'

export default function CateringCompare() {
  const [guests, setGuests] = useState(500)
  const [data, setData] = useState(null)

  useEffect(() => {
    api.compareCatering(guests).then(setData).catch(() => {})
  }, [guests])

  const rows = [
    data?.hallCatering
      ? {
          id: 'hall',
          name: 'Hall Catering',
          caterer: 'Venue package estimate',
          perHead: 1800,
          total: data.hallCatering.cost,
          dishes: ['Venue package estimate'],
          highlight: true,
        }
      : null,
    ...(data?.externalPackages || []).map((p) => ({
      id: p.id,
      name: p.name,
      caterer: p.caterer,
      perHead: p.perHead,
      total: p.totalCost,
      dishes: p.dishes || [],
      highlight: false,
    })),
  ].filter(Boolean)

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="section-title">Catering Cost Comparison</h1>
        <p className="mt-2 text-gray-500">Compare hall catering vs external caterers</p>

        <div className="mt-6 card-velvet p-5 sm:p-6">
          <label className="text-sm font-medium">Number of Guests</label>
          <input
            type="number"
            className="input-velvet mt-1 w-full max-w-xs"
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
          />
        </div>

        {data && (
          <>
            <div className="mt-6 space-y-4 md:hidden">
              {rows.map((row) => (
                <article
                  key={row.id}
                  className={`rounded-2xl border border-velvet-gold/20 p-4 ${
                    row.highlight ? 'bg-velvet-burgundy/5' : 'bg-white'
                  }`}
                >
                  <h3 className="font-display text-lg font-semibold">{row.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{row.caterer}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-velvet-cream p-3">
                      <p className="text-xs text-gray-500">Per head</p>
                      <p className="mt-1 font-semibold text-velvet-burgundy">{formatPrice(row.perHead)}</p>
                    </div>
                    <div className="rounded-xl bg-velvet-cream p-3">
                      <p className="text-xs text-gray-500">Total ({guests})</p>
                      <p className="mt-1 font-semibold text-velvet-burgundy">{formatPrice(row.total)}</p>
                    </div>
                  </div>
                  <p className="mt-3 break-words text-sm text-gray-500">{row.dishes.join(', ')}</p>
                </article>
              ))}
            </div>

            <div className="mt-8 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-velvet-gold/20 text-left">
                    <th className="p-3">Option</th>
                    <th className="p-3">Per Head</th>
                    <th className="p-3">Total ({guests} guests)</th>
                    <th className="p-3">Dishes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className={row.highlight ? 'bg-velvet-burgundy/5' : 'border-b border-velvet-gold/10'}
                    >
                      <td className="p-3 font-medium">
                        {row.name}{' '}
                        {!row.highlight && <span className="text-gray-400">({row.caterer})</span>}
                      </td>
                      <td className="p-3">{row.highlight ? `~${formatPrice(row.perHead)}` : formatPrice(row.perHead)}</td>
                      <td className="p-3 font-semibold text-velvet-burgundy">{formatPrice(row.total)}</td>
                      <td className="max-w-xs break-words p-3 text-gray-500">{row.dishes.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
