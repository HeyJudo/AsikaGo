import type { Lang } from '@/lib/language'

const en = {
  myBusiness: 'My Business',
  myRoadmap: 'My Roadmap',
  accountMenu: (label: string) => (label === 'Account' ? 'Account menu' : `${label}, account menu`),
  account: 'Account',
  guest: 'Guest',
  accountCreated: (date: string) => `Account created ${date}`,
  signOut: 'Sign Out',
  guestSignOutTitle: 'Sign out as a guest?',
  guestSignOutBody:
    "Your roadmap and checklist are saved only in this browser. If you sign out now, you can't get them back. Save with Google first to keep them.",
  saveWithGoogle: 'Save with Google',
  signOutAnyway: 'Sign out anyway',
  cancel: 'Cancel',
  bannerShort: "Don't lose this.",
  bannerLong: "Save your progress with Google so you don't lose it.",
}

export const shellStrings: Record<Lang, typeof en> = {
  en,
  fil: {
    myBusiness: 'Negosyo Ko',
    myRoadmap: 'Roadmap Ko',
    accountMenu: (label) => `${label}, menu ng account`,
    account: 'Account',
    guest: 'Guest',
    accountCreated: (date) => `Ginawa ang account noong ${date}`,
    signOut: 'Mag-sign out',
    guestSignOutTitle: 'Mag-sign out bilang guest?',
    guestSignOutBody:
      'Sa browser lang na ito naka-save ang roadmap at checklist mo. Kapag nag-sign out ka ngayon, hindi mo na sila mababawi. I-save muna gamit ang Google para hindi mawala.',
    saveWithGoogle: 'I-save sa Google',
    signOutAnyway: 'Mag-sign out pa rin',
    cancel: 'Huwag na lang',
    bannerShort: 'Huwag mawala.',
    bannerLong: 'I-save ang progress mo gamit ang Google para hindi mawala.',
  },
}
