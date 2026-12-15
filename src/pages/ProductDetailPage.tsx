import { ArrowLeft, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductSection } from '../components/ProductSection';
import { STORE_CONFIG } from '../config/storeConfig';
import { fetchProductByHandle } from '../services/shopifyClient';
import type {
  BundleOfferTier,
  CatalogProduct,
  CatalogVariant,
  MarketCountryCode,
} from '../types/shopify';

interface ProductDetailPageProps {
  handle: string;
  countryCode: MarketCountryCode;
  onChangeCountry: (country: MarketCountryCode) => void;
  onBackToStore: () => void;
  onAddToCart: (
    qty: number,
    product: CatalogProduct,
    variant: CatalogVariant,
    bundleMeta?: { tier: BundleOfferTier; label: string }
  ) => Promise<void>;
  onBuyNow: (
    qty: number,
    product: CatalogProduct,
    variant: CatalogVariant,
    bundleMeta?: { tier: BundleOfferTier; label: string }
  ) => Promise<void>;
  cartCount: number;
  onOpenCart: () => void;
  onNavigateShipping: () => void;
  onProductLoaded?: (product: CatalogProduct | null) => void;
}

export function ProductDetailPage({
  handle,
  countryCode,
  onChangeCountry,
  onBackToStore,
  onAddToCart,
  onBuyNow,
  cartCount,
  onOpenCart,
  onNavigateShipping,
  onProductLoaded,
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);
    onProductLoaded?.(null);

    fetchProductByHandle(handle, countryCode)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        onProductLoaded?.(res.product);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(err instanceof Error ? err.message : 'Unable to load product.');
        onProductLoaded?.(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [handle, countryCode]);

  if (isLoading) {
    return (
      <main className="flex min-h-[60vh] w-full items-center justify-center bg-gradient-to-b from-[#FCE4F1]/70 via-[#F1E5F7]/75 to-[#FCE4F1]/55 px-4 py-20">
        <div className="flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-medium text-[#222222] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#7B16A5]" />
          <span>Loading product details...</span>
        </div>
      </main>
    );
  }

  if (errorMessage || !product) {
    return (
      <main className="w-full bg-gradient-to-b from-[#FCE4F1]/70 via-[#F1E5F7]/75 to-[#FCE4F1]/55 py-16">
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-8">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onBackToStore();
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold tracking-wider uppercase text-[#650A8F] shadow-xs hover:bg-[#F1E5F7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </a>
          <div className="mt-8 rounded-3xl border border-[#F1E5F7] bg-white p-8 text-center shadow-sm">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#7B16A5]">
              {STORE_CONFIG.brandName}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#222222]">
              Coming Soon
            </h1>
            <p className="mt-2 text-sm text-[#555555]">
              {errorMessage || 'This product is not currently published to the storefront.'}
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full">
      <ProductSection
        productData={product}
        countryCode={countryCode}
        onChangeCountry={onChangeCountry}
        onBackToCatalog={onBackToStore}
        onAddToCart={onAddToCart}
        onBuyNow={onBuyNow}
        cartCount={cartCount}
        onOpenCart={onOpenCart}
        onNavigateShipping={onNavigateShipping}
      />
    </main>
  );
}
