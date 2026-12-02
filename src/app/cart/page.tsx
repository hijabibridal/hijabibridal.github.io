'use client'

import { Suspense, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { HALAL_NAILS_VARIANTS, getPrice } from '@/data/halal-nails-variants'
import { FLAT_RATE_AMOUNT, FREE_SHIPPING_THRESHOLD, FREE_SHIPPING_COUNTRY_LABEL } from '@/data/paypal-countries'

// Isolated specifically because useSearchParams() requires a Suspense
// boundary for Next.js's static export build — without this split, the
// build fails entirely rather than just this one piece being dynamic.
function CartAutoAdd() {
  const { addItem, updateQuantity } = useCart()
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const addParam = searchParams.get('add')
    if (!addParam) return

    addParam.split(',').forEach((entry) => {
      const [sku, qtyStr] = entry.split(':')
      const quantity = parseInt(qtyStr, 10) || 1
      const variant = HALAL_NAILS_VARIANTS.find((v) => v.sku === sku)
      if (!variant) return

      addItem({
        slug: variant.slug,
        name: variant.name,
        price: getPrice(variant.sku),
        color: variant.color,
        sku: variant.sku,
        image: variant.image,
        url: variant.url,
      })
      if (quantity > 1) {
        updateQuantity(variant.slug, quantity)
      }
    })

    router.replace('/cart')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}

// Sends an add_to_cart event to Google Tag Manager's dataLayer so GA4 can
// count add-to-cart clicks. `source` says which button was clicked.
// Only the item is recorded — nothing about the customer.
function trackAddToCart(
  v: { sku: string; name: string; color: string },
  source: string
) {
  try {
    const price = getPrice(v.sku)
    const w = window as any
    w.dataLayer = w.dataLayer || []
    w.dataLayer.push({ ecommerce: null })
    w.dataLayer.push({
      event: 'add_to_cart',
      ecommerce: {
        currency: 'USD',
        value: price,
        items: [
          {
            item_id: v.sku,
            item_name: v.name,
            item_variant: v.color,
            price: price,
            quantity: 1,
            item_list_name: source,
          },
        ],
      },
    })
  } catch (err) {
    console.error('Add-to-cart tracking failed:', err)
  }
}

export default function CartPage() {
  const { items, addItem, removeItem, updateQuantity, subtotal, itemCount } = useCart()
  const router = useRouter()

  const cartSlugs = new Set(items.map((i) => i.slug))
  const otherVariants = HALAL_NAILS_VARIANTS.filter((v) => !cartSlugs.has(v.slug))
  const qualifiesForFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <Suspense fallback={null}>
        <CartAutoAdd />
      </Suspense>
      <h1 className="text-3xl font-black uppercase tracking-tight mb-2">Your Cart</h1>
      <p className="text-gray-600 mb-8">
        {itemCount === 0 ? 'No items yet' : `${itemCount} item${itemCount === 1 ? '' : 's'} in your cart`}
      </p>

      {items.length === 0 ? (
        <p className="text-gray-600 mb-12">Add a product to get started.</p>
      ) : (
        <>
          <div className="space-y-4 mb-8">
            {items.map((item) => (
              <div
                key={item.slug + (item.color || '')}
                className="flex items-center justify-between border-b border-pink-100 pb-4"
              >
                <div className="flex items-center gap-4">
                  {item.image && (
                    <Link href={item.url || '#'} className="shrink-0">
                      <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100">
                        <Image
                          src={item.image}
                          alt={item.color || item.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    </Link>
                  )}
                  <div>
                    {item.url ? (
                      <Link href={item.url} className="font-bold hover:text-[#db2777]">
                        {item.name}
                      </Link>
                    ) : (
                      <p className="font-bold">{item.name}</p>
                    )}
                    {item.color && <p className="text-sm text-gray-500">Color: {item.color}</p>}
                    {item.sku && <p className="text-xs text-gray-400">SKU: {item.sku}</p>}
                    <p className="text-sm text-gray-600">${item.price.toFixed(2)} each</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.slug, parseInt(e.target.value) || 1)}
                    style={{ width: 50 }}
                    className="border rounded px-2 py-1 text-center"
                  />
                  <button
                    onClick={() => removeItem(item.slug)}
                    className="text-sm text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {qualifiesForFreeShipping ? (
            <p className="font-bold text-sm text-green-700 bg-green-50 rounded-lg p-3 mb-8">
              You've got free shipping on orders of ${FREE_SHIPPING_THRESHOLD.toFixed(0)} or more!
            </p>
          ) : (
            <p className="font-bold text-sm text-gray-800 bg-pink-50 rounded-lg p-3 mb-8">
              Free shipping to {FREE_SHIPPING_COUNTRY_LABEL}. Other countries pay a ${FLAT_RATE_AMOUNT.toFixed(2)} shipping fee — add ${(FREE_SHIPPING_THRESHOLD - subtotal).toFixed(2)} more to get free shipping!
            </p>
          )}

          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Shipping</span>
            <span>{qualifiesForFreeShipping ? 'FREE' : 'Calculated at checkout'}</span>
          </div>

          <div className="flex justify-between text-lg font-bold mb-8">
            <span>{qualifiesForFreeShipping ? 'Total' : 'Total before shipping'}</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>

          <button
            onClick={() => router.push('/checkout')}
            className="inline-block bg-[#db2777] hover:bg-[#be185d] text-white font-bold py-3 px-8 rounded-full text-center uppercase tracking-wider text-sm transition-colors w-max mb-12"
          >
            Proceed to Checkout
          </button>
        </>
      )}

      {otherVariants.length > 0 && (
        <div className="border-t border-pink-100 pt-8">
          <h2 className="text-xl font-bold mb-2">Choose Your Color Pack. Tabs Included.</h2>
          <p className="text-gray-600 text-sm mb-6">Add another color to your order.</p>

          <div className="space-y-4">
            {otherVariants.map((v) => (
              <div key={v.sku} className="flex items-center justify-between border-b border-pink-50 pb-4">
                <div className="flex items-center gap-4">
                  <Link href={v.url} className="shrink-0">
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100">
                      <Image src={v.image} alt={v.color} fill className="object-cover" />
                    </div>
                  </Link>
                  <div>
                    <Link href={v.url} className="font-bold hover:text-[#db2777]">
                      {v.name}
                    </Link>
                    <Link href={v.url} className="text-xs text-[#db2777] font-bold hover:underline">
                      More info →
                    </Link>
                  </div>
                </div>
                <button
                  disabled={v.stock <= 0}
                  onClick={() => {
                    addItem({
                      slug: v.slug,
                      name: v.name,
                      price: getPrice(v.sku),
                      color: v.color,
                      sku: v.sku,
                      image: v.image,
                      url: v.url,
                    })
                    trackAddToCart(v, 'cart_page')
                  }}
                  className="bg-[#db2777] hover:bg-[#be185d] text-white font-bold py-2 px-5 rounded-full text-xs uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
