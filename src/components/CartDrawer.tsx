import {
  Check,
  Copy,
  Lock,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatMoney, STORE_CONFIG } from '../config/storeConfig';
import {
  isEmbeddedInFrame,
  isValidShopifyCheckoutUrl,
  redirectToShopifyCheckout,
} from '../services/shopifyClient';
import type { MarketCountryCode, ShopifyCart, ShopifyCartLine } from '../types/shopify';

interface GroupedCartItem {
  variantId: string;
  lineIds: string[];
  primaryLineId: string;
  productTitle: string;
  variantTitle: string;
  image?: ShopifyCartLine['image'];
  unitPriceCents: number;
  currencyCode: string;
  totalQuantity: number;
  rawSubtotalCents: number;
  totalLineCents: number;
  totalDiscountCents: number;
  bundleLabel?: string;
}

function groupCartLines(lines: ShopifyCartLine[]): GroupedCartItem[] {
  const groups = new Map<string, GroupedCartItem>();

  for (const line of lines) {
    const key = line.variantId || line.id;
    const bundleAttr = line.attributes?.find((a) => a.key === 'Bundle Offer')?.value;
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
        variantId: line.variantId,
        lineIds: [line.id],
        primaryLineId: line.id,
        productTitle: line.productTitle,
        variantTitle: line.variantTitle,
        image: line.image,
        unitPriceCents: line.unitPriceCents,
        currencyCode: line.currencyCode,
        totalQuantity: line.quantity,
        rawSubtotalCents: line.unitPriceCents * line.quantity,
        totalLineCents: line.lineTotalCents,
        totalDiscountCents: line.discountAmountCents,
        bundleLabel: bundleAttr,
      });
    } else {
      existing.lineIds.push(line.id);
      existing.totalQuantity += line.quantity;
      existing.rawSubtotalCents += line.unitPriceCents * line.quantity;
      existing.totalLineCents += line.lineTotalCents;
      existing.totalDiscountCents += line.discountAmountCents;
      if (!existing.bundleLabel && bundleAttr) {
        existing.bundleLabel = bundleAttr;
      }
      if (!existing.image && line.image) {
        existing.image = line.image;
      }
    }
  }

  return Array.from(groups.values());
}

interface CartDrawerProps {
  isOpen: boolean;
  cart: ShopifyCart | null;
  countryCode: MarketCountryCode;
  isUpdating: boolean;
  errorMessage: string | null;
  confirmationMessage: string | null;
  checkoutHandoffUrl: string | null;
  onClose: () => void;
  onChangeCountry: (country: MarketCountryCode) => void;
  onUpdateGroupedQuantity: (lineIds: string[], nextQuantity: number) => Promise<void>;
  onRemoveLines: (lineIds: string[]) => Promise<void>;
}

