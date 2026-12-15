import { ArrowDown } from 'lucide-react';
import { useState } from 'react';
import heroLifestyleImg from '../assets/images/hero_skincare_lifestyle_1795264830160.jpg';
import { STORE_CONFIG } from '../config/storeConfig';

interface HeroSectionProps {
  onShopClick: () => void;
}

export function HeroSection({ onShopClick }: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section className="w-full bg-gradient-to-br from-[#FFF1F3] via-[#FFE6DF] to-[#FCE4F1]">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-14 lg:py-18">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 w-full lg:col-span-6">
            <div className="overflow-hidden border border-[#F3C9D1] bg-white p-2 shadow-[0_14px_36px_rgba(217,56,90,0.08)] sm:p-3">
              {!imageError ? (
                <div className="overflow-hidden bg-[#FFF5F2]">
                  <img
                    src={heroLifestyleImg}
                    alt="Woman gently applying facial serum to her cheek with a glass dropper for naturally radiant skin — LUMIRE skincare ritual"
                    width={1200}
                    height={900}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="aspect-[4/3] w-full object-cover object-center"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-[#FFF1F3] via-[#FFE6DF] to-[#FCE4F1] px-6 text-center">
                  <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#C2355D]">
                    {STORE_CONFIG.brandName}
                  </p>
                  <p className="mt-2 font-display text-2xl italic text-[#5B4650]">
                    {STORE_CONFIG.tagline}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex min-w-0 w-full flex-col items-start lg:col-span-6">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#C2355D]">
              {STORE_CONFIG.hero.eyebrow}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#24171D] [text-wrap:balance] sm:text-5xl">
              {STORE_CONFIG.hero.headline}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#5B4650]">
              {STORE_CONFIG.hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onShopClick}
                className="inline-flex min-h-[48px] items-center gap-3 border border-[#D9385A] bg-[#D9385A] px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-white shadow-[0_10px_24px_rgba(217,56,90,0.24)] transition-colors duration-150 hover:border-[#BC2848] hover:bg-[#BC2848] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A]"
              >
                <span>{STORE_CONFIG.hero.ctaLabel}</span>
                <ArrowDown className="h-4 w-4 stroke-[1.75]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
