import type { MarketCountryCode } from '../types/shopify';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ShippingMarket {
  code: MarketCountryCode;
  country: string;
  shortLabel: string;
  currencyCode: 'USD' | 'GBP' | 'AED' | 'AUD' | 'SGD' | 'CAD';
  regionNote: string;
}

export const STORE_CONFIG = {
  brandName: 'LUMIRE',
  tagline: 'Sculpted daily rituals for calm, radiant self-care.',
  announcement: {
    destinationsText: 'WE SHIP TO USA · UK · UAE · AUSTRALIA · SINGAPORE · CANADA',
  },
  hero: {
    eyebrow: 'LUMIRE',
    headline: 'Elevated Beauty & Self-Care',
    subheadline:
      'Thoughtfully curated luxury beauty and wellness essentials crafted to refine your everyday ritual.',
    ctaLabel: 'Explore Collection',
  },
  shippingMarkets: [
    {
      code: 'US',
      country: 'United States',
      shortLabel: 'USA',
      currencyCode: 'USD',
      regionNote: 'Target market USD; active checkout currency is shown at Shopify Checkout.',
    },
    {
      code: 'GB',
      country: 'United Kingdom',
      shortLabel: 'UK',
      currencyCode: 'GBP',
      regionNote: 'Target market GBP; active checkout currency is shown at Shopify Checkout.',
    },
    {
      code: 'AE',
      country: 'United Arab Emirates',
      shortLabel: 'UAE',
      currencyCode: 'AED',
      regionNote: 'Target market AED; active checkout currency is shown at Shopify Checkout.',
    },
    {
      code: 'AU',
      country: 'Australia',
      shortLabel: 'Australia',
      currencyCode: 'AUD',
      regionNote: 'Target market AUD; active checkout currency is shown at Shopify Checkout.',
    },
    {
      code: 'SG',
      country: 'Singapore',
      shortLabel: 'Singapore',
      currencyCode: 'SGD',
      regionNote: 'Target market SGD; active checkout currency is shown at Shopify Checkout.',
    },
    {
      code: 'CA',
      country: 'Canada',
      shortLabel: 'Canada',
      currencyCode: 'CAD',
      regionNote: 'Target market CAD; active checkout currency is shown at Shopify Checkout.',
    },
  ] as ShippingMarket[],
  faqs: [
    {
      id: 'faq-shipping',
      question: 'Which countries do you ship to?',
      answer:
        'LUMIRE serves customers across our six international target markets—United States (USD), United Kingdom (GBP), United Arab Emirates (AED), Australia (AUD), Singapore (SGD), and Canada (CAD)—with applicable shipping rates and checkout totals shown on Shopify Checkout before payment.',
    },
    {
      id: 'faq-checkout',
      question: 'What payment methods are accepted at checkout?',
      answer:
        'All orders are processed through our encrypted Shopify hosted checkout. Available payment methods are displayed automatically at checkout based on your delivery country and store settings.',
    },
    {
      id: 'faq-tracking',
      question: 'How is shipping and order tracking handled?',
      answer:
        'LUMIRE operates an international dropshipping fulfillment model partnering with suppliers via DSers / AliExpress. Items ship directly from international supplier locations to your delivery address, and tracking details are provided when supplied by the fulfillment partner.',
    },
    {
      id: 'faq-returns',
      question: 'Can I cancel an order or request a return?',
      answer:
        'Orders may be cancelled prior to dispatch by contacting support with your order number. Once delivered, eligible unused items in original packaging may be requested for return review within 14 days after delivery (opened hygiene-sensitive and skincare products are excluded from change-of-mind returns).',
    },
    {
      id: 'faq-support',
      question: 'Who operates LUMIRE and how do I contact support?',
      answer:
        'LUMIRE is an individual-owned international online store operated by Ahmed Ali in Pakistan. For questions about products, shipping, cancellations, or returns, email ahmedaliallfa0@gmail.com or message WhatsApp +92 304 0962858.',
    },
  ] as FaqItem[],
  policies: {
    ownerName: 'Ahmed Ali',
    businessType: 'Individual-owned international online store',
    supportEmail: 'ahmedaliallfa0@gmail.com',
    supportWhatsapp: '+92 304 0962858',
    whatsappLink: 'https://wa.me/923040962858',
    businessLocation: 'Pakistan',
    fulfillmentPartners: 'DSers / AliExpress suppliers',
    processingTime:
      'Orders are processed after successful payment confirmation via Shopify hosted checkout and forwarded to our international fulfillment suppliers.',
    shippingRatesAndDelivery:
      'Physical products ship directly from international supplier locations to countries enabled in our Shopify store. Applicable shipping charges and available checkout options are shown on the Shopify checkout page before payment.',
    trackingInfo:
      'When carrier tracking information is issued by the fulfillment supplier, it is sent to the customer email provided at checkout.',
    returnsEligibility:
      'Return requests may be submitted within 14 days after delivery for eligible unused products (including change-of-mind returns). Opened hygiene-sensitive and skincare products are excluded from change-of-mind returns, subject to applicable consumer rights.',
    refundProcess:
      'Approved returns are covered by LUMIRE for approved return shipping and refunded to your original payment method within 5–10 business days after return inspection.',
    customsAndDutiesNote:
      'Because orders ship from international supplier locations, local customs inspection, duties, or import taxes may apply depending on destination country regulations.',
  },
  about: {
    headline: 'Everyday Self-Care, Thoughtfully Curated',
    lead: 'LUMIRE is an individual-owned international e-commerce store operated by Ahmed Ali in Pakistan, dedicated to practical beauty, skincare, and personal self-care essentials.',
    paragraphs: [
      'Founded and operated by individual store owner Ahmed Ali from Pakistan, LUMIRE curates everyday skincare tools, serums, and self-care accessories designed for simple daily routines.',
      'We operate a transparent international dropshipping model using Shopify as our e-commerce platform and payment checkout backend, partnering with third-party international suppliers through DSers and AliExpress. When you place an order, your payment is processed securely through Shopify Checkout and your physical items are fulfilled and shipped directly from our international supplier locations to your delivery address.',
      'Customer inquiries, order assistance, cancellation requests before dispatch, and 14-day return reviews are handled directly by our support team in Pakistan via ahmedaliallfa0@gmail.com and WhatsApp +92 304 0962858.',
    ],
    pillars: [
      {
        title: 'Individual Ownership',
        description:
          'Operated transparently by Ahmed Ali in Pakistan, offering curated beauty and wellness essentials online without overstated corporate claims.',
      },
      {
        title: 'Direct Supplier Fulfilment',
        description:
          'Orders are sourced and fulfilled directly through international DSers / AliExpress suppliers and shipped straight to supported countries.',
      },
      {
        title: 'Direct Support & Care',
        description:
          'Clear 14-day return eligibility for unused items, pre-dispatch cancellations, and responsive customer care by email and WhatsApp.',
      },
    ],
  },
};

export function formatMoney(cents: number, currencyCode = 'USD'): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: currencyCode === 'PKR' ? 0 : 2,
      maximumFractionDigits: currencyCode === 'PKR' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}
