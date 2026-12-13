"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/AddToCartButton";
import AmazonButton from "@/components/AmazonButton";

interface Product {
  slug: string;
  name: string;
  images: { url: string; amazonLink?: string | null }[];
  mainCategorySlugs?: string[];
}

interface Props {
  pool: Product[];
  galleryIndex: number;
}

// Buy buttons under each nail product in the blog galleries. These two lists
// are the same as the ones in the halal-nails category page file. If you
// change one there (for example when a coming-soon product goes on sale),
// change it here too. Products in neither list (dresses, hijabs, etc.) get
// no button.
const PAYPAL_SLUGS = [
  "hnb1001",
  "halal-nails-berries",
  "halal-nails-pink-neutrals",
  "halal-nails-cool-neutrals",
  "pink-ombre-halal-nails",
  "jelly-glass-halal-nails-black",
  "french-nails-neutral-nail-designs",
];
const COMING_SOON_SLUGS = [
  "dark-red-cat-eye-artificial-nails",
  "white-cat-eye-hijabi-nails",
  "velvet-nails-press-on-larimar-halal-nails",
  "shortcake-ombre-pink-halal-nails",
  "toffee-ombre-nude-halal-nails",
  "ramadan-2027-halal-nails-velvet-night-garden",
];

// The three current kits, in the order they should appear at the top of the
// page: Pink Neutrals, Autumn Berries, Cool Neutrals.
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

// The blog page restyles every link inside its article (pink text, full
// width). That makes the Amazon button's text pink on pink. This sets the
// button's look directly on the link with !important, which page styles
// can't override. It only touches links inside the button wrapper.
function fixButtonLinks(wrapper: HTMLDivElement | null) {
  if (!wrapper) return;
  wrapper.querySelectorAll("a").forEach((link) => {
    link.style.setProperty("color", "#ffffff", "important");
    link.style.setProperty("text-decoration", "none", "important");
    link.style.setProperty("display", "inline-block", "important");
    link.style.setProperty("width", "max-content", "important");
  });
}

export default function ShuffledProductGallery({ pool, galleryIndex }: Props) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    if (galleryIndex === 1) {
      // First gallery on the page: the three current kits, in a fixed order.
      const featured = FEATURED_SLUGS
        .map((slug) => pool.find((p) => p.slug === slug))
        .filter((p): p is Product => Boolean(p));

      // If a kit is missing from this article's pool (for example on a
      // non-nail article), fill the remaining spots with random products.
      if (featured.length < 3) {
        const rest = clientShuffle(
          pool.filter((p) => !FEATURED_SLUGS.includes(p.slug))
        );
        setItems([...featured, ...rest].slice(0, 3));
      } else {
        setItems(featured);
      }
    } else {
      // Later galleries get their own independent shuffle so they always differ
      setItems(clientShuffle(pool).slice(0, 3));
    }
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-10 not-prose">
      {items.map((prod) => (
        <div key={prod.slug}>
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
              {prod.name}
            </p>
          </Link>

          {/* Buy button, outside the Link so clicking it doesn't open the
              product page. Same three states as the halal-nails category
              page. */}
          <div ref={fixButtonLinks} className="mt-4 flex justify-center">
            {PAYPAL_SLUGS.includes(prod.slug) ? (
              <AddToCartButton
                initialSlug={prod.slug}
                source="blog_page"
                trackView={false}
              />
            ) : COMING_SOON_SLUGS.includes(prod.slug) ? (
              <button
                disabled
                aria-disabled="true"
                className="inline-block bg-gray-300 text-gray-500 font-bold py-3 px-8 rounded-full text-center uppercase tracking-wider text-sm w-max mb-6 cursor-not-allowed"
              >
                Out of Stock
              </button>
            ) : (
              prod.images[0]?.amazonLink && (
                <AmazonButton
                  href={prod.images[0].amazonLink}
                  productName={prod.name}
                  productSlug={prod.slug}
                />
              )
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
