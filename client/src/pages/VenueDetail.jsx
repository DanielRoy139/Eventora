import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  Star, MapPin, Users, BadgeCheck, Heart, Check, Phone, Mail, ArrowLeft, Send, Play, MessageCircle,
  Sparkles,
} from 'lucide-react'
import { timeSlots } from '../constants'
import { formatPrice, formatPriceRange } from '../utils/format'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import MapView from '../components/MapView'
import FAQSection from '../components/FAQSection'
import ReviewSection from '../components/ReviewSection'
import EventGallerySlider from '../components/EventGallerySlider'

export default function VenueDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const { toastWishlist, toastInfo, toastError, toastSuccess } = useToast()
  const [venue, setVenue] = useState(null)
  const [reviews, setReviews] = useState([])
  const [wishlisted, setWishlisted] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [availability, setAvailability] = useState([])
  const [addons, setAddons] = useState([])
  const [selectedAddonIds, setSelectedAddonIds] = useState([])
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [bookingSent, setBookingSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [messaging, setMessaging] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingForm, setBookingForm] = useState({
    name: '', email: '', phone: '', guestCount: '', eventType: 'Wedding', notes: '',
  })

  useEffect(() => {
    api.getVenue(id).then(setVenue).catch(() => {})
    api.getVenueReviews(id).then((d) => setReviews(d.reviews)).catch(() => {})
    api.getAddons(id).then((d) => setAddons(d.addons || [])).catch(() => setAddons([]))
    setSelectedAddonIds([])
  }, [id])

  useEffect(() => {
    if (searchParams.get('book') !== '1' || !venue) return
    if (!user) {
      navigate('/login', { replace: true, state: { from: `/venues/${id}?book=1` } })
      return
    }
    if (user.role !== 'customer') {
      setBookingError('Please login with a customer account to book a venue.')
      setSearchParams({}, { replace: true })
      return
    }
    setShowBookingForm(true)
    setBookingError('')
    setSearchParams({}, { replace: true })
    window.setTimeout(() => {
      document.getElementById('venue-booking-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 80)
  }, [searchParams, venue, user, id, navigate, setSearchParams])

  useEffect(() => {
    if (!user || user.role !== 'customer') {
      setWishlisted(false)
      return
    }
    api.getWishlist()
      .then((d) => setWishlisted((d.wishlist || []).some((v) => String(v.id) === String(id))))
      .catch(() => setWishlisted(false))
  }, [user, id])

  useEffect(() => {
    if (user) {
      setBookingForm((f) => ({
        ...f,
        name: f.name || user.name || '',
        email: f.email || user.email || '',
        phone: f.phone || user.phone || '',
      }))
    }
  }, [user])

  useEffect(() => {
    if (selectedDate) {
      api.getAvailability(id, selectedDate)
        .then((d) => setAvailability(d.availability || []))
        .catch(() => setAvailability([]))
    } else {
      setAvailability([])
    }
  }, [id, selectedDate])

  // Clear booked slot if customer had selected it before availability loaded/changed
  useEffect(() => {
    if (!selectedSlot || !selectedDate) return
    const slot = availability.find((a) => a.time_slot === selectedSlot)
    if (slot && slot.status !== 'available') {
      setSelectedSlot('')
    }
  }, [availability, selectedDate, selectedSlot])

  const toggleWishlist = async () => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') {
      toastInfo('Customer account needed', 'Please login with a customer account to save halls to wishlist.')
      return
    }
    try {
      const result = await api.toggleWishlist(Number(id))
      setWishlisted(!!result.added)
      if (result.added) {
        toastWishlist(
          'Saved to Wishlist',
          `${venue?.name || 'Hall'} has been added to your wishlist.`,
          {
            actionLabel: 'View Wishlist',
            onAction: () => navigate('/wishlist'),
          }
        )
      } else {
        toastInfo('Removed from Wishlist', `${venue?.name || 'Hall'} was removed from your wishlist.`)
      }
    } catch (err) {
      toastError('Wishlist update failed', err.message || 'Could not update wishlist. Please login again.')
    }
  }

  const openBooking = () => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') {
      setBookingError('Please login with a customer account to book a venue.')
      return
    }
    setShowBookingForm(true)
    setBookingError('')
    window.setTimeout(() => {
      document.getElementById('venue-booking-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 50)
  }

  const startChatWithBusiness = async () => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') {
      toastInfo('Customer account needed', 'Login as a customer to message this business.')
      return
    }
    setMessaging(true)
    try {
      const res = await api.startVenueChat(
        Number(id),
        `Hi, I'm interested in ${venue?.name || 'your venue'}. Can we discuss availability?`
      )
      toastSuccess('Chat started', 'You can continue the conversation in Messages.')
      navigate(`/dashboard/messages?c=${res.conversation.id}`)
    } catch (err) {
      toastError('Could not start chat', err.message || 'Please try again.')
    } finally {
      setMessaging(false)
    }
  }

  const handleBooking = async (e) => {
    e.preventDefault()
    setBookingError('')

    if (!user) {
      navigate('/login')
      return
    }
    if (!selectedDate) {
      setBookingError('Please select an event date from the availability calendar.')
      return
    }
    if (!selectedSlot) {
      setBookingError('Please select a time slot (Morning / Lunch / Night).')
      return
    }

    const selectedStatus = (() => {
      const slot = availability.find((a) => a.time_slot === selectedSlot)
      if (!slot) return 'available'
      return slot.status === 'available' ? 'available' : 'booked'
    })()
    if (selectedStatus !== 'available') {
      setBookingError('This time slot is already booked. Please choose an available slot.')
      setSelectedSlot('')
      return
    }

    const guests = Number(bookingForm.guestCount)
    const maxCapacity = Number(venue?.capacity) || 0
    if (!guests || guests < 1) {
      setBookingError('Please enter a valid guest count.')
      return
    }
    if (maxCapacity > 0 && guests > maxCapacity) {
      setBookingError(
        `Guest count cannot exceed venue capacity (${maxCapacity.toLocaleString()}). You entered ${guests.toLocaleString()}.`
      )
      return
    }

    setSubmitting(true)
    try {
      await api.createBooking({
        venueId: Number(id),
        eventDate: selectedDate,
        timeSlot: selectedSlot,
        guestCount: guests,
        eventType: bookingForm.eventType,
        addonIds: selectedAddonIds,
        notes: [
          bookingForm.notes,
          bookingForm.name && `Contact: ${bookingForm.name}`,
          bookingForm.phone && `Phone: ${bookingForm.phone}`,
          bookingForm.email && `Email: ${bookingForm.email}`,
        ].filter(Boolean).join(' | '),
      })
      setBookingSent(true)
    } catch (err) {
      setBookingError(err.message || 'Booking failed. Please login as customer and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!venue) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-gray-500">Loading venue...</p>
      </div>
    )
  }

  const slotStatus = (slotId) => {
    const slot = availability.find((a) => a.time_slot === slotId)
    if (!slot) return 'available'
    // Customers can only book "available"; booked + blocked both show as unavailable
    return slot.status === 'available' ? 'available' : 'booked'
  }

  const isSlotBookable = (slotId) => {
    if (!selectedDate) return false
    return slotStatus(slotId) === 'available'
  }

  const toggleAddon = (addonId) => {
    setSelectedAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((id) => id !== addonId)
        : [...current, addonId]
    )
  }

  const selectedAddons = addons.filter((addon) => selectedAddonIds.includes(addon.id))
  const venueBasePrice = Number(venue.price_min || venue.priceMin) || 0
  const addonTotal = selectedAddons.reduce((total, addon) => total + Number(addon.price), 0)
  const estimatedTotal = venueBasePrice + addonTotal

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Link to="/venues" className="btn-ghost mb-6 inline-flex text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to Venues
        </Link>

        <div className="relative min-h-[240px] overflow-hidden rounded-3xl aspect-[4/3] sm:min-h-0 sm:aspect-[21/9]">
          <img src={venue.image_url || venue.image} alt={venue.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-velvet-charcoal/70 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                {venue.verified && (
                  <span className="badge-verified mb-2"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>
                )}
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl md:text-5xl">{venue.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80 sm:text-base">
                  <span className="flex min-w-0 items-center gap-1"><MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{venue.area}, {venue.city}</span></span>
                  <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" /> {venue.rating} ({venue.review_count || venue.reviewCount} reviews)</span>
                </div>
              </div>
              <button onClick={toggleWishlist} className={`rounded-full p-3 backdrop-blur-sm ${wishlisted ? 'bg-velvet-burgundy text-white' : 'bg-white/20 text-white'}`}>
                <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <section className="card-velvet p-6">
              <h2 className="font-display text-xl font-semibold">About This Venue</h2>
              <p className="mt-3 text-gray-600">{venue.description}</p>
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-velvet-cream p-4 text-center">
                  <Users className="mx-auto h-5 w-5 text-velvet-burgundy" />
                  <p className="mt-2 text-sm text-gray-500">Capacity</p>
                  <p className="font-semibold">{venue.capacity}</p>
                </div>
                <div className="rounded-xl bg-velvet-cream p-4 text-center">
                  <p className="text-sm text-gray-500">Type</p>
                  <p className="mt-2 font-semibold">{venue.venue_type || venue.type}</p>
                </div>
                <div className="rounded-xl bg-velvet-cream p-4 text-center">
                  <p className="text-sm text-gray-500">Cancellation</p>
                  <p className="mt-2 text-xs font-semibold">50% refund if 30 days prior</p>
                </div>
                <div className="rounded-xl bg-velvet-cream p-4 text-center">
                  <p className="text-sm text-gray-500">Advance</p>
                  <p className="mt-2 text-xs font-semibold">30% required</p>
                </div>
              </div>
            </section>

            {/* Event Gallery */}
            <section className="card-velvet p-6">
              <h2 className="font-display text-xl font-semibold">Event Gallery</h2>
              <EventGallerySlider images={venue.gallery || []} venueName={venue.name} />
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-velvet-cream p-4 text-sm text-gray-500">
                <Play className="h-5 w-5 text-velvet-burgundy" />
                360° Virtual Tour — Click to explore venue in immersive view (demo)
              </div>
            </section>

            <section className="card-velvet p-6">
              <h2 className="font-display text-xl font-semibold">Facilities</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(venue.facilities || []).map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-velvet-sage" />{f}</div>
                ))}
              </div>
            </section>

            <section className="card-velvet p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-velvet-gold/15 text-velvet-burgundy">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold">Add-on Services</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Optional services priced by this venue owner. These are charged separately from the venue.
                  </p>
                </div>
              </div>

              {addons.length > 0 ? (
                <>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {addons.map((addon) => {
                      const selected = selectedAddonIds.includes(addon.id)
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${
                            selected
                              ? 'border-velvet-burgundy bg-velvet-burgundy/[0.06]'
                              : 'border-velvet-gold/20 bg-white hover:border-velvet-burgundy/35'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              selected
                                ? 'border-velvet-burgundy bg-velvet-burgundy text-white'
                                : 'border-gray-300 bg-white'
                            }`}>
                              {selected && <Check className="h-3 w-3" />}
                            </span>
                            <span>
                              <span className="block text-sm font-medium">{addon.name}</span>
                              <span className="block text-xs capitalize text-gray-400">{addon.category || 'service'}</span>
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold text-velvet-burgundy">
                            +{formatPrice(addon.price)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-velvet-cream p-4">
                    <span className="text-sm text-gray-600">
                      {selectedAddons.length} add-on{selectedAddons.length !== 1 ? 's' : ''} selected
                    </span>
                    <span className="font-semibold text-velvet-burgundy">
                      Add-ons: {formatPrice(addonTotal)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-5 rounded-xl bg-velvet-cream p-4 text-sm text-gray-500">
                  This venue has not enabled any optional add-on services.
                </p>
              )}
            </section>

            <section className="card-velvet p-6">
              <h2 className="font-display text-xl font-semibold">Availability Calendar</h2>
              <p className="mt-1 text-sm text-gray-500">Choose date and slot here, then submit booking on the right.</p>
              <input type="date" className="input-velvet mt-4 max-w-xs" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {timeSlots.map((slot) => {
                  const status = slotStatus(slot.id)
                  const canSelect = isSlotBookable(slot.id)
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!canSelect}
                      onClick={() => canSelect && setSelectedSlot(slot.id)}
                      className={`rounded-xl border-2 p-4 text-left transition ${
                        selectedSlot === slot.id
                          ? 'border-velvet-burgundy bg-velvet-burgundy/5'
                          : 'border-velvet-gold/20'
                      } ${!canSelect ? 'cursor-not-allowed opacity-60' : 'hover:border-velvet-burgundy/40'}`}
                    >
                      <p className="font-semibold">{slot.label}</p>
                      <p className="text-sm text-gray-500">{slot.time}</p>
                      <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${canSelect ? 'bg-velvet-sage/15 text-velvet-sage' : 'bg-red-100 text-red-600'}`}>
                        {!selectedDate ? 'Select date' : canSelect ? 'Available' : 'Booked'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="card-velvet p-6">
              <h2 className="font-display text-xl font-semibold">Location</h2>
              <p className="mt-1 text-sm text-gray-500">
                {[venue.address, venue.area, venue.city].filter(Boolean).join(' · ') || 'Karachi'}
              </p>
              <div className="mt-4">
                <MapView
                  lat={venue.latitude}
                  lng={venue.longitude}
                  name={venue.name}
                  address={[venue.address, venue.area, venue.city].filter(Boolean).join(', ')}
                />
              </div>
            </section>
            <FAQSection faqs={venue.faqs} />
          </div>

          <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="card-velvet p-5 sm:p-6">
              <p className="text-sm text-gray-500">Starting from</p>
              <p className="font-display text-2xl font-bold text-velvet-burgundy">
                {formatPriceRange(venue.price_min || venue.priceMin, venue.price_max || venue.priceMax)}
              </p>
              {selectedAddons.length > 0 && (
                <div className="mt-4 space-y-2 rounded-xl bg-velvet-cream p-4 text-sm">
                  <div className="flex justify-between gap-3 text-gray-600">
                    <span>Venue starting price</span>
                    <span>{formatPrice(venueBasePrice)}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-gray-600">
                    <span>Add-ons ({selectedAddons.length})</span>
                    <span>+{formatPrice(addonTotal)}</span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-velvet-gold/20 pt-2 font-semibold text-velvet-burgundy">
                    <span>Estimated total</span>
                    <span>{formatPrice(estimatedTotal)}</span>
                  </div>
                </div>
              )}
              {!showBookingForm && !bookingSent && (
                <>
                  <button onClick={openBooking} className="btn-primary mt-4 hidden w-full lg:flex">
                    <Send className="h-4 w-4" /> Send Booking Request
                  </button>
                  <button
                    type="button"
                    onClick={startChatWithBusiness}
                    disabled={messaging}
                    className="btn-secondary mt-2 w-full"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {messaging ? 'Opening chat...' : 'Message Business'}
                  </button>
                </>
              )}
              {bookingError && !showBookingForm && (
                <p className="mt-2 text-sm text-red-600">{bookingError}</p>
              )}
              {showBookingForm && !bookingSent && (
                <form id="venue-booking-form" onSubmit={handleBooking} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Event Date</label>
                    <input
                      type="date"
                      className="input-velvet"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Time Slot</label>
                    <select
                      className="input-velvet"
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      required
                      disabled={!selectedDate}
                    >
                      <option value="" disabled hidden>{selectedDate ? 'Select available slot' : 'Select date first'}</option>
                      {timeSlots.map((s) => {
                        const booked = selectedDate && slotStatus(s.id) !== 'available'
                        return (
                          <option key={s.id} value={s.id} disabled={booked}>
                            {s.label} ({s.time}){booked ? ' — Booked' : ''}
                          </option>
                        )
                      })}
                    </select>
                    {selectedDate && (
                      <p className="mt-1 text-xs text-gray-500">
                        Booked slots are disabled and cannot be selected.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Full Name</label>
                    <input
                      type="text"
                      placeholder="Your full name"
                      className="input-velvet"
                      value={bookingForm.name}
                      onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Email</label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      className="input-velvet"
                      value={bookingForm.email}
                      onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Phone</label>
                    <input
                      type="tel"
                      placeholder="+92 300 0000000"
                      className="input-velvet"
                      value={bookingForm.phone}
                      onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Guest Count</label>
                    <input
                      type="number"
                      placeholder="Number of guests"
                      className="input-velvet"
                      value={bookingForm.guestCount}
                      onChange={(e) => {
                        const value = e.target.value
                        setBookingForm({ ...bookingForm, guestCount: value })
                        const guests = Number(value)
                        const maxCapacity = Number(venue.capacity) || 0
                        if (value && maxCapacity > 0 && guests > maxCapacity) {
                          setBookingError(
                            `Guest count cannot exceed venue capacity (${maxCapacity.toLocaleString()}).`
                          )
                        } else if (bookingError.toLowerCase().includes('capacity')) {
                          setBookingError('')
                        }
                      }}
                      required
                      min="1"
                      max={venue.capacity || undefined}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Max capacity for this venue: {Number(venue.capacity || 0).toLocaleString()} guests
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Event Type</label>
                    <select
                      className="input-velvet"
                      value={bookingForm.eventType}
                      onChange={(e) => setBookingForm({ ...bookingForm, eventType: e.target.value })}
                    >
                      <option disabled>Event Type</option>
                      {['Wedding', 'Mehndi', 'Barat', 'Walima', 'Birthday', 'Corporate', 'Engagement'].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Notes</label>
                    <textarea
                      placeholder="Any special requests or details..."
                      className="input-velvet"
                      rows={2}
                      value={bookingForm.notes}
                      onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                    />
                  </div>
                  {bookingError && <p className="text-sm text-red-600">{bookingError}</p>}
                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                  <button
                    type="button"
                    onClick={startChatWithBusiness}
                    disabled={messaging}
                    className="btn-secondary w-full"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {messaging ? 'Opening chat...' : 'Message Business'}
                  </button>
                </form>
              )}
              {bookingSent && (
                <div className="mt-4 rounded-xl bg-velvet-sage/10 p-4 text-center">
                  <Check className="mx-auto h-8 w-8 text-velvet-sage" />
                  <p className="mt-2 font-semibold text-velvet-sage">Request Sent!</p>
                  <p className="text-sm text-gray-500">Status is Pending until the venue owner accepts or rejects it.</p>
                  <div className="mt-3 flex flex-col gap-2">
                    <Link to="/dashboard/bookings" className="btn-secondary text-sm">View My Bookings</Link>
                    <Link to="/dashboard" className="text-sm text-velvet-burgundy hover:underline">Go to Customer Dashboard</Link>
                  </div>
                </div>
              )}
              <Link to="/package-builder" className="btn-secondary mt-3 block w-full text-center text-sm">Build Event Package</Link>
            </div>
            <div className="card-velvet p-6">
              <h3 className="font-semibold">Contact</h3>
              {(venue.business_name || venue.businessName) && (
                <p className="mt-1 text-sm text-gray-500">{venue.business_name || venue.businessName}</p>
              )}
              <div className="mt-3 space-y-2 text-sm text-gray-600">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" />
                  {venue.business_phone || venue.businessPhone || 'Phone not added in Business Settings'}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0" />
                  {venue.business_email || venue.businessEmail || 'Email not added in Business Settings'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <ReviewSection venueId={Number(id)} reviews={reviews} />
        </div>
      </div>

      {!showBookingForm && !bookingSent && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-velvet-gold/25 bg-white/95 p-3 shadow-[0_-12px_35px_rgba(36,31,36,0.14)] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">
                Starting from
              </p>
              <p className="truncate font-display font-semibold text-velvet-burgundy">
                {formatPrice(venueBasePrice)}
              </p>
            </div>
            <button type="button" onClick={openBooking} className="btn-primary min-h-12 shrink-0 px-5">
              <Send className="h-4 w-4" /> Book Now
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
