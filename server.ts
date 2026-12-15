import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_COUNTRIES = new Set(['US', 'GB', 'AE', 'AU', 'PK', 'SG', 'CA']);

function normalizeCountryCode(
  raw: unknown
): 'US' | 'GB' | 'AE' | 'AU' | 'PK' | 'SG' | 'CA' {
  const code = String(raw || 'US').trim().toUpperCase();
  return ALLOWED_COUNTRIES.has(code)
    ? (code as 'US' | 'GB' | 'AE' | 'AU' | 'PK' | 'SG' | 'CA')
    : 'US';
}

function getShopifyDomain(): string {
  const raw = (process.env.SHOPIFY_STORE_DOMAIN || 'tyktv0-wv.myshopify.com').trim();
  return raw.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function getShopifyApiVersion(): string {
  return (process.env.SHOPIFY_API_VERSION || '2025-01').trim();
}

function getShopifyTokenHeader(): Record<string, string> | null {
  const privateToken = (process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN || '').trim();
  if (privateToken) {
    return { 'Shopify-Storefront-Private-Token': privateToken };
  }
  const publicToken = (process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN || '').trim();
  if (publicToken) {
    return { 'X-Shopify-Storefront-Access-Token': publicToken };
  }
  return null;
}

async function shopifyStorefrontRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  buyerIp?: string
): Promise<T> {
  const tokenHeaders = getShopifyTokenHeader();
  if (!tokenHeaders) {
    throw new Error('Shopify Storefront API credentials are not configured on the server.');
  }

  const domain = getShopifyDomain();
  const version = getShopifyApiVersion();
  const endpoint = `https://${domain}/api/${version}/graphql.json`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...tokenHeaders,
  };
  if (buyerIp && tokenHeaders['Shopify-Storefront-Private-Token']) {
    headers['Shopify-Storefront-Buyer-IP'] = buyerIp;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Shopify Storefront API HTTP ${response.status}: ${bodyText.slice(0, 200)}`);
  }

  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((e) => e.message).join('; '));
  }
  if (!payload.data) {
    throw new Error('Shopify Storefront API returned an empty data payload.');
  }
  return payload.data;
}

interface ShopifyProductNode {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml?: string;
  vendor?: string;
  productType?: string;
  tags?: string[];
  availableForSale: boolean;
  seo?: {
    title?: string | null;
    description?: string | null;
  } | null;
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
  };
  compareAtPriceRange?: {
    maxVariantPrice?: { amount: string; currencyCode: string };
  };
  images: {
    edges: Array<{
      node: { id?: string; url: string; altText?: string | null };
    }>;
  };
  media?: {
    edges: Array<{
      node: {
        mediaContentType?: string;
        id?: string;
        alt?: string | null;
        previewImage?: { url: string } | null;
        sources?: Array<{ url: string; mimeType: string }>;
        embedUrl?: string;
      };
    }>;
  };
  metafields?: Array<{
    namespace: string;
    key: string;
    value: string;
  } | null>;
  options?: Array<{
    id: string;
    name: string;
    values: string[];
  }>;
  variants: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        availableForSale: boolean;
        price: { amount: string; currencyCode: string };
        compareAtPrice?: { amount: string; currencyCode: string } | null;
        selectedOptions: Array<{ name: string; value: string }>;
        image?: { id?: string; url: string; altText?: string | null } | null;
      };
    }>;
  };
}

interface ShopifyCartDiscountAllocationNode {
  discountedAmount: { amount: string; currencyCode: string };
  title?: string;
  code?: string;
}

interface ShopifyCartNode {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  buyerIdentity?: {
    countryCode?: string | null;
  } | null;
  discountCodes?: Array<{ code: string; applicable: boolean }>;
  discountAllocations?: ShopifyCartDiscountAllocationNode[];
  cost: {
    subtotalAmount: { amount: string; currencyCode: string };
    totalAmount: { amount: string; currencyCode: string };
  };
  lines: {
    edges: Array<{
      node: {
        id: string;
        quantity: number;
        attributes?: Array<{ key: string; value: string }>;
        discountAllocations?: ShopifyCartDiscountAllocationNode[];
        cost?: {
          subtotalAmount?: { amount: string; currencyCode: string };
          totalAmount: { amount: string; currencyCode: string };
        };
        merchandise: {
          id: string;
          title: string;
          price: { amount: string; currencyCode: string };
          image?: { id?: string; url: string; altText?: string | null } | null;
          product: {
            id: string;
            handle: string;
            title: string;
          };
        };
      };
    }>;
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function sanitizeProductDescription(rawHtml?: string, rawText?: string): {
  cleanText: string;
  cleanHtml?: string;
} {
  const source = rawHtml || rawText || '';
  if (!source.trim()) {
    return { cleanText: '' };
  }

  // Remove embedded supplier/factory/certificate images, widgets, scripts, and styles
  const withoutMedia = source
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<kse:widget[\s\S]*?<\/kse:widget>/gi, ' ')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, ' ')
    .replace(/<img[^>]*>/gi, ' ');

  // Convert block boundaries into line breaks, strip remaining inline styling/markup
  const plainLines = decodeHtmlEntities(
    withoutMedia
      .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|tr|br)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .split(/\r?\n+/)
    .map((line) => line.replace(/\s+/g, ' ').replace(/^\.\s*/, '').trim())
    .filter(Boolean);

  // Filter out AliExpress/supplier factory, warehouse, certificate, and logistics boilerplate
  const supplierNoisePattern =
    /^(SPECIFICATIONS|Real Picture:?|Other hot items:?|Brand Name\s*:\s*NONE|Choice\s*:|semi_Choice\s*:|High-concerned chemical\s*:|Origin\s*:\s*Mainland China|Certification\s*:|Is Batteries Included\s*:|Voltage\s*:|Power Supply\s*:)|^===|^[a-z0-9.#*]+\s*\{|\{margin-block-start:|aliexpress|shenzhen|hong kong|own factory|wholesale and drop ship|cainiao|china post|air mail|epacket|registered air mail|open a dispute|shining star|jack ma|webmoney|boleto|safe to pay|mix order|do wholesale|24 hours to confirm|working time\.?\s*monday|russian friends|pls believe|pls contact|pls connact|satisfied solution|we accept the payment/i;

  const cleanLines: string[] = [];
  for (const rawLine of plainLines) {
    const line = rawLine.replace(/\b(?:qevira|maison\s+lumi[eè]re)\b/gi, 'LUMIRE');
    if (supplierNoisePattern.test(line)) {
      // Stop once AliExpress wholesale/shipping FAQ footer begins
      if (/professional supplier|aliexpress|china post|cainiao|jack ma/i.test(line)) {
        break;
      }
      continue;
    }
    // Skip raw specification noise or exact repeat of product title
    if (cleanLines.includes(line)) continue;
    cleanLines.push(line);
  }

  const cleanText = cleanLines.join(' · ');
  if (cleanLines.length === 0) {
    return { cleanText: '' };
  }

  const escapedHtml = cleanLines
    .map((line) => {
      const safe = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<p>${safe}</p>`;
    })
    .join('');

  return {
    cleanText,
    cleanHtml: escapedHtml,
  };
}

const GALLERY_ALT_ROLES = [
  'front product view',
  'detail close-up',
  'texture and finish view',
  'design and craftsmanship angle',
  'everyday self-care view',
  'side profile view',
  'alternate studio angle',
  'packaging and presentation view',
  'material close-up',
  'collection showcase view',
];

function getConciseAltProductName(rawTitle: string): string {
  const firstPart = rawTitle.split(/\s*[,|–—]\s*/)[0]?.trim() || rawTitle.trim();
  if (firstPart.length <= 68) return firstPart;
  const slice = firstPart.slice(0, 68);
  const lastSpace = slice.lastIndexOf(' ');
  return (lastSpace > 36 ? slice.slice(0, lastSpace) : slice).trim();
}

function normalizeVendorName(rawVendor?: string): string | undefined {
  const trimmed = (rawVendor || '').trim();
  if (!trimmed) return undefined;
  if (/^(qevira|maison\s+lumi[eè]re|lumire)$/i.test(trimmed)) return 'LUMIRE';
  return trimmed;
}

function deduplicateImages(
  edges: Array<{ node: { id?: string; url: string; altText?: string | null } }>,
  fallbackTitle: string,
  productId: string,
  variantTitleByUrl: Map<string, string>
) {
  const seenKeys = new Set<string>();
  const seenAlts = new Set<string>();
  const conciseName = getConciseAltProductName(fallbackTitle);
  const result: Array<{ id: string; src: string; alt: string; caption: string }> = [];

  edges.forEach(({ node: img }, idx) => {
    if (!img?.url) return;
    let normalizedKey = img.url.trim();
    try {
      const parsed = new URL(normalizedKey);
      normalizedKey = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
    } catch {
      normalizedKey = normalizedKey.split('?')[0].toLowerCase();
    }
    if (seenKeys.has(normalizedKey)) return;
    seenKeys.add(normalizedKey);

    const variantLabel = variantTitleByUrl.get(normalizedKey);
    const roleLabel = GALLERY_ALT_ROLES[result.length % GALLERY_ALT_ROLES.length];
    let candidateAlt = img.altText?.trim() || '';
    if (!candidateAlt) {
      candidateAlt = variantLabel
        ? `${conciseName} in ${variantLabel} (${roleLabel}) — LUMIRE`
        : `${conciseName}, ${roleLabel} — LUMIRE`;
    }

    if (seenAlts.has(candidateAlt.toLowerCase())) {
      candidateAlt = `${candidateAlt} (${result.length + 1})`;
    }
    seenAlts.add(candidateAlt.toLowerCase());

    result.push({
      id: img.id || `${productId}-img-${idx}`,
      src: img.url,
      alt: candidateAlt,
      caption: candidateAlt,
    });
  });

  return result;
}

