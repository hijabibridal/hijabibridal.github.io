// Change this number to update pricing everywhere (product page,
// cart, PayPal order) without touching any component code.
// BUNDLE_PRICE is what's actually charged.
export const BUNDLE_PRICE = 40.0

// No longer used for display (the sale is over). Kept only so any file
// that still imports it keeps building. Safe to delete once nothing
// imports it.
export const BUNDLE_ORIGINAL_PRICE = BUNDLE_PRICE

export type NailVariant = {
  name: string
  color: string
  image: string
  sku: string
  url: string
  slug: string
}

export const HALAL_NAILS_VARIANTS: NailVariant[] = [
  {
    name: 'Halal Nails Pink Neutrals with Halal Nail Glue and Pry Card',
    color: 'Pink Neutrals',
    image: '/images/halal-nails/attachments/pink-neutrals-halal-nails-solo.webp',
    sku: 'hnb1001',
    url: 'https://hijabibridal.com/shop/product/halal-nails-pink-neutrals',
    slug: 'halal-nails-pink-neutrals',
  },
  {
    name: 'Halal Nails Cool Neutrals with Halal Nail Glue and Pry Card',
    color: 'Cool Neutrals',
    image: '/images/halal-nails/attachments/cool-neutrals-halal-nails-solo.webp',
    sku: 'hnb1002',
    url: 'https://hijabibridal.com/shop/product/halal-nails-cool-neutrals',
    slug: 'halal-nails-cool-neutrals',
  },
  {
    name: 'Halal Nails Winter Berries with Halal Nail Glue and Pry Card',
    color: 'Winter Berries',
    image: '/images/halal-nails/attachments/berries-halal-nails-solo.webp',
    sku: 'hnb1003',
    url: 'https://hijabibridal.com/shop/product/halal-nails-berries',
    slug: 'halal-nails-berries',
  },
  {
    name: 'Halal Nails Black Glass with Halal Nail Glue, Tin Box, Pry Card',
    color: 'Black Glass',
    image: '/images/halal-nails/attachments/henna-black-smoke-glass-jelly-halal-nails.webp',
    sku: 'hnb1004',
    url: 'https://hijabibridal.com/shop/product/jelly-glass-halal-nails-black',
    slug: 'jelly-glass-halal-nails-black',
  },
  {
    name: 'Halal Nails Pink Ombre with Halal Nail Glue, Tin Box, Pry Card',
    color: 'Pink Ombre',
    image: '/images/halal-nails/attachments/pink-press-on-nails-soft-gel-short-pink-ombre-model.webp',
    sku: 'hnb1005',
    url: 'https://hijabibridal.com/shop/product/pink-ombre-halal-nails',
    slug: 'pink-ombre-halal-nails',
  },
  {
    name: 'Halal Nails Natural French with Halal Nail Glue, Tin Box, Pry Card',
    color: 'Natural French',
    image: '/images/halal-nails/attachments/french-nails-neutral-nail-designs.webp',
    sku: 'hnb1006',
    url: 'https://hijabibridal.com/shop/product/french-nails-neutral-nail-designs',
    slug: 'french-nails-neutral-nail-designs',
  },
  {
    name: 'Halal Nails Ramadan Green with Halal Nail Glue, Tin Box, Pry Card',
    color: 'Green Cat Eye',
    image: '/images/halal-nails/attachments/halal-nails-ramadan-night-garden-green-cat-eye.webp',
    sku: 'hnb1007',
    url: 'https://hijabibridal.com/shop/product/ramadan-2027-halal-nails-velvet-night-garden',
    slug: 'ramadan-2027-halal-nails-velvet-night-garden',
  },
  {
    name: 'Test',
    color: 'Cool Neutrals',
    image: '/images/halal-nails/attachments/cool-neutrals-halal-nails-solo.webp',
    sku: 'hnb1',
    url: 'https://hijabibridal.com/shop/product/test',
    slug: 'test',
  },
]

export const PAYPAL_ENABLED_SLUGS = HALAL_NAILS_VARIANTS.map((v) => v.slug)

// One line per product. Add a new line here whenever you add a product
// to the list above. If a SKU is ever missing, it falls back to
// BUNDLE_PRICE so nothing breaks.
export const PRICES_BY_SKU: Record<string, number> = {
  hnb1001: BUNDLE_PRICE,
  hnb1002: BUNDLE_PRICE,
  hnb1003: BUNDLE_PRICE,
  hnb1004: 25,
  hnb1005: 25,
  hnb1006: 25,
  hnb1007: 25,
  hnb1: 75,
}

export function getPrice(sku: string): number {
  return PRICES_BY_SKU[sku] ?? BUNDLE_PRICE
}

// Whole dollars show as "$40", prices with cents show as "$44.99".
export function formatPrice(price: number): string {
  return Number.isInteger(price) ? price.toFixed(0) : price.toFixed(2)
}
