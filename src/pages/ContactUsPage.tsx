import { Mail, MapPin, MessageCircle, UserCheck } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface ContactUsPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function ContactUsPage({ onNavigate }: ContactUsPageProps) {
  const { brandName, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Customer Care"
      title="Contact Us"
      subtitle={`Direct customer support for orders, shipping updates, pre-dispatch cancellations, and 14-day return requests at ${brandName}.`}
      currentRoute="contact"
      onNavigate={onNavigate}
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2.5 text-[#A8284B]">
            <UserCheck className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#24171D]">
              Store &amp; Operator
            </h2>
          </div>
          <p className="mt-3 text-base font-semibold text-[#24171D]">{brandName}</p>
          <p className="mt-1 text-sm text-[#5B4650]">
            Owned and operated by <strong className="text-[#24171D]">{policies.ownerName}</strong>
          </p>
          <p className="mt-1 text-xs text-[#5B4650]">
            {policies.businessType} · Fulfilment via {policies.fulfillmentPartners}
          </p>
        </div>

        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2.5 text-[#A8284B]">
            <MapPin className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#24171D]">
              Operating Country
            </h2>
          </div>
          <p className="mt-3 text-base font-semibold text-[#24171D]">
            {policies.businessLocation}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5B4650]">
            International orders are shipped directly from supplier fulfilment centers to customers in supported Shopify countries.
          </p>
        </div>

        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2.5 text-[#A8284B]">
            <Mail className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#24171D]">
              Customer Support Email
            </h2>
          </div>
          <p className="mt-3">
            <a
              href={`mailto:${policies.supportEmail}`}
              className="text-base font-semibold text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A] break-all"
            >
              {policies.supportEmail}
            </a>
          </p>
          <p className="mt-1.5 text-xs text-[#5B4650]">
            Include your Shopify order number and item name for order tracking, cancellations, or returns.
          </p>
        </div>

        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2.5 text-[#A8284B]">
            <MessageCircle className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#24171D]">
              WhatsApp Support
            </h2>
          </div>
          <p className="mt-3">
            <a
              href={policies.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-base font-semibold tabular-nums text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
            >
              {policies.supportWhatsapp}
            </a>
          </p>
          <p className="mt-1.5 text-xs text-[#5B4650]">
            Message us on WhatsApp for order inquiries, pre-dispatch cancellations, or return instructions.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          How to Reach Us Quickly
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          When contacting <strong className="text-[#24171D]">{policies.ownerName}</strong> at {brandName} regarding an existing purchase, please share your full name, email address used at checkout, shipping country, and Shopify order number. For damaged or defective items, attaching clear photos helps us review your replacement or refund request promptly.
        </p>
      </section>
    </PolicyPageLayout>
  );
}
