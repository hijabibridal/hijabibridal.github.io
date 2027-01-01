import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import blogData from "@/data/blog-articles.json";
import productData from "@/data/bridal-products.json"; 
import type { Metadata } from "next";
import Script from "next/script";
import ShuffledProductGallery from "@/components/ShuffledProductGallery";

const typedBlogData = blogData as any;

// Products shown in the galleries on the nail blog pages, in this exact
// order from the top. After the last one the list starts over, so every
// row still has three products. Slugs must match bridal-products.json.
const NAIL_GALLERY_SLUGS = [
  'halal-nails-pink-neutrals',
  'ramadan-2027-halal-nails-velvet-night-garden',
  'french-nails-neutral-nail-designs',
  'pink-ombre-halal-nails',
  'halal-nails-berries',
  'halal-nails-cool-neutrals',
  'jelly-glass-halal-nails-black',
  'shortcake-ombre-pink-halal-nails',
];

// ─── Static params ────────────────────────────────────────────────────────────
export async function generateStaticParams() {
  const articles = typedBlogData?.articles || [];
  if (articles.length === 0) return [{ slug: "coming-soon" }];
  return articles.map((article: any) => ({ slug: article.slug }));
}

// ─── Per-page metadata ────────────────────────────────────────────────────────
export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const article = typedBlogData?.articles?.find((a: any) => a.slug === slug);
  if (!article) return {};

  const pageTitle = `${article.pageTitle} | Hijabi Bridal`;
  const imageUrl = article.featuredImageUrl
    ? `https://hijabibridal.com${article.featuredImageUrl}`
    : null;
  // Alt text for the share image: the article's own image alt text, or the
  // article title if it has none.
  const imageAlt = article.featuredImageAlt || article.pageTitle;

  return {
    title: pageTitle,
    description: article.description,
    openGraph: {
      title: pageTitle,
      description: article.description,
      type: "article",
      url: `https://hijabibridal.com/blog/${article.slug}`,
      siteName: "Hijabi Bridal",
      ...(article.datePublished ? { publishedTime: article.datePublished } : {}),
      ...(article.dateModified || article.datePublished
        ? { modifiedTime: article.dateModified || article.datePublished }
        : {}),
      ...(imageUrl ? { images: [{ url: imageUrl, alt: imageAlt }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: article.description,
      ...(imageUrl ? { images: [{ url: imageUrl, alt: imageAlt }] } : {}),
    },
  };
}

// ─── Helper: extract h2 text from HTML string ─────────────────────────────────
function extractH2Headings(html: string): string[] {
  const matches = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gi)];
  return matches.map((m) => m[1].replace(/<[^>]+>/g, '').trim());
}

