import { STORE_CONFIG } from '../config/storeConfig';
import type { CatalogProduct } from '../types/shopify';

export type SeoRoute =
  | 'home'
  | 'product'
  | 'about'
  | 'shipping'
  | 'signin'
  | 'privacy'
  | 'terms'
  | 'shipping-delivery'
  | 'refund'
  | 'contact'
  | 'faq';

const DEFAULT_SOCIAL_IMAGE_PATH = '/og-lumire.jpg';

const HOME_SEO_TITLE = 'LUMIRE — Luxury Skincare, Beauty & Self-Care Essentials';
const HOME_SEO_DESCRIPTION =
  'Shop LUMIRE luxury skincare, hair & scalp care, and daily self-care essentials. Worldwide shipping across USA, UK, UAE, Australia, Singapore, and Canada.';

function truncateAtWordBoundary(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : slice;
  return trimmed.replace(/[,:;\-–—]+$/, '').trim();
}

function cleanVendorName(rawVendor?: string): string {
  const trimmed = (rawVendor || '').trim();
  if (!trimmed || /^(qevira|maison\s+lumi[eè]re|lumire)$/i.test(trimmed)) {
    return STORE_CONFIG.brandName;
  }
  return trimmed;
}

function parseProductAttributes(product: CatalogProduct): {
  features: string[];
  material?: string;
  formulation?: string;
  itemType?: string;
  application?: string;
  usageMode?: string;
  periodAfterOpening?: string;
  prose: string[];
} {
  const features: string[] = [];
  const prose: string[] = [];
  let material: string | undefined;
  let formulation: string | undefined;
  let itemType: string | undefined;
  let application: string | undefined;
  let usageMode: string | undefined;
  let periodAfterOpening: string | undefined;

  const lines = (product.description || '')
    .split(/\s*·\s*|\r?\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const line of lines) {
    const kv = line.match(/^([A-Za-z0-9 _/-]{2,32})\s*:\s*(.+)$/);
    if (kv) {
      const k = kv[1].trim().toLowerCase();
      const v = kv[2].trim();
      if (!v) continue;
      if (/^feature\d*$|^benefit\d*$/i.test(k)) {
        if (!features.some((f) => f.toLowerCase() === v.toLowerCase())) {
          features.push(v);
        }
      } else if (k === 'material' && !material) {
        material = v;
      } else if (k === 'formulation' && !formulation) {
        formulation = v;
      } else if (k === 'item type' && !itemType) {
        itemType = v;
      } else if (k === 'application' && !application) {
        application = v;
      } else if (k === 'usage mode' && !usageMode) {
        usageMode = v;
      } else if (k === 'period after opening' && !periodAfterOpening) {
        periodAfterOpening = v;
      }
    } else if (
      line.toLowerCase() !== product.title.trim().toLowerCase() &&
      !/^===|^\w+\s*\{/.test(line)
    ) {
      prose.push(line);
    }
  }

  return {
    features,
    material,
    formulation,
    itemType,
    application,
    usageMode,
    periodAfterOpening,
    prose,
  };
}

export function buildProductSeoTitle(product: CatalogProduct): string {
  const customTitle = product.seo?.title?.trim();
  if (customTitle) {
    return /\blumire\b/i.test(customTitle)
      ? customTitle
      : `${customTitle} — ${STORE_CONFIG.brandName}`;
  }

  const rawTitle = product.title.replace(/\s+/g, ' ').trim();
  const primarySegment = rawTitle.split(/\s*[,|–—]\s*/)[0]?.trim() || rawTitle;
  const candidate =
    primarySegment.length >= 18 && primarySegment.length <= 50
      ? primarySegment
      : truncateAtWordBoundary(rawTitle, 48);

  return `${candidate} — ${STORE_CONFIG.brandName}`;
}

export function buildProductMetaDescription(product: CatalogProduct): string {
  const customDesc = product.seo?.description?.trim();
  if (customDesc && customDesc.length >= 40) {
    return truncateAtWordBoundary(customDesc, 160);
  }

  const attrs = parseProductAttributes(product);
  const shortName = truncateAtWordBoundary(
    product.title.split(/\s*[,|–—]\s*/)[0]?.trim() || product.title,
    44
  );

  if (attrs.prose.length > 0) {
    const joinedProse = `${shortName} at ${STORE_CONFIG.brandName}. ${attrs.prose.join(' ')}`;
    return truncateAtWordBoundary(joinedProse, 158);
  }

  const firstFeature = attrs.features[0]?.toLowerCase();
  let detailSentence = '';

  if (firstFeature && attrs.formulation && attrs.itemType) {
    const capFeature = firstFeature.charAt(0).toUpperCase() + firstFeature.slice(1);
    detailSentence = `${capFeature} ${attrs.formulation.toLowerCase()} ${attrs.itemType.toLowerCase()} for daily beauty care.`;
  } else if (attrs.material && firstFeature) {
    const prefix = attrs.usageMode ? `${attrs.usageMode} ` : '';
    const raw = `${prefix}${attrs.material.toLowerCase()} ${firstFeature}`;
    detailSentence = `${raw.charAt(0).toUpperCase() + raw.slice(1)} for daily self-care.`;
  } else if (attrs.itemType) {
    const matPrefix = attrs.material ? `${attrs.material.toLowerCase()} ` : '';
    const formPrefix = attrs.formulation ? `${attrs.formulation.toLowerCase()} ` : '';
    detailSentence = `Thoughtfully crafted ${formPrefix}${matPrefix}${attrs.itemType.toLowerCase()} for everyday care.`;
  } else if (firstFeature) {
    detailSentence = `${firstFeature.charAt(0).toUpperCase() + firstFeature.slice(1)} crafted for everyday self-care.`;
  }

  const candidates = [
    detailSentence
      ? `Shop ${shortName} at ${STORE_CONFIG.brandName}. ${detailSentence} Ships to USA, UK, UAE, Australia, Singapore & Canada.`
      : `Shop ${shortName} at ${STORE_CONFIG.brandName}. Ships worldwide to USA, UK, UAE, Australia, Singapore & Canada.`,
    detailSentence
      ? `Shop ${shortName} at ${STORE_CONFIG.brandName}. ${detailSentence} Worldwide shipping across 6 markets.`
      : `Shop ${shortName} at ${STORE_CONFIG.brandName}. Worldwide shipping across 6 markets.`,
    detailSentence
      ? `Shop ${shortName} at ${STORE_CONFIG.brandName}. ${detailSentence} Ships worldwide.`
      : `Shop ${shortName} at ${STORE_CONFIG.brandName}. Order online via secure Shopify checkout.`,
  ];

  const fitting = candidates.find((c) => c.length <= 159);
  if (fitting) return fitting;
  return truncateAtWordBoundary(candidates[candidates.length - 1], 158);
}

function formatPriceForSchema(cents: number, currencyCode: string): string {
  const amount = cents / 100;
  return currencyCode === 'PKR' ? String(Math.round(amount)) : amount.toFixed(2);
}

function buildOrganizationSchema(origin: string) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: STORE_CONFIG.brandName,
    url: `${origin}/`,
    logo: `${origin}/favicon.svg`,
    email: STORE_CONFIG.policies.supportEmail,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: STORE_CONFIG.policies.supportEmail,
      areaServed: STORE_CONFIG.shippingMarkets.map((m) => m.code),
    },
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(schema: Record<string, unknown>) {
  let el =
    (document.getElementById('lumire-jsonld') as HTMLScriptElement | null) ||
    (document.getElementById('qevira-jsonld') as HTMLScriptElement | null);
  if (!el) {
    el = document.createElement('script');
    el.id = 'lumire-jsonld';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  } else {
    el.id = 'lumire-jsonld';
  }
  el.textContent = JSON.stringify(schema);
}

