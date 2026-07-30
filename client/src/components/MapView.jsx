export default function MapView({ lat, lng, name, address }) {
  const latitude = lat != null && lat !== '' ? Number(lat) : NaN
  const longitude = lng != null && lng !== '' ? Number(lng) : NaN
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)
  const placeLabel = [name, address].filter(Boolean).join(', ')

  // OpenStreetMap embed with a real map marker on the exact coordinates
  const osmEmbed = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(longitude - 0.01).toFixed(6)}%2C${(latitude - 0.007).toFixed(6)}%2C${(longitude + 0.01).toFixed(6)}%2C${(latitude + 0.007).toFixed(6)}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`
    : null

  // Fallback: Google Maps search by exact lat,lng or by address text
  const googleQuery = hasCoords
    ? `${latitude},${longitude}`
    : encodeURIComponent(placeLabel || 'Karachi, Pakistan')

  const googleEmbed = `https://maps.google.com/maps?q=${googleQuery}&ll=${hasCoords ? `${latitude},${longitude}` : ''}&z=17&t=m&hl=en&output=embed`

  const mapSrc = osmEmbed || googleEmbed

  const openExternal = hasCoords
    ? `https://www.google.com/maps?q=${latitude},${longitude}&z=17`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeLabel || 'Karachi')}`

  const openOsm = hasCoords
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
    : null

  return (
    <div className="overflow-hidden rounded-2xl border border-velvet-gold/20">
      <iframe
        key={mapSrc}
        title={`Exact location — ${name || 'Venue'}`}
        src={mapSrc}
        width="100%"
        height="240"
        className="h-56 w-full sm:h-[380px]"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 bg-velvet-cream px-4 py-3 text-sm">
        <div className="min-w-0 space-y-0.5">
          {address && <p className="font-medium text-velvet-charcoal">{address}</p>}
          <p className="text-xs text-gray-500">
            {hasCoords ? (
              <>
                Exact map pin at{' '}
                <span className="font-medium text-velvet-burgundy">
                  {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </span>
              </>
            ) : address ? (
              'Approximate map from address. Add latitude & longitude in Business → My Listings for an exact pin.'
            ) : (
              'No coordinates set yet. Hall owner can add them in Business → My Listings.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {openOsm && (
            <a
              href={openOsm}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-velvet-gold/30 bg-white px-3 py-1.5 text-xs font-medium text-velvet-charcoal hover:bg-velvet-cream"
            >
              View pin
            </a>
          )}
          <a
            href={openExternal}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-velvet-burgundy px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            Open in Google Maps
          </a>
        </div>
      </div>
    </div>
  )
}
