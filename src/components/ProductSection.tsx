import {
  ArrowLeft,
  Check,
  Droplets,
  Globe,
  Heart,
  Leaf,
  Loader2,
  Package,
  Play,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatMoney, STORE_CONFIG } from '../config/storeConfig';
import { fetchApprovedProductReviews } from '../services/reviewsClient';
import type {
  BundleOfferTier,
  CatalogMediaItem,
  CatalogProduct,
  CatalogVariant,
  MarketCountryCode,
  ProductCustomerReview,
} from '../types/shopify';
import {
  extractProductPresentation,
  type ProductFeatureCard,
} from '../utils/productPresentation';
import { BundleOffersSelector, getBundleSpec } from './BundleOffersSelector';
import { CustomerReviewsSection } from './CustomerReviewsSection';

interface ProductSectionProps {
  productData: CatalogProduct;
  countryCode: MarketCountryCode;
  onChangeCountry: (country: MarketCountryCode) => void;
  onBackToCatalog: () => void;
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
}

function renderFeatureIcon(icon: ProductFeatureCard['icon']) {
  const cls = 'h-5 w-5 text-[#650A8F] sm:h-6 sm:w-6';
  switch (icon) {
    case 'droplets':
      return <Droplets className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'package':
      return <Package className={cls} />;
    default:
      return <Leaf className={cls} />;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderStars(rating: number, sizeClass = 'h-3.5 w-3.5') {
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClass} ${
            star <= rounded
              ? 'fill-[#7B16A5] text-[#7B16A5]'
              : 'fill-[#F1E5F7] text-[#D7BEE6]'
          }`}
        />
      ))}
    </div>
  );
}

type DemoMediaModalState =
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'video'; item: CatalogMediaItem }
  | null;

export function ProductSection({
  productData,
  countryCode,
  onChangeCountry,
  onBackToCatalog,
  onAddToCart,
  onBuyNow,
  cartCount,
  onOpenCart,
  onNavigateShipping,
}: ProductSectionProps) {
  const firstAvailableVariant =
    productData.variants.find((v) => v.availableForSale) || productData.variants[0];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstAvailableVariant?.id || ''
  );
  const [selectedBundleTier, setSelectedBundleTier] = useState<BundleOfferTier>('buy1');
  const [isAdding, setIsAdding] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [demoModal, setDemoModal] = useState<DemoMediaModalState>(null);
  const [approvedReviews, setApprovedReviews] = useState<ProductCustomerReview[]>([]);
  const [genuineTotalCount, setGenuineTotalCount] = useState(0);
  const [genuineAverageRating, setGenuineAverageRating] = useState(0);

  useEffect(() => {
    const defaultVariant =
      productData.variants.find((v) => v.availableForSale) || productData.variants[0];
    setActiveImageIndex(0);
    setSelectedVariantId(defaultVariant?.id || '');
    setSelectedBundleTier('buy1');
    setActionError(null);
    setDemoModal(null);

    let cancelled = false;
    fetchApprovedProductReviews(productData.handle)
      .then((res) => {
        if (!cancelled) {
          setApprovedReviews(res.reviews);
          setGenuineTotalCount(res.totalCount);
          setGenuineAverageRating(res.averageRating);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApprovedReviews([]);
          setGenuineTotalCount(0);
          setGenuineAverageRating(0);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [productData.id, productData.handle, productData.variants]);

  useEffect(() => {
    if (!demoModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDemoModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [demoModal]);

  const selectedVariant: CatalogVariant | undefined =
    productData.variants.find((v) => v.id === selectedVariantId) || firstAvailableVariant;

  const galleryImages = useMemo(() => {
    const list = [...productData.images];
    const seen = new Set(list.map((img) => img.src.split('?')[0].toLowerCase()));
    productData.variants.forEach((v) => {
      if (v.image?.src) {
        const key = v.image.src.split('?')[0].toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(v.image);
        }
      }
    });
    return list;
  }, [productData.images, productData.variants]);

  function handleSelectVariant(variant: CatalogVariant) {
    setSelectedVariantId(variant.id);
    if (variant.image?.src) {
      const variantKey = variant.image.src.split('?')[0].toLowerCase();
      const idx = galleryImages.findIndex(
        (img) => img.src.split('?')[0].toLowerCase() === variantKey
      );
      if (idx >= 0) {
        setActiveImageIndex(idx);
      }
    }
  }

  const activeImage = galleryImages[activeImageIndex] || galleryImages[0];
  const secondaryShowcaseImage =
    galleryImages.length > 1
      ? galleryImages[(activeImageIndex + 1) % galleryImages.length]
      : activeImage;

  const unitPriceCents = selectedVariant?.priceCents ?? productData.priceCents;
  const compareUnitCents =
    selectedVariant?.compareAtPriceCents ?? productData.compareAtPriceCents;
  const currencyCode = selectedVariant?.currencyCode || productData.currencyCode;

  const selectedBundle = getBundleSpec(selectedBundleTier);
  const selectedQuantity = selectedBundle.quantity;
  const bundlePayCents = unitPriceCents * selectedBundle.payMultiplier;
  const bundleValueCents = unitPriceCents * selectedBundle.valueMultiplier;

  const singleDisplayRegularCents = compareUnitCents && compareUnitCents > unitPriceCents ? compareUnitCents : 0;
  const discountPercent =
    compareUnitCents && compareUnitCents > unitPriceCents
      ? Math.round(((compareUnitCents - unitPriceCents) / compareUnitCents) * 100)
      : 0;

  const isAvailable = Boolean(
    selectedVariant ? selectedVariant.availableForSale : productData.availableForSale
  );

  const presentation = useMemo(
    () => extractProductPresentation(productData, selectedVariant),
    [productData, selectedVariant]
  );

  const featuredReview = approvedReviews[0] || null;
  const shopifyVideos = productData.media || [];

  async function handleAddClick() {
    if (!selectedVariant || !isAvailable) return;
    setActionError(null);
    setIsAdding(true);
    try {
      await onAddToCart(selectedBundle.quantity, productData, selectedVariant, {
        tier: selectedBundle.tier,
        label: selectedBundle.badgeText,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add item to bag.');
    } finally {
      setIsAdding(false);
    }
  }

  async function handleBuyClick() {
    if (!selectedVariant || !isAvailable) return;
    setActionError(null);
    setIsBuying(true);
    try {
      await onBuyNow(selectedBundle.quantity, productData, selectedVariant, {
        tier: selectedBundle.tier,
        label: selectedBundle.badgeText,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to proceed to checkout.');
    } finally {
      setIsBuying(false);
    }
  }

  return (
    <div
      id="product-section"
      className="w-full bg-gradient-to-b from-[#FCE4F1]/70 via-[#F1E5F7]/75 to-[#FCE4F1]/55 text-[#222222]"
    >
      {/* Slim Announcement Bar */}
      <div
        className="w-full overflow-hidden bg-[#650A8F] text-white"
        aria-label="Shipping destinations"
      >
        <div className="mx-auto flex h-9 max-w-6xl items-center justify-center px-4 sm:hidden">
          <div className="animate-marquee text-[11px] font-semibold tracking-[0.18em] uppercase">
            <span className="pr-10">{STORE_CONFIG.announcement.destinationsText}</span>
            <span className="pr-10" aria-hidden="true">
              {STORE_CONFIG.announcement.destinationsText}
            </span>
          </div>
        </div>
        <div className="mx-auto hidden h-9 max-w-6xl items-center justify-center px-8 sm:flex">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white whitespace-nowrap">
            {STORE_CONFIG.announcement.destinationsText}
          </p>
        </div>
      </div>

      {/* Main Product Container */}
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Top Utility Strip: Back Link + Market Selector + Bag */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onBackToCatalog();
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold tracking-wider uppercase text-[#650A8F] shadow-xs transition-colors hover:bg-white hover:text-[#7B16A5]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Back to Storefront</span>
          </a>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-full border border-[#E5CEF0] bg-white px-3.5 py-1.5 text-xs text-[#222222] shadow-xs">
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#7B16A5]" />
              <span className="sr-only">Select shipping market and currency</span>
              <select
                value={countryCode}
                onChange={(e) => onChangeCountry(e.target.value as MarketCountryCode)}
                className="bg-transparent text-xs font-semibold tracking-wider uppercase text-[#222222] focus:outline-none"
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
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#D9385A] to-[#E65363] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:from-[#BC2848] hover:to-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span className="tabular-nums">Bag ({cartCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* PRIMARY WHITE PRODUCT CARD (Matches Reference Screenshot) */}
        <section className="rounded-3xl border border-[#F1E5F7] bg-white p-4 shadow-[0_14px_44px_rgba(101,10,143,0.10)] sm:p-7 lg:p-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* LEFT COLUMN: Large Lavender Image Canvas + 3 Vertical Icon Cards + Wide Showcase Banner */}
            <div className="min-w-0 w-full space-y-3.5 lg:col-span-6 xl:col-span-7">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                {/* Main Product Image Card */}
                <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#F1E5F7] p-5 sm:col-span-9 sm:p-7">
                  {/* Soft lavender-pink glow accent behind product */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-8 rounded-full bg-gradient-to-tr from-[#D9008F]/10 via-white/70 to-[#7B16A5]/15 blur-xl"
                  />

                  {activeImage ? (
                    <img
                      src={activeImage.src}
                      alt={activeImage.alt || `${productData.title} — ${STORE_CONFIG.brandName}`}
                      width={800}
                      height={800}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="relative z-10 max-h-full w-full object-contain transition-transform duration-300"
                    />
                  ) : (
                    <div className="relative z-10 flex h-full w-full items-center justify-center text-xs font-semibold uppercase tracking-widest text-[#650A8F]">
                      {STORE_CONFIG.brandName}
                    </div>
                  )}
                </div>

                {/* Vertical Stack of 3 Light-Lavender Icon Feature Cards */}
                <div className="grid grid-cols-3 gap-2.5 sm:col-span-3 sm:grid-cols-1 sm:gap-3">
                  {presentation.featureCards.map((card, idx) => (
                    <div
                      key={`${card.label}-${idx}`}
                      className="flex flex-col items-center justify-center rounded-2xl bg-[#F1E5F7] px-2.5 py-3.5 text-center transition-colors hover:bg-[#FCE4F1]"
                    >
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 shadow-2xs">
                        {renderFeatureIcon(card.icon)}
                      </div>
                      <span className="text-[11px] font-bold leading-tight text-[#222222] sm:text-xs">
                        {card.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Wide Secondary Visual Card (Matches Bottom Left Banner in Reference) */}
              {secondaryShowcaseImage && (
                <button
                  type="button"
                  onClick={() =>
                    setDemoModal({
                      kind: 'image',
                      src: secondaryShowcaseImage.src,
                      alt:
                        secondaryShowcaseImage.alt ||
                        `${productData.title} showcase — ${STORE_CONFIG.brandName}`,
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-2xl bg-gradient-to-r from-[#F1E5F7] via-[#FCE4F1] to-[#F1E5F7] p-3 text-left transition-all hover:shadow-md sm:p-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-28 w-36 shrink-0 overflow-hidden rounded-xl bg-white/90 p-2 sm:h-36 sm:w-48">
                      <img
                        src={secondaryShowcaseImage.src}
                        alt={
                          secondaryShowcaseImage.alt ||
                          `${productData.title} showcase — ${STORE_CONFIG.brandName}`
                        }
                        width={360}
                        height={280}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#7B16A5]/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#650A8F]">
                        {productData.vendor &&
                        !/^(qevira|maison\s+lumi[eè]re)$/i.test(productData.vendor)
                          ? productData.vendor
                          : STORE_CONFIG.brandName}
                      </span>
                      <p className="mt-1.5 font-display text-lg font-bold leading-snug text-[#222222] sm:text-xl">
                        Designed for Your Everyday Self-Care Ritual
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#650A8F]">
                        Tap to enlarge full product showcase &rarr;
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {/* Gallery Thumbnails Strip for All Product Images */}
              {galleryImages.length > 1 && (
                <div className="pt-1">
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#555555]">
                    <span>Product Gallery</span>
                    <span className="tabular-nums font-semibold text-[#650A8F]">
                      {activeImageIndex + 1} / {galleryImages.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                    {galleryImages.slice(0, 12).map((img, idx) => {
                      const isSelected = idx === activeImageIndex;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`View product image ${idx + 1}`}
                          className={`overflow-hidden rounded-xl bg-[#F1E5F7] p-1 transition-all duration-150 ${
                            isSelected
                              ? 'ring-2 ring-[#7B16A5] bg-[#FCE4F1]'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img.src}
                            alt={
                              img.alt ||
                              `${productData.title} view ${idx + 1} — ${STORE_CONFIG.brandName}`
                            }
                            width={140}
                            height={140}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="aspect-square w-full rounded-lg bg-white object-contain"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Purchase Module, Pricing, Benefits Grid, CTA, Review & Demo Strip */}
            <div className="min-w-0 w-full space-y-4 lg:sticky lg:top-20 lg:col-span-6 xl:col-span-5">
              {/* Genuine Review Summary or Clean Invite */}
              <a
                href="#customer-reviews"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById('customer-reviews')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-[#650A8F] transition-opacity hover:opacity-80"
              >
                {genuineTotalCount > 0 ? (
                  <>
                    {renderStars(genuineAverageRating)}
                    <span className="text-[#222222] tabular-nums">
                      <strong className="font-bold">{genuineAverageRating.toFixed(1)}</strong> (
                      {genuineTotalCount}{' '}
                      {genuineTotalCount === 1 ? 'customer review' : 'customer reviews'})
                    </span>
                  </>
                ) : (
                  <span className="underline underline-offset-4">
                    Be the first to review this product
                  </span>
                )}
              </a>

              {/* Product Title (H1) */}
              <h1 className="break-words font-display text-2xl font-bold leading-tight text-[#222222] [text-wrap:balance] sm:text-3xl">
                {productData.title}
              </h1>

              {/* Highlight Tag Pill (Matches "30 Servings per Bag" outline pill) */}
              <div>
                <span className="inline-flex items-center rounded-full border border-[#7B16A5]/45 bg-[#FCE4F1]/70 px-3.5 py-1 text-xs font-semibold text-[#650A8F]">
                  {presentation.highlightTag}
                </span>
              </div>

              {/* Single-Item Price + Strikethrough + Vibrant Pink Discount Badge */}
              <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                {singleDisplayRegularCents > 0 && (
                  <span className="text-base font-medium text-[#777777] line-through">
                    {formatMoney(singleDisplayRegularCents, currencyCode)}
                  </span>
                )}
                <span className="text-2xl font-bold text-[#222222]">
                  {formatMoney(unitPriceCents, currencyCode)}
                </span>
                {discountPercent > 0 && (
                  <span className="rounded-full bg-[#D9008F] px-3 py-1 text-xs font-bold tracking-wide uppercase text-white shadow-2xs">
                    SAVE {discountPercent}%
                  </span>
                )}
              </div>

              {/* SPECIAL BUNDLE OFFERS – Directly Below Product Price & Above Add to Cart */}
              <BundleOffersSelector
                selectedTier={selectedBundleTier}
                onSelectTier={setSelectedBundleTier}
                unitPriceCents={unitPriceCents}
                currencyCode={currencyCode}
                disabled={!isAvailable || isAdding || isBuying}
              />

              {/* 2x2 Light-Lavender Benefit Cards Grid */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {presentation.benefits.map((benefit, idx) => (
                  <div
                    key={`${benefit}-${idx}`}
                    className="flex items-center gap-2.5 rounded-xl bg-[#F1E5F7] px-3 py-2.5"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7B16A5] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    <span className="min-w-0 break-words text-xs font-semibold text-[#222222]">
                      {benefit}
                    </span>
                  </div>
                ))}
              </div>

              {/* Dynamic Shopify Variant Selector (When product has > 1 variant) */}
              {productData.variants.length > 1 && (
                <div className="rounded-2xl bg-[#FCE4F1]/50 p-3.5">
                  <p className="text-xs font-bold tracking-wide uppercase text-[#650A8F]">
                    Select Option
                    {selectedVariant?.title ? (
                      <span className="ml-2 font-semibold normal-case text-[#222222]">
                        — {selectedVariant.title}
                      </span>
                    ) : null}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {productData.variants.map((variant) => {
                      const isActive = variant.id === selectedVariant?.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={!variant.availableForSale}
                          onClick={() => handleSelectVariant(variant)}
                          className={`min-h-[40px] max-w-full rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors break-words ${
                            isActive
                              ? 'bg-[#650A8F] text-white shadow-xs'
                              : 'border border-[#E2C9EE] bg-white text-[#222222] hover:border-[#7B16A5] hover:bg-[#F1E5F7]'
                          } disabled:opacity-40`}
                        >
                          {variant.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Locked Bundle Selection Summary (prevents accidental quantity mismatch) */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F1E5F7]/75 px-4 py-2.5 text-xs">
                <div>
                  <span className="font-bold uppercase tracking-wider text-[#650A8F]">
                    Selected Offer: {selectedBundle.badgeText}
                  </span>
                  <p className="text-[11px] text-[#555555]">
                    Adds exact {selectedQuantity}{' '}
                    {selectedQuantity === 1 ? 'item' : 'units in total'} to your Shopify cart
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <span className="font-extrabold text-[#222222]">
                    {formatMoney(bundlePayCents, currencyCode)}
                  </span>
                  {bundleValueCents > bundlePayCents && (
                    <span className="ml-1.5 text-[11px] text-[#777777] line-through">
                      {formatMoney(bundleValueCents, currencyCode)}
                    </span>
                  )}
                </div>
              </div>

              {/* Stock Availability & Shipping Policy Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#F1E5F7] py-2.5 text-xs">
                <div className="flex items-center gap-2 font-medium text-[#222222]">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isAvailable ? 'bg-[#20A45A]' : 'bg-[#999999]'
                    }`}
                  />
                  <span>{isAvailable ? 'In Stock — Available to Order' : 'Currently Out of Stock'}</span>
                </div>

                <a
                  href="/pages/shipping-policy"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onNavigateShipping();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-[#222222] hover:text-[#7B16A5]"
                >
                  <Globe className="h-3.5 w-3.5 text-[#7B16A5]" />
                  <span>Shipping &amp; Delivery Policy</span>
                </a>
              </div>

              {actionError && (
                <p className="rounded-xl border border-[#D9008F]/30 bg-[#FCE4F1] px-4 py-3 text-xs font-medium text-[#650A8F]">
                  {actionError}
                </p>
              )}

              {/* Large Rounded Coral-Pink ADD TO CART CTA + Secondary Buy Now */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!isAvailable || isAdding || isBuying}
                  onClick={handleAddClick}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full border border-[#F6BEB3]/45 bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] px-6 py-4 text-sm font-bold tracking-[0.12em] uppercase text-white shadow-[0_10px_24px_rgba(217,56,90,0.28)] transition-all duration-150 hover:from-[#BC2848] hover:via-[#C92D51] hover:to-[#D9385A] hover:shadow-[0_12px_28px_rgba(188,40,72,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] disabled:opacity-45"
                >
                  {isAdding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShoppingBag className="h-4 w-4" />
                  )}
                  <span>
                    {!isAvailable
                      ? 'Sold Out'
                      : isAdding
                        ? 'Adding to Cart...'
                        : `ADD TO CART · ${selectedQuantity} ${
                            selectedQuantity === 1 ? 'ITEM' : 'UNITS'
                          } · ${formatMoney(bundlePayCents, currencyCode)}`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!isAvailable || isAdding || isBuying}
                  onClick={handleBuyClick}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#D9385A] bg-gradient-to-r from-[#FFF0F3] to-[#FFEBE4] px-6 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-[#A8284B] transition-all duration-150 hover:from-[#FCE4F1] hover:to-[#FFE0D6] hover:text-[#8E1E3E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] disabled:opacity-45"
                >
                  {isBuying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isBuying ? 'Opening Checkout...' : 'Buy Now — Secure Checkout'}</span>
                </button>
              </div>

              {/* Featured Approved Customer Review Spotlight (Right Below CTA) */}
              {featuredReview ? (
                <div className="flex items-start gap-3 rounded-2xl bg-[#FCE4F1]/55 p-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7B16A5] text-xs font-bold text-white">
                    {getInitials(featuredReview.authorName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs italic leading-relaxed text-[#222222]">
                      &ldquo;{featuredReview.body}&rdquo;
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-[#555555]">
                        {featuredReview.authorName} · {featuredReview.countryName}
                      </span>
                      {renderStars(featuredReview.rating, 'h-3 w-3')}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FCE4F1]/55 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7B16A5] text-xs font-bold text-white">
                      L
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#222222]">
                        Tried this {STORE_CONFIG.brandName} essential?
                      </p>
                      <p className="text-[11px] text-[#555555]">
                        Share your honest feedback with fellow shoppers.
                      </p>
                    </div>
                  </div>
                  <a
                    href="#customer-reviews"
                    onClick={(e) => {
                      e.preventDefault();
                      document
                        .getElementById('customer-reviews')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#650A8F] shadow-2xs hover:bg-[#F1E5F7]"
                  >
                    Write Review
                  </a>
                </div>
              )}

              {/* "See It In Action:" Demonstration Images & Videos Strip */}
              {(shopifyVideos.length > 0 || galleryImages.length > 0) && (
                <div className="pt-1">
                  <p className="mb-2.5 text-xs font-bold text-[#222222]">See It In Action:</p>
                  <div className="grid grid-cols-4 gap-2">
                    {shopifyVideos.slice(0, 2).map((vid) => (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => setDemoModal({ kind: 'video', item: vid })}
                        aria-label={`Play ${vid.alt}`}
                        className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-[#F1E5F7] bg-[#F1E5F7]"
                      >
                        {vid.previewImageUrl || activeImage?.src ? (
                          <img
                            src={vid.previewImageUrl || activeImage?.src}
                            alt={vid.alt}
                            width={180}
                            height={225}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : null}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#650A8F]/90 text-white shadow-md">
                            <Play className="ml-0.5 h-4 w-4 fill-white" />
                          </span>
                        </span>
                      </button>
                    ))}

                    {galleryImages
                      .slice(0, Math.max(0, 4 - Math.min(2, shopifyVideos.length)))
                      .map((img, idx) => {
                        const demoAlt = `${productData.title.split(/\s*[,|–—]\s*/)[0]} in-use demonstration preview ${idx + 1} — ${STORE_CONFIG.brandName}`;
                        return (
                          <button
                            key={`demo-${img.id}`}
                            type="button"
                            onClick={() =>
                              setDemoModal({
                                kind: 'image',
                                src: img.src,
                                alt: demoAlt,
                              })
                            }
                            aria-label={`Enlarge demonstration image ${idx + 1}`}
                            className="group aspect-[4/5] overflow-hidden rounded-xl border border-[#F1E5F7] bg-[#F1E5F7]"
                          >
                            <img
                              src={img.src}
                              alt={demoAlt}
                              width={180}
                              height={225}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ADDITIONAL PRODUCT DETAILS & SPECIFICATIONS BELOW MAIN CARD */}
        <section className="mt-8 rounded-3xl border border-[#F1E5F7] bg-white p-6 shadow-[0_10px_30px_rgba(101,10,143,0.06)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E5F7] pb-4">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] uppercase text-[#D9008F]">
                About This Product
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#222222] sm:text-3xl">
                Product Details &amp; Specifications
              </h2>
            </div>
            <span className="rounded-full bg-[#F1E5F7] px-3.5 py-1.5 text-xs font-semibold text-[#650A8F]">
              {isAvailable ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 text-sm leading-relaxed text-[#333333] lg:col-span-7">
              {(() => {
                const meaningfulParagraphs = presentation.proseParagraphs.filter(
                  (para) =>
                    para.trim().toLowerCase() !== productData.title.trim().toLowerCase()
                );
                if (meaningfulParagraphs.length > 0) {
                  return meaningfulParagraphs.map((para, idx) => <p key={idx}>{para}</p>);
                }
                return (
                  <div className="space-y-3">
                    <p>
                      <strong className="font-semibold text-[#222222]">
                        {productData.title}
                      </strong>{' '}
                      is curated by{' '}
                      {productData.vendor &&
                      !/^(qevira|maison\s+lumi[eè]re)$/i.test(productData.vendor)
                        ? productData.vendor
                        : STORE_CONFIG.brandName}{' '}
                      to bring reliable daily performance and elevated self-care into your routine.
                    </p>
                    <p>
                      Key highlights include{' '}
                      <span className="font-medium text-[#650A8F]">
                        {presentation.benefits.join(', ')}
                      </span>
                      . Fulfilled directly via {STORE_CONFIG.brandName}&rsquo;s Shopify store across our supported
                      international destinations.
                    </p>
                  </div>
                );
              })()}
            </div>

            <div className="rounded-2xl bg-[#F1E5F7]/75 p-5 lg:col-span-5">
              <h3 className="text-xs font-bold tracking-[0.14em] uppercase text-[#650A8F]">
                Product Specifications
              </h3>
              <dl className="mt-3 divide-y divide-[#E4CEEF] text-xs">
                {presentation.specs.map((spec, idx) => (
                  <div
                    key={`${spec.label}-${idx}`}
                    className="flex items-start justify-between gap-4 py-2.5"
                  >
                    <dt className="font-semibold text-[#555555]">{spec.label}</dt>
                    <dd className="text-right font-semibold text-[#222222]">{spec.value}</dd>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="font-semibold text-[#555555]">Availability</dt>
                  <dd className="font-bold text-[#20A45A]">
                    {isAvailable ? 'In Stock' : 'Sold Out'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="font-semibold text-[#555555]">Shipping Markets</dt>
                  <dd className="text-right font-semibold text-[#222222]">
                    USA, UK, UAE, Australia, Singapore, Canada
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <CustomerReviewsSection
          productId={productData.id}
          productHandle={productData.handle}
          productTitle={productData.title}
          defaultCountryCode={countryCode}
        />
      </div>

      {/* Product Demonstration Media Lightbox Modal */}
      {demoModal && (
        <div
          onClick={() => setDemoModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Product demonstration preview"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[#F1E5F7] bg-white p-4 shadow-2xl sm:p-6"
          >
            <button
              type="button"
              onClick={() => setDemoModal(null)}
              aria-label="Close demonstration preview"
              className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E5F7] text-[#650A8F] hover:bg-[#FCE4F1]"
            >
              <X className="h-5 w-5" />
            </button>

            {demoModal.kind === 'image' ? (
              <div className="flex flex-col items-center">
                <img
                  src={demoModal.src}
                  alt={demoModal.alt}
                  referrerPolicy="no-referrer"
                  className="max-h-[72vh] w-full rounded-2xl bg-[#F1E5F7]/50 object-contain"
                />
                <p className="mt-3 text-center text-xs font-medium text-[#555555]">
                  {demoModal.alt}
                </p>
              </div>
            ) : demoModal.item.type === 'video' ? (
              <video
                src={demoModal.item.src}
                poster={demoModal.item.previewImageUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[72vh] w-full rounded-2xl bg-black"
              />
            ) : (
              <iframe
                src={demoModal.item.src}
                title={demoModal.item.alt}
                allow="autoplay; fullscreen"
                className="aspect-video w-full rounded-2xl border-0"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
