// Release 1 (D49): quick-pick shop templates on the onboarding intro step.
// Every template sets Sole Proprietorship and maps to an existing D41 logo preset.
export type ShopCategory = 'Retail' | 'Food and Beverage' | 'Services'
export type ShopTileCategoryLabel = 'Retail' | 'Food' | 'Services'

export interface ShopTile {
  id: string
  name: string
  category: ShopCategory
  tileCategory: ShopTileCategoryLabel
  businessType: 'Sole Proprietorship'
  logoPreset: string
}

export const SHOP_TILES: readonly ShopTile[] = [
  {
    id: 'sari-sari',
    name: 'Sari-sari store',
    category: 'Retail',
    tileCategory: 'Retail',
    businessType: 'Sole Proprietorship',
    logoPreset: 'retail-sari-sari',
  },
  {
    id: 'carinderia',
    name: 'Carinderia',
    category: 'Food and Beverage',
    tileCategory: 'Food',
    businessType: 'Sole Proprietorship',
    logoPreset: 'food-steaming-bowl',
  },
  {
    id: 'milk-tea-coffee',
    name: 'Milk tea & coffee',
    category: 'Food and Beverage',
    tileCategory: 'Food',
    businessType: 'Sole Proprietorship',
    logoPreset: 'food-coffee-cup',
  },
  {
    id: 'online-seller',
    name: 'Online seller',
    category: 'Retail',
    tileCategory: 'Retail',
    businessType: 'Sole Proprietorship',
    logoPreset: 'retail-parcel-box',
  },
  {
    id: 'barbershop',
    name: 'Barbershop',
    category: 'Services',
    tileCategory: 'Services',
    businessType: 'Sole Proprietorship',
    logoPreset: 'services-barber',
  },
  {
    id: 'laundry',
    name: 'Laundry',
    category: 'Services',
    tileCategory: 'Services',
    businessType: 'Sole Proprietorship',
    logoPreset: 'services-laundry',
  },
] as const

export function resolveShopTile(
  tile: ShopTile,
  categories: readonly { id: string; name: string }[],
): { businessType: string; categoryId: string; logoPreset: string } {
  const match = categories.find((c) => c.name === tile.category)
  return {
    businessType: tile.businessType,
    categoryId: match?.id ?? '',
    logoPreset: tile.logoPreset,
  }
}

export type RequiredStep = 'type' | 'category' | 'status'

// First unanswered required step; businessName is optional (editable on Review).
export function firstMissingStep(values: {
  businessType: string
  categoryId: string
  registrationStatus: string
}): RequiredStep | 'review' {
  if (!values.businessType) return 'type'
  if (!values.categoryId) return 'category'
  if (!values.registrationStatus) return 'status'
  return 'review'
}
