export type MarketCountryCode = 'US' | 'GB' | 'AE' | 'AU' | 'PK' | 'SG' | 'CA';

export type ReviewCountryCode = 'US' | 'GB' | 'AE' | 'SG' | 'AU' | 'CA';

export type BundleOfferTier = 'buy1' | 'b2g1';

export interface CatalogImage {
  id: string;
  src: string;
  alt: string;
  caption?: string;
}

export interface CatalogSelectedOption {
  name: string;
  value: string;
}

export interface CatalogVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  priceCents: number;
  compareAtPriceCents?: number;
  currencyCode: string;
  selectedOptions: CatalogSelectedOption[];
  image?: CatalogImage;
}

export interface CatalogOption {
  id: string;
  name: string;
  values: string[];
}

export interface CatalogMediaItem {
  id: string;
  type: 'video' | 'external_video';
  src: string;
  mimeType?: string;
  previewImageUrl?: string;
  alt: string;
}

export interface CatalogReviewSummary {
  rating: number;
  count: number;
}

export interface CatalogProductSeo {
  title?: string;
  description?: string;
}

export interface CatalogProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml?: string;
  vendor?: string;
  productType?: string;
  tags?: string[];
  availableForSale: boolean;
  priceCents: number;
  compareAtPriceCents?: number;
  currencyCode: string;
  images: CatalogImage[];
  media?: CatalogMediaItem[];
  reviewSummary?: CatalogReviewSummary;
  seo?: CatalogProductSeo;
  options: CatalogOption[];
  variants: CatalogVariant[];
}

export interface CatalogCollection {
  id: string;
  handle: string;
  title: string;
  description?: string;
}

export interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface PaginatedProductsResponse {
  products: CatalogProduct[];
  pageInfo: PageInfo;
  source: 'shopify';
  shopifyConnected: boolean;
}

export interface ShopifyCartAttribute {
  key: string;
  value: string;
}

export interface ShopifyCartDiscountAllocation {
  label: string;
  amountCents: number;
  type: 'automatic' | 'code';
}

export interface ShopifyCartDiscountCode {
  code: string;
  applicable: boolean;
}

export interface ShopifyCartLine {
  id: string;
  quantity: number;
  variantId: string;
  variantTitle: string;
  productId: string;
  productHandle: string;
  productTitle: string;
  image?: CatalogImage;
  unitPriceCents: number;
  lineSubtotalCents: number;
  lineTotalCents: number;
  discountAmountCents: number;
  currencyCode: string;
  attributes?: ShopifyCartAttribute[];
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  originalSubtotalCents: number;
  subtotalCents: number;
  discountAmountCents: number;
  totalCents: number;
  currencyCode: string;
  countryCode: MarketCountryCode;
  appliedDiscounts: ShopifyCartDiscountAllocation[];
  discountCodes: ShopifyCartDiscountCode[];
  lines: ShopifyCartLine[];
}

export interface ShopifyStatusResponse {
  storeDomain: string;
  apiVersion: string;
  tokenConfigured: boolean;
  shopifyConnected: boolean;
  shopName?: string;
  primaryDomainUrl?: string;
  passwordProtected?: boolean;
  error?: string;
}

export type ReviewModerationStatus = 'pending' | 'approved' | 'rejected';

export interface ProductCustomerReview {
  id: string;
  productId: string;
  productHandle: string;
  productTitle: string;
  authorName: string;
  countryCode: ReviewCountryCode;
  countryName: string;
  rating: number;
  title: string;
  body: string;
  photoDataUrl?: string | null;
  status: ReviewModerationStatus;
  verifiedPurchase: boolean;
  createdAt: string;
  moderatedAt?: string | null;
}
