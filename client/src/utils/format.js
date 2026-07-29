export function formatPrice(amount) {
  return `Rs. ${Number(amount).toLocaleString('en-PK')}`
}

export function formatPriceRange(min, max) {
  return `${formatPrice(min)} – ${formatPrice(max)}`
}