// ─── Page component ───────────────────────────────────────────────────────────
export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = typedBlogData?.articles?.find((a: any) => a.slug === slug);

  if (!article) notFound();

  // 3. CONTENT SPLITTING
  // Split on the same pattern extractH2Headings uses to find them, so parts
  // and headings always line up even if an <h2> tag carries attributes.
  const parts = article.htmlBody.split(/<h2[^>]*>/i);
  const introPart = parts[0];
  const h2Headings = extractH2Headings(article.htmlBody);

  // Slugify for anchor IDs
  const toAnchor = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // 1. EXTRACT CATEGORY FROM INTRO LINK
  const shopLinkMatch = introPart.match(
    /<a\s[^>]*href=["'][^"']*\/shop\/category\/([^"'/?\s]+)[^"']*["'][^>]*>/i
  );
  const categorySlugFromLink = shopLinkMatch?.[1] ?? null;

  let matchedKeyword: string;

  // Nail articles always show nail products in the gallery, whatever the
  // intro links to (e.g. the glue tabs product page instead of the category).
  const nailSearchText = `${article.slug} ${article.pageTitle}`.toLowerCase().replace(/-/g, ' ');
  const isNailArticle = /\bnails?\b/.test(nailSearchText);

  if (isNailArticle) {
    matchedKeyword = "halal-nails";
  } else if (categorySlugFromLink) {
    matchedKeyword = categorySlugFromLink;
  } else {
    const keywordMap = ["hijab", "caftan", "dupatta", "lehenga", "groom", "jutti", "nails", "belt", "sharara", "dress"];
    const searchString = `${article.slug} ${article.pageTitle}`.toLowerCase();
    matchedKeyword = keywordMap.find(word => searchString.includes(word)) || "bridal";

    const bodyTextLower = article.htmlBody.toLowerCase();
    if (bodyTextLower.includes("muslim bridal dress")) {
      matchedKeyword = "muslim-wedding-dresses";
    } else if (bodyTextLower.includes("muslim sherwani")) {
      matchedKeyword = "muslim-groom-outfit";
    }
  }

  const colorSlugs = ['red', 'white', 'green', 'champagne', 'blue', 'gold', 'pink', 'black', 'ivory', 'navy', 'maroon', 'purple', 'fuschia', 'peach', 'yellow', 'orange', 'teal', 'burgundy'];
  const matchedIsColor = colorSlugs.includes(matchedKeyword.toLowerCase());

  const categoryPool = matchedIsColor
    ? productData.products.filter(p =>
        p.mainCategorySlugs?.some((s: string) => s.toLowerCase() === matchedKeyword.toLowerCase())
      )
    : productData.products.filter(p =>
        p.mainCategorySlugs?.some((s: string) => s.toLowerCase().includes(matchedKeyword.toLowerCase()))
      );

  const galleryPool = categoryPool.length > 0 ? categoryPool : productData.products;

  // Nail blog pages: the gallery uses ONLY the products in NAIL_GALLERY_SLUGS,
  // in that order, instead of shuffling. All other blog pages shuffle as before.
  const nailGalleryPool = NAIL_GALLERY_SLUGS
    .map((s) => productData.products.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const useOrderedGallery = isNailArticle && nailGalleryPool.length > 0;

  const faqSchema = article.FAQ_schema
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": typeof article.FAQ_schema === 'string'
          ? JSON.parse(article.FAQ_schema)
          : article.FAQ_schema,
      }
    : null;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": article.pageTitle,
    "description": article.description,
    "url": `https://hijabibridal.com/blog/${article.slug}`,
    "datePublished": article.datePublished || "2025-01-01",
    "dateModified": article.dateModified || article.datePublished || "2026-01-01",
    "author": {
      "@type": "Organization",
      "name": "Hijabi Bridal",
      "url": "https://hijabibridal.com/about",
    },
    "publisher": {
      "@type": "Organization",
      "name": "Hijabi Bridal",
      "url": "https://hijabibridal.com/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://hijabibridal.com/images/hero-bridal.jpg",
      },
    },
    "image": article.featuredImageUrl
      ? `https://hijabibridal.com${article.featuredImageUrl}`
      : undefined,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://hijabibridal.com/blog/${article.slug}`,
    },
    "inLanguage": "en-US",
    "keywords": article.description,
  };

  const matchKeywords = ["dress", "lehenga", "green", "nail", "groom", "guests", "hijab", "dupatta", "jutti", "belt", "sharara"];
  const currentTitleLower = article.pageTitle.toLowerCase();
  const activeKeywords = matchKeywords.filter(word => currentTitleLower.includes(word));

  const otherBlogsPool = (typedBlogData?.articles || []).filter((a: any) => a.slug !== article.slug);

  const matchedBlogs = otherBlogsPool.filter((a: any) => {
    const otherTitleLower = a.pageTitle.toLowerCase();
    return activeKeywords.some(word => otherTitleLower.includes(word));
  });

  let finalDisplayBlogs = [...matchedBlogs];

  if (finalDisplayBlogs.length < 3) {
    const nonMatchedBlogs = otherBlogsPool.filter(
      (a: any) => !matchedBlogs.some((m: any) => m.slug === a.slug)
    );
    finalDisplayBlogs = [...matchedBlogs, ...nonMatchedBlogs.slice(0, 3 - matchedBlogs.length)];
  }

  finalDisplayBlogs = finalDisplayBlogs.slice(0, 3).sort((a: any, b: any) => a.pageTitle.localeCompare(b.pageTitle));

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">

      {faqSchema && (
        <Script
          id="faq-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <Script
        id="article-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      <Breadcrumbs links={[{ href: '/', text: 'Home' }, { href: '/blog', text: 'Blog' }]} currentPage={article.pageTitle} />
      
      <header className="my-10">
        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-black">{article.pageTitle}</h1>
        <div className="h-1.5 w-24 bg-pink-500 mt-4"></div>

        <p className="mt-4 text-sm text-gray-500">
          By{" "}
          <Link href="/about" className="font-medium text-pink-600 hover:underline">
            Hijabi Bridal Team
          </Link>
          {article.datePublished && (
            <>
              {" · "}
              <time dateTime={article.datePublished}>
                {"Published: "}{new Date(article.datePublished).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
            </>
          )}
          {article.dateModified && article.dateModified !== article.datePublished && (
            <>
              {" · "}
              <time dateTime={article.dateModified}>
                {"Updated: "}{new Date(article.dateModified).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
            </>
          )}
        </p>
      </header>

      {/* Featured image on the article page. Add "hideFeaturedImage": true to an article in blog-articles.json to leave it off this page (for example a video watch page). The image is still used for the blog list card, the share image and the article's structured data.
          Add "featuredImageCaption" to an article to show a caption under the image. It takes HTML, so it can hold links. Articles without it look the same as before. */}
      {article.featuredImageUrl && !article.hideFeaturedImage && (
        <figure className="mb-10">
          <div className="rounded-3xl overflow-hidden shadow-2xl relative bg-gray-50 h-[400px]">
            {article.productUrl ? (
              <Link href={article.productUrl.startsWith('/') ? article.productUrl : `/${article.productUrl}`} className="group cursor-pointer">
                <Image 
                  src={article.featuredImageUrl} 
                  alt={article.featuredImageAlt} 
                  fill 
                  className="object-contain p-4 transition-transform duration-500 group-hover:scale-[1.02]" 
                  unoptimized 
                />
              </Link>
            ) : (
              <Image src={article.featuredImageUrl} alt={article.featuredImageAlt} fill className="object-contain p-4" unoptimized />
            )}
          </div>
          {article.featuredImageCaption && (
            <figcaption
              className="mt-3 text-center text-lg text-gray-600 [&_a]:text-pink-600 [&_a]:font-bold [&_a]:underline [&_a:hover]:text-pink-700"
              dangerouslySetInnerHTML={{ __html: article.featuredImageCaption }}
            />
          )}
        </figure>
      )}

      <div className="prose prose-pink max-w-none text-lg text-black
                   [&_h2]:!text-pink-600 [&_h2]:!font-bold [&_h2]:text-3xl [&_h2]:mt-12 [&_h2]:mb-6
                   [&_h3]:!text-pink-500 [&_h3]:!font-normal [&_h3]:!not-italic [&_h3]:text-2xl [&_h3]:mt-8 [&_h3]:mb-3">
        
        <div dangerouslySetInnerHTML={{ __html: parts[0] }} />

        {parts.slice(1).map((part: string, i: number) => {
          const headingText = h2Headings[i] || '';
          const anchorId = toAnchor(headingText);
          return (
            <div key={i}>
              <ShuffledProductGallery
                pool={useOrderedGallery ? nailGalleryPool : galleryPool}
                galleryIndex={(i + 1) as any}
                ordered={useOrderedGallery}
              />
              <div id={anchorId} dangerouslySetInnerHTML={{ __html: '<h2>' + part }} />
            </div>
          );
        })}
      </div>

      <div className="mt-20 pt-10 border-t border-pink-100 flex flex-col md:flex-row justify-center items-center gap-8 text-center pb-10">
        {Array.from(new Set(productData.products.flatMap((p: any) => p.mainCategorySlugs || [])))
          .sort(() => 0.5 - Math.random())
          .slice(0, 3)
          .map((cat: string) => (
            <Link 
              key={cat} 
              href={`/shop/category/${cat}`}
              className="group flex flex-col items-center"
            >
              <span className="text-gray-500 uppercase text-[10px] tracking-[0.2em] mb-1">
                Explore Collection
              </span>
              <span className="text-black font-black uppercase text-xl md:text-2xl tracking-tighter group-hover:text-pink-600 transition-colors border-b-2 border-transparent group-hover:border-pink-200">
                {cat.replace(/-/g, ' ')}
              </span>
            </Link>
          ))}
      </div>

      <div className="flex flex-col md:flex-row justify-center items-center gap-8 text-center pb-20">
        {finalDisplayBlogs.map((blog: any) => (
          <Link 
            key={blog.slug} 
            href={`/blog/${blog.slug}`}
            className="group flex flex-col items-center max-w-[250px]"
          >
            <span className="text-gray-400 uppercase text-[9px] tracking-[0.2em] mb-1">
              Read More
            </span>
            <span className="text-gray-800 font-bold uppercase text-sm tracking-tight group-hover:text-pink-500 transition-colors">
              {blog.pageTitle}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