export function CartDrawer({
  isOpen,
  cart,
  countryCode,
  isUpdating,
  errorMessage,
  confirmationMessage,
  checkoutHandoffUrl,
  onClose,
  onChangeCountry,
  onUpdateGroupedQuantity,
  onRemoveLines,
}: CartDrawerProps) {
  const [isOpeningCheckout, setIsOpeningCheckout] = useState(false);
  const [localCheckoutError, setLocalCheckoutError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const lines = cart?.lines || [];
  const groupedItems = useMemo(() => groupCartLines(lines), [lines]);

  if (!isOpen) return null;

  const totalQuantity = cart?.totalQuantity || 0;
  const activeCheckoutUrl =
    (isValidShopifyCheckoutUrl(checkoutHandoffUrl) && checkoutHandoffUrl) ||
    (isValidShopifyCheckoutUrl(cart?.checkoutUrl) && cart?.checkoutUrl) ||
    null;
  const inEmbeddedPreview = isEmbeddedInFrame();
  const displayError = localCheckoutError || errorMessage;

  function handleStandaloneCheckout() {
    setLocalCheckoutError(null);
    if (!activeCheckoutUrl) {
      setLocalCheckoutError(
        'Checkout link is unavailable right now. Please refresh your bag and try again.'
      );
      return;
    }

    setIsOpeningCheckout(true);
    try {
      redirectToShopifyCheckout(activeCheckoutUrl);
    } catch (err) {
      setLocalCheckoutError(
        err instanceof Error ? err.message : 'Unable to open secure checkout.'
      );
      setIsOpeningCheckout(false);
    }
  }

  async function handleCopyCheckoutUrl() {
    if (!activeCheckoutUrl) return;
    try {
      await navigator.clipboard.writeText(activeCheckoutUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setLocalCheckoutError('Unable to copy automatically. Tap Continue to Secure Checkout above.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <button
        type="button"
        aria-label="Close bag backdrop"
        onClick={onClose}
        className="flex-1 cursor-default"
      />

      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DED2] bg-[#FAF8F5] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#111111] stroke-[1.5]" />
            <h2 className="font-display text-2xl font-semibold text-[#111111]">
              Your Bag (<span className="tabular-nums">{totalQuantity}</span>)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {lines.length > 0 && (
              <button
                type="button"
                disabled={isUpdating || isOpeningCheckout}
                onClick={() => onRemoveLines(lines.map((l) => l.id))}
                className="min-h-[36px] px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6D6C68] underline underline-offset-4 hover:text-[#A8284B] disabled:opacity-40"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shopping bag"
              className="flex h-11 w-11 items-center justify-center text-[#111111] hover:opacity-70"
            >
              <X className="h-5 w-5 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {confirmationMessage && (
          <div className="flex items-center gap-2.5 border-b border-[#E6DED2] bg-[#F7F1E6] px-6 py-3 text-xs font-medium text-[#6B5027]">
            <Check className="h-4 w-4 shrink-0 text-[#8F6F3D]" />
            <span>{confirmationMessage}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {displayError && (
            <p className="mb-4 border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {displayError}
            </p>
          )}

          {groupedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <p className="font-display text-2xl font-medium text-[#111111]">
                Your bag is currently empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#6D6C68]">
                Explore our collection to add self-care essentials to your bag.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[44px] border border-[#111111] bg-[#FAF8F5] px-6 py-3 text-xs font-semibold tracking-wider uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                Return to Store
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedItems.map((group) => (
                <div
                  key={group.variantId || group.primaryLineId}
                  className="flex gap-4 border-b border-[#E6DED2] pb-6"
                >
                  {group.image ? (
                    <img
                      src={group.image.src}
                      alt={group.image.alt || `${group.productTitle} — ${STORE_CONFIG.brandName}`}
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 shrink-0 border border-[#E6DED2] bg-[#FAF8F5] object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-[#E6DED2] bg-[#FAF8F5] px-1 text-center text-[10px] uppercase tracking-wider text-[#6D6C68]">
                      {STORE_CONFIG.brandName}
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="break-words font-display text-lg font-semibold leading-snug text-[#111111]">
                          {group.productTitle}
                        </h3>
                        <button
                          type="button"
                          disabled={isUpdating || isOpeningCheckout}
                          onClick={() => onRemoveLines(group.lineIds)}
                          aria-label={`Remove ${group.productTitle} from bag`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center text-[#6D6C68] hover:text-[#111111] disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {group.variantTitle && group.variantTitle !== 'Default Title' && (
                        <p className="mt-0.5 text-xs text-[#6D6C68]">{group.variantTitle}</p>
                      )}
                      {group.bundleLabel && (
                        <p className="mt-1 inline-block rounded-full bg-[#FCE4F1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A8006E]">
                          {group.bundleLabel}
                        </p>
                      )}
                      <p className="mt-1 text-xs tabular-nums text-[#6D6C68]">
                        {formatMoney(group.unitPriceCents, group.currencyCode)} each
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D8CFC1]">
                        <button
                          type="button"
                          disabled={isUpdating || isOpeningCheckout}
                          onClick={() =>
                            group.totalQuantity <= 1
                              ? onRemoveLines(group.lineIds)
                              : onUpdateGroupedQuantity(group.lineIds, group.totalQuantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#FAF8F5] disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center text-sm font-medium tabular-nums">
                          {group.totalQuantity}
                        </span>
                        <button
                          type="button"
                          disabled={isUpdating || isOpeningCheckout}
                          onClick={() =>
                            onUpdateGroupedQuantity(group.lineIds, group.totalQuantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#FAF8F5] disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        {group.totalDiscountCents > 0 && (
                          <span className="mr-1.5 text-xs text-[#8F7A84] line-through">
                            {formatMoney(group.rawSubtotalCents, group.currencyCode)}
                          </span>
                        )}
                        <span className="text-sm font-semibold text-[#111111]">
                          {formatMoney(group.totalLineCents, group.currencyCode)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart && groupedItems.length > 0 && (
          <div className="border-t border-[#E6DED2] bg-[#FAF8F5] px-6 py-5">
            <div className="mb-4">
              <label className="block text-[11px] font-medium tracking-wider uppercase text-[#4A4A48]">
                Shipping Target Market
              </label>
              <select
                value={countryCode}
                disabled={isUpdating || isOpeningCheckout}
                onChange={(e) => onChangeCountry(e.target.value as MarketCountryCode)}
                className="mt-1.5 w-full border border-[#D8CFC1] bg-white px-3 py-2.5 text-xs font-medium text-[#111111] focus:border-[#8F6F3D] focus:outline-none disabled:opacity-50"
              >
                {STORE_CONFIG.shippingMarkets.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.country} ({m.currencyCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#4A4A48]">
                <span>Subtotal</span>
                <span>
                  {formatMoney(
                    cart.discountAmountCents > 0
                      ? cart.originalSubtotalCents
                      : cart.subtotalCents,
                    cart.currencyCode
                  )}
                </span>
              </div>
              {cart.discountAmountCents > 0 && (
                <div className="flex justify-between font-semibold text-[#177E44]">
                  <span>
                    {(() => {
                      const rawLabel = cart.appliedDiscounts?.[0]?.label || '';
                      const hasB2g1Bundle = lines.some((l) =>
                        l.attributes?.some(
                          (a) => a.key === '_bundle_tier' && a.value === 'b2g1'
                        )
                      );
                      if (hasB2g1Bundle && /buy\s*1\s*get\s*1/i.test(rawLabel)) {
                        return 'Shopify Discount (BUY 2, GET 1 FREE)';
                      }
                      return rawLabel
                        ? `Shopify Discount (${rawLabel})`
                        : 'Shopify Discount';
                    })()}
                  </span>
                  <span>-{formatMoney(cart.discountAmountCents, cart.currencyCode)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E6DED2] pt-2.5 text-base font-semibold text-[#111111]">
                <span>Estimated Total</span>
                <span>{formatMoney(cart.totalCents, cart.currencyCode)}</span>
              </div>
            </div>

            {cart.discountAmountCents === 0 &&
              lines.some((l) =>
                l.attributes?.some(
                  (a) => a.key === '_bundle_tier' && a.value === 'b2g1'
                )
              ) && (
                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                  Live Shopify checkout currently reflects full unit pricing because the Buy 2, Get 1 Free automatic discount or discount code is not yet activated in Shopify Admin.
                </p>
              )}

            {inEmbeddedPreview && activeCheckoutUrl && !isUpdating ? (
              <div className="mt-4 space-y-2.5">
                <a
                  href={activeCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 border border-[#F6BEB3]/45 bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-[0_8px_20px_rgba(217,56,90,0.24)] transition-all duration-150 hover:from-[#BC2848] hover:via-[#C92D51] hover:to-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A]"
                >
                  <Lock className="h-3.5 w-3.5 text-[#FFE6DF]" />
                  <span>Continue to Secure Checkout</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyCheckoutUrl}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 border border-[#F0D3DA] bg-white px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#24171D] transition-colors hover:border-[#D9385A] hover:text-[#A8284B]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#D9385A]" />
                      <span>Checkout Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Checkout Link</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isUpdating || isOpeningCheckout || !activeCheckoutUrl}
                onClick={handleStandaloneCheckout}
                className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 border border-[#F6BEB3]/45 bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-[0_8px_20px_rgba(217,56,90,0.24)] transition-all duration-150 hover:from-[#BC2848] hover:via-[#C92D51] hover:to-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] disabled:opacity-50"
              >
                {isUpdating || isOpeningCheckout ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFE6DF]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#FFE6DF]" />
                )}
                <span>
                  {isUpdating
                    ? 'Updating Bag...'
                    : isOpeningCheckout
                      ? 'Opening Secure Checkout...'
                      : 'Continue to Secure Checkout'}
                </span>
              </button>
            )}

            <p className="mt-2.5 text-center text-[11px] text-[#6D6C68]">
              Shipping details and available payment options are displayed on Shopify&apos;s encrypted hosted checkout.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