function normalizeShopifyProduct(node: ShopifyProductNode) {
  const variantTitleByUrl = new Map<string, string>();
  const conciseName = getConciseAltProductName(node.title);

  const variants = node.variants.edges.map(({ node: v }) => {
    if (v.image?.url && v.title && v.title !== 'Default Title') {
      let key = v.image.url.trim();
      try {
        const parsed = new URL(key);
        key = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
      } catch {
        key = key.split('?')[0].toLowerCase();
      }
      if (!variantTitleByUrl.has(key)) {
        variantTitleByUrl.set(key, v.title);
      }
    }

    return {
      id: v.id,
      title: v.title,
      availableForSale: v.availableForSale,
      priceCents: Math.round(parseFloat(v.price.amount) * 100),
      compareAtPriceCents: v.compareAtPrice
        ? Math.round(parseFloat(v.compareAtPrice.amount) * 100)
        : undefined,
      currencyCode: v.price.currencyCode,
      selectedOptions: v.selectedOptions,
      image: v.image
        ? {
            id: v.image.id || v.id,
            src: v.image.url,
            alt:
              v.image.altText?.trim() ||
              (v.title && v.title !== 'Default Title'
                ? `${conciseName} (${v.title}) — LUMIRE`
                : `${conciseName} — LUMIRE`),
          }
        : undefined,
    };
  });

  const firstVariant = variants[0];
  const minPriceCents = node.priceRange?.minVariantPrice
    ? Math.round(parseFloat(node.priceRange.minVariantPrice.amount) * 100)
    : firstVariant?.priceCents ?? 0;

  const compareMaxAmount = node.compareAtPriceRange?.maxVariantPrice?.amount;
  const compareAtPriceCents =
    compareMaxAmount && parseFloat(compareMaxAmount) * 100 > minPriceCents
      ? Math.round(parseFloat(compareMaxAmount) * 100)
      : firstVariant?.compareAtPriceCents;

  const sanitized = sanitizeProductDescription(node.descriptionHtml, node.description);

  const normalizedMedia: Array<{
    id: string;
    type: 'video' | 'external_video';
    src: string;
    mimeType?: string;
    previewImageUrl?: string;
    alt: string;
  }> = [];

  node.media?.edges.forEach(({ node: m }, idx) => {
    if (m.mediaContentType === 'VIDEO' && m.sources?.length) {
      const mp4Source = m.sources.find((s) => /mp4/i.test(s.mimeType)) || m.sources[0];
      if (mp4Source?.url) {
        normalizedMedia.push({
          id: m.id || `${node.id}-video-${idx}`,
          type: 'video',
          src: mp4Source.url,
          mimeType: mp4Source.mimeType,
          previewImageUrl: m.previewImage?.url,
          alt: m.alt?.trim() || `${conciseName} demonstration video ${idx + 1} — LUMIRE`,
        });
      }
    } else if (m.mediaContentType === 'EXTERNAL_VIDEO' && m.embedUrl) {
      normalizedMedia.push({
        id: m.id || `${node.id}-extvideo-${idx}`,
        type: 'external_video',
        src: m.embedUrl,
        previewImageUrl: m.previewImage?.url,
        alt: m.alt?.trim() || `${conciseName} demonstration video ${idx + 1} — LUMIRE`,
      });
    }
  });

  let reviewSummary: { rating: number; count: number } | undefined;
  const ratingMeta = node.metafields?.find((m) => m?.key === 'rating')?.value;
  const countMeta = node.metafields?.find((m) => m?.key === 'rating_count')?.value;
  if (ratingMeta && countMeta) {
    let parsedRating = Number(ratingMeta);
    if (Number.isNaN(parsedRating)) {
      try {
        const obj = JSON.parse(ratingMeta) as { value?: string | number };
        parsedRating = Number(obj?.value);
      } catch {
        parsedRating = NaN;
      }
    }
    const parsedCount = Number(countMeta);
    if (!Number.isNaN(parsedRating) && parsedRating > 0 && !Number.isNaN(parsedCount) && parsedCount > 0) {
      reviewSummary = {
        rating: Math.min(5, Math.max(1, Number(parsedRating.toFixed(1)))),
        count: Math.round(parsedCount),
      };
    }
  }

  const seoTitle = node.seo?.title?.trim();
  const seoDesc = node.seo?.description?.trim();

  return {
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: sanitized.cleanText,
    descriptionHtml: sanitized.cleanHtml,
    vendor: normalizeVendorName(node.vendor),
    productType: node.productType,
    tags: node.tags || [],
    availableForSale: node.availableForSale,
    priceCents: minPriceCents,
    compareAtPriceCents,
    currencyCode: node.priceRange?.minVariantPrice?.currencyCode || firstVariant?.currencyCode || 'USD',
    images: deduplicateImages(node.images.edges, node.title, node.id, variantTitleByUrl),
    ...(normalizedMedia.length > 0 ? { media: normalizedMedia } : {}),
    ...(reviewSummary ? { reviewSummary } : {}),
    ...(seoTitle || seoDesc
      ? {
          seo: {
            ...(seoTitle ? { title: seoTitle } : {}),
            ...(seoDesc ? { description: seoDesc } : {}),
          },
        }
      : {}),
    options: node.options || [],
    variants,
  };
}

function normalizeShopifyCart(
  cart: ShopifyCartNode,
  fallbackCountry: 'US' | 'GB' | 'AE' | 'AU' | 'PK' | 'SG' | 'CA'
) {
  const countryCode = normalizeCountryCode(cart.buyerIdentity?.countryCode || fallbackCountry);
  const appliedDiscounts: Array<{ label: string; amountCents: number; type: 'automatic' | 'code' }> = [];

  for (const alloc of cart.discountAllocations || []) {
    const cents = Math.round(parseFloat(alloc.discountedAmount.amount) * 100);
    if (cents > 0) {
      appliedDiscounts.push({
        label: alloc.code || alloc.title || 'Shopify Bundle Discount',
        amountCents: cents,
        type: alloc.code ? 'code' : 'automatic',
      });
    }
  }

  let originalSubtotalCents = 0;
  let totalLineDiscountsCents = 0;

  const lines = cart.lines.edges.map(({ node: line }) => {
    const unitPriceCents = Math.round(parseFloat(line.merchandise.price.amount) * 100);
    const lineRawSubtotal = unitPriceCents * line.quantity;
    originalSubtotalCents += lineRawSubtotal;

    const lineDiscountCents = (line.discountAllocations || []).reduce((acc, alloc) => {
      const cents = Math.round(parseFloat(alloc.discountedAmount.amount) * 100);
      if (cents > 0) {
        const label = alloc.code || alloc.title || 'Bundle Offer';
        const existing = appliedDiscounts.find((d) => d.label === label);
        if (existing) {
          existing.amountCents += cents;
        } else {
          appliedDiscounts.push({
            label,
            amountCents: cents,
            type: alloc.code ? 'code' : 'automatic',
          });
        }
      }
      return acc + Math.max(0, cents);
    }, 0);
    totalLineDiscountsCents += lineDiscountCents;

    const lineSubtotalCents = line.cost?.subtotalAmount
      ? Math.round(parseFloat(line.cost.subtotalAmount.amount) * 100)
      : lineRawSubtotal;
    const lineTotalCents = line.cost?.totalAmount
      ? Math.round(parseFloat(line.cost.totalAmount.amount) * 100)
      : Math.max(0, lineRawSubtotal - lineDiscountCents);

    return {
      id: line.id,
      quantity: line.quantity,
      variantId: line.merchandise.id,
      variantTitle: line.merchandise.title,
      productId: line.merchandise.product.id,
      productHandle: line.merchandise.product.handle,
      productTitle: line.merchandise.product.title,
      image: line.merchandise.image
        ? {
            id: line.merchandise.image.id || line.merchandise.id,
            src: line.merchandise.image.url,
            alt: line.merchandise.image.altText || line.merchandise.product.title,
          }
        : undefined,
      unitPriceCents,
      lineSubtotalCents,
      lineTotalCents,
      discountAmountCents: lineDiscountCents,
      currencyCode: line.merchandise.price.currencyCode,
      attributes: line.attributes || [],
    };
  });

  const subtotalCents = Math.round(parseFloat(cart.cost.subtotalAmount.amount) * 100);
  const totalCents = Math.round(parseFloat(cart.cost.totalAmount.amount) * 100);
  const cartLevelDiscountCents = (cart.discountAllocations || []).reduce(
    (acc, a) => acc + Math.max(0, Math.round(parseFloat(a.discountedAmount.amount) * 100)),
    0
  );
  const computedDiscountCents = Math.max(
    cartLevelDiscountCents + totalLineDiscountsCents,
    Math.max(0, originalSubtotalCents - totalCents)
  );

  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    totalQuantity: cart.totalQuantity,
    originalSubtotalCents,
    subtotalCents,
    discountAmountCents: computedDiscountCents,
    totalCents,
    currencyCode: cart.cost.totalAmount.currencyCode,
    countryCode,
    appliedDiscounts,
    discountCodes: (cart.discountCodes || []).map((dc) => ({
      code: dc.code,
      applicable: Boolean(dc.applicable),
    })),
    lines,
  };
}

