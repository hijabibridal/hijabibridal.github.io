import productData from '@/data/bridal-products.json'
import blogData from '@/data/blog-articles.json'
import { notFound } from 'next/navigation'
import ProductGallery from '@/components/ProductGallery'
import { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import PatternSelector from '@/components/PatternSelector';
import AmazonButton from '@/components/AmazonButton';
import AddToCartButton from '@/components/AddToCartButton';
import ReviewList from '@/components/ReviewList';
import reviewsData from '@/data/reviews.json'

type PageProps = { params: Promise<{ slug: string }> };

// Products that show the PayPal button instead of the Amazon button.
// Add your real product slugs here once you're done testing.
const PAYPAL_SLUGS = ['test', 'halal-nails-berries', 'halal-nails-pink-neutrals', 'halal-nails-cool-neutrals', 'french-nails-neutral-nail-designs', 'jelly-glass-halal-nails-black', 'pink-ombre-halal-nails'];

// Upcoming products: show a greyed-out, unclickable "Out of Stock" with no
// price. Slugs must match the product's slug in bridal-products.json exactly.
// When a product is ready to sell, move its slug from here into PAYPAL_SLUGS
// (and add it to HALAL_NAILS_VARIANTS first).
const COMING_SOON_SLUGS = [
  'dark-red-cat-eye-artificial-nails',
  'white-cat-eye-hijabi-nails',
  'shortcake-ombre-pink-halal-nails',
  'velvet-nails-press-on-larimar-halal-nails',
  'toffee-ombre-nude-halal-nails',
  'ramadan-2027-halal-nails-velvet-night-garden',
];

// Halal Nails kits sold on this site (not on Amazon). These pages get Product
// schema for Google rich results and Merchant Center. The glue tabs are left
// out on purpose because they are sold on Amazon.
const NAIL_KIT_SLUGS = ['halal-nails-berries', 'halal-nails-pink-neutrals', 'halal-nails-cool-neutrals', 'jelly-glass-halal-nails-black', 'pink-ombre-halal-nails', 'french-nails-neutral-nail-designs', 'ramadan-2027-halal-nails-velvet-night-garden', 'ayeshas-nail-rings', 'velvet-nails-press-on-larimar-halal-nails', 'shortcake-ombre-pink-halal-nails',];

// Recommended Reading for the Halal Nails kit pages. These are the ONLY
// articles shown on those pages, in this order. Each slug must match the
// article's slug in blog-articles.json exactly.
const NAIL_KIT_BLOG_SLUGS = [
  'how-can-you-take-off-fake-nails-at-home',
  'can-you-reuse-press-on-nails',
  'press-on-vs-acrylic-vs-gel-nails',
  'short-press-on-nails',
  'how-to-remove-press-on-nails',
  'halal-nail-glue-adhesive-tabs',
];

// Price in US dollars for each kit. Only used if the product data has no
// price of its own. Keep these the same as the real price (BUNDLE_PRICE in
// halal-nails-variants.ts).
// While a price is 0, that page gets no Product schema (so Google never sees
// a wrong price).
const NAIL_KIT_PRICES: Record<string, number> = {
  'halal-nails-berries': 40,
  'halal-nails-pink-neutrals': 40,
  'halal-nails-cool-neutrals': 40,
  'pink-ombre-halal-nails': 25,
  'french-nails-neutral-nail-designs': 25, 
  'jelly-glass-halal-nails-black': 25
};

// Shipping and return details for the kits.
// Countries the kits ship to (ISO codes; UK is GB). This is the same list as
// FLAT_RATE_COUNTRIES in the shipping settings file.
const NAIL_SHIP_COUNTRIES = [
  'US', 'GB', 'CA', 'AU', 'FR', 'DE', 'NL', 'BE', 'JP', 'KR', 'SG', 'MY',
  'AT', 'ES', 'IT', 'CH', 'NZ',
];
// Shipping cost in US dollars for ONE kit: $10 per order. Orders over $50 ship
// free at checkout. The page schema only carries the standard $10 rate (the
// "free over $50" rule is set in Merchant Center and stated on the /legal
// page).
const NAIL_SHIPPING_USD = 10;

// Delivery time per country. These are copied from TRANSIT_TIMES in the
// shipping settings file, so if you change a time there, change it here too.
// The longest is 20 days (Italy).
const NAIL_TRANSIT: Record<string, string> = {
  US: '5–9 business days',
  DE: '8–12 business days',
  FR: '8–10 business days',
  NL: '8–12 business days',
  BE: '8–12 business days',
  GB: '6-9 business days',
  CA: '7–12 business days',
  AU: '6–9 business days',
  JP: '3–6 business days',
  KR: '3–6 business days',
  SG: '4–7 business days',
  MY: '4–7 business days',
  AT: '5–10 calendar days',
  ES: '7–13 calendar days',
  IT: '10–20 calendar days',
  CH: '14–18 calendar days',
  NZ: '6-10 calendar days',
};

// Turns text like "8–12 business days" or "10–20 calendar days" into numbers.
function parseTransit(text: string) {
  const m = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(business|calendar)/i);
  if (!m) return null;
  return {
    min: parseInt(m[1], 10),
    max: parseInt(m[2], 10),
    business: m[3].toLowerCase() === 'business',
  };
}

