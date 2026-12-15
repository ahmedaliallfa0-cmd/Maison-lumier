import { ArrowRight, Globe, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMoney, STORE_CONFIG } from '../config/storeConfig';
import { fetchCollections, fetchProductsPage } from '../services/shopifyClient';
import type {
  CatalogCollection,
  CatalogProduct,
  MarketCountryCode,
  PageInfo,
} from '../types/shopify';

interface CatalogGridSectionProps {
  countryCode: MarketCountryCode;
  onChangeCountry: (country: MarketCountryCode) => void;
  onSelectProduct: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => Promise<void> | void;
  onFeaturedProductLoaded?: (product: CatalogProduct | null) => void;
  onProductsLoaded?: (products: CatalogProduct[]) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const PAGE_SIZE = 12;

export function CatalogGridSection({
  countryCode,
  onChangeCountry,
  onSelectProduct,
  onQuickAdd,
  onFeaturedProductLoaded,
  onProductsLoaded,
  cartCount,
  onOpenCart,
}: CatalogGridSectionProps) {
  const [collections, setCollections] = useState<CatalogCollection[]>([]);
  const [activeCollection, setActiveCollection] = useState<string>('');
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo>({ hasNextPage: false, endCursor: null });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchCollections(countryCode)
      .then((res) => setCollections(res.collections))
      .catch(() => setCollections([]));
  }, [countryCode]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    fetchProductsPage({
      first: PAGE_SIZE,
      collection: activeCollection || undefined,
      country: countryCode,
    })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products);
        setPageInfo(res.pageInfo);
        if (!activeCollection && onFeaturedProductLoaded) {
          onFeaturedProductLoaded(res.products[0] || null);
        }
        if (!activeCollection && onProductsLoaded) {
          onProductsLoaded(res.products);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(err instanceof Error ? err.message : 'Unable to load catalog.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCollection, countryCode]);

  async function handleLoadMore() {
    if (!pageInfo.hasNextPage || !pageInfo.endCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await fetchProductsPage({
        first: PAGE_SIZE,
        after: pageInfo.endCursor,
        collection: activeCollection || undefined,
        country: countryCode,
      });
      setProducts((prev) => [...prev, ...res.products]);
      setPageInfo(res.pageInfo);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load more products.');
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleQuickAddClick(item: CatalogProduct) {
    setAddingProductId(item.id);
    try {
      await onQuickAdd(item);
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <section id="catalog-grid" className="w-full bg-[#FFFBF8]">
      {/* Slim International Shipping Announcement Bar */}
      <div
        className="w-full overflow-hidden border-y border-[#F2C9D2]/70 bg-gradient-to-r from-[#C82E53] via-[#D9385A] to-[#C82E53] text-white"
        aria-label="International shipping markets"
      >
        <div className="mx-auto flex h-9 w-full max-w-6xl items-center justify-center px-4 sm:hidden">
          <div className="animate-marquee text-[11px] font-medium tracking-[0.18em] uppercase">
            <span className="pr-10">{STORE_CONFIG.announcement.destinationsText}</span>
            <span className="pr-10" aria-hidden="true">
              {STORE_CONFIG.announcement.destinationsText}
            </span>
          </div>
        </div>
        <div className="mx-auto hidden h-9 w-full max-w-6xl items-center justify-center px-8 sm:flex">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-white whitespace-nowrap">
            {STORE_CONFIG.announcement.destinationsText}
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-8 sm:py-20">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C2355D]">
              The Collection
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#24171D] sm:text-4xl">
              Curated Beauty &amp; Self-Care
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[40px] items-center gap-2 border border-[#F0D3DA] bg-white px-3 py-1.5 text-xs text-[#24171D] shadow-2xs">
              <Globe className="h-3.5 w-3.5 text-[#D9385A]" />
              <span className="sr-only">Select shipping country and currency</span>
              <select
                value={countryCode}
                onChange={(e) => onChangeCountry(e.target.value as MarketCountryCode)}
                className="bg-transparent text-xs font-medium tracking-wider uppercase text-[#24171D] focus:outline-none"
              >
                {STORE_CONFIG.shippingMarkets.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.shortLabel} ({m.currencyCode})
                  </option>
                ))}
              </select>
            </label>

            {cartCount > 0 && (
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#D9385A] bg-[#FFF0F3] px-4 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#A8284B] transition-colors hover:bg-[#D9385A] hover:text-white"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span className="tabular-nums">Bag ({cartCount})</span>
              </button>
            )}
          </div>
        </div>

        {collections.length > 0 && (
          <div
            className="mt-6 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter collection"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCollection === ''}
              onClick={() => setActiveCollection('')}
              className={`min-h-[40px] px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors ${
                activeCollection === ''
                  ? 'bg-[#D9385A] text-white shadow-2xs'
                  : 'border border-[#EFE0E5] bg-white text-[#5B4650] hover:border-[#D9385A] hover:text-[#D9385A]'
              }`}
            >
              All
            </button>
            {collections.map((col) => {
              const selected = activeCollection === col.handle;
              return (
                <button
                  key={col.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCollection(col.handle)}
                  className={`min-h-[40px] px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors ${
                    selected
                      ? 'bg-[#D9385A] text-white shadow-2xs'
                      : 'border border-[#EFE0E5] bg-white text-[#5B4650] hover:border-[#D9385A] hover:text-[#D9385A]'
                  }`}
                >
                  {col.title}
                </button>
              );
            })}
          </div>
        )}

        {errorMessage && (
          <div className="mt-8 border border-[#F2C9D2] bg-[#FFF0F3] p-6 text-sm text-[#5B4650]">
            {errorMessage}
          </div>
        )}

        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="border border-[#F2DCE2] bg-white p-4">
                <div className="aspect-square w-full animate-pulse bg-[#FCEEF2]" />
                <div className="mt-4 h-4 w-2/3 animate-pulse bg-[#FCEEF2]" />
                <div className="mt-2 h-4 w-1/3 animate-pulse bg-[#FCEEF2]" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-10 border border-[#F2DCE2] bg-gradient-to-b from-[#FFF5F7] to-[#FFF2EC] px-6 py-16 text-center sm:px-12">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C2355D]">
              {STORE_CONFIG.brandName}
            </p>
            <h3 className="mt-3 font-display text-3xl font-semibold text-[#24171D] sm:text-4xl">
              Coming Soon
            </h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5B4650]">
              {activeCollection
                ? 'No products are currently published in this collection. Select another collection or check back shortly.'
                : 'Our curated collection is being prepared for release. Check back shortly for our upcoming launch.'}
            </p>
            <p className="mt-5 text-xs text-[#6B5560]">
              Questions? Contact{' '}
              <a
                href={`mailto:${STORE_CONFIG.policies.supportEmail}`}
                className="font-medium lowercase text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
              >
                {STORE_CONFIG.policies.supportEmail}
              </a>
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {products.map((item, idx) => {
              const primaryImg = item.images[0];
              const productHref = `/products/${encodeURIComponent(item.handle)}`;
              const hasDiscount =
                typeof item.compareAtPriceCents === 'number' &&
                item.compareAtPriceCents > item.priceCents;
              const isAdding = addingProductId === item.id;

              return (
                <article
                  key={item.id}
                  className="group flex min-w-0 flex-col border border-[#F2DCE2] bg-white shadow-[0_6px_20px_rgba(168,40,75,0.05)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D9385A]/60 hover:shadow-[0_12px_28px_rgba(217,56,90,0.11)]"
                >
                  <a
                    href={productHref}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onSelectProduct(item);
                      }
                    }}
                    className="block w-full overflow-hidden bg-[#FFF9F6] p-4 text-left"
                  >
                    {primaryImg ? (
                      <img
                        src={primaryImg.src}
                        alt={primaryImg.alt || `${item.title} — ${STORE_CONFIG.brandName}`}
                        width={600}
                        height={600}
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="aspect-square w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex aspect-square w-full items-center justify-center bg-[#FFF9F6] text-xs uppercase tracking-widest text-[#6B5560]">
                        {STORE_CONFIG.brandName}
                      </div>
                    )}
                  </a>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
                    <div className="min-w-0">
                      <p className="break-words text-[11px] font-semibold tracking-[0.16em] uppercase text-[#C2355D]">
                        {item.productType ||
                          (item.vendor && !/^(qevira|maison\s+lumi[eè]re)$/i.test(item.vendor)
                            ? item.vendor
                            : STORE_CONFIG.brandName)}
                      </p>
                      <h3 className="mt-1.5 font-display text-xl font-semibold leading-snug text-[#24171D]">
                        <a
                          href={productHref}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              onSelectProduct(item);
                            }
                          }}
                          className="block w-full break-words text-left transition-colors hover:text-[#D9385A]"
                        >
                          {item.title}
                        </a>
                      </h3>

                      <div className="mt-2.5 flex items-baseline gap-2.5 tabular-nums">
                        <span className="text-sm font-semibold text-[#24171D]">
                          {formatMoney(item.priceCents, item.currencyCode)}
                        </span>
                        {hasDiscount && item.compareAtPriceCents && (
                          <span className="text-xs text-[#8F7A84] line-through">
                            {formatMoney(item.compareAtPriceCents, item.currencyCode)}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-1.5 text-xs text-[#5B4650]">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            item.availableForSale ? 'bg-[#20A45A]' : 'bg-[#999999]'
                          }`}
                        />
                        <span className="font-medium text-[#24171D]">
                          {item.availableForSale ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5 pt-2">
                      <a
                        href={productHref}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onSelectProduct(item);
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#EFE0E5] bg-[#FFF8F6] px-3 py-2 text-xs font-semibold tracking-wider uppercase text-[#24171D] transition-colors hover:border-[#D9385A] hover:bg-[#FFF0F3] hover:text-[#A8284B]"
                      >
                        <span>View</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        disabled={!item.availableForSale || isAdding}
                        onClick={() => handleQuickAddClick(item)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#F6BEB3]/45 bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] px-3 py-2 text-xs font-semibold tracking-wider uppercase text-white shadow-[0_6px_16px_rgba(217,56,90,0.22)] transition-all duration-150 hover:from-[#BC2848] hover:via-[#C92D51] hover:to-[#D9385A] hover:shadow-[0_8px_20px_rgba(188,40,72,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] disabled:opacity-40"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>
                          {!item.availableForSale
                            ? 'Sold Out'
                            : isAdding
                              ? 'Adding...'
                              : 'Add'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {pageInfo.hasNextPage && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="min-h-[48px] border border-[#D9385A] bg-white px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#D9385A] transition-colors hover:bg-[#D9385A] hover:text-white disabled:opacity-50"
            >
              {isLoadingMore ? 'Loading More...' : 'Load More Products'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