const PRODUCT_SEO_FRAGMENT = `
  id
  handle
  title
  description
  descriptionHtml
  vendor
  productType
  tags
  availableForSale
  seo {
    title
    description
  }
  priceRange {
    minVariantPrice { amount currencyCode }
  }
  compareAtPriceRange {
    maxVariantPrice { amount currencyCode }
  }
  images(first: 10) {
    edges {
      node { id url altText }
    }
  }
  metafields(identifiers: [
    { namespace: "reviews", key: "rating" },
    { namespace: "reviews", key: "rating_count" }
  ]) {
    namespace
    key
    value
  }
  variants(first: 10) {
    edges {
      node {
        id
        title
        availableForSale
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
        selectedOptions { name value }
        image { id url altText }
      }
    }
  }
`;

const PRODUCT_CARD_FRAGMENT = `
  id
  handle
  title
  description
  descriptionHtml
  vendor
  productType
  tags
  availableForSale
  seo {
    title
    description
  }
  priceRange {
    minVariantPrice { amount currencyCode }
  }
  compareAtPriceRange {
    maxVariantPrice { amount currencyCode }
  }
  images(first: 10) {
    edges {
      node { id url altText }
    }
  }
  media(first: 15) {
    edges {
      node {
        mediaContentType
        ... on Video {
          id
          alt
          previewImage { url }
          sources { url mimeType }
        }
        ... on ExternalVideo {
          id
          alt
          embedUrl
          previewImage { url }
        }
      }
    }
  }
  metafields(identifiers: [
    { namespace: "reviews", key: "rating" },
    { namespace: "reviews", key: "rating_count" }
  ]) {
    namespace
    key
    value
  }
  options {
    id
    name
    values
  }
  variants(first: 50) {
    edges {
      node {
        id
        title
        availableForSale
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
        selectedOptions { name value }
        image { id url altText }
      }
    }
  }
`;

const CART_FRAGMENT = `
  id
  checkoutUrl
  totalQuantity
  buyerIdentity {
    countryCode
  }
  discountCodes {
    code
    applicable
  }
  discountAllocations {
    discountedAmount { amount currencyCode }
    ... on CartAutomaticDiscountAllocation { title }
    ... on CartCodeDiscountAllocation { code }
  }
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
  }
  lines(first: 100) {
    edges {
      node {
        id
        quantity
        attributes {
          key
          value
        }
        discountAllocations {
          discountedAmount { amount currencyCode }
          ... on CartAutomaticDiscountAllocation { title }
          ... on CartCodeDiscountAllocation { code }
        }
        cost {
          subtotalAmount { amount currencyCode }
          totalAmount { amount currencyCode }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            price { amount currencyCode }
            image { id url altText }
            product { id handle title }
          }
        }
      }
    }
  }
`;

const DEFAULT_SOCIAL_IMAGE_PATH = '/og-lumire.jpg';
const SUPPORT_EMAIL = 'ahmedaliallfa0@gmail.com';
const SUPPORTED_COUNTRY_CODES = ['US', 'GB', 'AE', 'AU', 'SG', 'CA'];
const HOME_SEO_TITLE = 'LUMIRE — Luxury Skincare, Beauty & Self-Care Essentials';
const HOME_SEO_DESCRIPTION =
  'Shop LUMIRE luxury skincare, hair & scalp care, and daily self-care essentials. International shipping to USA, UK, UAE, Australia, Singapore, and Canada.';

const SEO_FAQS = [
  {
    question: 'Which countries do you ship to?',
    answer:
      'LUMIRE serves customers across our six international target markets—United States (USD), United Kingdom (GBP), United Arab Emirates (AED), Australia (AUD), Singapore (SGD), and Canada (CAD)—with shipping fees and active checkout currency shown at Shopify Checkout before payment.',
  },
  {
    question: 'What payment methods are accepted at checkout?',
    answer:
      'All orders are processed through our encrypted Shopify hosted checkout. Available payment methods are displayed automatically at checkout based on your delivery country and store settings.',
  },
  {
    question: 'How is shipping and order tracking handled?',
    answer:
      'LUMIRE operates an international dropshipping fulfillment model partnering with suppliers via DSers / AliExpress. Items ship directly from international supplier locations to your delivery address, and tracking details are provided when supplied by the fulfillment partner.',
  },
  {
    question: 'Who should I contact if I have a question or problem with an order?',
    answer: `LUMIRE is operated by Ahmed Ali in Pakistan. For questions about our collection, shipping, cancellations, or an existing order, contact ${SUPPORT_EMAIL} or WhatsApp +92 304 0962858.`,
  },
];

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateSeoText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : slice;
  return trimmed.replace(/[,:;\-–—]+$/, '').trim();
}

function buildServerProductSeoTitle(product: ReturnType<typeof normalizeShopifyProduct>): string {
  const customTitle = product.seo?.title
    ?.trim()
    .replace(/\b(?:qevira|maison\s+lumi[eè]re)\b/gi, 'LUMIRE');
  if (customTitle) {
    return /\blumire\b/i.test(customTitle)
      ? customTitle
      : `${customTitle} — LUMIRE`;
  }
  const rawTitle = product.title.replace(/\s+/g, ' ').trim();
  const primarySegment = rawTitle.split(/\s*[,|–—]\s*/)[0]?.trim() || rawTitle;
  const candidate =
    primarySegment.length >= 18 && primarySegment.length <= 50
      ? primarySegment
      : truncateSeoText(rawTitle, 48);
  return `${candidate} — LUMIRE`;
}

function buildServerProductMetaDescription(product: ReturnType<typeof normalizeShopifyProduct>): string {
  const customDesc = product.seo?.description
    ?.trim()
    .replace(/\b(?:qevira|maison\s+lumi[eè]re)\b/gi, 'LUMIRE');
  if (customDesc && customDesc.length >= 40) {
    return truncateSeoText(customDesc, 160);
  }

  const features: string[] = [];
  const prose: string[] = [];
  let material: string | undefined;
  let formulation: string | undefined;
  let itemType: string | undefined;
  let usageMode: string | undefined;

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
        if (!features.some((f) => f.toLowerCase() === v.toLowerCase())) features.push(v);
      } else if (k === 'material' && !material) material = v;
      else if (k === 'formulation' && !formulation) formulation = v;
      else if (k === 'item type' && !itemType) itemType = v;
      else if (k === 'usage mode' && !usageMode) usageMode = v;
    } else if (line.toLowerCase() !== product.title.trim().toLowerCase()) {
      prose.push(line);
    }
  }

  const shortName = truncateSeoText(
    product.title.split(/\s*[,|–—]\s*/)[0]?.trim() || product.title,
    44
  );

  if (prose.length > 0) {
    return truncateSeoText(`${shortName} at LUMIRE. ${prose.join(' ')}`, 158);
  }

  const firstFeature = features[0]?.toLowerCase();
  let detailSentence = '';

  if (firstFeature && formulation && itemType) {
    const capFeature = firstFeature.charAt(0).toUpperCase() + firstFeature.slice(1);
    detailSentence = `${capFeature} ${formulation.toLowerCase()} ${itemType.toLowerCase()} for daily beauty care.`;
  } else if (material && firstFeature) {
    const prefix = usageMode ? `${usageMode} ` : '';
    const raw = `${prefix}${material.toLowerCase()} ${firstFeature}`;
    detailSentence = `${raw.charAt(0).toUpperCase() + raw.slice(1)} for daily self-care.`;
  } else if (itemType) {
    const matPrefix = material ? `${material.toLowerCase()} ` : '';
    const formPrefix = formulation ? `${formulation.toLowerCase()} ` : '';
    detailSentence = `Thoughtfully crafted ${formPrefix}${matPrefix}${itemType.toLowerCase()} for everyday care.`;
  } else if (firstFeature) {
    detailSentence = `${firstFeature.charAt(0).toUpperCase() + firstFeature.slice(1)} crafted for everyday self-care.`;
  }

  const candidates = [
    detailSentence
      ? `Shop ${shortName} at LUMIRE. ${detailSentence} Ships to USA, UK, UAE, Australia, Singapore & Canada.`
      : `Shop ${shortName} at LUMIRE. Ships worldwide to USA, UK, UAE, Australia, Singapore & Canada.`,
    detailSentence
      ? `Shop ${shortName} at LUMIRE. ${detailSentence} Worldwide shipping across 6 markets.`
      : `Shop ${shortName} at LUMIRE. Worldwide shipping across 6 markets.`,
    detailSentence
      ? `Shop ${shortName} at LUMIRE. ${detailSentence} Ships worldwide.`
      : `Shop ${shortName} at LUMIRE. Order online via secure Shopify checkout.`,
  ];

  const fitting = candidates.find((c) => c.length <= 159);
  if (fitting) return fitting;
  return truncateSeoText(candidates[candidates.length - 1], 158);
}

