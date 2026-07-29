import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { formatPrice } from '../utils/format'

export default function CateringCompare() {
  const [guests, setGuests] = useState(500)
  const [data, setData] = useState(null)

  useEffect(() => {
    api.compareCatering(guests).then(setData).catch(() => {})
  }, [guests])

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="section-title">Catering Cost Comparison</h1>
        <p className="mt-2 text-gray-500">Compare hall catering vs external caterers</p>

        <div className="mt-6 card-velvet p-6">
          <label className="text-sm font-medium">Number of Guests</label>
          <input type="number" className="input-velvet mt-1 max-w-xs" value={guests} onChange={(e) => setGuests(Number(e.target.value))} />
        </div>

        {data && (
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
              <thead>
                <tr className="border-b border-velvet-gold/20 text-left">
                  <th className="p-3">Option</th>
                  <th className="p-3">Per Head</th>
                  <th className="p-3">Total ({guests} guests)</th>
                  <th className="p-3">Dishes</th>
                </tr>
              </thead>
              <tbody>
                {data.hallCatering && (
                  <tr className="bg-velvet-burgundy/5">
                    <td className="p-3 font-medium">Hall Catering</td>
                    <td className="p-3">~{formatPrice(1800)}</td>
                    <td className="p-3 font-semibold text-velvet-burgundy">{formatPrice(data.hallCatering.cost)}</td>
                    <td className="p-3 text-gray-500">Venue package estimate</td>
                  </tr>
                )}
                {data.externalPackages?.map((p) => (
                  <tr key={p.id} className="border-b border-velvet-gold/10">
                    <td className="p-3">{p.name} <span className="text-gray-400">({p.caterer})</span></td>
                    <td className="p-3">{formatPrice(p.perHead)}</td>
                    <td className="p-3 font-semibold">{formatPrice(p.totalCost)}</td>
                    <td className="p-3 text-gray-500">{p.dishes.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
