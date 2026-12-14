// D41: preset logos for owners without one. The ids match the backend's BusinessLogos.Presets
// and the files in src/assets/logo-presets.
export type LogoPreset = { id: string; label: string; category: string }

export const LOGO_PRESETS: LogoPreset[] = [
  { id: 'food-steaming-bowl', label: 'Steaming bowl', category: 'Food and Beverage' },
  { id: 'food-coffee-cup', label: 'Coffee cup', category: 'Food and Beverage' },
  { id: 'food-bakery-cupcake', label: 'Cupcake', category: 'Food and Beverage' },
  { id: 'food-sizzle-skillet', label: 'Kawali', category: 'Food and Beverage' },
  { id: 'retail-sari-sari', label: 'Sari-sari store', category: 'Retail' },
  { id: 'retail-shopping-bag', label: 'Shopping bag', category: 'Retail' },
  { id: 'retail-parcel-box', label: 'Parcel', category: 'Retail' },
  { id: 'retail-market-basket', label: 'Bayong', category: 'Retail' },
  { id: 'services-barber', label: 'Barber', category: 'Services' },
  { id: 'services-laundry', label: 'Laundry', category: 'Services' },
  { id: 'services-repair', label: 'Repair', category: 'Services' },
  { id: 'services-tailoring', label: 'Tailoring', category: 'Services' },
]

// The owner's own category first, then the rest in list order.
export function presetsFor(category: string): LogoPreset[] {
  return [...LOGO_PRESETS].sort((a, b) => Number(b.category === category) - Number(a.category === category))
}
