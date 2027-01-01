"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

interface Product {
  slug: string;
  name: string;
  images: { url: string }[];
  mainCategorySlugs?: string[];
}

interface Props {
  pool: Product[];
  galleryIndex: number;
  // When true (nail blog pages), the products are shown in the order of the
  // pool, three per gallery, continuing from one gallery to the next and
  // starting over after the last product. When false, the gallery shuffles.
  ordered?: boolean;
}

// Used on blog pages that are NOT about nails: the first gallery shows the
// three original kits when they are in that article's pool.
const FEATURED_SLUGS = [
  "halal-nails-pink-neutrals",
  "halal-nails-berries",
  "halal-nails-cool-neutrals",
];

function clientShuffle(array: Product[]): Product[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Gallery 1 shows products 1-3, gallery 2 shows 4-6, gallery 3 shows 7-9
// and so on. After the last product the list starts over, so every gallery
// still has three products.
function orderedItems(pool: Product[], galleryIndex: number): Product[] {
  if (pool.length === 0) return [];
  const start = ((galleryIndex - 1) * 3) % pool.length;
  return [0, 1, 2].map((offset) => pool[(start + offset) % pool.length]);
}

export default function ShuffledProductGallery({ pool, galleryIndex, ordered = false }: Props) {
  const [shuffledItems, setShuffledItems] = useState<Product[]>([]);

  useEffect(() => {
    // Ordered galleries need no shuffling.
    if (ordered) return;

    if (galleryIndex === 1) {
      // First gallery on the page: the three original kits, in a fixed order.
      const featured = FEATURED_SLUGS
        .map((slug) => pool.find((p) => p.slug === slug))
        .filter((p): p is Product => Boolean(p));

      // If a kit is missing from this article's pool (for example on a
      // non-nail article), fill the remaining spots with random products.
      if (featured.length < 3) {
        const rest = clientShuffle(
          pool.filter((p) => !FEATURED_SLUGS.includes(p.slug))
        );
        setShuffledItems([...featured, ...rest].slice(0, 3));
      } else {
        setShuffledItems(featured);
      }
    } else {
      // Later galleries get their own independent shuffle so they always differ
      setShuffledItems(clientShuffle(pool).slice(0, 3));
    }
  }, []);

  const items = ordered ? orderedItems(pool, galleryIndex) : shuffledItems;

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-10 not-prose">
      {items.map((prod, idx) => (
        <div key={`${prod.slug}-${idx}`}>
          <Link href={`/shop/product/${prod.slug}`} className="group block">
            {/* Same box as the featured image on the blog page:
                400px high, rounded-3xl, shadow-2xl, light gray background */}
            <div className="relative h-[400px] w-full rounded-3xl overflow-hidden shadow-2xl bg-gray-50 mb-3">
              {/* Whole picture shown, 16px padding. On desktop (md and up) the
                  picture is enlarged 50% inside the box. */}
              <Image
                src={`/images/${prod.images[0].url.replace(/^\//, "")}`}
                alt={prod.name}
                fill
                className="object-contain p-4 transition-transform duration-500 group-hover:scale-[1.02] md:scale-150 md:group-hover:scale-[1.55]"
                unoptimized
              />
            </div>
            <p className="text-black font-bold uppercase text-[10px] tracking-widest text-center group-hover:text-pink-600">
              View Details: {prod.name}
            </p>
          </Link>
        </div>
      ))}
    </div>
  );
}