function getCanonicalOrigin(req: Request): string {
  const explicitSiteUrl = (process.env.SITE_URL || process.env.CANONICAL_ORIGIN || '').trim();
  if (explicitSiteUrl && /^https?:\/\//i.test(explicitSiteUrl)) {
    return explicitSiteUrl.replace(/\/+$/, '');
  }

  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const rawHost = forwardedHost || (req.get('host') || '').trim();
  const isInternalHost =
    !rawHost ||
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(rawHost) ||
    /\.run\.app$/i.test(rawHost);

  if (!isInternalHost) {
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const proto = rawProto === 'http' ? 'https' : rawProto || 'https';
    return `${proto}://${rawHost}`;
  }

  const appUrl = (process.env.APP_URL || '').trim();
  if (
    appUrl &&
    appUrl !== 'MY_APP_URL' &&
    /^https?:\/\//i.test(appUrl) &&
    !/\.run\.app$/i.test(appUrl)
  ) {
    return appUrl.replace(/\/+$/, '');
  }

  return 'https://maisonlumier.ai.studio';
}

interface SitemapProductItem {
  handle: string;
  title: string;
  updatedAt?: string;
  imageUrl?: string;
  imageAlt?: string;
}

let sitemapCache: { expiresAt: number; items: SitemapProductItem[] } | null = null;
const productSeoCache = new Map<
  string,
  { expiresAt: number; product: ReturnType<typeof normalizeShopifyProduct> | null }
>();

async function fetchAllSitemapProducts(): Promise<SitemapProductItem[]> {
  if (sitemapCache && Date.now() < sitemapCache.expiresAt) {
    return sitemapCache.items;
  }
  if (!getShopifyTokenHeader()) {
    return [];
  }

  const items: SitemapProductItem[] = [];
  let hasNextPage = true;
  let after: string | null = null;
  let pageCount = 0;

  interface SitemapProductsPage {
    products: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      edges: Array<{
        node: {
          handle: string;
          title: string;
          updatedAt?: string;
          featuredImage?: { url: string; altText?: string | null } | null;
        };
      }>;
    };
  }

  while (hasNextPage && pageCount < 10) {
    pageCount += 1;
    const data: SitemapProductsPage = await shopifyStorefrontRequest<SitemapProductsPage>(
      `query SitemapProducts($first: Int!, $after: String) {
        products(first: $first, after: $after) {
          pageInfo { hasNextPage endCursor }
          edges {
            node {
              handle
              title
              updatedAt
              featuredImage { url altText }
            }
          }
        }
      }`,
      { first: 250, after }
    );

    for (const edge of data.products.edges) {
      if (!edge.node?.handle) continue;
      items.push({
        handle: edge.node.handle,
        title: edge.node.title,
        updatedAt: edge.node.updatedAt,
        imageUrl: edge.node.featuredImage?.url,
        imageAlt: edge.node.featuredImage?.altText?.trim() || `${edge.node.title} — LUMIRE`,
      });
    }

    hasNextPage = data.products.pageInfo.hasNextPage;
    after = data.products.pageInfo.endCursor;
  }

  sitemapCache = {
    expiresAt: Date.now() + 10 * 60 * 1000,
    items,
  };
  return items;
}

async function fetchProductForSeo(
  handle: string,
  buyerIp?: string
): Promise<{ found: boolean; product: ReturnType<typeof normalizeShopifyProduct> | null }> {
  const cached = productSeoCache.get(handle);
  if (cached && Date.now() < cached.expiresAt) {
    return { found: cached.product !== null, product: cached.product };
  }
  if (!getShopifyTokenHeader()) {
    return { found: true, product: null };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const data = await Promise.race([
      shopifyStorefrontRequest<{ product: ShopifyProductNode | null }>(
        `query ProductSeoByHandle($handle: String!) @inContext(country: US) {
          product(handle: $handle) {
            ${PRODUCT_SEO_FRAGMENT}
          }
        }`,
        { handle },
        buyerIp
      ),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('SEO fetch timeout')));
      }),
    ]).finally(() => clearTimeout(timeoutId));

    const normalized = data.product ? normalizeShopifyProduct(data.product) : null;
    productSeoCache.set(handle, {
      expiresAt: Date.now() + 60 * 1000,
      product: normalized,
    });
    return { found: Boolean(normalized), product: normalized };
  } catch {
    return { found: true, product: null };
  }
}

function buildServerOrganizationSchema(origin: string) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: 'LUMIRE',
    url: `${origin}/`,
    logo: `${origin}/favicon.svg`,
    email: SUPPORT_EMAIL,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: SUPPORT_EMAIL,
      areaServed: SUPPORTED_COUNTRY_CODES,
    },
  };
}

async function injectRouteSeoHtml(
  templateHtml: string,
  req: Request
): Promise<{ html: string; statusCode: number }> {
  const origin = getCanonicalOrigin(req);
  const fallbackImage = `${origin}${DEFAULT_SOCIAL_IMAGE_PATH}`;
  const reqPath = req.path || '/';

  let canonicalPath = '/';
  let title = HOME_SEO_TITLE;
  let description = HOME_SEO_DESCRIPTION;
  let robots = 'index, follow';
  let ogType = 'website';
  let ogImage = fallbackImage;
  let ogImageAlt =
    'Woman applying facial serum with a glass dropper for glowing skin — LUMIRE';
  let statusCode = 200;
  let jsonLd: Record<string, unknown>;

  const productMatch = reqPath.match(/^\/products\/([^/]+)\/?$/);

  if (reqPath === '/' || reqPath === '/index.html') {
    canonicalPath = '/';
    const sitemapItems = sitemapCache?.items || (await fetchAllSitemapProducts().catch(() => []));
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: 'LUMIRE',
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
          ...(sitemapItems.length > 0
            ? {
                mainEntity: {
                  '@type': 'ItemList',
                  numberOfItems: sitemapItems.length,
                  itemListElement: sitemapItems.slice(0, 50).map((item, idx) => ({
                    '@type': 'ListItem',
                    position: idx + 1,
                    name: item.title,
                    url: `${origin}/products/${encodeURIComponent(item.handle)}`,
                  })),
                },
              }
            : {}),
        },
        {
          '@type': 'FAQPage',
          '@id': `${origin}/#faq`,
          mainEntity: SEO_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
      ],
    };
  } else if (reqPath.includes('/about')) {
    canonicalPath = '/pages/about-us';
    title = 'About LUMIRE — Luxury Beauty & Everyday Self-Care';
    description =
      'Learn how LUMIRE crafts calm, refined beauty and self-care rituals with shipping across USA, UK, UAE, Australia, Singapore, and Canada.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'AboutPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'About Us', item: `${origin}${canonicalPath}` },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/faq')) {
    canonicalPath = '/pages/faq';
    title = 'Frequently Asked Questions — LUMIRE';
    description =
      'Answers about LUMIRE international target markets, Shopify Checkout payments, dropshipping fulfilment, tracking, cancellations, and 14-day returns.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'FAQPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
          name: title,
          description,
          isPartOf: { '@id': `${origin}/#website` },
          mainEntity: SEO_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'FAQ', item: `${origin}${canonicalPath}` },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/shipping-returns')) {
    canonicalPath = '/pages/shipping-policy';
    title = 'Shipping & Delivery Policy — LUMIRE';
    description =
      'Learn about LUMIRE international dropshipping fulfilment, supported shipping countries, tracking updates, and checkout shipping fees.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              name: 'Shipping & Returns',
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/privacy-policy')) {
    canonicalPath = '/pages/privacy-policy';
    title = 'Privacy Policy — LUMIRE';
    description =
      'Read how LUMIRE collects, protects, and uses customer information for order fulfillment and Shopify checkout processing.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              name: 'Privacy Policy',
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/terms-and-conditions') || reqPath.includes('/terms')) {
    canonicalPath = '/pages/terms-and-conditions';
    title = 'Terms & Conditions — LUMIRE';
    description =
      'Review LUMIRE terms of service covering website use, orders, Shopify checkout payment, pricing, and customer support.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/shipping-policy')) {
    canonicalPath = '/pages/shipping-policy';
    title = 'Shipping & Delivery Policy — LUMIRE';
    description =
      'Learn about LUMIRE order processing, supported shipping countries, tracking updates, and checkout shipping fees.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/refund-policy')) {
    canonicalPath = '/pages/refund-policy';
    title = 'Refund & Return Policy — LUMIRE';
    description =
      'Review LUMIRE return, cancellation, damaged-item, and refund processing procedures.';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/contact')) {
    canonicalPath = '/pages/contact-us';
    title = 'Contact Us — LUMIRE Customer Support';
    description =
      'Contact LUMIRE (operated by Ahmed Ali in Pakistan) via email (ahmedaliallfa0@gmail.com) or WhatsApp (+92 304 0962858).';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'ContactPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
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
              name: 'Contact Us',
              item: `${origin}${canonicalPath}`,
            },
          ],
        },
      ],
    };
  } else if (reqPath.includes('/account')) {
    canonicalPath = '/account/login';
    title = 'Customer Account & Sign In — LUMIRE';
    description =
      'Sign in to your LUMIRE account to view order history, fulfillment updates, and saved customer details.';
    robots = 'noindex, nofollow';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        buildServerOrganizationSchema(origin),
        {
          '@type': 'WebPage',
          '@id': `${origin}${canonicalPath}#webpage`,
          url: `${origin}${canonicalPath}`,
          name: title,
          description,
        },
      ],
    };
  } else if (productMatch?.[1]) {
    const handle = decodeURIComponent(productMatch[1]);
    canonicalPath = `/products/${encodeURIComponent(handle)}`;
    const { found, product } = await fetchProductForSeo(handle, req.ip);

    if (!found) {
      statusCode = 404;
      robots = 'noindex, nofollow';
      title = 'Product Unavailable — LUMIRE';
      description = 'Explore genuine beauty and self-care essentials at LUMIRE.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [buildServerOrganizationSchema(origin)],
      };
    } else if (product) {
      title = buildServerProductSeoTitle(product);
      description = buildServerProductMetaDescription(product);
      ogType = 'product';
      ogImage = product.images[0]?.src || fallbackImage;
      ogImageAlt = product.images[0]?.alt || `${product.title} — LUMIRE`;
      const productUrl = `${origin}${canonicalPath}`;
      const priceValue =
        product.currencyCode === 'PKR'
          ? String(Math.round(product.priceCents / 100))
          : (product.priceCents / 100).toFixed(2);

      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          buildServerOrganizationSchema(origin),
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
            ...(product.images.length > 0
              ? { image: product.images.map((img) => img.src) }
              : {}),
            brand: { '@type': 'Brand', name: normalizeVendorName(product.vendor) || 'LUMIRE' },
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
              price: priceValue,
              availability: product.availableForSale
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
              seller: { '@type': 'Organization', name: 'LUMIRE' },
            },
          },
        ],
      };
    } else {
      title = 'Product Collection — LUMIRE';
      description = 'Explore genuine beauty and self-care essentials at LUMIRE.';
      jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [buildServerOrganizationSchema(origin)],
      };
    }
  } else {
    canonicalPath = '/';
    robots = 'noindex, nofollow';
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [buildServerOrganizationSchema(origin)],
    };
  }

  const canonicalUrl = `${origin}${canonicalPath}`;
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  const seoBlock = `<!-- SEO_HEAD_START -->
    <title>${escapeHtmlAttr(title)}</title>
    <meta name="description" content="${escapeHtmlAttr(description)}" />
    <meta name="robots" content="${escapeHtmlAttr(robots)}" />
    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />
    <meta name="application-name" content="LUMIRE" />
    <meta name="apple-mobile-web-app-title" content="LUMIRE" />
    <meta property="og:site_name" content="LUMIRE" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:type" content="${escapeHtmlAttr(ogType)}" />
    <meta property="og:title" content="${escapeHtmlAttr(title)}" />
    <meta property="og:description" content="${escapeHtmlAttr(description)}" />
    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />
    <meta property="og:image:alt" content="${escapeHtmlAttr(ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtmlAttr(title)}" />
    <meta name="twitter:description" content="${escapeHtmlAttr(description)}" />
    <meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />
    <script type="application/ld+json" id="lumire-jsonld">${safeJsonLd}</script>
    <!-- SEO_HEAD_END -->`;

  const html = templateHtml.replace(
    /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/,
    seoBlock
  );

  return { html, statusCode };
}

