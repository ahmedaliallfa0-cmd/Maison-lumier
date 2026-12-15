import {
  BadgeCheck,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquarePlus,
  Shield,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  compressReviewPhoto,
  deleteModerationReview,
  fetchApprovedProductReviews,
  fetchModerationReviews,
  fetchModerationStatus,
  loginModerationPasscode,
  moderateReview,
  setupModerationPasscode,
  submitProductReview,
  type ModerationStatusResponse,
} from '../services/reviewsClient';
import type {
  ProductCustomerReview,
  ReviewCountryCode,
  ReviewModerationStatus,
} from '../types/shopify';

const REVIEW_TARGET_COUNTRIES: Array<{
  code: ReviewCountryCode;
  name: string;
  flag: string;
}> = [
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
];

function getReviewCountryMeta(code: string) {
  const upper = String(code || 'US').toUpperCase();
  return (
    REVIEW_TARGET_COUNTRIES.find((c) => c.code === upper) || {
      code: 'US' as ReviewCountryCode,
      name: 'United States',
      flag: '🇺🇸',
    }
  );
}

interface CustomerReviewsSectionProps {
  productId: string;
  productHandle: string;
  productTitle: string;
  defaultCountryCode?: string;
}

function renderStars(rating: number, sizeClass = 'h-4 w-4') {
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClass} ${
            star <= rounded
              ? 'fill-[#F59E0B] text-[#F59E0B]'
              : 'fill-[#F1E5F7] text-[#D7BEE6]'
          }`}
        />
      ))}
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatReviewDate(isoDate: string): string {
  if (!isoDate) return isoDate;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function resolveDefaultCountry(rawCode?: string): ReviewCountryCode {
  const upper = (rawCode || 'US').toUpperCase() as ReviewCountryCode;
  return REVIEW_TARGET_COUNTRIES.some((c) => c.code === upper) ? upper : 'US';
}

export function CustomerReviewsSection({
  productId,
  productHandle,
  productTitle,
  defaultCountryCode,
}: CustomerReviewsSectionProps) {
  const [approvedReviews, setApprovedReviews] = useState<ProductCustomerReview[]>([]);
  const [genuineTotalCount, setGenuineTotalCount] = useState(0);
  const [genuineAverageRating, setGenuineAverageRating] = useState(0);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [countryCode, setCountryCode] = useState<ReviewCountryCode>(() =>
    resolveDefaultCountry(defaultCountryCode)
  );
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitConfirmation, setSubmitConfirmation] = useState<string | null>(null);

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Store Owner Moderation State (token held strictly in React memory)
  const [isModerationOpen, setIsModerationOpen] = useState(false);
  const [moderationStatus, setModerationStatus] = useState<ModerationStatusResponse | null>(null);
  const [moderationToken, setModerationToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [moderationFilter, setModerationFilter] = useState<ReviewModerationStatus | 'all'>('pending');
  const [moderationReviews, setModerationReviews] = useState<ProductCustomerReview[]>([]);
  const [isLoadingModerationList, setIsLoadingModerationList] = useState(false);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);

  async function refreshPublicReviews() {
    setIsLoadingReviews(true);
    try {
      const res = await fetchApprovedProductReviews(productHandle);
      setApprovedReviews(res.reviews);
      setGenuineTotalCount(res.totalCount);
      setGenuineAverageRating(res.averageRating);
    } catch {
      setApprovedReviews([]);
      setGenuineTotalCount(0);
      setGenuineAverageRating(0);
    } finally {
      setIsLoadingReviews(false);
    }
  }

  async function refreshModerationStatus() {
    try {
      const status = await fetchModerationStatus();
      setModerationStatus(status);
    } catch {
      // ignore background status errors
    }
  }

  async function refreshModerationQueue(token: string, statusFilter = moderationFilter) {
    setIsLoadingModerationList(true);
    setAuthError(null);
    try {
      const list = await fetchModerationReviews(token, {
        productHandle,
        status: statusFilter,
      });
      setModerationReviews(list);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load moderation queue.');
      if (err instanceof Error && /authentication/i.test(err.message)) {
        setModerationToken(null);
      }
    } finally {
      setIsLoadingModerationList(false);
    }
  }

  useEffect(() => {
    refreshPublicReviews();
    refreshModerationStatus();
    setSubmitConfirmation(null);
    setSubmitError(null);
  }, [productHandle]);

  useEffect(() => {
    setCountryCode(resolveDefaultCountry(defaultCountryCode));
  }, [defaultCountryCode]);

  useEffect(() => {
    if (isModerationOpen && moderationToken) {
      refreshModerationQueue(moderationToken, moderationFilter);
    }
  }, [isModerationOpen, moderationToken, moderationFilter, productHandle]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError(null);
    setIsProcessingPhoto(true);
    try {
      const compressed = await compressReviewPhoto(file);
      setPhotoDataUrl(compressed);
      setPhotoName(file.name);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to process photo.');
      setPhotoDataUrl(null);
      setPhotoName(null);
    } finally {
      setIsProcessingPhoto(false);
      e.target.value = '';
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitConfirmation(null);
    setIsSubmitting(true);
    try {
      const res = await submitProductReview({
        productId,
        productHandle,
        productTitle,
        authorName,
        countryCode,
        rating,
        title: reviewTitle,
        body: reviewBody,
        photoDataUrl,
      });
      setSubmitConfirmation(res.message);
      setAuthorName('');
      setRating(5);
      setReviewTitle('');
      setReviewBody('');
      setPhotoDataUrl(null);
      setPhotoName(null);
      setIsFormOpen(false);
      await refreshModerationStatus();
      if (moderationToken) {
        await refreshModerationQueue(moderationToken, moderationFilter);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleModerationAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      const isSetup = moderationStatus?.source === 'unconfigured';
      const token = isSetup
        ? await setupModerationPasscode(passcodeInput)
        : await loginModerationPasscode(passcodeInput);
      setModerationToken(token);
      setPasscodeInput('');
      await refreshModerationStatus();
      await refreshModerationQueue(token, moderationFilter);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsAuthenticating(false);
    }
  }

  async function handleModerateAction(
    reviewId: string,
    patch: { status?: ReviewModerationStatus; verifiedPurchase?: boolean }
  ) {
    if (!moderationToken) return;
    setModerationNotice(null);
    try {
      await moderateReview(moderationToken, reviewId, patch);
      setModerationNotice(
        patch.status === 'approved'
          ? 'Review approved and published to the product page.'
          : patch.status === 'rejected'
            ? 'Review rejected and hidden from public view.'
            : 'Review verification status updated.'
      );
      await Promise.all([
        refreshPublicReviews(),
        refreshModerationStatus(),
        refreshModerationQueue(moderationToken, moderationFilter),
      ]);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Moderation update failed.');
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!moderationToken) return;
    setModerationNotice(null);
    try {
      await deleteModerationReview(moderationToken, reviewId);
      setModerationNotice('Review deleted from database.');
      await Promise.all([
        refreshPublicReviews(),
        refreshModerationStatus(),
        refreshModerationQueue(moderationToken, moderationFilter),
      ]);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to delete review.');
    }
  }

  return (
    <section
      id="customer-reviews"
      className="mt-8 rounded-3xl border border-[#F1E5F7] bg-gradient-to-br from-[#FCE4F1]/85 via-white to-[#F1E5F7]/85 p-5 shadow-[0_10px_30px_rgba(101,10,143,0.06)] sm:p-8"
    >
      {/* Top Header & Genuine Rating Summary */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#F1E5F7] pb-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-[#7B16A5]">
            International Customer Feedback
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#222222] sm:text-3xl">
            Customer Reviews &amp; Ratings
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-[#F1E5F7] bg-white px-4 py-3.5 shadow-2xs">
            {genuineTotalCount > 0 ? (
              <div className="flex items-center gap-3">
                <span className="font-display text-3xl font-bold tabular-nums text-[#650A8F]">
                  {genuineAverageRating.toFixed(1)}
                </span>
                <div>
                  {renderStars(genuineAverageRating, 'h-4 w-4')}
                  <p className="mt-1 text-xs font-medium text-[#555555] tabular-nums">
                    Based on {genuineTotalCount} published{' '}
                    {genuineTotalCount === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-[#222222]">
                  Be the first to review this product.
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#555555]">
                  No published customer reviews yet.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIsFormOpen((prev) => !prev);
              setSubmitError(null);
            }}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7B16A5] to-[#650A8F] px-6 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-white shadow-[0_8px_20px_rgba(101,10,143,0.22)] transition-all hover:from-[#650A8F] hover:to-[#4F0770] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7B16A5]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{isFormOpen ? 'CLOSE REVIEW FORM' : 'WRITE A REVIEW'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsModerationOpen((prev) => !prev)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#DEC4EC] bg-white px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-[#650A8F] transition-colors hover:bg-[#F1E5F7]"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>
              Owner Moderation
              {moderationStatus && moderationStatus.pendingCount > 0
                ? ` (${moderationStatus.pendingCount})`
                : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Confirmation Message After Submission */}
      {submitConfirmation && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#20A45A]/30 bg-[#20A45A]/10 px-4 py-3.5 text-xs font-semibold text-[#177E44]"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitConfirmation}</span>
        </div>
      )}

      {/* WRITE A REVIEW FORM */}
      {isFormOpen && (
        <form
          onSubmit={handleReviewSubmit}
          className="mt-6 rounded-2xl border border-[#DEC4EC] bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F1E5F7] pb-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#222222]">
                Write a Review for {productTitle}
              </h3>
              <p className="mt-0.5 text-xs text-[#666666]">
                All submitted reviews are saved for store owner approval before public display.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Close review form"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#650A8F] hover:bg-[#F1E5F7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Customer Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#7B16A5] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Country *
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value as ReviewCountryCode)}
                className="mt-1.5 w-full rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#7B16A5] focus:outline-none"
              >
                {REVIEW_TARGET_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Star Rating *
              </span>
              <div className="mt-1.5 flex items-center gap-1 rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3 py-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="rounded-lg p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'fill-[#F1E5F7] text-[#D7BEE6]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold text-[#650A8F] tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            <div className="sm:col-span-8">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Review Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your experience in a few words"
                className="mt-1.5 w-full rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#7B16A5] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
              Written Review *
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Share what you liked about texture, quality, or results..."
              className="mt-1.5 w-full rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#7B16A5] focus:outline-none"
            />
          </div>

          {/* Optional Product Photo Upload */}
          <div className="mt-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555555]">
              Optional Product Photo
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#DEC4EC] bg-[#FAF7FC] px-4 py-2 text-xs font-semibold text-[#650A8F] transition-colors hover:bg-[#F1E5F7]">
                {isProcessingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                <span>{photoDataUrl ? 'Change Photo' : 'Upload Photo (JPEG / PNG / WebP)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelected}
                  className="sr-only"
                />
              </label>

              {photoDataUrl && (
                <div className="flex items-center gap-2 rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] p-1.5 pr-3">
                  <img
                    src={photoDataUrl}
                    alt="Uploaded review preview"
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <span className="max-w-[140px] truncate text-xs text-[#444444]">
                    {photoName || 'Attached photo'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl(null);
                      setPhotoName(null);
                    }}
                    aria-label="Remove uploaded photo"
                    className="rounded-full p-1 text-[#650A8F] hover:bg-[#FCE4F1]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {submitError && (
            <p className="mt-4 rounded-xl border border-[#D9385A]/35 bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-semibold text-[#A8284B]">
              {submitError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-full border border-[#DEC4EC] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#555555] hover:bg-[#FAF7FC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isProcessingPhoto}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D9385A] via-[#E04362] to-[#E65363] px-7 py-2.5 text-xs font-bold tracking-[0.14em] uppercase text-white shadow-sm transition-all hover:from-[#BC2848] hover:to-[#D9385A] disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isSubmitting ? 'Submitting...' : 'Submit Review'}</span>
            </button>
          </div>
        </form>
      )}

      {/* STORE OWNER MODERATION PANEL */}
      {isModerationOpen && (
        <div className="mt-6 rounded-2xl border border-[#DEC4EC] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E5F7] pb-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#7B16A5]" />
              <h3 className="font-display text-xl font-bold text-[#222222]">
                Store Owner Review Approval
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {moderationToken && (
                <button
                  type="button"
                  onClick={() => {
                    setModerationToken(null);
                    setModerationReviews([]);
                  }}
                  className="rounded-full border border-[#E5CEF0] px-3 py-1 text-[11px] font-semibold text-[#650A8F] hover:bg-[#F1E5F7]"
                >
                  Lock Panel
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsModerationOpen(false)}
                aria-label="Close moderation panel"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#650A8F] hover:bg-[#F1E5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!moderationToken ? (
            <form onSubmit={handleModerationAuth} className="mt-4 max-w-md space-y-3">
              <p className="text-xs leading-relaxed text-[#555555]">
                {moderationStatus?.source === 'unconfigured'
                  ? 'First-time setup: create a store owner passcode (min 6 characters) to approve, reject, or publish submitted customer reviews.'
                  : 'Enter your store owner moderation passcode to review pending submissions.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={
                    moderationStatus?.source === 'unconfigured'
                      ? 'Create owner passcode (6+ chars)'
                      : 'Enter owner passcode'
                  }
                  className="min-w-[210px] flex-1 rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] px-3.5 py-2 text-xs text-[#222222] focus:border-[#7B16A5] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAuthenticating}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#7B16A5] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#650A8F] disabled:opacity-50"
                >
                  {isAuthenticating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {moderationStatus?.source === 'unconfigured' ? 'Set Passcode & Open' : 'Unlock'}
                  </span>
                </button>
              </div>
              {authError && (
                <p className="text-xs font-semibold text-[#A8284B]">{authError}</p>
              )}
            </form>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setModerationFilter(tab)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                        moderationFilter === tab
                          ? 'bg-[#7B16A5] text-white'
                          : 'bg-[#F1E5F7] text-[#650A8F] hover:bg-[#FCE4F1]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-medium text-[#666666]">
                  Showing reviews for {productTitle}
                </span>
              </div>

              {moderationNotice && (
                <p className="rounded-xl bg-[#20A45A]/10 px-3.5 py-2 text-xs font-semibold text-[#177E44]">
                  {moderationNotice}
                </p>
              )}
              {authError && (
                <p className="rounded-xl bg-[#FFF0F3] px-3.5 py-2 text-xs font-semibold text-[#A8284B]">
                  {authError}
                </p>
              )}

              {isLoadingModerationList ? (
                <div className="flex items-center gap-2 py-6 text-xs text-[#666666]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#7B16A5]" />
                  <span>Loading review queue...</span>
                </div>
              ) : moderationReviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#DEC4EC] bg-[#FAF7FC] p-5 text-center text-xs text-[#666666]">
                  No {moderationFilter === 'all' ? '' : moderationFilter} reviews found for this product.
                </p>
              ) : (
                <div className="space-y-3">
                  {moderationReviews.map((rev) => {
                    const country = getReviewCountryMeta(rev.countryCode);
                    return (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#E5CEF0] bg-[#FAF7FC] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#222222]">
                                {rev.authorName}
                              </span>
                              <span className="text-xs text-[#555555]">
                                {country.flag} {rev.countryName}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  rev.status === 'approved'
                                    ? 'bg-[#20A45A]/15 text-[#177E44]'
                                    : rev.status === 'rejected'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {rev.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-bold text-[#222222]">{rev.title}</p>
                            <p className="mt-0.5 text-xs text-[#444444]">{rev.body}</p>
                            {rev.photoDataUrl && (
                              <img
                                src={rev.photoDataUrl}
                                alt={`Customer upload by ${rev.authorName}`}
                                className="mt-2 h-16 w-16 rounded-lg border border-[#E5CEF0] object-cover"
                              />
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            {renderStars(rev.rating, 'h-3.5 w-3.5')}
                            <span className="text-[11px] text-[#666666]">
                              {formatReviewDate(rev.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5CEF0] pt-3">
                          {rev.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleModerateAction(rev.id, { status: 'approved' })}
                              className="rounded-full bg-[#20A45A] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#198749]"
                            >
                              Approve &amp; Publish
                            </button>
                          )}
                          {rev.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleModerateAction(rev.id, { status: 'rejected' })}
                              className="rounded-full border border-[#D9385A] bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#A8284B] hover:bg-[#FFF0F3]"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateAction(rev.id, {
                                verifiedPurchase: !rev.verifiedPurchase,
                              })
                            }
                            className={`rounded-full border px-3.5 py-1.5 text-[11px] font-bold ${
                              rev.verifiedPurchase
                                ? 'border-[#20A45A] bg-[#20A45A]/10 text-[#177E44]'
                                : 'border-[#DEC4EC] bg-white text-[#650A8F]'
                            }`}
                          >
                            {rev.verifiedPurchase
                              ? 'Verified Purchase ✓ (Click to Remove)'
                              : 'Mark Verified Purchase'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            aria-label="Delete review"
                            className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* APPROVED GENUINE CUSTOMER REVIEWS */}
      <div className="mt-6 space-y-6">
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold tracking-wider uppercase text-[#650A8F]">
              Published Customer Reviews ({genuineTotalCount})
            </h3>
          </div>

          {isLoadingReviews ? (
            <div className="flex items-center gap-2 rounded-2xl border border-[#F1E5F7] bg-white p-6 text-xs text-[#555555]">
              <Loader2 className="h-4 w-4 animate-spin text-[#7B16A5]" />
              <span>Loading published reviews...</span>
            </div>
          ) : approvedReviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D7BEE6] bg-white/90 p-6 text-center">
              <p className="font-display text-lg font-bold text-[#222222]">
                Be the first to review this product.
              </p>
              <p className="mt-1 text-xs text-[#555555]">
                Only genuine, store-approved customer submissions appear here. Click{' '}
                <strong className="text-[#650A8F]">Write a Review</strong> above to share honest
                feedback.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {approvedReviews.map((review) => {
                const country = getReviewCountryMeta(review.countryCode);
                return (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#F1E5F7] bg-white p-5 shadow-2xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7B16A5] text-xs font-bold text-white">
                            {getInitials(review.authorName)}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-sm font-bold text-[#222222]">
                                {review.authorName}
                              </p>
                              {review.verifiedPurchase && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#20A45A]/12 px-2 py-0.5 text-[10px] font-bold text-[#177E44]">
                                  <BadgeCheck className="h-3 w-3" />
                                  Verified Purchase
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-medium text-[#555555]">
                              {country.flag} {review.countryName}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {renderStars(review.rating, 'h-3.5 w-3.5')}
                          <p className="mt-1 text-[11px] text-[#666666]">
                            {formatReviewDate(review.createdAt)}
                          </p>
                        </div>
                      </div>

                      <h4 className="mt-3 text-sm font-bold text-[#222222]">{review.title}</h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#333333]">
                        {review.body}
                      </p>
                    </div>

                    {review.photoDataUrl && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setLightboxImage(review.photoDataUrl || null)}
                          className="overflow-hidden rounded-xl border border-[#E5CEF0] bg-[#FAF7FC]"
                        >
                          <img
                            src={review.photoDataUrl}
                            alt={`Product photo shared by ${review.authorName}`}
                            className="h-24 w-24 object-cover transition-transform hover:scale-105"
                          />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Uploaded Customer Photo Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer photo preview"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl rounded-2xl bg-white p-3"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close customer photo"
              className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E5F7] text-[#650A8F]"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImage}
              alt="Customer submitted product photo"
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
