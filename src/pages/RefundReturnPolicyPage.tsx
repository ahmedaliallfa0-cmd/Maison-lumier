import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import type { PageRoute } from '../components/Footer';
import { PolicyPageLayout } from '../components/PolicyPageLayout';
import { STORE_CONFIG } from '../config/storeConfig';

interface RefundReturnPolicyPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function RefundReturnPolicyPage({ onNavigate }: RefundReturnPolicyPageProps) {
  const { brandName, policies } = STORE_CONFIG;

  return (
    <PolicyPageLayout
      eyebrow="Returns & Refunds"
      title="Refund & Return Policy"
      subtitle={`Clear, fair return, cancellation, damaged-item, and refund rules for physical products purchased from ${brandName}.`}
      currentRoute="refund"
      onNavigate={onNavigate}
    >
      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <RefreshCw className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            1. 14-Day Return Eligibility &amp; Hygiene Exclusions
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Customers may submit a return request within <strong className="text-[#24171D]">14 days after delivery</strong>.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Eligible Unused Items (Including Change of Mind):</strong> Unused, unopened products kept in their original, undamaged packaging with factory seals intact are eligible for return review within 14 days of delivery, including change-of-mind returns.
          </li>
          <li>
            <strong className="text-[#24171D]">Hygiene &amp; Skincare Exclusion:</strong> For health and safety reasons, <strong className="text-[#24171D]">opened hygiene-sensitive and skincare products are excluded from change-of-mind returns</strong>, subject to applicable statutory consumer rights if an item is faulty or misrepresented.
          </li>
          <li>
            <strong className="text-[#24171D]">Return Instructions Required First:</strong> Because {brandName} fulfills orders through international suppliers, customers must contact support before shipping any item back so we can provide approved return instructions. Items sent back without prior support confirmation cannot be tracked or processed.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <AlertCircle className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            2. Damaged, Defective, or Incorrect Products
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Please inspect your delivery upon arrival. If a product arrives damaged in transit, defective, or incorrect, contact support at{' '}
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
          with your order number and clear photos or short video showing the issue. Damaged or defective items receive fair refund or replacement consideration following review.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-[#24171D]">
          3. Order Cancellations Before Dispatch
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5B4650]">
          Order cancellation is allowed <strong className="text-[#24171D]">before dispatch</strong>. To request a cancellation, message us immediately at{' '}
          <a
            href={`mailto:${policies.supportEmail}`}
            className="font-medium text-[#A8284B] underline underline-offset-4"
          >
            {policies.supportEmail}
          </a>{' '}
          or WhatsApp <strong className="text-[#24171D]">{policies.supportWhatsapp}</strong> with your order number. If your order has not yet been dispatched by the fulfillment supplier, we will cancel it and issue a full refund. Once dispatched, the 14-day post-delivery return procedure applies.
        </p>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-[#A8284B]">
          <CheckCircle2 className="h-5 w-5" />
          <h2 className="font-display text-2xl font-semibold text-[#24171D]">
            4. Return Shipping &amp; 5–10 Business Day Refund Processing
          </h2>
        </div>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#5B4650]">
          <li>
            <strong className="text-[#24171D]">Return Shipping Coverage:</strong> For approved returns, {brandName} pays the approved return shipping cost according to the return instructions provided by our support team.
          </li>
          <li>
            <strong className="text-[#24171D]">Inspection &amp; Refund Timeline:</strong> Approved refunds are processed within <strong className="text-[#24171D]">5–10 business days after inspection</strong> of the returned item (or immediately upon cancellation/damaged-claim approval when return shipment is waived).
          </li>
          <li>
            <strong className="text-[#24171D]">Original Payment Method:</strong> All approved refunds are returned directly to the original payment method used at Shopify checkout. Bank or card issuer posting speeds may vary slightly depending on your financial institution.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#F0D3DA] bg-[#FFFBF8] p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-[#24171D]">
          How to Request Return Instructions
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5B4650]">
          Contact <strong className="text-[#24171D]">{policies.ownerName}</strong> / {brandName} Support in {policies.businessLocation}:
          <br />
          Email:{' '}
          <a
            href={`mailto:${policies.supportEmail}`}
            className="font-medium text-[#A8284B] underline underline-offset-4"
          >
            {policies.supportEmail}
          </a>{' '}
          · WhatsApp:{' '}
          <a
            href={policies.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#A8284B] underline underline-offset-4"
          >
            {policies.supportWhatsapp}
          </a>
        </p>
      </section>
    </PolicyPageLayout>
  );
}
