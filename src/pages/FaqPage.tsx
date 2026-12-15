import { HelpCircle, Mail, MessageCircle } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface FaqPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function FaqPage({ onNavigate }: FaqPageProps) {
  const { brandName, faqs, policies, shippingMarkets } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Client Information"
      title="Frequently Asked Questions"
      subtitle={`Answers about ${brandName} international shipping destinations, Shopify Checkout security, dropshipping fulfilment, cancellations, and 14-day returns.`}
      currentRoute="faq"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <HelpCircle className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            Ordering, Shipping &amp; Store Policies
          </h2>
        </div>

        <div className="mt-6 divide-y divide-[#F3DDE0] border-t border-[#F3DDE0]">
          {faqs.map((item) => (
            <div key={item.id} className="py-5 first:pt-5 last:pb-0">
              <h3 className="font-display text-xl font-semibold text-[#24171D]">
                {item.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B4650]">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          Supported Target Markets
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5B4650]">
          {brandName} currently serves six international target markets. Final currency and applicable shipping rates are displayed transparently on Shopify Checkout before you pay:
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shippingMarkets.map((market) => (
            <div
              key={market.code}
              className="rounded-xl border border-[#F0D3DA] bg-[#FFFBF8] px-4 py-3"
            >
              <p className="text-sm font-semibold text-[#24171D]">{market.country}</p>
              <p className="mt-0.5 text-xs text-[#5B4650]">
                {market.code} · {market.currencyCode}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2 text-[#A8284B]">
            <Mail className="h-4 w-4" />
            <h2 className="font-display text-xl font-semibold text-[#24171D]">
              Email Support
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5B4650]">
            Include your order number for order tracking, cancellations, or return instructions:
          </p>
          <a
            href={`mailto:${policies.supportEmail}`}
            className="mt-2 inline-block text-sm font-semibold text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A] break-all"
          >
            {policies.supportEmail}
          </a>
        </div>

        <div className="rounded-2xl border border-[#F0D3DA] bg-white p-6">
          <div className="flex items-center gap-2 text-[#A8284B]">
            <MessageCircle className="h-4 w-4" />
            <h2 className="font-display text-xl font-semibold text-[#24171D]">
              WhatsApp Support
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5B4650]">
            Direct assistance from {policies.ownerName} in {policies.businessLocation}:
          </p>
          <a
            href={policies.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold tabular-nums text-[#A8284B] underline underline-offset-4 hover:text-[#D9385A]"
          >
            {policies.supportWhatsapp}
          </a>
        </div>
      </section>
    </PolicyPageLayout>
  );
}
