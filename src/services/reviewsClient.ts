import type {
  ProductCustomerReview,
  ReviewCountryCode,
  ReviewModerationStatus,
} from '../types/shopify';

export interface PublicReviewsResponse {
  reviews: ProductCustomerReview[];
  totalCount: number;
  averageRating: number;
}

export interface SubmitReviewPayload {
  productId: string;
  productHandle: string;
  productTitle: string;
  authorName: string;
  countryCode: ReviewCountryCode;
  rating: number;
  title: string;
  body: string;
  photoDataUrl?: string | null;
}

export interface SubmitReviewResponse {
  ok: boolean;
  reviewId: string;
  status: ReviewModerationStatus;
  message: string;
}

export interface ModerationStatusResponse {
  passcodeConfigured: boolean;
  source: 'env' | 'setup' | 'unconfigured';
  pendingCount: number;
}

export async function fetchApprovedProductReviews(
  productHandle: string
): Promise<PublicReviewsResponse> {
  const res = await fetch(
    `/api/reviews?productHandle=${encodeURIComponent(productHandle)}`
  );
  if (!res.ok) {
    throw new Error('Unable to load customer reviews.');
  }
  return (await res.json()) as PublicReviewsResponse;
}

export async function submitProductReview(
  payload: SubmitReviewPayload
): Promise<SubmitReviewResponse> {
  const res = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<SubmitReviewResponse> & {
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Unable to submit review.');
  }
  return data as SubmitReviewResponse;
}

export async function fetchModerationStatus(): Promise<ModerationStatusResponse> {
  const res = await fetch('/api/reviews/moderation/status');
  if (!res.ok) {
    throw new Error('Unable to check moderation status.');
  }
  return (await res.json()) as ModerationStatusResponse;
}

export async function setupModerationPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/reviews/moderation/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Unable to configure owner passcode.');
  }
  return data.token;
}

export async function loginModerationPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/reviews/moderation/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Incorrect owner passcode.');
  }
  return data.token;
}

export async function fetchModerationReviews(
  token: string,
  options?: { productHandle?: string; status?: ReviewModerationStatus | 'all' }
): Promise<ProductCustomerReview[]> {
  const qs = new URLSearchParams();
  if (options?.productHandle) qs.set('productHandle', options.productHandle);
  if (options?.status && options.status !== 'all') qs.set('status', options.status);

  const res = await fetch(`/api/reviews/moderation/list?${qs.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await res.json().catch(() => ({}))) as {
    reviews?: ProductCustomerReview[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to load moderation queue.');
  }
  return data.reviews || [];
}

export async function moderateReview(
  token: string,
  reviewId: string,
  patch: { status?: ReviewModerationStatus; verifiedPurchase?: boolean }
): Promise<ProductCustomerReview> {
  const res = await fetch(`/api/reviews/moderation/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const data = (await res.json().catch(() => ({}))) as {
    review?: ProductCustomerReview;
    error?: string;
  };
  if (!res.ok || !data.review) {
    throw new Error(data.error || 'Unable to update review status.');
  }
  return data.review;
}

export async function deleteModerationReview(token: string, reviewId: string): Promise<void> {
  const res = await fetch(`/api/reviews/moderation/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Unable to delete review.');
  }
}

/**
 * Resizes and compresses a user-selected image file to a clean JPEG/WebP data URL
 * so optional product photos upload reliably and respect server size limits.
 */
export async function compressReviewPhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error('Please upload a JPEG, PNG, or WebP photo.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Please select an image smaller than 10 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.onload = () => {
        const maxSide = 960;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxSide || height > maxSide) {
          const scale = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
