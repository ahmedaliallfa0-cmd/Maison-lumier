import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { STORE_CONFIG } from '../config/storeConfig';
import type { PageRoute } from './Footer';

interface HeaderProps {
  cartCount: number;
  onNavigateHome: () => void;
  onNavigateShop: () => void;
  onNavigateRoute: (route: PageRoute) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
}

export function Header({
  cartCount,
  onNavigateHome,
  onNavigateShop,
  onNavigateRoute,
  onOpenSearch,
  onOpenCart,
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileMenuOpen]);

  const navItems: Array<{ label: string; href: string; action: () => void }> = [
    { label: 'Shop', href: '/#catalog-grid', action: onNavigateShop },
    { label: 'About', href: '/pages/about-us', action: () => onNavigateRoute('about') },
    {
      label: 'Shipping',
      href: '/pages/shipping-policy',
      action: () => onNavigateRoute('shipping-delivery'),
    },
    { label: 'FAQ', href: '/pages/faq', action: () => onNavigateRoute('faq') },
    { label: 'Contact', href: '/pages/contact-us', action: () => onNavigateRoute('contact') },
  ];

  const mobilePolicyItems: Array<{ label: string; href: string; route: PageRoute }> = [
    { label: 'Privacy Policy', href: '/pages/privacy-policy', route: 'privacy' },
    { label: 'Terms & Conditions', href: '/pages/terms-and-conditions', route: 'terms' },
    { label: 'Refund & Return Policy', href: '/pages/refund-policy', route: 'refund' },
    { label: 'Customer Account / Sign In', href: '/account/login', route: 'signin' },
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#F2DADF] bg-[#FFF9F7]/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-3.5 lg:gap-8">
        {/* Left: Mobile Menu Toggle (mobile/tablet) + Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-store-menu"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#24171D] transition-colors hover:bg-[#FDECEF] hover:text-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] md:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5 stroke-[1.75]" />
            ) : (
              <Menu className="h-5 w-5 stroke-[1.75]" />
            )}
          </button>

          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                setIsMobileMenuOpen(false);
                onNavigateHome();
              }
            }}
            className="font-display text-2xl font-semibold tracking-[0.22em] text-[#24171D] transition-colors duration-150 hover:text-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9385A] sm:text-3xl whitespace-nowrap shrink-0"
          >
            {STORE_CONFIG.brandName}
          </a>
        </div>

        {/* Center: Clean Single-Line Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-xs font-semibold tracking-[0.14em] uppercase text-[#5B4650]"
        >
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  item.action();
                }
              }}
              className="whitespace-nowrap shrink-0 py-2 transition-colors hover:text-[#D9385A] hover:underline hover:decoration-[#D9385A] hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9385A]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Search, Account (desktop), and Shopping Bag */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={`Search ${STORE_CONFIG.brandName} products`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#24171D] transition-colors duration-150 hover:bg-[#FDECEF] hover:text-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A]"
          >
            <Search className="h-5 w-5 stroke-[1.6]" />
          </button>

          <a
            href="/account/login"
            rel="nofollow"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                setIsMobileMenuOpen(false);
                onNavigateRoute('signin');
              }
            }}
            aria-label="Customer account sign in"
            className="hidden h-11 w-11 items-center justify-center rounded-full text-[#24171D] transition-colors duration-150 hover:bg-[#FDECEF] hover:text-[#D9385A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] sm:flex"
          >
            <User className="h-5 w-5 stroke-[1.6]" />
          </a>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#F0D3DA] bg-white px-3.5 text-xs font-semibold tracking-wider uppercase text-[#24171D] transition-colors duration-150 hover:border-[#D9385A] hover:bg-[#FFF0F3] hover:text-[#A8284B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9385A] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4 stroke-[1.75]" />
            <span className="tabular-nums">{cartCount}</span>
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <nav
          id="mobile-store-menu"
          aria-label="Mobile navigation"
          className="border-t border-[#F2DADF] bg-[#FFFBF8] px-4 py-4 shadow-md md:hidden"
        >
          <div className="space-y-1">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    setIsMobileMenuOpen(false);
                    item.action();
                  }
                }}
                className="flex min-h-[44px] items-center border-b border-[#F5E5E9] px-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#24171D] hover:text-[#D9385A]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="mt-3 space-y-1">
            <p className="px-2 pt-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#8F7A84]">
              Policies &amp; Account
            </p>
            {mobilePolicyItems.map((item) => (
              <a
                key={item.route}
                href={item.href}
                rel={item.route === 'signin' ? 'nofollow' : undefined}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    setIsMobileMenuOpen(false);
                    onNavigateRoute(item.route);
                  }
                }}
                className="flex min-h-[44px] items-center px-2 text-xs font-medium text-[#5B4650] hover:text-[#D9385A]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