export interface SyncSeoParams {
  route: SeoRoute;
  productHandle?: string | null;
  product?: CatalogProduct | null;
  catalogProducts?: CatalogProduct[];
}

export function syncDocumentSeo({
  route,
  productHandle,
  product,
  catalogProducts = [],
}: SyncSeoParams): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const origin = window.location.origin;
  const fallbackImage = `${origin}${DEFAULT_SOCIAL_IMAGE_PATH}`;

  let path = '/';
  let title = HOME_SEO_TITLE;
  let description = HOME_SEO_DESCRIPTION;
  let robots = 'index, follow';
  let ogType: 'website' | 'product' = 'website';
  let ogImage = fallbackImage;
  let ogImageAlt =
    'Woman applying facial serum with a glass dropper for glowing skin — LUMIRE';
  let jsonLd: Record<string, unknown>;

  if (route === 'about') {
    path = '/pages/about-us';
    title = 'About LUMIRE — Luxury Beauty & Everyday Self-Care';
    description =
      'Learn how LUMIRE curates refined beauty and self-care essentials with worldwide shipping to USA, UK, UAE, Australia, Singapore, and Canada.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'AboutPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'About Us', item: `${origin}${path}` },
          ],
        },
      ],
    };
  } else if (route === 'faq') {
    path = '/pages/faq';
    title = 'Frequently Asked Questions — LUMIRE';
    description =
      'Find answers about LUMIRE international shipping destinations, Shopify checkout payment security, DSers fulfilment, returns, and customer care.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'FAQPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          mainEntity: STORE_CONFIG.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${origin}${path}` },
          ],
        },
      ],
    };
  } else if (route === 'shipping' || route === 'shipping-delivery') {
    path = '/pages/shipping-policy';
    title = 'Shipping & Delivery Policy — LUMIRE';
    description =
      'Learn about LUMIRE international dropshipping fulfilment, supported shipping countries, tracking updates, and checkout shipping fees.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Shipping & Delivery Policy',
              item: `${origin}${path}`,
            },
          ],
        },
      ],
    };
  } else if (route === 'privacy') {
    path = '/pages/privacy-policy';
    title = 'Privacy Policy — LUMIRE';
    description =
      'Read how LUMIRE collects, protects, and uses customer information for order fulfillment and Shopify checkout processing.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: `${origin}${path}` },
          ],
        },
      ],
    };
  } else if (route === 'terms') {
    path = '/pages/terms-and-conditions';
    title = 'Terms & Conditions — LUMIRE';
    description =
      'Review LUMIRE terms of service covering website use, orders, Shopify checkout payment, pricing, and customer support.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Terms & Conditions',
              item: `${origin}${path}`,
            },
          ],
        },
      ],
    };
  } else if (route === 'refund') {
    path = '/pages/refund-policy';
    title = 'Refund & Return Policy — LUMIRE';
    description =
      'Review LUMIRE return, cancellation, damaged-item, and refund processing procedures.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Refund & Return Policy',
              item: `${origin}${path}`,
            },
          ],
        },
      ],
    };
  } else if (route === 'contact') {
    path = '/pages/contact-us';
    title = 'Contact Us — LUMIRE Customer Support';
    description =
      'Contact LUMIRE (operated by Ahmed Ali in Pakistan) via email (ahmedaliallfa0@gmail.com) or WhatsApp (+92 304 0962858).';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'ContactPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Contact Us', item: `${origin}${path}` },
          ],
        },
      ],
    };
  } else if (route === 'signin') {
    path = '/account/login';
    title = 'Customer Account & Sign In — LUMIRE';
    description =
      'Sign in to your LUMIRE account to view order history, fulfillment updates, and saved customer details.';
    robots = 'noindex, nofollow';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${path}#webpage`,
          url: `${origin}${path}`,
          name: title,
          description,
        },
      ],
    };
  } else if (route === 'product') {
    const cleanHandle = product?.handle || productHandle || '';
    path = cleanHandle ? `/products/${encodeURIComponent(cleanHandle)}` : '/';
    if (product) {
      title = buildProductSeoTitle(product);
      description = buildProductMetaDescription(product);
      ogType = 'product';
      ogImage = product.images[0]?.src || fallbackImage;
      ogImageAlt = product.images[0]?.alt || `${product.title} — LUMIRE`;

      const productUrl = `${origin}${path}`;
      const productImages = product.images.map((img) => img.src).filter(Boolean);
      const brandName = cleanVendorName(product.vendor);

      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrganizationSchema(origin),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
              { '@type': 'ListItem', position: 2, name: product.title, item: productUrl },
            ],
          },
          {
            '@type': 'Product',
            '@id': `${productUrl}#product`,
            name: product.title,
            description,
            ...(productImages.length > 0 ? { image: productImages } : {}),
            brand: {
              '@type': 'Brand',
              name: brandName,
            },
            ...(product.productType ? { category: product.productType } : {}),
            url: productUrl,
            ...(product.reviewSummary
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: product.reviewSummary.rating,
                    reviewCount: product.reviewSummary.count,
                  },
                }
              : {}),
            offers: {
              '@type': 'Offer',
              url: productUrl,
              priceCurrency: product.currencyCode,
              price: formatPriceForSchema(product.priceCents, product.currencyCode),
              availability: product.availableForSale
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
              seller: { '@type': 'Organization', name: STORE_CONFIG.brandName },
            },
          },
        ],
      };
    } else {
      title = 'Product Collection — LUMIRE';
      description =
        'Explore genuine beauty and self-care essentials at LUMIRE with international shipping.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [buildOrganizationSchema(origin)],
      };
    }
  } else {
    const graph: Array<Record<string, unknown>> = [
      buildOrganizationSchema(origin),
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: STORE_CONFIG.brandName,
        url: `${origin}/`,
        publisher: { '@id': `${origin}/#organization` },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${origin}/#collection`,
        url: `${origin}/`,
        name: title,
        description,
        isPartOf: { '@id': `${origin}/#website` },
        ...(catalogProducts.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: catalogProducts.length,
                itemListElement: catalogProducts.map((p, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: p.title,
                  url: `${origin}/products/${encodeURIComponent(p.handle)}`,
                })),
              },
            }
          : {}),
      },
      {
        '@type': 'FAQPage',
        '@id': `${origin}/#faq`,
        mainEntity: STORE_CONFIG.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ];
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': graph,
    };
  }

  const canonicalUrl = `${origin}${path}`;

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', robots);
  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:site_name', STORE_CONFIG.brandName);
  upsertMeta('property', 'og:locale', 'en_US');
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'og:image:alt', ogImageAlt);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);
  upsertJsonLd(jsonLd);
}
