import { Globe, PackageCheck, ShieldCheck, UserCheck } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface AboutUsPageProps {
  onBackToStore?: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function AboutUsPage({ onNavigate }: AboutUsPageProps) {
  const { brandName, about, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow={`About ${brandName}`}
      title={about.headline}
      subtitle={about.lead}
      currentRoute="about"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <UserCheck className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            Who Operates {brandName}
          </h2>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5B4650]">
          {about.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {about.pillars.map((pillar) => (
          <div
            key={pillar.title}
            className="rounded-2xl border border-[#F0D3DA] bg-white p-6"
          >
            <div className="mb-3 h-0.5 w-8 bg-[#D9385A]" />
            <h2 className="font-display text-xl font-semibold text-[#24171D]">
              {pillar.title}
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-[#5B4650]">
              {pillar.description}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <PackageCheck className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            How Ordering, Payments &amp; Dropshipping Fulfilment Work
          </h2>
        </div>
        <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Storefront &amp; Product Catalog:</strong> {brandName} sells physical skincare, haircare, and personal self-care products displayed with transparent product descriptions and pricing synced with our Shopify store.
          </li>
          <li>
            <strong className="text-[#24171D]">Secure Checkout &amp; Payment:</strong> Shopping bags and payment checkout are powered by Shopify&apos;s encrypted hosted checkout. Orders begin processing once payment is confirmed.
          </li>
          <li>
            <strong className="text-[#24171D]">Direct Supplier Fulfilment:</strong> As an international dropshipping store using DSers and AliExpress fulfillment partners, products ship directly from international supplier locations to customers in supported destinations.
          </li>
          <li>
            <strong className="text-[#24171D]">Returns, Cancellations &amp; Support:</strong> Orders may be cancelled prior to dispatch, eligible unused items may be requested for return within 14 days after delivery, and damaged or defective orders receive fair replacement or refund review. Reach us anytime at{' '}
            <a
              href={`mailto:${policies.supportEmail}`}
              className="font-medium text-[#A8284B] underline underline-offset-4"
            >
              {policies.supportEmail}
            </a>{' '}
            or WhatsApp <strong className="text-[#24171D]">{policies.supportWhatsapp}</strong>.
          </li>
        </ul>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#F0D3DA] bg-[#FFFBF8] p-5">
          <div className="flex items-center gap-2 text-[#A8284B]">
            <Globe className="h-4 w-4" />
            <h3 className="font-display text-lg font-semibold text-[#24171D]">
              Operating Details
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5B4650]">
            <strong className="text-[#24171D]">Operator:</strong> {policies.ownerName} (Individual-owned online store)
            <br />
            <strong className="text-[#24171D]">Operating Country:</strong> {policies.businessLocation}
            <br />
            <strong className="text-[#24171D]">Email:</strong> {policies.supportEmail}
            <br />
            <strong className="text-[#24171D]">WhatsApp:</strong> {policies.supportWhatsapp}
          </p>
        </div>

        <div className="rounded-2xl border border-[#F0D3DA] bg-[#FFFBF8] p-5">
          <div className="flex items-center gap-2 text-[#A8284B]">
            <ShieldCheck className="h-4 w-4" />
            <h3 className="font-display text-lg font-semibold text-[#24171D]">
              Store Policies
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5B4650]">
            Review our{' '}
            <a
              href="/pages/shipping-policy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('shipping-delivery');
                }
              }}
              className="font-semibold text-[#A8284B] underline underline-offset-4"
            >
              Shipping &amp; Delivery Policy
            </a>
            ,{' '}
            <a
              href="/pages/refund-policy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('refund');
                }
              }}
              className="font-semibold text-[#A8284B] underline underline-offset-4"
            >
              Refund &amp; Return Policy
            </a>
            ,{' '}
            <a
              href="/pages/privacy-policy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('privacy');
                }
              }}
              className="font-semibold text-[#A8284B] underline underline-offset-4"
            >
              Privacy Policy
            </a>
            , and{' '}
            <a
              href="/pages/terms-and-conditions"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigate('terms');
                }
              }}
              className="font-semibold text-[#A8284B] underline underline-offset-4"
            >
              Terms &amp; Conditions
            </a>
            .
          </p>
        </div>
      </section>
    </PolicyPageLayout>
  );
}
