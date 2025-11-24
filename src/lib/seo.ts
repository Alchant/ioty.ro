// SEO utilities and structured data generators for Romanian marketplace

import type { Product, Shop, Category } from '@/types/database';

/**
 * Generate JSON-LD structured data for a product
 * Helps search engines understand product details
 */
export function generateProductStructuredData(product: Product & { shop: Shop; images: any[] }) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    image: product.images?.map((img) => img.image_url) || [],
    brand: {
      '@type': 'Brand',
      name: product.shop.name,
    },
    offers: {
      '@type': 'Offer',
      url: `${process.env.NEXT_PUBLIC_APP_URL}/produse/${product.id}`,
      priceCurrency: 'RON',
      price: product.price_ron,
      availability:
        product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: product.shop.name,
      },
    },
  };

  // Add aggregateRating if available
  if (product.stats?.average_rating && product.stats?.purchases_count > 0) {
    structuredData['aggregateRating'] = {
      '@type': 'AggregateRating',
      ratingValue: product.stats.average_rating,
      reviewCount: product.stats.purchases_count,
    };
  }

  return structuredData;
}

/**
 * Generate JSON-LD structured data for organization (site-wide)
 */
export function generateOrganizationStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Târgul Vrăjit',
    description: 'Piața online dedicată meșterilor și artizanilor români',
    url: process.env.NEXT_PUBLIC_APP_URL,
    logo: `${process.env.NEXT_PUBLIC_APP_URL}/logo.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      areaServed: 'RO',
      availableLanguage: 'Romanian',
    },
    sameAs: [
      // Add social media links when available
      // 'https://www.facebook.com/targulvrajit',
      // 'https://www.instagram.com/targulvrajit',
    ],
  };
}

/**
 * Generate JSON-LD structured data for website
 */
export function generateWebsiteStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Târgul Vrăjit',
    url: process.env.NEXT_PUBLIC_APP_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${process.env.NEXT_PUBLIC_APP_URL}/produse?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Generate breadcrumb structured data
 */
export function generateBreadcrumbStructuredData(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${process.env.NEXT_PUBLIC_APP_URL}${item.url}`,
    })),
  };
}

/**
 * Generate FAQ structured data
 */
export function generateFAQStructuredData(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Romanian SEO keywords by category
 * Use these in meta tags, headings, and content
 */
export const SEO_KEYWORDS = {
  general: [
    'produse handmade România',
    'artizanat românesc',
    'meșteșuguri tradiționale',
    'creații manuale',
    'cadouri artizanale',
    'târg online artizanat',
    'meșteri populari',
    'tradiții românești',
    'produse naturale',
    'lucru manual',
  ],
  categories: {
    'bijuterii-artizanale': [
      'bijuterii handmade',
      'podoabe artizanale',
      'accesorii handmade',
      'bijuterii unicat',
      'argint lucrat manual',
    ],
    'ceramica-olarit': [
      'ceramică tradițională',
      'olărit românesc',
      'vase ceramică',
      'farfurii handmade',
      'cești artizanale',
    ],
    'textile-cusaturi': [
      'ii românești',
      'broderii tradiționale',
      'textile handmade',
      'covoare țesute manual',
      'lenjerie cusută manual',
    ],
    'lemn-sculptat': [
      'lemn sculptat',
      'obiecte din lemn',
      'decorațiuni lemn',
      'tâmplărie artistică',
      'sculpturi în lemn',
    ],
  },
};

/**
 * Generate SEO-optimized meta description
 */
export function generateMetaDescription(
  type: 'product' | 'category' | 'shop',
  data: any
): string {
  switch (type) {
    case 'product':
      return `${data.title} - Produs handmade autentic creat de ${data.shop?.name}. ${data.description.slice(0, 100)}... Comandă acum de pe Târgul Vrăjit!`;

    case 'category':
      return `Descoperă ${data.name.toLowerCase()} autentice create manual de meșteri pricepuți. Produse handmade românești, tradiție și calitate garantată. Livrare în toată țara.`;

    case 'shop':
      return `Atelier ${data.name} - ${data.description?.slice(0, 120) || 'Meșteșug autentic românesc'}. Descoperă creațiile unice ale acestui meșter.`;

    default:
      return 'Târgul Vrăjit - Piața online dedicată meșterilor și artizanilor români. Produse handmade autentice.';
  }
}

/**
 * Generate canonical URL
 */
export function generateCanonicalUrl(path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  return `${baseUrl}${path}`;
}

/**
 * Romanian stop words to exclude from search/tags
 */
export const ROMANIAN_STOP_WORDS = [
  'și',
  'a',
  'ai',
  'ale',
  'alor',
  'avea',
  'ai',
  'au',
  'ale',
  'ca',
  'că',
  'cel',
  'ce',
  'cu',
  'de',
  'din',
  'ei',
  'ea',
  'este',
  'fie',
  'fi',
  'fost',
  'ia',
  'ii',
  'le',
  'lor',
  'lui',
  'ma',
  'mă',
  'mai',
  'mea',
  'mei',
  'mele',
  'ne',
  'nu',
  'pe',
  'pentru',
  'sa',
  'să',
  'sub',
  'sunt',
  'ta',
  'tă',
  'te',
  'într',
  'un',
  'una',
  'unei',
  'unor',
  'vreo',
];

/**
 * Extract Romanian keywords from text
 */
export function extractKeywords(text: string, maxKeywords: number = 10): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\wăâîșț\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !ROMANIAN_STOP_WORDS.includes(word));

  // Count frequency
  const frequency = words.reduce((acc, word) => {
    acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Sort by frequency and return top N
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word]) => word);
}
