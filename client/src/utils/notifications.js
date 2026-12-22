export function messagesPath(role) {
  if (role === 'business') return '/business/messages'
  if (role === 'admin') return '/admin/messages'
  return '/dashboard/messages'
}

export function isMessageNotification(notification) {
  if (!notification) return false
  if (notification.type === 'chat') return true
  const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase()
  return text.includes('new message') || text.includes('support chat') || text.includes('support conversation')
}

function notificationText(notification) {
  return `${notification.title || ''} ${notification.message || ''} ${notification.type || ''}`.toLowerCase()
}

function isBookingNotification(notification) {
  const type = String(notification.type || '').toLowerCase()
  const text = notificationText(notification)
  if (type === 'package' || text.includes('catering package')) return false
  return type === 'booking' || text.includes('booking') || text.includes('catering')
}

export function notificationHref(notification, role) {
  if (!notification) return null

  if (isMessageNotification(notification)) {
    const base = messagesPath(role)
    const conversationId = notification.conversation_id
    return conversationId ? `${base}?c=${conversationId}` : base
  }

  const type = String(notification.type || '').toLowerCase()
  const text = notificationText(notification)
  const booking = isBookingNotification(notification)
  const verification =
    type === 'verification' ||
    text.includes('verif') ||
    text.includes('business registration') ||
    text.includes('business request')
  const venueRelated =
    type === 'venue' ||
    text.includes('venue') ||
    text.includes('review') ||
    text.includes('add-on')
  const userRelated = type === 'user' || text.includes('customer registration')
  const packageRelated = type === 'package' || text.includes('catering package')

  if (role === 'business') {
    if (packageRelated) return '/business/catering'
    if (booking) return '/business/bookings'
    if (verification) return '/business/settings'
    if (venueRelated) return '/business/listings'
    return '/business'
  }

  if (role === 'admin') {
    if (booking) return '/admin'
    if (verification) return '/admin/pending-verifications'
    if (userRelated) return '/admin/users/customers'
    if (packageRelated) return '/admin'
    if (venueRelated) return '/admin/venues'
    return '/admin'
  }

  if (booking) return '/dashboard/bookings'
  return '/dashboard'
}

export async function resolveNotificationHref(notification, role, loadConversations) {
  const href = notificationHref(notification, role)
  if (!isMessageNotification(notification) || notification?.conversation_id || !loadConversations) {
    return href
  }

  try {
    const data = await loadConversations()
    const raw = String(notification.message || '')
    const preview = raw.includes(': ') ? raw.slice(raw.indexOf(': ') + 2) : raw
    const conversations = data?.conversations || []
    const match =
      conversations.find((c) => c.last_message === raw || c.last_message === preview) ||
      conversations.find((c) => preview && String(c.last_message || '').includes(preview.slice(0, 48)))
    if (match) return `${messagesPath(role)}?c=${match.id}`
  } catch {
    /* keep inbox fallback */
  }

  return href
}

export function notificationActionLabel(notification, role) {
  if (isMessageNotification(notification)) return 'Open inbox'
  if (isBookingNotification(notification)) {
    if (role === 'business') return 'Open booking requests'
    if (role === 'customer') return 'Open my bookings'
    return 'Open overview'
  }
  const type = String(notification?.type || '').toLowerCase()
  const text = notificationText(notification || {})
  if (type === 'verification' || text.includes('verif') || text.includes('business registration')) {
    return role === 'admin' ? 'Open verification' : 'Open settings'
  }
  if (type === 'package' || text.includes('catering package')) {
    return role === 'business' ? 'Open my catering' : 'Open overview'
  }
  if (type === 'venue' || text.includes('venue') || text.includes('review')) {
    return role === 'admin' ? 'Open venues' : 'Open listings'
  }
  if (type === 'user' || text.includes('customer registration')) return 'Open users'
  return 'Open'
}
