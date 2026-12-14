import { useEffect, useMemo, useState } from 'react'
import { Calendar, RefreshCw } from 'lucide-react'
import { api } from '../../services/api'
import { timeSlots } from '../../constants'

const STATUS_OPTIONS = [
  { id: 'available', label: 'Available', className: 'bg-velvet-sage/15 text-velvet-sage border-velvet-sage/30' },
  { id: 'booked', label: 'Booked', className: 'bg-red-100 text-red-700 border-red-200' },
  { id: 'blocked', label: 'Blocked', className: 'bg-gray-100 text-gray-600 border-gray-200' },
]

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export default function BusinessAvailability() {
  const [venues, setVenues] = useState([])
  const [venueId, setVenueId] = useState('')
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const [slotStatus, setSlotStatus] = useState({
    morning: 'available',
    lunch: 'available',
    night: 'available',
  })
  const [upcoming, setUpcoming] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const selectedVenue = useMemo(
    () => venues.find((v) => String(v.id) === String(venueId)),
    [venues, venueId]
  )

  const loadVenues = async () => {
    setLoading(true)
    setError('')
    try {
      const d = await api.getBusinessDashboard()
      const list = d.venues || []
      setVenues(list)
      if (!venueId && list[0]) setVenueId(String(list[0].id))
    } catch {
      setError('Could not load venues. Login as a business account.')
    } finally {
      setLoading(false)
    }
  }

  const loadDateSlots = async (id, date) => {
    if (!id || !date) return
    setError('')
    try {
      const d = await api.getBusinessVenueAvailability(id, date)
      const next = { morning: 'available', lunch: 'available', night: 'available' }
      for (const row of d.availability || []) {
        if (row.time_slot && next[row.time_slot] !== undefined) {
          next[row.time_slot] = row.status
        }
      }
      setSlotStatus(next)
    } catch (err) {
      setError(err.message || 'Failed to load availability')
    }
  }

  const loadUpcoming = async (id) => {
    if (!id) return
    try {
      const d = await api.getBusinessVenueAvailability(id)
      setUpcoming(d.availability || [])
    } catch {
      setUpcoming([])
    }
  }

  useEffect(() => {
    loadVenues()
  }, [])

  useEffect(() => {
    if (!venueId) return
    loadDateSlots(venueId, selectedDate)
    loadUpcoming(venueId)
  }, [venueId, selectedDate])

  const setAll = (status) => {
    setSlotStatus({ morning: status, lunch: status, night: status })
  }

  const saveDay = async () => {
    if (!venueId || !selectedDate) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await api.setBusinessVenueAvailability(venueId, {
        eventDate: selectedDate,
        slots: timeSlots.map((s) => ({
          time_slot: s.id,
          status: slotStatus[s.id] || 'available',
        })),
      })
      setMessage(`Availability saved for ${selectedDate}`)
      await loadUpcoming(venueId)
    } catch (err) {
      setError(err.message || 'Failed to save availability')
    } finally {
      setSaving(false)
    }
  }

  const groupedUpcoming = useMemo(() => {
    const map = {}
    for (const row of upcoming) {
      const day = String(row.event_date).slice(0, 10)
      if (!map[day]) map[day] = {}
      map[day][row.time_slot] = row.status
    }
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 21)
  }, [upcoming])

  return (
    <div className="space-y-6">
      <div className="card-velvet p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Availability Calendar</h2>
            <p className="text-sm text-gray-500">
              Mark morning / lunch / night slots as Available, Booked, or Blocked. Customers see this on the hall detail page.
            </p>
          </div>
          <button type="button" onClick={loadVenues} className="btn-ghost text-sm">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        {loading && <p className="mt-4 text-sm text-gray-400">Loading venues...</p>}
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && <p className="mt-4 rounded-xl bg-velvet-sage/10 p-3 text-sm text-velvet-sage">{message}</p>}

        {!loading && venues.length === 0 && (
          <p className="mt-4 rounded-xl bg-velvet-cream p-6 text-center text-gray-500">
            No halls yet. Add a venue in My Listings first.
          </p>
        )}

        {venues.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Select Hall</label>
              <select
                className="input-velvet"
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
              >
                <option disabled>Select Hall</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.area ? `(${v.area})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Date</label>
              <input
                type="date"
                className="input-velvet"
                value={selectedDate}
                min={todayISO()}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {selectedVenue && (
        <div className="card-velvet p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-velvet-burgundy" />
              <div>
                <h3 className="font-display font-semibold">{selectedVenue.name}</h3>
                <p className="text-sm text-gray-500">Set slots for {selectedDate}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setAll('available')} className="btn-ghost text-xs">
                All Available
              </button>
              <button type="button" onClick={() => setAll('blocked')} className="btn-ghost text-xs">
                All Blocked
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {timeSlots.map((slot) => (
              <div key={slot.id} className="rounded-xl border border-velvet-gold/20 p-4">
                <p className="font-semibold">{slot.label}</p>
                <p className="text-sm text-gray-500">{slot.time}</p>
                <div className="mt-3 space-y-2">
                  {STATUS_OPTIONS.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                        slotStatus[slot.id] === opt.id ? opt.className : 'border-transparent bg-velvet-cream text-gray-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`slot-${slot.id}`}
                        className="text-velvet-burgundy focus:ring-velvet-burgundy"
                        checked={slotStatus[slot.id] === opt.id}
                        onChange={() => setSlotStatus((s) => ({ ...s, [slot.id]: opt.id }))}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={saveDay}
            className="btn-primary mt-5 w-full sm:w-auto"
          >
            {saving ? 'Saving...' : 'Save Availability for This Date'}
          </button>
        </div>
      )}

      {selectedVenue && (
        <div className="card-velvet p-6">
          <h3 className="font-display text-base font-semibold">Upcoming Schedule</h3>
          <p className="text-sm text-gray-500">Next dated slots you have configured</p>
          {groupedUpcoming.length === 0 ? (
            <p className="mt-4 rounded-xl bg-velvet-cream p-4 text-sm text-gray-500">
              No availability set yet for this hall. Save a date above to populate the customer calendar.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-velvet-gold/20 text-left text-gray-500">
                    <th className="pb-2 pr-4">Date</th>
                    <th className="pb-2 pr-4">Morning</th>
                    <th className="pb-2 pr-4">Lunch</th>
                    <th className="pb-2">Night</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedUpcoming.map(([day, slots]) => (
                    <tr key={day} className="border-b border-velvet-gold/10">
                      <td className="py-2.5 pr-4 font-medium">{day}</td>
                      {['morning', 'lunch', 'night'].map((key) => {
                        const st = slots[key] || '—'
                        const style = STATUS_OPTIONS.find((o) => o.id === st)?.className || 'bg-gray-50 text-gray-400'
                        return (
                          <td key={key} className="py-2.5 pr-4">
                            <span className={`inline-block rounded-full border px-2 py-0.5 text-xs capitalize ${style}`}>
                              {st}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
