import { Lock, Mail, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface PrivacyPolicyPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
  const { brandName, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle={`This Privacy Policy explains how ${brandName} (an individual-owned online store operated by ${policies.ownerName} in ${policies.businessLocation}) collects, uses, shares, and protects customer personal information.`}
      currentRoute="privacy"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            1. Store Operator &amp; Information We Collect
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          {brandName} is an individual-owned international e-commerce store operated by{' '}
          <strong className="text-[#24171D]">{policies.ownerName}</strong> from{' '}
          <strong className="text-[#24171D]">{policies.businessLocation}</strong> using Shopify as its e-commerce and checkout backend. When you visit our store, create a customer account, submit a product review, or place an order, we collect only the details necessary to process and deliver your order:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Identity &amp; Contact Information:</strong> Full name, email address, and phone number used for order confirmations, delivery coordination, and customer support.
          </li>
          <li>
            <strong className="text-[#24171D]">Shipping &amp; Billing Details:</strong> Delivery street address, city, postal/ZIP code, country, and billing address provided at checkout.
          </li>
          <li>
            <strong className="text-[#24171D]">Order &amp; Transaction Details:</strong> Products ordered, variants, quantities, currency, order IDs, and fulfillment status. Sensitive payment card or wallet credentials are entered directly on Shopify&apos;s encrypted hosted checkout and are never stored on {brandName}&apos;s storefront servers.
          </li>
          <li>
            <strong className="text-[#24171D]">Reviews &amp; Support Communications:</strong> Name, country selection, written review, optional product photos you choose to submit, and messages sent to our support email or WhatsApp.
          </li>
          <li>
            <strong className="text-[#24171D]">Essential Browser Session Data:</strong> Shopping bag identifiers, selected shipping market/currency, and customer login session tokens.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          2. How Personal Information Is Used
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Your name, email address, phone number, shipping address, and order details are used solely to:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>Accept, verify, confirm, and fulfill your physical product orders.</li>
          <li>Transmit shipping details to fulfillment suppliers and delivery carriers so packages reach your address.</li>
          <li>Communicate order confirmations, shipping updates, tracking details (when available), cancellation updates, and return instructions.</li>
          <li>Process payments, fraud checks, chargeback responses, and approved refunds.</li>
          <li>Provide customer care and maintain order records for accounting and legal compliance.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <Lock className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            3. How Customer Information Is Protected
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          All storefront pages and data requests run over encrypted HTTPS (TLS) connections. Checkout and payment processing take place inside Shopify&apos;s PCI-DSS compliant hosted checkout environment and through authorized payment gateway partners. Access to customer order records is restricted strictly to the store owner and authorized support/fulfillment workflows needed to complete your order.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          4. Shopify, Payment Providers &amp; Dropshipping Suppliers
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Because {brandName} operates an international dropshipping fulfillment model via Shopify, relevant order data is shared strictly with necessary service partners:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Shopify Inc.:</strong> Hosts our product catalog, shopping cart, customer accounts, order records, and encrypted payment checkout.
          </li>
          <li>
            <strong className="text-[#24171D]">Payment Processors (including Skrill / Paysafe &amp; Card Networks, where enabled):</strong> Authorize payment transactions, perform security/fraud screening, and process refunds to original payment methods.
          </li>
          <li>
            <strong className="text-[#24171D]">Fulfilment &amp; Supplier Partners (DSers / AliExpress Suppliers &amp; Shipping Carriers):</strong> Receive only the delivery recipient name, shipping address, contact phone/email, and purchased item details required to dispatch physical packages directly from international supplier locations to your address.
          </li>
        </ul>
        <p className="mt-4 rounded-xl border border-[#E8D0DA] bg-[#FCEEF2]/65 px-4 py-3 text-sm font-semibold text-[#24171D]">
          {brandName} never sells, rents, or trades customer personal information to third parties.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          5. Customer Rights &amp; Data Retention
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          You may request access to, correction of, or deletion of personal data we hold about you by contacting customer support. Personal and transaction records are retained only for as long as needed to fulfill orders, handle returns/refunds, resolve payment disputes, or comply with legal obligations.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <Mail className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            6. Contact Us About Privacy
          </h2>
        </div>
        <div className="mt-4 space-y-1.5 text-sm text-[#24171D]">
          <p>
            <strong>Store Brand:</strong> {brandName} ({policies.businessType})
          </p>
          <p>
            <strong>Operator:</strong> {policies.ownerName}
          </p>
          <p>
            <strong>Operating Country:</strong> {policies.businessLocation}
          </p>
          <p>
            <strong>Email:</strong>{' '}
            <a
              href={`mailto:${policies.supportEmail}`}
              className="font-medium text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
            >
              {policies.supportEmail}
            </a>
          </p>
          <p>
            <strong>WhatsApp:</strong>{' '}
            <a
              href={policies.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
            >
              {policies.supportWhatsapp}
            </a>
          </p>
        </div>
      </section>
    </PolicyPageLayout>
  );
}
