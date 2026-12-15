import type { CatalogProduct, CatalogVariant } from '../types/shopify';

export interface ProductFeatureCard {
  icon: 'leaf' | 'droplets' | 'zap' | 'shield' | 'heart' | 'package';
  label: string;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductPresentation {
  highlightTag: string;
  benefits: string[];
  featureCards: ProductFeatureCard[];
  specs: ProductSpecRow[];
  proseParagraphs: string[];
}

const IGNORED_SPEC_KEYS = new Set([
  'brand name',
  'choice',
  'semi_choice',
  'high-concerned chemical',
  'origin',
  'certification',
  'electronic',
]);

function toTitleCase(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function extractProductPresentation(
  product: CatalogProduct,
  selectedVariant?: CatalogVariant
): ProductPresentation {
  const rawLines = product.description
    ? product.description
        .split(/\s*·\s*|\r?\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const specs: ProductSpecRow[] = [];
  const featureValues: string[] = [];
  const proseParagraphs: string[] = [];

  for (const line of rawLines) {
    const kvMatch = line.match(/^([A-Za-z0-9 _/-]{2,32})\s*:\s*(.+)$/);
    if (kvMatch) {
      const rawKey = kvMatch[1].trim();
      const rawVal = kvMatch[2].trim();
      const normalizedKey = rawKey.toLowerCase();

      if (!rawVal || IGNORED_SPEC_KEYS.has(normalizedKey)) {
        continue;
      }

      if (/^feature\d*$/i.test(rawKey) || /^benefit\d*$/i.test(rawKey)) {
        featureValues.push(toTitleCase(rawVal));
      } else {
        const cleanKey = rawKey.replace(/\d+$/, '').trim();
        specs.push({
          label: toTitleCase(cleanKey),
          value: rawVal,
        });
      }
    } else if (!/^===|^\w+\s*\{/.test(line)) {
      proseParagraphs.push(line);
    }
  }

  // Build highlight pill below title (e.g. selected variant, item type, or collection badge)
  let highlightTag = '';
  if (selectedVariant?.title && selectedVariant.title !== 'Default Title') {
    highlightTag = selectedVariant.title;
  } else {
    const highlightSpec = specs.find((s) =>
      /item type|formulation|number of pieces|period after opening|application|size|volume/i.test(
        s.label
      )
    );
    if (highlightSpec) {
      highlightTag = `${highlightSpec.label}: ${highlightSpec.value}`;
    } else if (product.productType) {
      highlightTag = product.productType;
    } else {
      highlightTag = 'LUMIRE Official Collection';
    }
  }

  // Build 4 concise benefit labels for the 2x2 light-lavender benefit grid
  const candidateBenefits: string[] = [];
  for (const feat of featureValues) {
    if (feat.length <= 28 && !candidateBenefits.includes(feat)) {
      candidateBenefits.push(feat);
    }
  }
  for (const spec of specs) {
    if (candidateBenefits.length >= 4) break;
    if (/formulation|application|item type|gender/i.test(spec.label)) {
      const formatted =
        spec.label.toLowerCase() === 'gender'
          ? `${toTitleCase(spec.value)} Friendly`
          : toTitleCase(spec.value);
      if (formatted.length <= 28 && !candidateBenefits.includes(formatted)) {
        candidateBenefits.push(formatted);
      }
    }
  }
  for (const tag of product.tags || []) {
    if (candidateBenefits.length >= 4) break;
    const clean = toTitleCase(tag);
    if (clean.length <= 28 && !candidateBenefits.includes(clean)) {
      candidateBenefits.push(clean);
    }
  }

  const defaultBenefits = [
    'Authentic LUMIRE Quality',
    'Gentle Daily Ritual',
    'Worldwide Delivery',
    'Encrypted Checkout',
  ];
  for (const fallback of defaultBenefits) {
    if (candidateBenefits.length >= 4) break;
    if (!candidateBenefits.includes(fallback)) {
      candidateBenefits.push(fallback);
    }
  }

  // Build 3 vertical icon feature cards beside main product image
  const lowerTitleAndDesc = `${product.title} ${product.description}`.toLowerCase();
  const isSerumOrLiquid = /serum|liquid|cream|oil|glow|hydration|skin/i.test(lowerTitleAndDesc);
  const isHairOrScalp = /scalp|hair|brush|massager|comb|shampoo/i.test(lowerTitleAndDesc);

  let featureCards: ProductFeatureCard[];
  if (isSerumOrLiquid) {
    featureCards = [
      {
        icon: 'droplets',
        label: candidateBenefits[0]?.slice(0, 22) || 'Hydrating Care',
      },
      {
        icon: 'leaf',
        label: 'Gentle Formula',
      },
      {
        icon: 'shield',
        label: 'Barrier Support',
      },
    ];
  } else if (isHairOrScalp) {
    featureCards = [
      {
        icon: 'leaf',
        label: 'Soft Silicone',
      },
      {
        icon: 'zap',
        label: 'Scalp Comfort',
      },
      {
        icon: 'droplets',
        label: 'Wet & Dry Use',
      },
    ];
  } else {
    featureCards = [
      {
        icon: 'heart',
        label: candidateBenefits[0]?.slice(0, 22) || 'Daily Ritual',
      },
      {
        icon: 'leaf',
        label: candidateBenefits[1]?.slice(0, 22) || 'Refined Craft',
      },
      {
        icon: 'package',
        label: 'Global Dispatch',
      },
    ];
  }

  return {
    highlightTag,
    benefits: candidateBenefits.slice(0, 4),
    featureCards,
    specs,
    proseParagraphs,
  };
}
