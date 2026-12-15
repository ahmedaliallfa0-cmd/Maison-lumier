import { FileText, Scale } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface TermsConditionsPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function TermsConditionsPage({ onNavigate }: TermsConditionsPageProps) {
  const { brandName, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Legal Terms"
      title="Terms & Conditions"
      subtitle={`These Terms & Conditions govern access to and purchases from the ${brandName} online storefront, an individual-owned store operated by ${policies.ownerName} in ${policies.businessLocation}.`}
      currentRoute="terms"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <FileText className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            1. Store Ownership &amp; Website Usage Conditions
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          {brandName} is an individual-owned international e-commerce store operated by{' '}
          <strong className="text-[#24171D]">{policies.ownerName}</strong> from{' '}
          <strong className="text-[#24171D]">{policies.businessLocation}</strong>. By accessing or purchasing from this website, you agree to use it strictly for lawful personal shopping and informational purposes. You agree not to interfere with site security, place fraudulent orders, submit misleading or abusive reviews, or reproduce store branding and copy without permission.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          2. Ordering, Payments &amp; Dropshipping Fulfilment
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          {brandName} sells physical skincare, beauty, and self-care products. Adding items or bundle selections to your bag directs you to Shopify&apos;s encrypted hosted checkout to review totals, shipping charges (where applicable), and enabled payment methods. Orders are processed only after payment authorization is confirmed.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Orders are fulfilled via international dropshipping partners (DSers / AliExpress suppliers), meaning products ship directly from international supplier locations to your delivery address.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          3. Order Confirmation &amp; Cancellation
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          After completing checkout, an order confirmation containing your order summary and reference number is generated. Orders may be cancelled prior to dispatch by contacting support immediately at{' '}
          <a
            href={`mailto:${policies.supportEmail}`}
            className="font-medium text-[#A8284B] underline underline-offset-4"
          >
            {policies.supportEmail}
          </a>{' '}
          or WhatsApp <strong className="text-[#24171D]">{policies.supportWhatsapp}</strong> with your order number.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Once an order has already been dispatched by our fulfillment supplier, cancellation is no longer possible prior to delivery; eligible orders can instead be reviewed under our{' '}
          <a
            href="/pages/refund-policy"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onNavigate('refund');
              }
            }}
            className="font-medium text-[#A8284B] underline underline-offset-4"
          >
            Refund &amp; Return Policy
          </a>{' '}
          within 14 days after delivery. {brandName} also reserves the right to cancel and fully refund any order if stock becomes unavailable or payment verification fails.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          4. Pricing &amp; Product Availability
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Prices, supported currencies, and stock availability are retrieved from our Shopify catalog. While we aim for accurate product details and pricing at all times, typographical errors or sudden supplier inventory changes may occasionally happen. If a pricing or stock issue affects your order prior to dispatch, we will contact you or cancel and refund the order to your original payment method.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          5. Customer Responsibilities
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            Provide accurate recipient name, phone number, email address, and complete shipping address at checkout.
          </li>
          <li>
            Review product instructions and ingredient details carefully before use, and discontinue use if skin sensitivity occurs.
          </li>
          <li>
            Comply with destination customs regulations and handle any applicable import duties or local taxes assessed upon arrival if not collected at checkout.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          6. Limitations of Liability
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          To the fullest extent permitted by applicable law, {brandName} and its operator {policies.ownerName} are not liable for indirect, incidental, or consequential losses resulting from carrier transit delays, customs clearance holds, or improper product use. Nothing in these Terms excludes or limits non-waivable statutory consumer protections in your country of residence.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <Scale className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            7. Customer Support &amp; Dispute Resolution
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          If you have any complaint, missing item, damaged delivery, or billing question, please contact customer support first so we can investigate and resolve the issue fairly:
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#24171D]">
          <li>
            <strong>Owner / Operator:</strong> {policies.ownerName} ({policies.businessType})
          </li>
          <li>
            <strong>Operating Country:</strong> {policies.businessLocation}
          </li>
          <li>
            <strong>Email:</strong>{' '}
            <a
              href={`mailto:${policies.supportEmail}`}
              className="text-[#A8284B] underline underline-offset-4"
            >
              {policies.supportEmail}
            </a>
          </li>
          <li>
            <strong>WhatsApp:</strong>{' '}
            <a
              href={policies.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#A8284B] underline underline-offset-4"
            >
              {policies.supportWhatsapp}
            </a>
          </li>
        </ul>
      </section>
    </PolicyPageLayout>
  );
}
