import { Check, Sparkles, Tag } from 'lucide-react';
import { formatMoney } from '../config/storeConfig';
import type { BundleOfferTier } from '../types/shopify';

export interface BundleOptionSpec {
  tier: BundleOfferTier;
  optionHeading: string;
  quantity: 1 | 3;
  payMultiplier: 1 | 2;
  valueMultiplier: 1 | 3;
  receivesLabel: string;
  badgeText: string;
  bestValueBadge?: string;
  discountBadge?: string;
}

export const BUNDLE_OFFER_OPTIONS: BundleOptionSpec[] = [
  {
    tier: 'buy1',
    optionHeading: 'OPTION 1: BUY 1',
    quantity: 1,
    payMultiplier: 1,
    valueMultiplier: 1,
    receivesLabel: '1 product',
    badgeText: 'SINGLE ITEM',
  },
  {
    tier: 'b2g1',
    optionHeading: 'OPTION 2: BUY 2, GET 1 FREE',
    quantity: 3,
    payMultiplier: 2,
    valueMultiplier: 3,
    receivesLabel: '3 units in total (2 paid + 1 free)',
    badgeText: 'BUY 2, GET 1 FREE',
    bestValueBadge: 'BEST VALUE',
    discountBadge: '33% OFF',
  },
];

export function getBundleSpec(tier: BundleOfferTier): BundleOptionSpec {
  return BUNDLE_OFFER_OPTIONS.find((o) => o.tier === tier) || BUNDLE_OFFER_OPTIONS[0];
}

interface BundleOffersSelectorProps {
  selectedTier: BundleOfferTier;
  onSelectTier: (tier: BundleOfferTier) => void;
  unitPriceCents: number;
  currencyCode: string;
  disabled?: boolean;
}

export function BundleOffersSelector({
  selectedTier,
  onSelectTier,
  unitPriceCents,
  currencyCode,
  disabled = false,
}: BundleOffersSelectorProps) {
  return (
    <div className="rounded-2xl border border-[#E7CEF2] bg-gradient-to-b from-[#FAF3FD] via-[#FFF9FC] to-[#FCE4F1]/65 p-3.5 shadow-2xs sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7B16A5] text-white">
            <Tag className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-xs font-extrabold tracking-[0.09em] uppercase text-[#650A8F] sm:text-[13px]">
            SPECIAL BUNDLE OFFERS – BUY MORE, SAVE MORE!
          </h2>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Special bundle offers"
        className="space-y-2.5"
      >
        {BUNDLE_OFFER_OPTIONS.map((opt) => {
          const isSelected = selectedTier === opt.tier;
          const isBestValue = opt.tier === 'b2g1';
          const payCents = unitPriceCents * opt.payMultiplier;
          const originalValueCents = unitPriceCents * opt.valueMultiplier;
          const savingsCents = Math.max(0, originalValueCents - payCents);

          return (
            <button
              key={opt.tier}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectTier(opt.tier)}
              className={`relative block w-full rounded-2xl border-2 p-3 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B16A5] disabled:opacity-50 sm:p-3.5 ${
                isSelected
                  ? 'border-[#7B16A5] bg-white shadow-[0_8px_22px_rgba(123,22,165,0.16)] ring-2 ring-[#D9008F]/20'
                  : isBestValue
                    ? 'border-[#D9008F]/45 bg-gradient-to-r from-white via-[#FFF7FB] to-[#FCE4F1]/60 hover:border-[#7B16A5]/70'
                    : 'border-[#E7D4F2] bg-white/95 hover:border-[#7B16A5]/60 hover:bg-white'
              }`}
            >
              {/* Top Badges Row */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {opt.bestValueBadge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7B16A5] to-[#D9008F] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase text-white shadow-2xs">
                      <Sparkles className="h-2.5 w-2.5" />
                      {opt.bestValueBadge}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${
                      opt.tier === 'buy1'
                        ? 'bg-[#F1E5F7] text-[#650A8F]'
                        : 'bg-[#FCE4F1] text-[#A8006E]'
                    }`}
                  >
                    {opt.badgeText}
                  </span>
                </div>

                {opt.discountBadge && (
                  <span className="rounded-full bg-[#D9008F] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase text-white">
                    {opt.discountBadge}
                  </span>
                )}
              </div>

              {/* Main Content Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  {/* Selection Radio Indicator */}
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isSelected
                        ? 'border-[#7B16A5] bg-[#7B16A5] text-white'
                        : 'border-[#C8A8DC] bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs font-extrabold tracking-wide text-[#222222] sm:text-sm">
                      {opt.optionHeading}
                    </p>
                    <p className="mt-0.5 text-xs text-[#555555]">
                      Receives:{' '}
                      <strong className="font-bold text-[#222222]">
                        {opt.receivesLabel}
                      </strong>
                    </p>

                    {savingsCents > 0 ? (
                      <p className="mt-1 inline-block rounded-md bg-[#20A45A]/12 px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[#177E44]">
                        YOU SAVE {formatMoney(savingsCents, currencyCode)}!
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] font-medium text-[#666666]">
                        Savings: {formatMoney(0, currencyCode)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Price & Original Strikethrough Column */}
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-base font-extrabold text-[#222222] sm:text-lg">
                    {formatMoney(payCents, currencyCode)}
                  </p>
                  {savingsCents > 0 ? (
                    <p className="text-xs font-medium text-[#777777] line-through">
                      {formatMoney(originalValueCents, currencyCode)}
                    </p>
                  ) : (
                    <p className="text-[11px] font-medium text-[#777777]">
                      Orig. {formatMoney(originalValueCents, currencyCode)}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