const REVIEW_COUNTRIES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  AE: 'United Arab Emirates',
  SG: 'Singapore',
  AU: 'Australia',
  CA: 'Canada',
};

const DATA_DIR = path.resolve(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const REVIEWS_DB_PATH = path.resolve(DATA_DIR, 'qevira_reviews.sqlite');
const reviewsDb = new DatabaseSync(REVIEWS_DB_PATH);

reviewsDb.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS product_reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_handle TEXT NOT NULL,
    product_title TEXT NOT NULL,
    author_name TEXT NOT NULL,
    country_code TEXT NOT NULL,
    country_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    photo_data_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    verified_purchase INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    moderated_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_reviews_handle_status
    ON product_reviews (product_handle, status, created_at DESC);
  CREATE TABLE IF NOT EXISTS moderation_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const SESSION_SIGNING_KEY =
  (process.env.REVIEW_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

function getConfiguredEnvPasscode(): string {
  return (process.env.REVIEW_MODERATION_PASSCODE || '').trim();
}

function getStoredPasscodeHash(): { salt: string; hashHex: string } | null {
  const row = reviewsDb
    .prepare('SELECT value FROM moderation_settings WHERE key = ?')
    .get('passcode_hash') as { value?: string } | undefined;
  if (!row?.value) return null;
  const parts = row.value.split(':');
  if (parts.length !== 2) return null;
  return { salt: parts[0], hashHex: parts[1] };
}

function verifyPasscode(candidate: string): boolean {
  const clean = candidate.trim();
  if (!clean) return false;

  const envPasscode = getConfiguredEnvPasscode();
  if (envPasscode) {
    const a = Buffer.from(clean, 'utf8');
    const b = Buffer.from(envPasscode, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const stored = getStoredPasscodeHash();
  if (!stored) return false;
  const derived = crypto.scryptSync(clean, stored.salt, 64);
  const expected = Buffer.from(stored.hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function issueModerationToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyModerationToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOwnerModerationAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim() || '';
  if (!token || !verifyModerationToken(token)) {
    res.status(401).json({ error: 'Store owner authentication is required to moderate reviews.' });
    return;
  }
  next();
}

function validateSafeImageDataUrl(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'string') {
    throw new Error('Invalid image attachment format.');
  }
  const trimmed = raw.trim();
  if (trimmed.length > 2_500_000) {
    throw new Error('Uploaded photo must be smaller than 1.8 MB.');
  }
  const match = trimmed.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new Error('Only JPEG, PNG, or WebP product photos are accepted.');
  }
  const mimeSubtype = match[1].toLowerCase();
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length < 12 || buf.length > 1_800_000) {
    throw new Error('Uploaded image file is invalid or too large.');
  }
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    ((mimeSubtype === 'jpeg' || mimeSubtype === 'jpg') && !isJpeg) ||
    (mimeSubtype === 'png' && !isPng) ||
    (mimeSubtype === 'webp' && !isWebp)
  ) {
    throw new Error('Image content does not match its declared file type.');
  }
  return trimmed;
}

interface ReviewDbRow {
  id: string;
  product_id: string;
  product_handle: string;
  product_title: string;
  author_name: string;
  country_code: string;
  country_name: string;
  rating: number;
  title: string;
  body: string;
  photo_data_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  verified_purchase: number;
  created_at: string;
  moderated_at: string | null;
}

function mapReviewRow(row: ReviewDbRow) {
  return {
    id: row.id,
    productId: row.product_id,
    productHandle: row.product_handle,
    productTitle: row.product_title,
    authorName: row.author_name,
    countryCode: row.country_code,
    countryName: row.country_name,
    rating: Number(row.rating),
    title: row.title,
    body: row.body,
    photoDataUrl: row.photo_data_url,
    status: row.status,
    verifiedPurchase: Boolean(row.verified_purchase),
    createdAt: row.created_at,
    moderatedAt: row.moderated_at,
  };
}

const rateLimitBuckets = new Map<string, number[]>();

function createRateLimiter(bucketName: string, windowMs: number, maxRequests: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    const recent = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    recent.push(now);
    rateLimitBuckets.set(key, recent);
    if (rateLimitBuckets.size > 5000) {
      for (const [k, stamps] of rateLimitBuckets.entries()) {
        if (stamps.every((ts) => now - ts >= windowMs)) {
          rateLimitBuckets.delete(k);
        }
      }
    }
    next();
  };
}

