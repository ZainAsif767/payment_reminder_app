// Only data-only messages from our scheduler are displayed. Never render payload text or URLs.
self.addEventListener('push', (event) => {
  if (event.data?.json()?.data?.type !== 'payment-due') return
  event.waitUntil(
    self.registration.showNotification('Duewise', {
      body: 'You have payments due. Open Duewise to review them.',
      tag: 'payment-due',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/dashboard'))
})
