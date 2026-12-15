import type {
  BundleOfferTier,
  CatalogCollection,
  CatalogProduct,
  MarketCountryCode,
  PaginatedProductsResponse,
  ShopifyCart,
  ShopifyStatusResponse,
} from '../types/shopify';

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  finalTotalCents: number;
  currencyCode: string;
  shippingCountry: string;
}

export interface CustomerProfile {
  email: string;
  firstName: string;
  lastName: string;
  orders: CustomerOrder[];
}

export interface SearchResultItem {
  id: string;
  handle: string;
  title: string;
  description: string;
  priceCents: number;
  currencyCode: string;
  image?: string;
  variantId: string;
  availableForSale: boolean;
}

const REQUEST_TIMEOUT_MS = 15000;

function normalizeNetworkError(err: unknown, fallbackMessage: string): Error {
  if (err instanceof Error) {
    const msg = err.message.trim();
    if (
      err.name === 'AbortError' ||
      /load failed|failed to fetch|networkerror|network request failed/i.test(msg)
    ) {
      return new Error(
        'Could not connect to the Shopify checkout server. Please check your internet connection and try again.'
      );
    }
    return err;
  }
  return new Error(fallbackMessage);
}

async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  retries = 1
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransient =
        attempt < retries &&
        (err instanceof TypeError ||
          /load failed|failed to fetch|network/i.test(msg));
      if (!isTransient) {
        throw normalizeNetworkError(err, 'Unable to reach store server.');
      }
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }

  throw normalizeNetworkError(lastError, 'Unable to reach store server.');
}

export function isValidShopifyCheckoutUrl(url: string | null | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isEmbeddedInFrame(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function getShopifyStatus(): Promise<ShopifyStatusResponse> {
  const res = await fetchWithRetry('/api/shopify/status');
  return (await res.json()) as ShopifyStatusResponse;
}

export async function fetchCollections(country: MarketCountryCode): Promise<{
  collections: CatalogCollection[];
  shopifyConnected: boolean;
}> {
  const res = await fetchWithRetry(
    `/api/shopify/collections?country=${encodeURIComponent(country)}`
  );
  if (!res.ok) {
    return { collections: [], shopifyConnected: false };
  }
  return (await res.json()) as {
    collections: CatalogCollection[];
    shopifyConnected: boolean;
  };
}

export async function fetchProductsPage(params?: {
  first?: number;
  after?: string | null;
  collection?: string;
  query?: string;
  country?: MarketCountryCode;
}): Promise<PaginatedProductsResponse> {
  const qs = new URLSearchParams();
  qs.set('first', String(params?.first ?? 12));
  if (params?.after) qs.set('after', params.after);
  if (params?.collection) qs.set('collection', params.collection);
  if (params?.query) qs.set('q', params.query);
  if (params?.country) qs.set('country', params.country);

  const res = await fetchWithRetry(`/api/shopify/products?${qs.toString()}`);
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Unable to load products from Shopify.');
  }
  return (await res.json()) as PaginatedProductsResponse;
}

export async function fetchProductByHandle(
  handle: string,
  country: MarketCountryCode
): Promise<{
  product: CatalogProduct;
  shopifyConnected: boolean;
}> {
  const res = await fetchWithRetry(
    `/api/shopify/products/${encodeURIComponent(handle)}?country=${encodeURIComponent(country)}`
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Product not found');
  }
  return (await res.json()) as {
    product: CatalogProduct;
    shopifyConnected: boolean;
  };
}

export async function searchCatalog(
  queryText: string,
  country: MarketCountryCode
): Promise<SearchResultItem[]> {
  const data = await fetchProductsPage({
    first: 12,
    query: queryText.trim(),
    country,
  });
  return data.products.map((p) => ({
    id: p.id,
    handle: p.handle,
    title: p.title,
    description: p.description,
    priceCents: p.priceCents,
    currencyCode: p.currencyCode,
    image: p.images[0]?.src,
    variantId: p.variants[0]?.id || '',
    availableForSale: p.availableForSale,
  }));
}

async function callCartApi(body: Record<string, unknown>): Promise<ShopifyCart | null> {
  const res = await fetchWithRetry('/api/shopify/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    cart?: ShopifyCart | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to update Shopify shopping bag.');
  }
  return data.cart ?? null;
}

