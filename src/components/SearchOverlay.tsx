import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatMoney, STORE_CONFIG } from '../config/storeConfig';
import { searchCatalog, type SearchResultItem } from '../services/shopifyClient';
import type { MarketCountryCode } from '../types/shopify';

interface SearchOverlayProps {
  isOpen: boolean;
  countryCode: MarketCountryCode;
  onClose: () => void;
  onSelectProduct: (handle: string) => void;
  onQuickAdd: (item: SearchResultItem) => Promise<void> | void;
}

export function SearchOverlay({
  isOpen,
  countryCode,
  onClose,
  onSelectProduct,
  onQuickAdd,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsLoading(true);
    searchCatalog(query, countryCode)
      .then((items) => {
        if (!cancelled) setResults(items);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, countryCode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Search store"
    >
      <div className="max-h-[90vh] w-full overflow-y-auto border-b border-[#E6DED2] bg-white px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-3 border-b border-[#111111] pb-3">
            <Search className="h-5 w-5 shrink-0 text-[#4A4A48] stroke-[1.5]" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${STORE_CONFIG.brandName} products...`}
              className="w-full bg-transparent text-base text-[#111111] placeholder:text-[#7A7A76] focus:outline-none sm:text-lg"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="flex h-11 w-11 shrink-0 items-center justify-center text-[#111111] transition-opacity hover:opacity-70"
            >
              <X className="h-5 w-5 stroke-[1.5]" />
            </button>
          </div>

          <div className="mt-6">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#6D6C68]">
              {isLoading ? 'Searching catalog...' : `${results.length} Result${results.length === 1 ? '' : 's'}`}
            </p>

            {results.length === 0 && !isLoading ? (
              <div className="mt-6 rounded-sm border border-[#E6DED2] bg-[#FAF8F5] p-6 text-center">
                <p className="text-sm text-[#4A4A48]">
                  {query.trim()
                    ? `No products matched "${query}".`
                    : 'No published products are available right now — Coming Soon.'}
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {results.map((item) => (
                  <div
                    key={item.id}
                    className="flex min-w-0 items-center gap-4 border border-[#E6DED2] bg-[#FAF8F5] p-4 transition-colors hover:border-[#C6A467]"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={`${item.title} — ${STORE_CONFIG.brandName}`}
                        width={80}
                        height={80}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-20 w-20 shrink-0 border border-[#E6DED2] bg-white object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center bg-white px-1 text-center text-[10px] uppercase tracking-wider text-[#6D6C68]">
                        {STORE_CONFIG.brandName}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-display text-lg font-semibold leading-snug text-[#111111]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm font-medium tabular-nums text-[#4A4A48]">
                        {formatMoney(item.priceCents, item.currencyCode)}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <a
                          href={`/products/${encodeURIComponent(item.handle)}`}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              onSelectProduct(item.handle);
                              onClose();
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase text-[#111111] underline underline-offset-4 hover:text-[#8F6F3D]"
                        >
                          View Product
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          disabled={!item.availableForSale}
                          onClick={() => {
                            onQuickAdd(item);
                            onClose();
                          }}
                          className="border border-[#F6BEB3]/45 bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-all duration-150 hover:from-[#BC2848] hover:via-[#C92D51] hover:to-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] disabled:opacity-40"
                        >
                          {item.availableForSale ? 'Add to Bag' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-label="Dismiss search backdrop"
        onClick={onClose}
        className="flex-1 cursor-default"
      />
    </div>
  );
}
