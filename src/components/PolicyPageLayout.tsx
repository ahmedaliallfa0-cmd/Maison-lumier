import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PageRoute } from './Footer';

interface PolicyPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  children: ReactNode;
}

const POLICY_TABS: Array<{ route: PageRoute; href: string; label: string }> = [
  { route: 'privacy', href: '/pages/privacy-policy', label: 'Privacy Policy' },
  { route: 'terms', href: '/pages/terms-and-conditions', label: 'Terms & Conditions' },
  { route: 'shipping-delivery', href: '/pages/shipping-policy', label: 'Shipping & Delivery' },
  { route: 'refund', href: '/pages/refund-policy', label: 'Refund & Return Policy' },
  { route: 'faq', href: '/pages/faq', label: 'FAQ' },
  { route: 'contact', href: '/pages/contact-us', label: 'Contact Us' },
  { route: 'about', href: '/pages/about-us', label: 'About Us' },
];

export function PolicyPageLayout({
  eyebrow,
  title,
  subtitle,
  currentRoute,
  onNavigate,
  children,
}: PolicyPageLayoutProps) {
  return (
    <main className="w-full bg-[#FFFBF8] text-[#24171D]">
      <div className="w-full border-b border-[#F2DADF] bg-gradient-to-br from-[#FCEEF2] via-[#FAF1F6] to-[#FFF4EE]">
        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigate('home');
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#5B4650] transition-colors hover:text-[#D9385A]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </a>

          <p className="mt-5 text-xs font-semibold tracking-[0.18em] uppercase text-[#A8284B]">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#24171D] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#5B4650] sm:text-base">
            {subtitle}
          </p>

          <nav
            aria-label="Store policies navigation"
            className="mt-7 flex flex-wrap gap-2 border-t border-[#F0D3DA] pt-5"
          >
            {POLICY_TABS.map((tab) => {
              const active = currentRoute === tab.route;
              return (
                <a
                  key={tab.route}
                  href={tab.href}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onNavigate(tab.route);
                    }
                  }}
                  className={`inline-flex min-h-[40px] items-center rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                    active
                      ? 'border-[#D9385A] bg-[#D9385A] text-white'
                      : 'border-[#E8D0DA] bg-white/90 text-[#24171D] hover:border-[#D9385A] hover:text-[#A8284B]'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
        <div className="space-y-8">{children}</div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#F2DADF] pt-8">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigate('home');
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#D9385A] bg-white px-6 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#A8284B] transition-colors hover:bg-[#FCEEF2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Homepage</span>
          </a>

          {currentRoute !== 'contact' && (
            <a
              href="/pages/contact-us"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('contact');
                }
              }}
              className="inline-flex min-h-[44px] items-center rounded-full bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase text-white shadow-sm transition-all hover:from-[#BC2848] hover:to-[#D9385A]"
            >
              Contact Customer Support
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
