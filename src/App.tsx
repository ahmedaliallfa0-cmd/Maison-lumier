import { Globe, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChristmasSaleBanner } from './components/ChristmasSaleBanner';
import { CartDrawer } from './components/CartDrawer';
import { CatalogGridSection } from './components/CatalogGridSection';
import { Footer, type PageRoute } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { SearchOverlay } from './components/SearchOverlay';
import { STORE_CONFIG } from './config/storeConfig';
import { AboutUsPage } from './pages/AboutUsPage';
import { ContactUsPage } from './pages/ContactUsPage';
import { FaqPage } from './pages/FaqPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { RefundReturnPolicyPage } from './pages/RefundReturnPolicyPage';
import { ShippingDeliveryPolicyPage } from './pages/ShippingDeliveryPolicyPage';
import { SignInAccountPage } from './pages/SignInAccountPage';
import { TermsConditionsPage } from './pages/TermsConditionsPage';
import {
  addShopifyCartLines,
  createShopifyCart,
  getShopifyCart,
  redirectToShopifyCheckout,
  removeShopifyCartLines,
  updateShopifyCartCountry,
  updateShopifyCartLines,
  type CustomerProfile,
  type SearchResultItem,
} from './services/shopifyClient';
import type {
  BundleOfferTier,
  CatalogProduct,
  CatalogVariant,
  MarketCountryCode,
  ShopifyCart,
} from './types/shopify';
import { syncDocumentSeo } from './utils/seo';

const CART_ID_STORAGE_KEY = 'lumire_shopify_cart_id_v1';
const LEGACY_CART_ID_STORAGE_KEY = 'maison_lumiere_shopify_cart_id_v1';
const COUNTRY_STORAGE_KEY = 'lumire_market_country_v1';
const CUSTOMER_STORAGE_KEY = 'lumire_customer_v1';

const VALID_COUNTRIES: MarketCountryCode[] = ['US', 'GB', 'AE', 'AU', 'SG', 'CA', 'PK'];

type AppRoute = PageRoute | 'product';

function parseLocationRoute(pathname: string): {
  route: AppRoute;
  productHandle: string | null;
} {
  if (pathname.includes('/account')) return { route: 'signin', productHandle: null };
  if (pathname.includes('/privacy-policy')) return { route: 'privacy', productHandle: null };
  if (pathname.includes('/terms-and-conditions') || pathname.includes('/terms')) {
    return { route: 'terms', productHandle: null };
  }
  if (pathname.includes('/shipping-policy')) {
    return { route: 'shipping-delivery', productHandle: null };
  }
  if (pathname.includes('/refund-policy')) return { route: 'refund', productHandle: null };
  if (pathname.includes('/contact')) return { route: 'contact', productHandle: null };
  if (pathname.includes('/shipping-returns')) return { route: 'shipping', productHandle: null };
  if (pathname.includes('/about')) return { route: 'about', productHandle: null };
  if (pathname.includes('/faq')) return { route: 'faq', productHandle: null };
  const productMatch = pathname.match(/\/products\/([^/]+)/);
  if (productMatch?.[1]) {
    return { route: 'product', productHandle: decodeURIComponent(productMatch[1]) };
  }
  return { route: 'home', productHandle: null };
}

function getPathnameForRoute(route: AppRoute, productHandle?: string | null): string {
  switch (route) {
    case 'signin':
      return '/account/login';
    case 'privacy':
      return '/pages/privacy-policy';
    case 'terms':
      return '/pages/terms-and-conditions';
    case 'shipping-delivery':
      return '/pages/shipping-policy';
    case 'refund':
      return '/pages/refund-policy';
    case 'contact':
      return '/pages/contact-us';
    case 'shipping':
      return '/pages/shipping-returns';
    case 'about':
      return '/pages/about-us';
    case 'faq':
      return '/pages/faq';
    case 'product':
      return productHandle ? `/products/${encodeURIComponent(productHandle)}` : '/';
    default:
      return '/';
  }
}