export async function getShopifyCart(
  cartId: string,
  countryCode: MarketCountryCode
): Promise<ShopifyCart | null> {
  return callCartApi({ action: 'get', cartId, countryCode });
}

export interface CartLineInputPayload {
  merchandiseId: string;
  quantity: number;
  attributes?: Array<{ key: string; value: string }>;
}

export async function createShopifyCart(
  lines: CartLineInputPayload[],
  countryCode: MarketCountryCode,
  bundleTier?: BundleOfferTier
): Promise<ShopifyCart> {
  const cart = await callCartApi({
    action: 'create',
    lines,
    countryCode,
    ...(bundleTier ? { bundleTier } : {}),
  });
  if (!cart || !isValidShopifyCheckoutUrl(cart.checkoutUrl)) {
    throw new Error('Shopify did not return a valid checkout URL. Please try again.');
  }
  return cart;
}

export async function addShopifyCartLines(
  cartId: string,
  lines: CartLineInputPayload[],
  countryCode: MarketCountryCode,
  bundleTier?: BundleOfferTier
): Promise<ShopifyCart> {
  const cart = await callCartApi({
    action: 'add',
    cartId,
    lines,
    countryCode,
    ...(bundleTier ? { bundleTier } : {}),
  });
  if (!cart) throw new Error('Unable to add item to Shopify cart.');
  return cart;
}

export async function updateShopifyCartLines(
  cartId: string,
  lines: Array<{ id: string; quantity: number }>,
  countryCode: MarketCountryCode
): Promise<ShopifyCart> {
  const cart = await callCartApi({
    action: 'update',
    cartId,
    lines,
    countryCode,
  });
  if (!cart) throw new Error('Unable to update cart quantity.');
  return cart;
}

export async function updateShopifyCartLine(
  cartId: string,
  lineId: string,
  quantity: number,
  countryCode: MarketCountryCode
): Promise<ShopifyCart> {
  return updateShopifyCartLines(cartId, [{ id: lineId, quantity }], countryCode);
}

export async function removeShopifyCartLines(
  cartId: string,
  lineIds: string[],
  countryCode: MarketCountryCode
): Promise<ShopifyCart> {
  const cart = await callCartApi({ action: 'remove', cartId, lineIds, countryCode });
  if (!cart) throw new Error('Unable to remove cart item.');
  return cart;
}

export async function updateShopifyCartCountry(
  cartId: string,
  countryCode: MarketCountryCode
): Promise<ShopifyCart> {
  const cart = await callCartApi({ action: 'buyerIdentity', cartId, countryCode });
  if (!cart) throw new Error('Unable to update shipping market.');
  return cart;
}

/**
 * Safely navigates to Shopify's hosted Checkout URL.
 * Shopify Checkout strictly blocks iframe embedding (`X-Frame-Options: DENY` /
 * `frame-ancestors 'none'`). Never assign `window.location` inside an iframe,
 * as that results in a blank white page; return `'iframe_handoff'` instead so
 * the UI presents a native `<a target="_blank">` link that Safari/Chrome opens cleanly.
 */
export function redirectToShopifyCheckout(
  checkoutUrl: string
): 'navigated' | 'iframe_handoff' {
  if (!isValidShopifyCheckoutUrl(checkoutUrl)) {
    throw new Error('Unable to open checkout: invalid Shopify checkout URL.');
  }

  if (isEmbeddedInFrame()) {
    return 'iframe_handoff';
  }

  window.location.assign(checkoutUrl);
  return 'navigated';
}

export async function signInCustomer(
  email: string,
  password: string
): Promise<CustomerProfile> {
  const res = await fetchWithRetry('/api/account/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = (await res.json()) as { customer?: CustomerProfile; error?: string };
  if (!res.ok || !data.customer) {
    throw new Error(data.error || 'Unable to sign in');
  }
  return data.customer;
}

export async function registerCustomer(params: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<CustomerProfile> {
  const res = await fetchWithRetry('/api/account/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as { customer?: CustomerProfile; error?: string };
  if (!res.ok || !data.customer) {
    throw new Error(data.error || 'Unable to create account');
  }
  return data.customer;
}
