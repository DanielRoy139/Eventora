import { Link } from 'react-router-dom'
import { Star, MapPin, Users, BadgeCheck, Heart } from 'lucide-react'
import { formatPriceRange } from '../utils/format'

export default function VenueCard({ venue, onWishlist, isWishlisted, viewMode = 'grid' }) {
  if (viewMode === 'list') {
    return (
      <article className="card-velvet group overflow-hidden p-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="relative h-44 overflow-hidden rounded-2xl md:h-40 md:w-[230px] md:flex-shrink-0">
            <img
              src={venue.image || venue.image_url}
              alt={venue.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-velvet-charcoal/50 via-transparent to-transparent" />
            {venue.verified && (
              <span className="badge-verified absolute left-3 top-3">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
            <button
              onClick={() => onWishlist?.(venue.id)}
              className={`absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
                isWishlisted ? 'bg-velvet-burgundy text-white' : 'bg-white/80 text-velvet-charcoal hover:bg-white'
              }`}
              aria-label="Add to wishlist"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <div className="absolute bottom-3 left-3">
              <span className="rounded-full bg-velvet-burgundy/90 px-3 py-1 text-xs font-medium text-white">
                {venue.venue_type || venue.type}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-xl font-semibold text-velvet-charcoal group-hover:text-velvet-burgundy sm:text-2xl">
                    <Link to={`/venues/${venue.id}`}>{venue.name}</Link>
                  </h3>
                  <div className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{venue.area}, {venue.city}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 text-sm">
                  <Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" />
                  <span className="font-semibold">{venue.rating}</span>
                  <span className="text-gray-400">({venue.reviewCount})</span>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex items-center gap-1 text-sm text-gray-600">
                  <Users className="h-4 w-4 shrink-0 text-velvet-sage" />
                  Up to {venue.capacity} guests
                </div>
                <p className="min-w-0 break-words text-sm font-semibold text-velvet-burgundy md:text-base">
                  {formatPriceRange(venue.priceMin, venue.priceMax)}
                </p>
              </div>
            </div>

            <Link
              to={`/venues/${venue.id}`}
              className="btn-primary mt-4 w-full text-sm md:max-w-[420px]"
            >
              View Details
            </Link>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="card-velvet group overflow-hidden animate-slide-up">
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={venue.image || venue.image_url}
          alt={venue.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-velvet-charcoal/60 via-transparent to-transparent" />
        {venue.verified && (
          <span className="badge-verified absolute left-3 top-3">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        )}
        <button
          onClick={() => onWishlist?.(venue.id)}
          className={`absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
            isWishlisted ? 'bg-velvet-burgundy text-white' : 'bg-white/80 text-velvet-charcoal hover:bg-white'
          }`}
          aria-label="Add to wishlist"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
        <div className="absolute bottom-3 left-3 right-3">
          <span className="rounded-full bg-velvet-burgundy/90 px-3 py-1 text-xs font-medium text-white">
            {venue.venue_type || venue.type}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-display text-lg font-semibold text-velvet-charcoal group-hover:text-velvet-burgundy">
            <Link to={`/venues/${venue.id}`} className="line-clamp-2">{venue.name}</Link>
          </h3>
          <div className="flex shrink-0 items-center gap-1 text-sm">
            <Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" />
            <span className="font-semibold">{venue.rating}</span>
            <span className="text-gray-400">({venue.reviewCount})</span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{venue.area}, {venue.city}</span>
        </div>

        <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Users className="h-4 w-4 shrink-0 text-velvet-sage" />
            Up to {venue.capacity} guests
          </div>
          <p className="min-w-0 break-words text-sm font-semibold text-velvet-burgundy">
            {formatPriceRange(venue.priceMin, venue.priceMax)}
          </p>
        </div>

        <Link
          to={`/venues/${venue.id}`}
          className="btn-primary mt-4 w-full text-sm"
        >
          View Details
        </Link>
      </div>
    </article>
  )
}