export default function App() {
  const initial = parseLocationRoute(window.location.pathname);
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [activeProductHandle, setActiveProductHandle] = useState<string | null>(
    initial.productHandle
  );

  const [countryCode, setCountryCode] = useState<MarketCountryCode>(() => {
    try {
      const saved =
        (localStorage.getItem(COUNTRY_STORAGE_KEY) as MarketCountryCode | null) ||
        (localStorage.getItem('maison_lumiere_market_country_v1') as MarketCountryCode | null);
      return saved && VALID_COUNTRIES.includes(saved) && saved !== 'PK' ? saved : 'US';
    } catch {
      return 'US';
    }
  });

  const [cart, setCart] = useState<ShopifyCart | null>(null);
  const [isCartUpdating, setIsCartUpdating] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartConfirmation, setCartConfirmation] = useState<string | null>(null);
  const [checkoutHandoffUrl, setCheckoutHandoffUrl] = useState<string | null>(null);

  const [customer, setCustomer] = useState<CustomerProfile | null>(() => {
    try {
      const raw =
        localStorage.getItem(CUSTOMER_STORAGE_KEY) ||
        localStorage.getItem('maison_lumiere_customer_v1');
      return raw ? (JSON.parse(raw) as CustomerProfile) : null;
    } catch {
      return null;
    }
  });

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(null);

  useEffect(() => {
    syncDocumentSeo({
      route,
      productHandle: activeProductHandle,
      product: activeProduct,
      catalogProducts,
    });
  }, [route, activeProductHandle, activeProduct, catalogProducts]);

  // Hydrate persisted Shopify cart on load
  useEffect(() => {
    let cancelled = false;
    let storedCartId: string | null = null;
    try {
      storedCartId =
        localStorage.getItem(CART_ID_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_CART_ID_STORAGE_KEY);
    } catch {
      storedCartId = null;
    }
    if (!storedCartId) return;

    getShopifyCart(storedCartId, countryCode)
      .then((loadedCart) => {
        if (cancelled) return;
        if (loadedCart && loadedCart.totalQuantity > 0) {
          setCart(loadedCart);
        } else {
          try {
            localStorage.removeItem(CART_ID_STORAGE_KEY);
            localStorage.removeItem(LEGACY_CART_ID_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // Keep storefront clean if stored cart expired
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(COUNTRY_STORAGE_KEY, countryCode);
    } catch {
      // ignore storage errors
    }
  }, [countryCode]);

  useEffect(() => {
    try {
      if (cart?.id) {
        localStorage.setItem(CART_ID_STORAGE_KEY, cart.id);
      } else {
        localStorage.removeItem(CART_ID_STORAGE_KEY);
        localStorage.removeItem(LEGACY_CART_ID_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [cart?.id]);

  useEffect(() => {
    try {
      if (customer) {
        localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
      } else {
        localStorage.removeItem(CUSTOMER_STORAGE_KEY);
        localStorage.removeItem('maison_lumiere_customer_v1');
      }
    } catch {
      // ignore storage errors
    }
  }, [customer]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocationRoute(window.location.pathname);
      setRoute(parsed.route);
      setActiveProductHandle(parsed.productHandle);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTo(nextRoute: AppRoute, handle?: string) {
    const nextPath = getPathnameForRoute(nextRoute, handle);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    if (nextRoute !== 'product') {
      setActiveProduct(null);
    }
    setRoute(nextRoute);
    setActiveProductHandle(handle || null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function scrollToCatalog() {
    if (route !== 'home') {
      navigateTo('home');
      setTimeout(() => {
        document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async function handleChangeCountry(nextCountry: MarketCountryCode) {
    setCountryCode(nextCountry);
    setCartError(null);
    setCheckoutHandoffUrl(null);
    if (cart?.id) {
      setIsCartUpdating(true);
      try {
        const updated = await updateShopifyCartCountry(cart.id, nextCountry);
        setCart(updated);
      } catch (err) {
        setCartError(
          err instanceof Error ? err.message : 'Unable to update shipping country.'
        );
      } finally {
        setIsCartUpdating(false);
      }
    }
  }

  async function addMerchandiseToCart(
    merchandiseId: string,
    quantity: number,
    title: string,
    bundleMeta?: { tier: BundleOfferTier; label: string }
  ) {
    if (!merchandiseId) {
      throw new Error('This product does not have a selectable variant.');
    }
    setCartError(null);
    setCheckoutHandoffUrl(null);
    setIsCartUpdating(true);
    const linePayload = {
      merchandiseId,
      quantity,
      ...(bundleMeta
        ? {
            attributes: [
              { key: 'Bundle Offer', value: bundleMeta.label },
              { key: '_bundle_tier', value: bundleMeta.tier },
            ],
          }
        : {}),
    };
    try {
      let nextCart: ShopifyCart;
      if (cart?.id) {
        try {
          nextCart = await addShopifyCartLines(
            cart.id,
            [linePayload],
            countryCode,
            bundleMeta?.tier
          );
        } catch {
          // Existing cart may have expired or already been checked out; create a fresh cart
          nextCart = await createShopifyCart([linePayload], countryCode, bundleMeta?.tier);
        }
      } else {
        nextCart = await createShopifyCart([linePayload], countryCode, bundleMeta?.tier);
      }
      setCart(nextCart);
      setCartConfirmation(
        bundleMeta && bundleMeta.tier !== 'buy1'
          ? `Added ${quantity} × ${title} (${bundleMeta.label}) to your Shopify bag.`
          : `Added ${quantity} × ${title} to your Shopify bag.`
      );
      setIsCartOpen(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to add product to Shopify bag.';
      setCartError(message);
      throw err;
    } finally {
      setIsCartUpdating(false);
    }
  }

  async function handleAddProductToCart(
    quantity: number,
    product: CatalogProduct,
    variant: CatalogVariant,
    bundleMeta?: { tier: BundleOfferTier; label: string }
  ) {
    await addMerchandiseToCart(variant.id, quantity, product.title, bundleMeta);
  }

  async function handleQuickAddCatalogProduct(product: CatalogProduct) {
    const defaultVariant =
      product.variants.find((v) => v.availableForSale) || product.variants[0];
    if (!defaultVariant) {
      navigateTo('product', product.handle);
      return;
    }
    try {
      await addMerchandiseToCart(defaultVariant.id, 1, product.title);
    } catch {
      setIsCartOpen(true);
    }
  }

  async function handleQuickAddSearchItem(item: SearchResultItem) {
    if (!item.variantId) {
      navigateTo('product', item.handle);
      return;
    }
    try {
      await addMerchandiseToCart(item.variantId, 1, item.title);
    } catch {
      setIsCartOpen(true);
    }
  }

  async function handleBuyNow(
    quantity: number,
    product: CatalogProduct,
    variant: CatalogVariant,
    bundleMeta?: { tier: BundleOfferTier; label: string }
  ) {
    if (!variant?.id) {
      throw new Error('Please select an available variant before checking out.');
    }
    setCartError(null);
    setCartConfirmation(null);
    setCheckoutHandoffUrl(null);
    setIsCartUpdating(true);
    const linePayload = {
      merchandiseId: variant.id,
      quantity,
      ...(bundleMeta
        ? {
            attributes: [
              { key: 'Bundle Offer', value: bundleMeta.label },
              { key: '_bundle_tier', value: bundleMeta.tier },
            ],
          }
        : {}),
    };
    try {
      const expressCart = await createShopifyCart(
        [linePayload],
        countryCode,
        bundleMeta?.tier
      );
      setCart(expressCart);
      const redirectResult = redirectToShopifyCheckout(expressCart.checkoutUrl);
      if (redirectResult === 'iframe_handoff') {
        setCheckoutHandoffUrl(expressCart.checkoutUrl);
        setCartConfirmation(
          `Express checkout ready for ${quantity} × ${product.title}. Tap "Continue to Secure Checkout" below.`
        );
        setIsCartOpen(true);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to start Shopify checkout.';
      setCartError(message);
      throw err;
    } finally {
      setIsCartUpdating(false);
    }
  }

  async function handleUpdateGroupedQuantity(lineIds: string[], nextQuantity: number) {
    if (!cart?.id || lineIds.length === 0) return;
    setCartError(null);
    setCartConfirmation(null);
    setCheckoutHandoffUrl(null);
    setIsCartUpdating(true);
    try {
      if (nextQuantity <= 0) {
        const updated = await removeShopifyCartLines(cart.id, lineIds, countryCode);
        setCart(updated.totalQuantity > 0 ? updated : null);
      } else {
        const payload = [
          { id: lineIds[0], quantity: nextQuantity },
          ...lineIds.slice(1).map((id) => ({ id, quantity: 0 })),
        ];
        const updated = await updateShopifyCartLines(cart.id, payload, countryCode);
        setCart(updated.totalQuantity > 0 ? updated : null);
      }
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Unable to update item quantity.');
    } finally {
      setIsCartUpdating(false);
    }
  }

  async function handleRemoveLines(lineIds: string[]) {
    if (!cart?.id || lineIds.length === 0) return;
    setCartError(null);
    setCartConfirmation(null);
    setCheckoutHandoffUrl(null);
    setIsCartUpdating(true);
    try {
      const updated = await removeShopifyCartLines(cart.id, lineIds, countryCode);
      setCart(updated.totalQuantity > 0 ? updated : null);
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Unable to remove item from bag.');
    } finally {
      setIsCartUpdating(false);
    }
  }

  const totalCartCount = cart?.totalQuantity || 0;

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-[#FFFBF8] text-[#24171D]">
      <ChristmasSaleBanner />

      <Header
        cartCount={totalCartCount}
        onNavigateHome={() => navigateTo('home')}
        onNavigateShop={scrollToCatalog}
        onNavigateRoute={(r) => navigateTo(r)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCart={() => {
          setCartConfirmation(null);
          setCheckoutHandoffUrl(null);
          setIsCartOpen(true);
        }}
      />

      <div className="w-full flex-1">
        {route === 'home' && (
          <main className="w-full">
            <HeroSection onShopClick={scrollToCatalog} />

            <CatalogGridSection
              countryCode={countryCode}
              onChangeCountry={handleChangeCountry}
              onSelectProduct={(product) => navigateTo('product', product.handle)}
              onQuickAdd={handleQuickAddCatalogProduct}
              onProductsLoaded={setCatalogProducts}
              cartCount={totalCartCount}
              onOpenCart={() => {
                setCartConfirmation(null);
                setCheckoutHandoffUrl(null);
                setIsCartOpen(true);
              }}
            />

            {/* International Markets Section */}
            <section className="w-full border-t border-[#EBDDF3] bg-gradient-to-br from-[#F4ECFA] via-[#F9EFF8] to-[#FCEEEB]">
              <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex items-center gap-2 text-[#8A3B88]">
                      <Globe className="h-4 w-4" />
                      <p className="text-xs font-semibold tracking-[0.18em] uppercase">
                        International Markets
                      </p>
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-semibold text-[#24171D] sm:text-4xl">
                      Six Global Destinations We Serve
                    </h2>
                  </div>
                  <a
                    href="/pages/shipping-policy"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        navigateTo('shipping-delivery');
                      }
                    }}
                    className="self-start text-xs font-semibold tracking-[0.14em] uppercase text-[#A8284B] underline underline-offset-8 hover:text-[#D9385A] sm:self-auto"
                  >
                    Shipping &amp; Delivery Policy
                  </a>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {STORE_CONFIG.shippingMarkets.map((market) => {
                    const isSelected = market.code === countryCode;
                    return (
                      <button
                        key={market.code}
                        type="button"
                        onClick={() => handleChangeCountry(market.code)}
                        className={`min-h-[112px] border p-4 text-left transition-all duration-150 ${
                          isSelected
                            ? 'border-[#D9385A] bg-white shadow-[0_8px_22px_rgba(217,56,90,0.10)]'
                            : 'border-[#E8D7EE] bg-white/85 hover:border-[#D9385A]/60 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold tracking-wider uppercase ${
                              isSelected ? 'text-[#D9385A]' : 'text-[#8A3B88]'
                            }`}
                          >
                            {market.currencyCode}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-semibold tracking-widest uppercase text-[#D9385A]">
                              Active
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-xl font-semibold text-[#24171D]">
                          {market.shortLabel}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#5B4650]">
                          {market.country}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Concise Storefront FAQs */}
            <section className="w-full border-t border-[#F4DFD9] bg-gradient-to-b from-[#FFFDFB] to-[#FFF4EE]">
              <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-8 sm:py-20">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C2355D]">
                      Client Information
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-semibold text-[#24171D] sm:text-4xl">
                      Frequently Asked Questions
                    </h2>
                  </div>
                  <a
                    href="/pages/faq"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        navigateTo('faq');
                      }
                    }}
                    className="self-start text-xs font-semibold tracking-[0.14em] uppercase text-[#A8284B] underline underline-offset-8 hover:text-[#D9385A] sm:self-auto"
                  >
                    View All FAQs
                  </a>
                </div>

                <div className="mt-8 divide-y divide-[#F3DDE0] border-y border-[#F3DDE0]">
                  {STORE_CONFIG.faqs.map((item) => (
                    <div key={item.id} className="py-6">
                      <h3 className="font-display text-xl font-semibold text-[#24171D]">
                        {item.question}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5B4650]">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-[#F3D2CF] bg-gradient-to-r from-[#FFF0F3] to-[#FFEBE4] px-6 py-5">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-[#D9385A]" />
                    <span className="text-sm text-[#5B4650]">
                      Need help with an order or product question?
                    </span>
                  </div>
                  <a
                    href={`mailto:${STORE_CONFIG.policies.supportEmail}`}
                    className="text-sm font-semibold lowercase text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
                  >
                    {STORE_CONFIG.policies.supportEmail}
                  </a>
                </div>
              </div>
            </section>
          </main>
        )}

        {route === 'product' && activeProductHandle && (
          <ProductDetailPage
            handle={activeProductHandle}
            countryCode={countryCode}
            onChangeCountry={handleChangeCountry}
            onBackToStore={() => navigateTo('home')}
            onAddToCart={handleAddProductToCart}
            onBuyNow={handleBuyNow}
            cartCount={totalCartCount}
            onOpenCart={() => {
              setCartConfirmation(null);
              setCheckoutHandoffUrl(null);
              setIsCartOpen(true);
            }}
            onNavigateShipping={() => navigateTo('shipping-delivery')}
            onProductLoaded={setActiveProduct}
          />
        )}

        {route === 'privacy' && (
          <PrivacyPolicyPage onNavigate={(r) => navigateTo(r)} />
        )}

        {route === 'terms' && (
          <TermsConditionsPage onNavigate={(r) => navigateTo(r)} />
        )}

        {(route === 'shipping-delivery' || route === 'shipping') && (
          <ShippingDeliveryPolicyPage onNavigate={(r) => navigateTo(r)} />
        )}

        {route === 'refund' && (
          <RefundReturnPolicyPage onNavigate={(r) => navigateTo(r)} />
        )}

        {route === 'faq' && <FaqPage onNavigate={(r) => navigateTo(r)} />}

        {route === 'contact' && (
          <ContactUsPage onNavigate={(r) => navigateTo(r)} />
        )}

        {route === 'about' && (
          <AboutUsPage onNavigate={(r) => navigateTo(r)} />
        )}

        {route === 'signin' && (
          <SignInAccountPage
            customer={customer}
            onAuthenticated={(profile) => setCustomer(profile)}
            onSignOut={() => setCustomer(null)}
            onBackToStore={() => navigateTo('home')}
          />
        )}
      </div>

      <Footer
        currentRoute={route === 'product' ? 'home' : route}
        onNavigate={(r) => navigateTo(r)}
      />

      <SearchOverlay
        isOpen={isSearchOpen}
        countryCode={countryCode}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={(handle) => navigateTo('product', handle)}
        onQuickAdd={handleQuickAddSearchItem}
      />

      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        countryCode={countryCode}
        isUpdating={isCartUpdating}
        errorMessage={cartError}
        confirmationMessage={cartConfirmation}
        checkoutHandoffUrl={checkoutHandoffUrl}
        onClose={() => {
          setIsCartOpen(false);
          setCheckoutHandoffUrl(null);
        }}
        onChangeCountry={handleChangeCountry}
        onUpdateGroupedQuantity={handleUpdateGroupedQuantity}
        onRemoveLines={handleRemoveLines}
      />
    </div>
  );
}
