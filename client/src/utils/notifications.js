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

export function notificationHref(notification, role) {
  if (!isMessageNotification(notification)) return null
  const base = messagesPath(role)
  const conversationId = notification.conversation_id
  return conversationId ? `${base}?c=${conversationId}` : base
}