const reviewPostLimiter = createRateLimiter('review-post', 10 * 60 * 1000, 12);
const authEndpointLimiter = createRateLimiter('auth', 10 * 60 * 1000, 15);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '4mb' }));

  app.get('/robots.txt', (req, res) => {
    const origin = getCanonicalOrigin(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /account/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(body);
  });

  app.get('/sitemap.xml', async (req, res) => {
    const origin = getCanonicalOrigin(req);
    const staticPages = [
      { loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${origin}/pages/about-us`, changefreq: 'monthly', priority: '0.7' },
      { loc: `${origin}/pages/faq`, changefreq: 'monthly', priority: '0.7' },
      { loc: `${origin}/pages/privacy-policy`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${origin}/pages/terms-and-conditions`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${origin}/pages/shipping-policy`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${origin}/pages/refund-policy`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${origin}/pages/contact-us`, changefreq: 'monthly', priority: '0.6' },
    ];

    let productItems: SitemapProductItem[] = [];
    try {
      productItems = await fetchAllSitemapProducts();
    } catch {
      productItems = [];
    }

    const urlEntries = [
      ...staticPages.map(
        (p) => `  <url>
    <loc>${escapeXml(p.loc)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
      ),
      ...productItems.map((item) => {
        const productLoc = `${origin}/products/${encodeURIComponent(item.handle)}`;
        const lastmod = item.updatedAt
          ? `\n    <lastmod>${escapeXml(item.updatedAt)}</lastmod>`
          : '';
        const imageTag = item.imageUrl
          ? `\n    <image:image>\n      <image:loc>${escapeXml(item.imageUrl)}</image:loc>\n      <image:title>${escapeXml(item.imageAlt || item.title)}</image:title>\n    </image:image>`
          : '';
        return `  <url>
    <loc>${escapeXml(productLoc)}</loc>${lastmod}
    <changefreq>daily</changefreq>
    <priority>0.9</priority>${imageTag}
  </url>`;
      }),
    ].join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlEntries}
</urlset>
`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.send(xml);
  });

  app.get('/api/store/health', (_req, res) => {
    res.json({ ok: true, brand: 'LUMIRE', storeDomain: getShopifyDomain() });
  });

  // Live Shopify connection verification
  app.get('/api/shopify/status', async (req, res) => {
    const storeDomain = getShopifyDomain();
    const apiVersion = getShopifyApiVersion();
    const tokenConfigured = Boolean(getShopifyTokenHeader());

    if (!tokenConfigured) {
      res.json({
        storeDomain,
        apiVersion,
        tokenConfigured: false,
        shopifyConnected: false,
        error: 'Shopify Storefront API credentials are not configured on the server.',
      });
      return;
    }

    try {
      const data = await shopifyStorefrontRequest<{
        shop: { name: string; primaryDomain: { url: string } };
      }>(
        `query ShopCheck {
          shop {
            name
            primaryDomain { url }
          }
        }`,
        undefined,
        req.ip
      );

      let passwordProtected = false;
      try {
        const domainCheck = await fetch(data.shop.primaryDomain.url, {
          method: 'HEAD',
          redirect: 'manual',
        });
        const redirectLocation = domainCheck.headers.get('location') || '';
        passwordProtected = /\/password\b/i.test(redirectLocation);
      } catch {
        passwordProtected = false;
      }

      res.json({
        storeDomain,
        apiVersion,
        tokenConfigured: true,
        shopifyConnected: true,
        shopName: data.shop.name,
        primaryDomainUrl: data.shop.primaryDomain.url,
        passwordProtected,
      });
    } catch (err) {
      res.status(502).json({
        storeDomain,
        apiVersion,
        tokenConfigured: true,
        shopifyConnected: false,
        error: err instanceof Error ? err.message : 'Unable to reach Shopify Storefront API.',
      });
    }
  });

  // Dynamic Shopify Collections
  app.get('/api/shopify/collections', async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        collections: [],
        shopifyConnected: false,
        error: 'Shopify Storefront API credentials are not configured.',
      });
      return;
    }

    const country = normalizeCountryCode(req.query.country);

    try {
      const data = await shopifyStorefrontRequest<{
        collections: {
          edges: Array<{
            node: {
              id: string;
              handle: string;
              title: string;
              description?: string;
              products?: { edges?: Array<{ node: { id: string } }> };
            };
          }>;
        };
      }>(
        `query GetCollections($country: CountryCode) @inContext(country: $country) {
          collections(first: 50) {
            edges {
              node {
                id
                handle
                title
                description
                products(first: 1) {
                  edges {
                    node { id }
                  }
                }
              }
            }
          }
        }`,
        { country },
        req.ip
      );

      const activeCollections = data.collections.edges
        .map((e) => e.node)
        .filter((col) => {
          const hasProducts = (col.products?.edges?.length || 0) > 0;
          const isPlaceholderExample = /\bexample\b/i.test(col.handle) || /\bexample\b/i.test(col.title);
          return hasProducts && !isPlaceholderExample;
        })
        .map(({ id, handle, title, description }) => ({
          id,
          handle,
          title,
          description,
        }));

      res.json({
        collections: activeCollections,
        shopifyConnected: true,
      });
    } catch (err) {
      res.status(502).json({
        collections: [],
        shopifyConnected: false,
        error: err instanceof Error ? err.message : 'Failed to fetch collections from Shopify.',
      });
    }
  });

  // Dynamic Shopify Multi-Product Catalog (Active & Published to LUMIRE Web only)
  app.get('/api/shopify/products', async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        products: [],
        pageInfo: { hasNextPage: false, endCursor: null },
        source: 'shopify',
        shopifyConnected: false,
        error: 'Shopify Storefront API credentials are not configured.',
      });
      return;
    }

    const first = Math.min(250, Math.max(1, Number(req.query.first) || 12));
    const after = req.query.after ? String(req.query.after) : null;
    const collectionHandle = req.query.collection ? String(req.query.collection).trim() : '';
    const searchQuery = req.query.q ? String(req.query.q).trim() : '';
    const country = normalizeCountryCode(req.query.country);

    try {
      if (collectionHandle) {
        const data = await shopifyStorefrontRequest<{
          collection: {
            products: {
              pageInfo: { hasNextPage: boolean; endCursor: string | null };
              edges: Array<{ node: ShopifyProductNode }>;
            };
          } | null;
        }>(
          `query CollectionProducts($handle: String!, $first: Int!, $after: String, $country: CountryCode)
            @inContext(country: $country) {
            collection(handle: $handle) {
              products(first: $first, after: $after) {
                pageInfo { hasNextPage endCursor }
                edges {
                  node { ${PRODUCT_CARD_FRAGMENT} }
                }
              }
            }
          }`,
          { handle: collectionHandle, first, after, country },
          req.ip
        );

        const connection = data.collection?.products;
        res.json({
          products: connection ? connection.edges.map((e) => normalizeShopifyProduct(e.node)) : [],
          pageInfo: connection?.pageInfo || { hasNextPage: false, endCursor: null },
          source: 'shopify',
          shopifyConnected: true,
        });
        return;
      }

      const data = await shopifyStorefrontRequest<{
        products: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          edges: Array<{ node: ShopifyProductNode }>;
        };
      }>(
        `query CatalogProducts($first: Int!, $after: String, $query: String, $country: CountryCode)
          @inContext(country: $country) {
          products(first: $first, after: $after, query: $query) {
            pageInfo { hasNextPage endCursor }
            edges {
              node { ${PRODUCT_CARD_FRAGMENT} }
            }
          }
        }`,
        { first, after, query: searchQuery || null, country },
        req.ip
      );

      res.json({
        products: data.products.edges.map((e) => normalizeShopifyProduct(e.node)),
        pageInfo: data.products.pageInfo,
        source: 'shopify',
        shopifyConnected: true,
      });
    } catch (err) {
      res.status(502).json({
        products: [],
        pageInfo: { hasNextPage: false, endCursor: null },
        source: 'shopify',
        shopifyConnected: false,
        error: err instanceof Error ? err.message : 'Failed to fetch Shopify products.',
      });
    }
  });

  // Single Live Product by Handle
  app.get('/api/shopify/products/:handle', async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        error: 'Shopify Storefront API credentials are not configured.',
      });
      return;
    }

    const handle = String(req.params.handle || '').trim();
    const country = normalizeCountryCode(req.query.country);

    try {
      const data = await shopifyStorefrontRequest<{
        product: ShopifyProductNode | null;
      }>(
        `query ProductByHandle($handle: String!, $country: CountryCode) @inContext(country: $country) {
          product(handle: $handle) {
            ${PRODUCT_CARD_FRAGMENT}
          }
        }`,
        { handle, country },
        req.ip
      );

      if (!data.product) {
        res.status(404).json({ error: 'Product not found on Shopify.' });
        return;
      }

      res.json({
        product: normalizeShopifyProduct(data.product),
        source: 'shopify',
        shopifyConnected: true,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to load Shopify product.',
      });
    }
  });

  function isValidCheckoutUrl(rawUrl: unknown): rawUrl is string {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  function sanitizeCartLines(
    rawLines: unknown
  ): Array<{
    merchandiseId: string;
    quantity: number;
    attributes?: Array<{ key: string; value: string }>;
  }> {
    if (!Array.isArray(rawLines)) return [];
    return rawLines
      .map((item) => {
        const cleanAttrs = Array.isArray(item?.attributes)
          ? item.attributes
              .filter(
                (a: unknown): a is { key: string; value: string } =>
                  Boolean(a) &&
                  typeof (a as { key?: unknown }).key === 'string' &&
                  typeof (a as { value?: unknown }).value === 'string'
              )
              .map((a: { key: string; value: string }) => ({
                key: a.key.trim().slice(0, 64),
                value: a.value.trim().slice(0, 128),
              }))
              .filter((a: { key: string; value: string }) => a.key.length > 0 && a.value.length > 0)
          : undefined;

        return {
          merchandiseId: typeof item?.merchandiseId === 'string' ? item.merchandiseId.trim() : '',
          quantity: Math.max(1, Math.min(99, Math.floor(Number(item?.quantity) || 1))),
          ...(cleanAttrs && cleanAttrs.length > 0 ? { attributes: cleanAttrs } : {}),
        };
      })
      .filter((item) => item.merchandiseId.length > 0);
  }

  function resolveBundleDiscountCode(bundleTier: unknown): string | null {
    if (bundleTier === 'b2g1') {
      return (
        (process.env.SHOPIFY_B2G1_DISCOUNT_CODE || '').trim() ||
        (process.env.SHOPIFY_BOGO_DISCOUNT_CODE || '').trim() ||
        null
      );
    }
    return null;
  }

  // Real Shopify Storefront Cart & Checkout API Proxy
  app.post('/api/shopify/cart', async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        shopifyConnected: false,
        error: 'Shopify Storefront API credentials are not configured on the server.',
      });
      return;
    }

    const action = String(req.body?.action || 'create');
    const cartId = req.body?.cartId ? String(req.body.cartId).trim() : '';
    const rawLines = Array.isArray(req.body?.lines) ? req.body.lines : [];
    const lineIds = Array.isArray(req.body?.lineIds)
      ? req.body.lineIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];
    const countryCode = normalizeCountryCode(req.body?.countryCode);
    const bundleDiscountCode = resolveBundleDiscountCode(req.body?.bundleTier);

    try {
      if (action === 'create') {
        const lines = sanitizeCartLines(rawLines);
        if (lines.length === 0) {
          res.status(400).json({ error: 'Please select a valid product variant before checking out.' });
          return;
        }

        const input: Record<string, unknown> = {
          lines,
          buyerIdentity: { countryCode },
          ...(bundleDiscountCode ? { discountCodes: [bundleDiscountCode] } : {}),
        };

        const data = await shopifyStorefrontRequest<{
          cartCreate: {
            cart?: ShopifyCartNode;
            userErrors: Array<{ message: string }>;
          };
        }>(
          `mutation CartCreate($input: CartInput!, $country: CountryCode) @inContext(country: $country) {
            cartCreate(input: $input) {
              cart { ${CART_FRAGMENT} }
              userErrors { field message }
            }
          }`,
          { input, country: countryCode },
          req.ip
        );

        if (data.cartCreate.userErrors.length > 0 || !data.cartCreate.cart) {
          res.status(400).json({
            error: data.cartCreate.userErrors.map((e) => e.message).join(', ') || 'Unable to create Shopify checkout session.',
          });
          return;
        }
        if (!isValidCheckoutUrl(data.cartCreate.cart.checkoutUrl)) {
          res.status(502).json({
            error: 'Shopify did not return a valid checkout URL for this cart.',
          });
          return;
        }
        res.json({
          cart: normalizeShopifyCart(data.cartCreate.cart, countryCode),
          shopifyConnected: true,
        });
        return;
      }

      if (!cartId) {
        res.status(400).json({ error: 'cartId is required.' });
        return;
      }

      if (action === 'add') {
        const lines = sanitizeCartLines(rawLines);
        if (lines.length === 0) {
          res.status(400).json({ error: 'Please select a valid product variant to add to your bag.' });
          return;
        }

        const data = await shopifyStorefrontRequest<{
          cartLinesAdd: { cart?: ShopifyCartNode; userErrors: Array<{ message: string }> };
        }>(
          `mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!, $country: CountryCode)
            @inContext(country: $country) {
            cartLinesAdd(cartId: $cartId, lines: $lines) {
              cart { ${CART_FRAGMENT} }
              userErrors { field message }
            }
          }`,
          { cartId, lines, country: countryCode },
          req.ip
        );
        if (data.cartLinesAdd.userErrors.length > 0 || !data.cartLinesAdd.cart) {
          res.status(400).json({
            error: data.cartLinesAdd.userErrors.map((e) => e.message).join(', ') || 'Unable to add item.',
          });
          return;
        }

        let finalCartNode = data.cartLinesAdd.cart;
        if (bundleDiscountCode) {
          try {
            const discountRes = await shopifyStorefrontRequest<{
              cartDiscountCodesUpdate: { cart?: ShopifyCartNode };
            }>(
              `mutation CartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!], $country: CountryCode)
                @inContext(country: $country) {
                cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
                  cart { ${CART_FRAGMENT} }
                }
              }`,
              { cartId, discountCodes: [bundleDiscountCode], country: countryCode },
              req.ip
            );
            if (discountRes.cartDiscountCodesUpdate.cart) {
              finalCartNode = discountRes.cartDiscountCodesUpdate.cart;
            }
          } catch {
            // Preserve added cart lines even if optional code update isn't configured
          }
        }

        res.json({
          cart: normalizeShopifyCart(finalCartNode, countryCode),
          shopifyConnected: true,
        });
        return;
      }

      if (action === 'update') {
        const updateLines = rawLines
          .map((item: { id?: unknown; quantity?: unknown }) => {
            const parsedQty = Number(item?.quantity);
            return {
              id: typeof item?.id === 'string' ? item.id.trim() : '',
              quantity: Math.max(0, Math.min(99, Number.isFinite(parsedQty) ? Math.floor(parsedQty) : 1)),
            };
          })
          .filter((item: { id: string; quantity: number }) => item.id.length > 0);

        if (updateLines.length === 0) {
          res.status(400).json({ error: 'Valid cart line ID is required to update quantity.' });
          return;
        }

        const data = await shopifyStorefrontRequest<{
          cartLinesUpdate: { cart?: ShopifyCartNode; userErrors: Array<{ message: string }> };
        }>(
          `mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!, $country: CountryCode)
            @inContext(country: $country) {
            cartLinesUpdate(cartId: $cartId, lines: $lines) {
              cart { ${CART_FRAGMENT} }
              userErrors { field message }
            }
          }`,
          { cartId, lines: updateLines, country: countryCode },
          req.ip
        );
        if (data.cartLinesUpdate.userErrors.length > 0 || !data.cartLinesUpdate.cart) {
          res.status(400).json({
            error: data.cartLinesUpdate.userErrors.map((e) => e.message).join(', ') || 'Unable to update item.',
          });
          return;
        }
        res.json({
          cart: normalizeShopifyCart(data.cartLinesUpdate.cart, countryCode),
          shopifyConnected: true,
        });
        return;
      }

      if (action === 'remove') {
        const data = await shopifyStorefrontRequest<{
          cartLinesRemove: { cart?: ShopifyCartNode; userErrors: Array<{ message: string }> };
        }>(
          `mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!, $country: CountryCode)
            @inContext(country: $country) {
            cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
              cart { ${CART_FRAGMENT} }
              userErrors { field message }
            }
          }`,
          { cartId, lineIds, country: countryCode },
          req.ip
        );
        if (data.cartLinesRemove.userErrors.length > 0 || !data.cartLinesRemove.cart) {
          res.status(400).json({
            error: data.cartLinesRemove.userErrors.map((e) => e.message).join(', ') || 'Unable to remove item.',
          });
          return;
        }
        res.json({
          cart: normalizeShopifyCart(data.cartLinesRemove.cart, countryCode),
          shopifyConnected: true,
        });
        return;
      }

      if (action === 'buyerIdentity') {
        const data = await shopifyStorefrontRequest<{
          cartBuyerIdentityUpdate: { cart?: ShopifyCartNode; userErrors: Array<{ message: string }> };
        }>(
          `mutation CartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!, $country: CountryCode)
            @inContext(country: $country) {
            cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
              cart { ${CART_FRAGMENT} }
              userErrors { field message }
            }
          }`,
          { cartId, buyerIdentity: { countryCode }, country: countryCode },
          req.ip
        );
        if (data.cartBuyerIdentityUpdate.userErrors.length > 0 || !data.cartBuyerIdentityUpdate.cart) {
          res.status(400).json({
            error:
              data.cartBuyerIdentityUpdate.userErrors.map((e) => e.message).join(', ') ||
              'Unable to update market country.',
          });
          return;
        }
        res.json({
          cart: normalizeShopifyCart(data.cartBuyerIdentityUpdate.cart, countryCode),
          shopifyConnected: true,
        });
        return;
      }

      const data = await shopifyStorefrontRequest<{
        cart: ShopifyCartNode | null;
      }>(
        `query GetCart($cartId: ID!, $country: CountryCode) @inContext(country: $country) {
          cart(id: $cartId) { ${CART_FRAGMENT} }
        }`,
        { cartId, country: countryCode },
        req.ip
      );

      res.json({
        cart: data.cart ? normalizeShopifyCart(data.cart, countryCode) : null,
        shopifyConnected: true,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Shopify Cart API call failed.',
      });
    }
  });

  // Customer Reviews Public & Owner Moderation APIs (SQLite Persistence)
  app.get('/api/reviews', (req, res) => {
    const productHandle = String(req.query.productHandle || '').trim();
    if (!productHandle) {
      res.status(400).json({ error: 'productHandle query parameter is required.' });
      return;
    }

    const rows = reviewsDb
      .prepare(
        `SELECT * FROM product_reviews
         WHERE product_handle = ? AND status = 'approved'
         ORDER BY created_at DESC`
      )
      .all(productHandle) as unknown as ReviewDbRow[];

    const reviews = rows.map(mapReviewRow);
    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
        : 0;

    res.json({
      reviews,
      totalCount,
      averageRating,
    });
  });

  app.post('/api/reviews', reviewPostLimiter, (req, res) => {
    try {
      const productId = String(req.body?.productId || '').trim();
      const productHandle = String(req.body?.productHandle || '').trim();
      const productTitle = String(req.body?.productTitle || '').trim();
      const authorName = String(req.body?.authorName || '').trim();
      const countryCode = String(req.body?.countryCode || '').trim().toUpperCase();
      const rating = Math.round(Number(req.body?.rating));
      const title = String(req.body?.title || '').trim();
      const body = String(req.body?.body || '').trim();

      if (!productId || !productHandle || !productTitle) {
        res.status(400).json({ error: 'Product information is required for a review.' });
        return;
      }
      if (authorName.length < 2 || authorName.length > 80) {
        res.status(400).json({ error: 'Please enter your name (2–80 characters).' });
        return;
      }
      if (!REVIEW_COUNTRIES[countryCode]) {
        res.status(400).json({ error: 'Please select a valid target market country.' });
        return;
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ error: 'Please choose a star rating between 1 and 5.' });
        return;
      }
      if (title.length < 3 || title.length > 120) {
        res.status(400).json({ error: 'Please enter a review title (3–120 characters).' });
        return;
      }
      if (body.length < 10 || body.length > 2000) {
        res.status(400).json({ error: 'Please write at least 10 characters for your review.' });
        return;
      }

      const photoDataUrl = validateSafeImageDataUrl(req.body?.photoDataUrl);
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();

      reviewsDb
        .prepare(
          `INSERT INTO product_reviews (
            id, product_id, product_handle, product_title,
            author_name, country_code, country_name,
            rating, title, body, photo_data_url,
            status, verified_purchase, created_at, moderated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, NULL)`
        )
        .run(
          id,
          productId,
          productHandle,
          productTitle,
          authorName,
          countryCode,
          REVIEW_COUNTRIES[countryCode],
          rating,
          title,
          body,
          photoDataUrl,
          createdAt
        );

      res.status(201).json({
        ok: true,
        reviewId: id,
        status: 'pending',
        message:
          'Thank you! Your review has been saved and is awaiting store owner approval before being published.',
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to save your review.',
      });
    }
  });

  app.get('/api/reviews/moderation/status', (_req, res) => {
    const envPasscode = getConfiguredEnvPasscode();
    const storedHash = getStoredPasscodeHash();
    const pendingRow = reviewsDb
      .prepare(`SELECT COUNT(*) as count FROM product_reviews WHERE status = 'pending'`)
      .get() as { count?: number } | undefined;

    res.json({
      passcodeConfigured: Boolean(envPasscode || storedHash),
      source: envPasscode ? 'env' : storedHash ? 'setup' : 'unconfigured',
      pendingCount: Number(pendingRow?.count || 0),
    });
  });

  app.post('/api/reviews/moderation/setup', authEndpointLimiter, (req, res) => {
    if (getConfiguredEnvPasscode() || getStoredPasscodeHash()) {
      res.status(409).json({
        error: 'Moderation passcode is already configured. Please sign in with your passcode.',
      });
      return;
    }

    const passcode = String(req.body?.passcode || '').trim();
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose an owner passcode of at least 6 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(passcode, salt, 64).toString('hex');
    reviewsDb
      .prepare('INSERT INTO moderation_settings (key, value) VALUES (?, ?)')
      .run('passcode_hash', `${salt}:${hashHex}`);

    res.status(201).json({
      token: issueModerationToken(),
    });
  });

  app.post('/api/reviews/moderation/login', authEndpointLimiter, (req, res) => {
    const passcode = String(req.body?.passcode || '');
    if (!verifyPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect store owner passcode.' });
      return;
    }
    res.json({
      token: issueModerationToken(),
    });
  });

  app.get('/api/reviews/moderation/list', requireOwnerModerationAuth, (req, res) => {
    const productHandle = String(req.query.productHandle || '').trim();
    const statusFilter = String(req.query.status || '').trim();

    let sql = 'SELECT * FROM product_reviews';
    const clauses: string[] = [];
    const params: string[] = [];

    if (productHandle) {
      clauses.push('product_handle = ?');
      params.push(productHandle);
    }
    if (statusFilter === 'pending' || statusFilter === 'approved' || statusFilter === 'rejected') {
      clauses.push('status = ?');
      params.push(statusFilter);
    }
    if (clauses.length > 0) {
      sql += ` WHERE ${clauses.join(' AND ')}`;
    }
    sql += ' ORDER BY created_at DESC';

    const rows = reviewsDb.prepare(sql).all(...params) as unknown as ReviewDbRow[];
    res.json({
      reviews: rows.map(mapReviewRow),
    });
  });

  app.patch('/api/reviews/moderation/:id', requireOwnerModerationAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const existing = reviewsDb
      .prepare('SELECT * FROM product_reviews WHERE id = ?')
      .get(id) as unknown as ReviewDbRow | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    const nextStatus =
      req.body?.status === 'approved' ||
      req.body?.status === 'rejected' ||
      req.body?.status === 'pending'
        ? req.body.status
        : existing.status;

    const nextVerified =
      typeof req.body?.verifiedPurchase === 'boolean'
        ? req.body.verifiedPurchase
          ? 1
          : 0
        : existing.verified_purchase;

    const moderatedAt = new Date().toISOString();

    reviewsDb
      .prepare(
        `UPDATE product_reviews
         SET status = ?, verified_purchase = ?, moderated_at = ?
         WHERE id = ?`
      )
      .run(nextStatus, nextVerified, moderatedAt, id);

    const updated = reviewsDb
      .prepare('SELECT * FROM product_reviews WHERE id = ?')
      .get(id) as unknown as ReviewDbRow;

    res.json({
      review: mapReviewRow(updated),
    });
  });

  app.delete('/api/reviews/moderation/:id', requireOwnerModerationAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const result = reviewsDb.prepare('DELETE FROM product_reviews WHERE id = ?').run(id);
    if (!result.changes) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Shopify Customer Account Sign-Up & Sign-In (Live Shopify Storefront API only)
  app.post('/api/account/register', authEndpointLimiter, async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        error: 'Customer accounts require a live Shopify Storefront API connection.',
      });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const firstName = String(req.body?.firstName || '').trim() || 'LUMIRE';
    const lastName = String(req.body?.lastName || '').trim() || 'Client';

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    try {
      const createRes = await shopifyStorefrontRequest<{
        customerCreate: {
          customer?: { id: string };
          customerUserErrors: Array<{ message: string }>;
        };
      }>(
        `mutation CustomerCreate($input: CustomerCreateInput!) {
          customerCreate(input: $input) {
            customer { id }
            customerUserErrors { message }
          }
        }`,
        { input: { firstName, lastName, email, password } },
        req.ip
      );

      if (createRes.customerCreate.customerUserErrors.length > 0) {
        res.status(400).json({
          error: createRes.customerCreate.customerUserErrors.map((e) => e.message).join(', '),
        });
        return;
      }

      res.status(201).json({
        customer: { email, firstName, lastName, orders: [] },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Shopify customer registration failed.',
      });
    }
  });

  app.post('/api/account/login', authEndpointLimiter, async (req, res) => {
    if (!getShopifyTokenHeader()) {
      res.status(503).json({
        error: 'Customer accounts require a live Shopify Storefront API connection.',
      });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    try {
      const tokenRes = await shopifyStorefrontRequest<{
        customerAccessTokenCreate: {
          customerAccessToken?: { accessToken: string };
          customerUserErrors: Array<{ message: string }>;
        };
      }>(
        `mutation CustomerLogin($input: CustomerAccessTokenCreateInput!) {
          customerAccessTokenCreate(input: $input) {
            customerAccessToken { accessToken }
            customerUserErrors { message }
          }
        }`,
        { input: { email, password } },
        req.ip
      );

      const errs = tokenRes.customerAccessTokenCreate.customerUserErrors;
      const accessToken = tokenRes.customerAccessTokenCreate.customerAccessToken?.accessToken;
      if (errs.length > 0 || !accessToken) {
        res.status(401).json({
          error: errs.map((e) => e.message).join(', ') || 'Invalid email or password.',
        });
        return;
      }

      const customerData = await shopifyStorefrontRequest<{
        customer: {
          email: string;
          firstName?: string;
          lastName?: string;
          orders: {
            edges: Array<{
              node: {
                id: string;
                orderNumber: number;
                processedAt: string;
                fulfillmentStatus: string;
                totalPrice: { amount: string; currencyCode: string };
                subtotalPrice: { amount: string; currencyCode: string };
                shippingAddress?: { country?: string; address1?: string };
              };
            }>;
          };
        };
      }>(
        `query GetCustomer($token: String!) {
          customer(customerAccessToken: $token) {
            email
            firstName
            lastName
            orders(first: 20, reverse: true) {
              edges {
                node {
                  id
                  orderNumber
                  processedAt
                  fulfillmentStatus
                  totalPrice { amount currencyCode }
                  subtotalPrice { amount currencyCode }
                  shippingAddress { country address1 }
                }
              }
            }
          }
        }`,
        { token: accessToken },
        req.ip
      );

      const c = customerData.customer;
      res.json({
        customer: {
          email: c.email,
          firstName: c.firstName || 'LUMIRE',
          lastName: c.lastName || 'Client',
          orders: c.orders.edges.map(({ node }) => ({
            id: node.id,
            orderNumber: `#${node.orderNumber}`,
            createdAt: node.processedAt,
            status: node.fulfillmentStatus || 'Confirmed',
            finalTotalCents: Math.round(parseFloat(node.totalPrice.amount) * 100),
            currencyCode: node.totalPrice.currencyCode || 'USD',
            shippingCountry: node.shippingAddress?.country || 'International',
          })),
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Shopify login failed.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      const acceptsHtml = (req.headers.accept || '').includes('text/html');
      const hasFileExt = /\.[a-z0-9]{1,8}$/i.test(req.path) && req.path !== '/index.html';
      if (
        req.method !== 'GET' ||
        !acceptsHtml ||
        hasFileExt ||
        req.path.startsWith('/api/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/')
      ) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const { html, statusCode } = await injectRouteSeoHtml(transformed, req);
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    const distIndexHtml = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf-8')
      : '';

    app.use(
      express.static(distPath, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(jpg|jpeg|png|webp|ico|svg|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );

    app.get('*', async (req, res) => {
      const template =
        distIndexHtml ||
        (fs.existsSync(distIndexPath) ? fs.readFileSync(distIndexPath, 'utf-8') : '');
      if (!template) {
        res.status(500).send('Storefront build not found.');
        return;
      }
      const { html, statusCode } = await injectRouteSeoHtml(template, req);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.status(statusCode).send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUMIRE storefront running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
