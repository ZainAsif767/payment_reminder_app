import * as functions from 'firebase-functions/v1'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { sendReminders } from './reminders.js'

initializeApp()

export const sendPaymentReminder = functions.pubsub
  .schedule('every 24 hours')
  .onRun(() => sendReminders(getFirestore(), getMessaging()))
