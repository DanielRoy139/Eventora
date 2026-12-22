import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { Star, BadgeCheck, Users } from 'lucide-react'
import { formatPrice } from '../utils/format'
import SmoothCardSlider from '../components/SmoothCardSlider'
import CustomCateringBuilder from '../components/CustomCateringBuilder'
import CateringBookingForm from '../components/CateringBookingForm'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Catering() {
  const { user } = useAuth()
  const { toastInfo } = useToast()
  const navigate = useNavigate()
  const [packages, setPackages] = useState([])
  const [selectedCaterer, setSelectedCaterer] = useState('')
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    api.getCatering().then((d) => {
      const list = d.packages || []
      setPackages(list)
      const first = [...new Set(list.map((p) => p.caterer).filter(Boolean))].sort()[0] || ''
      setSelectedCaterer(first)
    }).catch(() => {})
  }, [])

  const caterers = useMemo(
    () => [...new Set(packages.map((p) => p.caterer).filter(Boolean))].sort(),
    [packages]
  )

  const filtered = useMemo(
    () => (selectedCaterer ? packages.filter((p) => p.caterer === selectedCaterer) : []),
    [packages, selectedCaterer]
  )

  const requireCustomer = () => {
    if (!user) {
      navigate('/login', { state: { from: '/catering' } })
      return false
    }
    if (user.role !== 'customer') {
      toastInfo('Customer account needed', 'Login as a customer to book catering.')
      return false
    }
    return true
  }

  const bookPackage = (pkg) => {
    if (!requireCustomer()) return
    setBooking({
      mode: 'package',
      packageId: pkg.id,
      packageName: pkg.name,
      caterer: pkg.caterer,
      perHead: Number(pkg.per_head_price || pkg.perHead || 0),
      minGuests: Number(pkg.min_guests || pkg.minGuests || 50),
    })
  }

  const bookCustom = ({ items, guests, perHead, minGuests }) => {
    if (!requireCustomer()) return
    const caterersInMenu = [...new Set(items.map((item) => item.caterer).filter(Boolean))]
    setBooking({
      mode: 'custom',
      items,
      guestCount: guests,
      perHead,
      minGuests,
      caterer: caterersInMenu.join(', '),
    })
  }

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="section-title">Catering Services</h1>
            <p className="mt-2 text-gray-500">Choose a default package, or mix dishes from different packages and caterers</p>
          </div>
          <Link to="/catering/compare" className="btn-secondary text-sm">Compare Hall vs External Catering</Link>
        </div>

        <div className="mt-6 max-w-md">
          <label className="mb-1.5 block text-sm font-medium text-gray-600">Select Caterer</label>
          <select
            className="input-velvet"
            value={selectedCaterer}
            onChange={(e) => setSelectedCaterer(e.target.value)}
          >
            <option value="" disabled hidden>Select Caterer</option>
            {caterers.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>

        <div className="mt-6">
          <SmoothCardSlider emptyMessage={selectedCaterer ? 'No packages for this caterer yet.' : 'Select a caterer to view packages.'}>
            {filtered.map((pkg) => (
              <article key={pkg.id} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white shadow-none hover:shadow-none">
                <div className="relative aspect-[16/9] overflow-hidden bg-velvet-cream">
                  <img
                    src={pkg.image_url}
                    alt={pkg.name}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                    draggable={false}
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-velvet-burgundy/90 px-3 py-1 text-xs font-medium text-white">
                    {pkg.package_type}
                  </span>
                  {pkg.verified && (
                    <span className="badge-verified absolute right-3 top-3 bg-white/90">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{pkg.name}</h3>
                    <p className="text-sm text-gray-500">{pkg.caterer}</p>
                  </div>
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex items-center gap-1 text-sm">
                      <Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" />{pkg.rating}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Users className="h-4 w-4" /> Min {pkg.min_guests || pkg.minGuests} guests
                    </div>
                  </div>
                  <p className="mt-4 font-display text-2xl font-bold text-velvet-burgundy">
                    {formatPrice(pkg.per_head_price || pkg.perHead)}{' '}
                    <span className="text-sm font-normal text-gray-500">/ head</span>
                  </p>
                  <ul className="mt-4 flex-1 space-y-1.5">
                    {(pkg.dishes || []).map((dish) => (
                      <li key={dish} className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-velvet-gold" />{dish}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => bookPackage(pkg)}
                    className="btn-primary mt-5 w-full text-sm"
                  >
                    Book Catering
                  </button>
                </div>
              </article>
            ))}
          </SmoothCardSlider>
        </div>

        <CustomCateringBuilder
          packages={packages}
          selectedCaterer={selectedCaterer}
          onBook={bookCustom}
        />
      </div>

      {booking && (
        <CateringBookingForm
          booking={booking}
          onClose={() => setBooking(null)}
        />
      )}
    </div>
  )
}