// Turns a price like 24.99, "24.99" or "$24.99" into a number.
function parsePrice(value: any): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const n = parseFloat(value.replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

// Turns a file name from bridal-products.json into a web path.
// "demo.mp4" -> "/videos/demo.mp4", "demo.webp" -> "/images/demo.webp".
// Full web addresses and paths that already start with "/" are used as they are.
const mediaUrl = (url: string, folder: 'images' | 'videos') => {
  if (url.startsWith('http') || url.startsWith('/')) return url;
  const clean = url.replace(/^\//, '');
  return folder === 'videos' ? `/images/videos/${clean}` : `/${folder}/${clean}`;
};

// Everything in the "attributes" block of bridal-products.json is passed to
// Google automatically, EXCEPT these keys (the page already handles them).
const ATTRIBUTE_SKIP = ['category', 'color', 'material', 'condition', 'availability'];

// Special names for a few attributes. Any other attribute gets a name made
// from its key (for example "nailsPerKit" becomes "Nails per kit"), so you
// can add new attributes to the JSON without changing this file.
const ATTRIBUTE_LABELS: Record<string, string> = {
  crueltyFree: 'Cruelty-free',
  nonToxic: 'Non-toxic',
  smallBusiness: 'Small business',
  removableForWudu: 'Removable for wudu',
};

function attributeLabel(key: string): string {
  if (ATTRIBUTE_LABELS[key]) return ATTRIBUTE_LABELS[key];
  const spaced = key.replace(/([A-Z])/g, ' $1').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// --- EXPANDABLE DESCRIPTION SECTIONS (pages with "nail" or "nails" in the slug) ---
// On these pages each h2 section of the description becomes a click-to-expand
// block. The text stays in the page's HTML, so search engines still read all
// of it. Any section whose heading contains one of these phrases (lowercase)
// starts open. Add or remove phrases to change which sections start open.
// (FAQs on every product are click-to-expand too, all closed to start with.)
const OPEN_SECTIONS = ['how to wear'];

// Splits the part of the description that starts at the first <h2> into
// { title, body } sections. If anything doesn't split cleanly it returns an
// empty list, and the description is shown the normal way instead.
function splitSections(html: string): { title: string; body: string }[] {
  const chunks = html.split(/(?=<h2)/).filter((c) => c.trim() !== '');
  const sections: { title: string; body: string }[] = [];
  for (const chunk of chunks) {
    const m = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*)$/);
    if (!m) return [];
    sections.push({ title: m[1].trim(), body: m[2] });
  }
  return sections;
}

export async function generateStaticParams() {
  return productData.products.map((p) => ({ 
    slug: p.slug 
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params; 
  const product = productData.products.find((p) => p.slug === slug);
  if (!product) return {};

  const siteUrl = "https://hijabibridal.com"; 
  const ogImageUrl = `${siteUrl}/images/${product.og_image}`;

  return {
    metadataBase: new URL("https://hijabibridal.com"), 
    title: product.title_tag || product.name,
    description: product.meta_description,
    openGraph: {
      title: product.og_title || product.name,
      description: product.meta_description,
      url: `${siteUrl}/shop/product/${product.slug}`,
      siteName: "Hijabi Bridal",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: product.images?.[0]?.alt || product.name }],
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = productData.products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  // --- BLOG MATCHING LOGIC ---
  let displayArticles: any[] = [];

  if (NAIL_KIT_SLUGS.includes(product.slug)) {
    // Halal Nails kit pages: show exactly the articles in NAIL_KIT_BLOG_SLUGS,
    // in that order. No keyword matching, no fallback articles.
    displayArticles = NAIL_KIT_BLOG_SLUGS
      .map((blogSlug) => (blogData.articles || []).find((a: any) => a.slug === blogSlug))
      .filter(Boolean);
  } else {
    const keywords = ["dress", "lehenga", "groom", "nails", "jutti", "sharara", "hijab", "dupatta", "caftan", "jewelry"];
    const productSlugParts = product.slug.split('-');

    const matchedArticles = (blogData.articles || []).filter(article => {
      const articleSlugParts = article.slug.split('-');
      return keywords.some(word => 
        productSlugParts.includes(word) && articleSlugParts.includes(word)
      );
    });

    displayArticles = matchedArticles.slice(0, 3);
    if (displayArticles.length < 3) {
      const fallbackArticles = (blogData.articles || []).filter(
        a => !displayArticles.find(da => da.slug === a.slug)
      );
      displayArticles = [...displayArticles, ...fallbackArticles].slice(0, 3);
    }
  }

  // Logic for Color Matches Slider
  const colors = ["red", "green", "blue", "white", "lilac", "fuschia", "champagne", "peach", "gold", "silver", "black", "pink"];
  const productColors = product.mainCategorySlugs.filter(s => colors.includes(s));
  
  const relatedProducts = productData.products.filter(p => 
    p.slug !== product.slug && 
    p.mainCategorySlugs.some(s => productColors.includes(s))
  );

  // Split logic
  const hasH2 = product.description.includes('<h2');
  let introText = "";
  let remainingDescription = "";

  if (hasH2) {
    const splitIndex = product.description.indexOf('<h2');
    introText = product.description.substring(0, splitIndex);
    remainingDescription = product.description.substring(splitIndex);
  } else {
    const paragraphs = product.description.split(/<br\s*\/?>\s*<br\s*\/?>|\n\n/);
    introText = paragraphs[0];
    remainingDescription = paragraphs.slice(1).join('<br><br>');
  }

  // Expandable description sections: only for pages with the word "nail" or
  // "nails" in the slug, and only when the description has h2 sections to
  // split.
  const isNailPage = product.slug.split('-').some((part) => part === 'nail' || part === 'nails');
  const descriptionSections = isNailPage && hasH2 ? splitSections(remainingDescription) : [];

  // FAQ parsing
  let faqs = [];
  if (product.FAQ_schema) {
    try {
      faqs = typeof product.FAQ_schema === 'string' 
        ? JSON.parse(product.FAQ_schema) 
        : product.FAQ_schema;
    } catch (e) {
      console.error("FAQ parse error:", e);
    }
  }

  const finalFaqs = Array.isArray(faqs) ? faqs : [];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": finalFaqs
  };

  // --- IMAGE SCHEMA ---
  // Tells Google explicitly which image is the primary/canonical product image.
  // This prevents Google from picking suggestedAddOns or relatedProducts images
  // as the representative image in search results.
  const siteUrl = "https://hijabibridal.com";

  // One ImageObject for EVERY image on the product, so Google can read each
  // image's alt text (as "name" and "caption") and its figure caption (as
  // "description") straight from bridal-products.json. The first image is
  // marked as the primary image of the page.
  const stripTags = (text: any) => String(text || '').replace(/<[^>]+>/g, '').trim();

  const imageSchema = product.images.map((img: any, idx: number) => {
    const imgUrl = `${siteUrl}/images/${String(img.url).replace(/^\//, '')}`;
    const altText = stripTags(img.alt) || product.name;
    const captionText = stripTags(img.figcaption) || (idx === 0 ? stripTags(product.meta_description) : '');
    return {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      "contentUrl": imgUrl,
      "url": imgUrl,
      "name": altText,
      "caption": altText,
      ...(captionText ? { "description": captionText } : {}),
      ...(idx === 0 ? { "representativeOfPage": true } : {}),
    };
  });

  // --- PRODUCT VIDEO ---
  // Optional. Add a "video" block to a product in bridal-products.json and the
  // video shows right under the customer reviews (or under Related Products if
  // there are no reviews yet). Products without a "video" block are unchanged.
  const productVideo = (product as any).video;
  const videoUrl = productVideo?.url ? mediaUrl(String(productVideo.url), 'videos') : null;
  const videoPosterUrl = productVideo?.poster ? mediaUrl(String(productVideo.poster), 'images') : null;
  const absoluteUrl = (u: string) => (u.startsWith('http') ? u : `${siteUrl}${u}`);

  // Video data for Google. Only added when the video has a poster picture and
  // an upload date, because Google needs both.
  const videoSchema = videoUrl && videoPosterUrl && productVideo?.uploadDate
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": productVideo.title || `${product.name} video`,
        "description": productVideo.caption || product.meta_description,
        "thumbnailUrl": absoluteUrl(videoPosterUrl),
        "uploadDate": String(productVideo.uploadDate),
        "contentUrl": absoluteUrl(videoUrl),
      }
    : null;

  // --- PRODUCT SCHEMA (Halal Nails kits only) ---
  const isNailKit = NAIL_KIT_SLUGS.includes(product.slug);
  // The price comes from the product JSON ("price"). If the JSON has no
  // price, the NAIL_KIT_PRICES fallback above is used. There is no sale
  // price: what shoppers pay is always this one price.
  const listPrice = isNailKit
    ? (parsePrice((product as any).price) || NAIL_KIT_PRICES[product.slug] || 0)
    : 0;
  const kitPrice = listPrice;

  // --- CUSTOMER REVIEWS ---
  // Reviews come from reviews.json (same folder as bridal-products.json).
  // A kit's review section and star-rating markup only appear once that kit
  // has at least one review. With no reviews, nothing shows at all.
  const allReviews: any[] = ((reviewsData as any).reviews || []) as any[];
  const productReviews = allReviews
    .filter((r: any) => r && r.productSlug === product.slug)
    .map((r: any) => ({ ...r, rating: Number(r.rating) }))
    .filter((r: any) => r.rating >= 1 && r.rating <= 5);
  const reviewCount = productReviews.length;
  const averageRating = reviewCount > 0
    ? Math.round((productReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviewCount) * 10) / 10
    : 0;

  // Product facts and claims from the "attributes" block in bridal-products.json.
  const attrs: Record<string, any> = (product as any).attributes || {};
  const additionalProps = Object.keys(attrs)
    .filter((key) => !ATTRIBUTE_SKIP.includes(key))
    .filter((key) => attrs[key] !== undefined && attrs[key] !== null && String(attrs[key]).trim() !== '')
    .map((key) => ({
      "@type": "PropertyValue",
      "name": attributeLabel(key),
      "value": String(attrs[key]),
    }));

  const productSchema = isNailKit && kitPrice > 0
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "description": product.meta_description,
        "sku": product.slug,
        "brand": { "@type": "Brand", "name": "Halal Nails" },
        // Color, material and the product facts and claims come from the
        // "attributes" block in bridal-products.json.
        ...(attrs.color ? { "color": String(attrs.color) } : {}),
        ...(attrs.material ? { "material": String(attrs.material) } : {}),
        ...(additionalProps.length > 0 ? { "additionalProperty": additionalProps } : {}),
        // Star rating and reviews. Only added once the kit has real reviews.
        ...(reviewCount > 0
          ? {
              "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": averageRating,
                "reviewCount": reviewCount,
                "bestRating": 5,
                "worstRating": 1,
              },
              "review": productReviews.map((r: any) => ({
                "@type": "Review",
                "author": { "@type": "Person", "name": r.author || "Verified customer" },
                ...(r.date ? { "datePublished": r.date } : {}),
                "reviewRating": { "@type": "Rating", "ratingValue": r.rating, "bestRating": 5, "worstRating": 1 },
                ...(r.title ? { "name": r.title } : {}),
                ...(r.text ? { "reviewBody": r.text } : {}),
              })),
            }
          : {}),
        "image": product.images.map((img: any) => `${siteUrl}/images/${String(img.url).replace(/^\//, '')}`),
        "offers": {
          "@type": "Offer",
          "url": `${siteUrl}/shop/product/${product.slug}`,
          "priceCurrency": "USD",
          "price": kitPrice.toFixed(2),
          "availability": "https://schema.org/InStock",
          "itemCondition": "https://schema.org/NewCondition",
          "shippingDetails": NAIL_SHIP_COUNTRIES.map((country) => {
            const transit = parseTransit(NAIL_TRANSIT[country] || '');
            const deliveryTime: any = {
              "@type": "ShippingDeliveryTime",
              "handlingTime": { "@type": "QuantitativeValue", "minValue": 1, "maxValue": 3, "unitCode": "DAY" },
            };
            if (transit) {
              deliveryTime.transitTime = {
                "@type": "QuantitativeValue",
                "minValue": transit.min,
                "maxValue": transit.max,
                "unitCode": "DAY",
              };
              // Countries quoted in business days count Monday to Friday only.
              if (transit.business) {
                deliveryTime.businessDays = {
                  "@type": "OpeningHoursSpecification",
                  "dayOfWeek": [
                    "https://schema.org/Monday",
                    "https://schema.org/Tuesday",
                    "https://schema.org/Wednesday",
                    "https://schema.org/Thursday",
                    "https://schema.org/Friday",
                  ],
                };
              }
            }
            return {
              "@type": "OfferShippingDetails",
              "shippingRate": { "@type": "MonetaryAmount", "value": NAIL_SHIPPING_USD, "currency": "USD" },
              "shippingDestination": { "@type": "DefinedRegion", "addressCountry": country },
              "deliveryTime": deliveryTime,
            };
          }),
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": NAIL_SHIP_COUNTRIES,
            "returnPolicyCategory": "https://schema.org/MerchantReturnNotPermitted",
            "merchantReturnLink": `${siteUrl}/legal`,
          },
        },
      }
    : null;

  // Reusable Blog Section Component
  const BlogSection = () => (
    <div className="mt-12 lg:mt-6 border-t border-pink-50 pt-8">
      <h3 className="text-black font-bold text-xl uppercase tracking-tight mb-6">
        Recommended Reading
      </h3>
      <div className="space-y-6">
        {displayArticles.map((article: any, idx: number) => (
          <Link key={idx} href={`/blog/${article.slug}`} className="group block">
            <h4 className="text-lg font-bold leading-tight text-gray-900 group-hover:text-[#db2777] transition-colors">
              {article.pageTitle}
            </h4>
            <span className="text-xs font-bold text-[#db2777] uppercase tracking-widest mt-2 block opacity-0 group-hover:opacity-100 transition-opacity">
              Read Article →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {/* FAQ schema — any product with FAQ_schema data */}
      {finalFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      {/* Product schema — Halal Nails kits only (not the Amazon glue tabs) */}
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
        />
      )}

      {/* ImageObject schema — all products */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageSchema) }}
      />

      {/* VideoObject schema — only when the product has a video with a poster and upload date */}
      {videoSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoSchema) }}
        />
      )}

      {/* Tally exit-intent popup — only on AI-visualized products */}
      {product.description.includes('AI-visualized') && (
        <>
          <script
            dangerouslySetInnerHTML={{
              __html: `window.TallyConfig = {
  "formId": "Medqak",
  "popup": {
    "emoji": { "text": "👋", "animation": "wave" },
    "open": { "trigger": "time", "ms": 30000 },
    "layout": "modal",
    "showOnce": true,
    "doNotShowAfterSubmit": true,
    "formEventsForwarding": true
  }
};`,
            }}
          />
          <script async src="https://tally.so/widgets/embed.js" />
        </>
      )}

      <div className="bg-white min-h-screen text-black">
        <div className="max-w-7xl mx-auto px-4 py-8">
          
          <nav className="mb-6" aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              {(product.breadcrumbs || []).map((bc: any, index: number) => {
                const isLast = index === product.breadcrumbs.length - 1;
                const internalHref = bc.item.replace("https://hijabibridal.com", "") || "/";
                
                return (
                  <li key={index} className="flex items-center gap-2">
                    {index > 0 && <span className="text-gray-400">/</span>}
                    {isLast ? (
                      <span className="text-gray-800 font-medium">{bc.name}</span>
                    ) : (
                      <Link 
                        href={internalHref}
                        className="hover:text-[#db2777] transition-colors"
                      >
                        {bc.name}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-8 items-start">
            {/* LEFT COLUMN */}
            <div className="w-full">
              <ProductGallery 
                productName={product.name}
                images={product.images.map(img => ({
                  ...img,
                  amazonLink: img.amazonLink || null
                }))} 
              />
              {/* DESKTOP BLOG PLACEMENT */}
              <div className="hidden lg:block">
                <BlogSection />
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col">
              <h1 className="text-black font-black text-4xl lg:text-6xl uppercase tracking-tighter leading-none mb-6">
                {product.name}
              </h1>

              {PAYPAL_SLUGS.includes(product.slug) ? (
                <AddToCartButton
                  initialSlug={product.slug}
                />
              ) : COMING_SOON_SLUGS.includes(product.slug) ? (
                <button
                  disabled
                  aria-disabled="true"
                  className="inline-block bg-gray-300 text-gray-500 font-bold py-3 px-8 rounded-full text-center uppercase tracking-wider text-sm w-max mb-6 cursor-not-allowed"
                >
                  Out of Stock
                </button>
              ) : (
                product.images[0]?.amazonLink && (
                  <AmazonButton
                    href={product.images[0].amazonLink}
                    productName={product.name}
                    productSlug={product.slug}
                  />
                )
              )}

              <figure className="mb-8">
                <figcaption className="text-gray-800 text-lg leading-relaxed border-l-4 border-pink-200 pl-6">
                  <div dangerouslySetInnerHTML={{ 
                    __html: `<strong>${product.images[0]?.figcaption || ''}</strong>` 
                  }} />
                </figcaption>
              </figure>

              {(product as any).suggestedAddOns && (product as any).suggestedAddOns.length >= 2 && (
                <div className="mt-4 mb-8">
                  <p className="text-black font-bold mb-4 text-xl capitalize">
                    Related Products:
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {(product as any).suggestedAddOns.slice(0, 2).map((addon: any, idx: number) => (
                      <Link 
                        key={idx} 
                        href={`/shop/product/${addon.targetSlug}`} 
                        className="group relative aspect-square overflow-hidden rounded-2xl border border-pink-100 shadow-sm block"
                      >
                        <Image
                          src={addon.image.startsWith('http') || addon.image.startsWith('/') ? addon.image : `/images/${addon.image}`}
                          alt={`Suggested accessory ${idx + 1}`}
                          fill
                          // loading="lazy" tells Google's crawler these images are
                          // secondary — deprioritises them vs the main product image
                          loading="lazy"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Customer reviews — sits under Related Products. Only shown when this product has at least one review. The first 3 show, the rest sit behind a "Show more" button. A review can carry photos and videos in its "media" list. */}
              {productReviews.length > 0 && (
                <div className="mt-12 border-t border-pink-100 pt-8">
                  <h2 className="text-[#db2777] font-black text-3xl uppercase tracking-tighter mb-2">
                    Customer Reviews
                  </h2>
                  <p className="text-gray-700 mb-6">
                    {averageRating.toFixed(1)} out of 5 · {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                  </p>
                  <ReviewList reviews={productReviews} />
                </div>
              )}

             {/* Product video — only shown when the product has a "video" block */}
              {videoUrl && (
                <div className="mt-8 mb-8">
                  <video
                    src={videoUrl}
                    poster={videoPosterUrl || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                    preload="metadata"
                    aria-label={productVideo?.title || `${product.name} video`}
                    className="aspect-square w-full max-w-md rounded-2xl border border-pink-100 bg-black object-contain shadow-sm"
                  />
                  {productVideo?.caption && (
                    <p className="mt-3 text-sm text-gray-600">{productVideo.caption}</p>
                  )}
                </div>
              )}
              
              {introText && (
                <div
                  className="text-gray-800 text-lg leading-relaxed mt-4 mb-8"
                  dangerouslySetInnerHTML={{ __html: introText }}
                />
              )}

              {/* --- SEWING PATTERN SECTION --- */}
              {product.mainCategorySlugs?.includes('muslim-lehenga') &&
               !product.name.toLowerCase().includes('readymade') && (
                <PatternSelector />
              )}

              {remainingDescription && (
                descriptionSections.length > 0 ? (
                  /* Pages with "nail" or "nails" in the slug: each h2 section is a click-to-expand block. The text is still in the page's HTML for search engines. */
                  <div className="mt-4 border-t border-pink-100">
                    {descriptionSections.map((section, idx) => (
                      <details
                        key={idx}
                        open={OPEN_SECTIONS.some((phrase) => section.title.toLowerCase().includes(phrase))}
                        className="group border-b border-pink-100 py-4"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                          <h2
                            className="text-[#db2777] font-bold text-2xl"
                            dangerouslySetInnerHTML={{ __html: section.title }}
                          />
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6 shrink-0 text-[#db2777] transition-transform group-open:rotate-180"
                          >
                            <path d="M19 9l-7 7-7-7" />
                          </svg>
                        </summary>
                        <div
                          className="mt-4 text-black text-lg leading-relaxed whitespace-pre-wrap"
                          dangerouslySetInnerHTML={{ __html: section.body }}
                        />
                      </details>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4">
                    <div 
                      className="text-black text-lg leading-relaxed whitespace-pre-wrap 
                                 [&_h2]:text-[#db2777] [&_h2]:font-bold [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4"
                      dangerouslySetInnerHTML={{ __html: remainingDescription }}
                    />
                  </div>
                )
              )}

              {finalFaqs.length > 0 && (
                <div className="mt-12 border-t border-pink-100 pt-8">
                  <h2 className="text-[#db2777] font-black text-3xl uppercase tracking-tighter mb-6">
                    Frequently Asked Questions
                  </h2>
                  {/* Each question is a click-to-expand block, closed to start with. The answers are still in the page's HTML for search engines. */}
                  <div className="border-t border-pink-100">
                    {finalFaqs.map((faq: any, index: number) => (
                      <details key={index} className="group border-b border-pink-100 py-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                          <h3 className="font-bold text-xl text-black">
                            {faq.name}
                          </h3>
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6 shrink-0 text-[#db2777] transition-transform group-open:rotate-180"
                          >
                            <path d="M19 9l-7 7-7-7" />
                          </svg>
                        </summary>
                        <p className="mt-3 text-gray-700 leading-relaxed">
                          {faq.acceptedAnswer.text}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              {/* MOBILE BLOG PLACEMENT */}
              <div className="lg:hidden">
                <BlogSection />
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <div className="mt-16 border-t border-pink-100 pt-12">
              <h3 className="text-black font-bold text-2xl uppercase tracking-wider mb-8">
                More in this Color
              </h3>
              <div className="flex overflow-x-auto gap-6 pb-6 no-scrollbar">
                {relatedProducts.map((rp) => (
                  <Link 
                    key={rp.slug} 
                    href={`/shop/product/${rp.slug}`}
                    className="flex-shrink-0 w-48 group"
                  >
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 mb-4">
                      <Image
                        src={`/images/${rp.images[0].url}`}
                        alt={rp.name}
                        fill
                        // loading="lazy" deprioritises these carousel images so
                        // Google's image picker doesn't mistake them for the
                        // primary product image
                        loading="lazy"
                        className="object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
                    <p className="text-sm font-bold text-gray-900 truncate group-hover:text-[#db2777]">
                      {rp.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
