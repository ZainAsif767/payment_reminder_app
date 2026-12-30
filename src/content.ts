export const links = {
  signin: '/signin',
  signup: '/signup',
  reset: '/resetpassword',
  demo: '/demo',
  dashboard: '/dashboard',
  privacy: '/privacy',
  deletion: '/delete-account',
  author: 'https://github.com/ZainAsif767',
} as const

const forms = {
  signin: {
    heading: 'Welcome ',
    accent: 'back.',
    subline: 'Sign in to manage your payment reminders.',
    action: 'Sign in',
  },
  signup: {
    heading: 'Create ',
    accent: 'account.',
    subline: 'Keep track of bills and upcoming payments.',
    action: 'Create account',
  },
  reset: {
    heading: 'Forgot ',
    accent: 'password?',
    subline: 'Enter your email to request a password reset link.',
    action: 'Send reset link',
  },
} as const

export type AuthMode = keyof typeof forms

export const auth = {
  ...forms,
  sent: {
    heading: 'Check your ',
    accent: 'email',
    subline: 'If an account matches that address, you’ll receive a link to reset your password.',
    action: 'Back to sign in',
  },
  name: 'Full name',
  namePlaceholder: 'Your name',
  email: 'Email address',
  emailPlaceholder: 'you@example.com',
  password: 'Password',
  passwordPlaceholder: 'Enter your password',
  signupPlaceholder: 'At least 8 characters',
  show: 'Show password',
  hide: 'Hide password',
  forgot: 'Forgot password?',
  wait: 'Please wait…',
  or: 'or',
  apple: 'Sign in with Apple',
  google: 'Continue with Google',
  hasAccount: 'Already have an account?',
  noAccount: 'Don’t have an account?',
  back: 'Back to sign in',
  privacy: 'Privacy',
  demo: 'Try demo',
  byline: 'By Zain',
  bylineLabel: 'By Zain — GitHub profile (opens in a new tab)',
  errors: {
    config: 'Account access needs Firebase configuration. Try the demo to explore Duewise.',
    name: 'Enter your name.',
    attempts: 'Too many attempts. Wait a few minutes and try again.',
    network: 'Check your internet connection and try again.',
    noAccount: 'Add a Google account in Android settings, then try again.',
    unavailable: 'Check that Google Play services is up to date, or sign in with email.',
    native: 'Sign-in didn’t finish. Try again.',
    google: 'Google sign-in didn’t finish. Allow pop-ups and try again.',
    reset: 'Couldn’t request a reset link. Check your email address and try again.',
    signup: 'Couldn’t create an account. Try a stronger password or sign in to an existing account.',
    signin: 'Couldn’t sign in. Check your email and password and try again.',
  },
} as const

export const privacy = {
  heading: 'Privacy at Duewise',
  sections: [
    {
      heading: 'What you save',
      paragraphs: [
        'Firebase Authentication manages your sign-in. Firestore stores payments, balances you choose to enter, repayment details and any invitations you create.',
        'Your Duewise display name and custom photo are private to your account. We resize photos on your device and save only the square thumbnail. If you use your Google photo, it loads from Google. Demo entries stay in memory.',
      ],
    },
    {
      heading: 'What others see',
      paragraphs: [
        'A private link lets its verified recipient view one title, remaining amount and status. You can revoke it from People. Access expires after six days. Messages are drafts until you choose to share them.',
      ],
    },
    {
      heading: 'On this device',
      paragraphs: [
        'Bill images are processed locally. On iOS, the Share extension temporarily caches extracted text for review. Only fields you review and save go into your account.',
        'Mobile reminders and widgets use generic text. Optional browser push stores a notification token and time zone. Turn reminders off in the bell menu. Your appearance preference stays on this device.',
      ],
    },
  ],
  deleteLink: 'Delete account and data',
  back: 'Back to Duewise',
} as const

export const deletion = {
  heading: 'Delete your Duewise account',
  paragraphs: [
    'Close Duewise on other devices and tabs first. Then sign in again shortly before deleting.',
    'This permanently removes the signed-in account, its profile, current payments, receipts, cash plan, shared links you created and browser reminder subscription. Deletion can’t undo messages you sent, erase someone else’s records or remove offline copies on another device.',
    'Archived records from the earlier app require separate review by the project owner.',
  ],
  confirm: 'Type DELETE to remove',
  action: 'Permanently delete',
  busy: 'Deleting…',
  signInSuffix: ', open Profile & settings, choose Privacy & account, then Delete account and data.',
  recentError: 'Sign out and sign in again, then return here within two minutes. No data was removed.',
  error: 'Deletion did not finish. Some data may already be gone. Sign in again and retry.',
} as const

export const ledger = {
  atReserve: 'difference from your reserve at the lowest point',
  skip: 'Skip to workspace',
  people: 'Owed to you',
  all: 'All entries',
  results: 'Results',
  searchPayments: 'Search payments',
  searchPromises: 'Search promises',
  promises: 'Promises',
  noPromises: 'No promises yet',
  noMatches: 'No matching promises',
} as const

export const opening = 'Opening Duewise…'

export const titles: Record<string, string> = {
  [links.signin]: 'Sign in · Duewise',
  [links.signup]: 'Create account · Duewise',
  [links.reset]: 'Reset password · Duewise',
  [links.dashboard]: 'Payment reminders · Duewise',
  [links.demo]: 'Demo · Duewise',
  [links.privacy]: privacy.heading,
  [links.deletion]: deletion.heading,
}
