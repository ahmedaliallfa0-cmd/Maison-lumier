import { Globe, PackageCheck, Truck } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface ShippingDeliveryPolicyPageProps {
  onNavigate: (route: PageRoute) => void;
}

const SHOPIFY_ENABLED_DESTINATIONS = [
  { code: 'US', country: 'United States', currency: 'USD (or store checkout currency)' },
  { code: 'GB', country: 'United Kingdom', currency: 'GBP (or store checkout currency)' },
  { code: 'AE', country: 'United Arab Emirates', currency: 'AED (or store checkout currency)' },
  { code: 'AU', country: 'Australia', currency: 'AUD (or store checkout currency)' },
  { code: 'SG', country: 'Singapore', currency: 'SGD (or store checkout currency)' },
  { code: 'CA', country: 'Canada', currency: 'CAD (or store checkout currency)' },
];

export function ShippingDeliveryPolicyPage({ onNavigate }: ShippingDeliveryPolicyPageProps) {
  const { brandName, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Delivery Information"
      title="Shipping & Delivery Policy"
      subtitle={`Transparent information about ${brandName} international dropshipping fulfilment, supported destination countries, shipping fee display, and order assistance.`}
      currentRoute="shipping-delivery"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <PackageCheck className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            1. International Dropshipping Fulfilment &amp; Processing
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          {brandName} is an individual-owned online store operated by{' '}
          <strong className="text-[#24171D]">{policies.ownerName}</strong> from{' '}
          <strong className="text-[#24171D]">{policies.businessLocation}</strong>, selling physical skincare, beauty, and self-care products.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Orders begin processing only after successful payment confirmation via Shopify&apos;s hosted checkout. {brandName} fulfills orders through third-party international suppliers using <strong className="text-[#24171D]">DSers / AliExpress</strong> fulfilment channels, meaning products are packed and dispatched directly from international supplier locations to your delivery address.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <Globe className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            2. Supported Shipping Countries
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Based on active Shopify store shipping settings, {brandName} currently accepts orders for delivery to the following countries:
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SHOPIFY_ENABLED_DESTINATIONS.map((dest) => (
            <div
              key={dest.code}
              className="rounded-xl border border-[#F0D3DA] bg-[#FFFBF8] px-4 py-3"
            >
              <p className="text-sm font-semibold text-[#24171D]">{dest.country}</p>
              <p className="mt-0.5 text-xs text-[#5B4650]">
                Country Code: {dest.code} · {dest.currency}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <Truck className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            3. Shipping Fees, Dispatch Origins &amp; Transit Variability
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Any applicable shipping charges, shipping methods, and destination taxes configured in Shopify are calculated and displayed transparently on the Shopify Checkout screen before you authorize payment.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Because items ship directly from international supplier warehouses rather than a single domestic depot, exact transit windows and assigned shipping carriers depend on the supplier dispatch origin and destination country customs clearance. {brandName} does not promise guaranteed overnight or fixed-day delivery dates.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          4. Order Tracking, Customs &amp; Support for Delayed Orders
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Tracking Updates:</strong> When carrier tracking details are supplied by the fulfillment partner after dispatch, we forward the tracking information to your order email address.
          </li>
          <li>
            <strong className="text-[#24171D]">Customs &amp; Import Regulations:</strong> Cross-border shipments may undergo standard customs inspection in the destination country. Any import duties or local taxes not collected at checkout are governed by local customs rules.
          </li>
          <li>
            <strong className="text-[#24171D]">Delayed, Stuck, or Missing Packages:</strong> If your order appears delayed or has not arrived as expected, contact our support team at{' '}
            <a
              href={`mailto:${policies.supportEmail}`}
              className="font-medium text-[#A8284B] underline underline-offset-4"
            >
              {policies.supportEmail}
            </a>{' '}
            or WhatsApp{' '}
            <a
              href={policies.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#A8284B] underline underline-offset-4"
            >
              {policies.supportWhatsapp}
            </a>{' '}
            with your order number so we can follow up directly with the fulfillment supplier.
          </li>
        </ul>
      </section>
    </PolicyPageLayout>
  );
}
