import type { Lang } from '@/lib/language'

const en = {
  whereToGo: 'Where to go',
  officeCount: (n: number) => `${n} offices`,
  moreOffices: (n: number) => `+${n} more ${n === 1 ? 'office' : 'offices'}`,
  mapOf: (name: string) => `Map of ${name}`,
  showMap: 'Show map',
  hideMap: 'Hide map',
  contact: 'Contact',
  online: 'Online',
  inPerson: 'In person',
  confirmContact: 'Confirm before you go. Check details using Contact below before visiting.',
  confirmFallback: 'Confirm before you go. Call or email a verified office listed here to check the address and hours.',
  confirm: 'Confirm before you go.',
  website: 'Go to the website',
  openMaps: 'Open in Google Maps',
  newTab: ' (opens in a new tab)',
}

export const whereToGoStrings: Record<Lang, typeof en> = {
  en,
  fil: {
    whereToGo: 'Saan pupunta',
    officeCount: (n) => `${n} opisina`,
    moreOffices: (n) => `+${n} pang opisina`,
    mapOf: (name) => `Mapa ng ${name}`,
    showMap: 'Ipakita ang mapa',
    hideMap: 'Itago ang mapa',
    contact: 'Contact',
    online: 'Online',
    inPerson: 'Personal',
    confirmContact: 'I-check muna bago pumunta. Gamitin ang Contact sa ibaba para tiyakin ang detalye.',
    confirmFallback: 'I-check muna bago pumunta. Tawagan o i-email ang verified na opisina dito para tiyakin ang address at oras.',
    confirm: 'I-check muna bago pumunta.',
    website: 'Pumunta sa website',
    openMaps: 'Buksan sa Google Maps',
    newTab: ' (bubukas sa bagong tab)',
  },
}
