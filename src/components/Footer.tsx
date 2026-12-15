import { STORE_CONFIG } from '../config/storeConfig';

export type PageRoute =
  | 'home'
  | 'signin'
  | 'shipping'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'shipping-delivery'
  | 'refund'
  | 'contact'
  | 'faq';

interface FooterProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ currentRoute, onNavigate }: FooterProps) {
  const complianceLinks: Array<{ route: PageRoute; href: string; label: string }> = [
    { route: 'privacy', href: '/pages/privacy-policy', label: 'Privacy Policy' },
    { route: 'terms', href: '/pages/terms-and-conditions', label: 'Terms & Conditions' },
    { route: 'shipping-delivery', href: '/pages/shipping-policy', label: 'Shipping & Delivery' },
    { route: 'refund', href: '/pages/refund-policy', label: 'Refund & Return Policy' },
    { route: 'contact', href: '/pages/contact-us', label: 'Contact Us' },
  ];

  const storeLinks: Array<{ route: PageRoute; href: string; label: string }> = [
    { route: 'about', href: '/pages/about-us', label: 'About Us' },
    { route: 'faq', href: '/pages/faq', label: 'FAQ' },
    { route: 'signin', href: '/account/login', label: 'Sign In' },
  ];

  return (
    <footer className="w-full border-t border-[#F0D3DA] bg-gradient-to-r from-[#FCEEF2] via-[#FAF1F6] to-[#FCEEEB]">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
        <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:items-start md:text-left">
          <div className="space-y-1.5">
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('home');
                }
              }}
              className="font-display text-2xl font-semibold tracking-[0.2em] text-[#24171D] transition-colors hover:text-[#D9385A]"
            >
              {STORE_CONFIG.brandName}
            </a>
            <p className="text-xs text-[#6B5560]">
              Operated by {STORE_CONFIG.policies.ownerName} · {STORE_CONFIG.policies.businessLocation} ·{' '}
              <a
                href={`mailto:${STORE_CONFIG.policies.supportEmail}`}
                className="underline underline-offset-4 hover:text-[#D9385A]"
              >
                {STORE_CONFIG.policies.supportEmail}
              </a>
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-col items-center gap-2 md:items-end"
          >
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 md:justify-end">
              {complianceLinks.map((item) => {
                const active =
                  currentRoute === item.route ||
                  (currentRoute === 'shipping' && item.route === 'shipping-delivery');
                return (
                  <a
                    key={item.route}
                    href={item.href}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onNavigate(item.route);
                      }
                    }}
                    className={`inline-flex min-h-[44px] items-center whitespace-nowrap text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                      active
                        ? 'text-[#D9385A] underline decoration-[#D9385A] underline-offset-8'
                        : 'text-[#24171D] hover:text-[#D9385A]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 md:justify-end">
              {storeLinks.map((item) => {
                const active = currentRoute === item.route;
                return (
                  <a
                    key={item.route}
                    href={item.href}
                    rel={item.route === 'signin' ? 'nofollow' : undefined}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onNavigate(item.route);
                      }
                    }}
                    className={`inline-flex min-h-[44px] items-center whitespace-nowrap text-xs font-medium tracking-[0.12em] uppercase transition-colors ${
                      active
                        ? 'text-[#D9385A] underline decoration-[#D9385A] underline-offset-8'
                        : 'text-[#5B4650] hover:text-[#D9385A]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </nav>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-[#F0D3DA]/75 pt-5 text-center text-xs text-[#6B5560] sm:flex-row sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} {STORE_CONFIG.brandName}. Operated by {STORE_CONFIG.policies.ownerName} ({STORE_CONFIG.policies.businessLocation}).
          </p>
          <p>
            WhatsApp:{' '}
            <a
              href={STORE_CONFIG.policies.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-4 hover:text-[#D9385A]"
            >
              {STORE_CONFIG.policies.supportWhatsapp}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
