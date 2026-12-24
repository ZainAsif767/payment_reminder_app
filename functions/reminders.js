// Payments use UTC midnight as a calendar date, independent of the reader's timezone.
export function todayIn(zone, now) {
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  return new Date(date + 'T00:00:00Z')
}

async function notify(db, messaging, reminder, now) {
  const { token, zone } = reminder.data()
  let cutoff
  try {
    cutoff = todayIn(zone, now)
  } catch {
    return // One unsupported timezone must not block other accounts.
  }
  const due = await db
    .collection('accounts')
    .doc(reminder.id)
    .collection('payments')
    .where('paid', '==', false)
    .where('dueDate', '<=', cutoff)
    .limit(1)
    .get()
  if (due.empty) return

  // Never include user content, IDs or amounts on a lock screen.
  try {
    await messaging.send({
      token,
      data: { type: 'payment-due' },
      webpush: { headers: { TTL: '3600' } },
    })
  } catch (error) {
    if (
      ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(
        error.code,
      )
    ) {
      await reminder.ref.delete({ lastUpdateTime: reminder.updateTime })
      return
    }
    throw error
  }
}

export async function sendReminders(db, messaging, now = new Date()) {
  let cursor
  let failed = 0
  const query = db.collection('reminders').orderBy('__name__').limit(25)
  do {
    const page = await (cursor ? query.startAfter(cursor) : query).get()
    const results = await Promise.allSettled(page.docs.map((doc) => notify(db, messaging, doc, now)))
    failed += results.filter((result) => result.status === 'rejected').length
    cursor = page.size === 25 ? page.docs.at(-1) : undefined
  } while (cursor)
  if (failed) throw new Error(`Could not process ${failed} reminder(s)`)
}
