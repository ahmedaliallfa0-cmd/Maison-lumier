import { ArrowLeft, LogOut, Package, User } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, STORE_CONFIG } from '../config/storeConfig';
import {
  registerCustomer,
  signInCustomer,
  type CustomerProfile,
} from '../services/shopifyClient';

interface SignInAccountPageProps {
  customer: CustomerProfile | null;
  onAuthenticated: (profile: CustomerProfile) => void;
  onSignOut: () => void;
  onBackToStore: () => void;
}

export function SignInAccountPage({
  customer,
  onAuthenticated,
  onSignOut,
  onBackToStore,
}: SignInAccountPageProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const profile =
        mode === 'signin'
          ? await signInCustomer(email, password)
          : await registerCustomer({ firstName, lastName, email, password });
      onAuthenticated(profile);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete authentication.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="w-full bg-white">
      <div className="w-full border-b border-[#E6DED2] bg-[#FAF8F5]">
        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onBackToStore();
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#4A4A48] hover:text-[#111111]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </a>

          <p className="mt-6 text-xs font-medium tracking-[0.18em] uppercase text-[#8F6F3D]">
            Client Portal
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#111111] sm:text-5xl">
            {customer ? `Welcome, ${customer.firstName}` : 'Customer Sign In'}
          </h1>
          <p className="mt-3 text-sm text-[#4A4A48]">
            Access your {STORE_CONFIG.brandName} profile and order history.
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
        {customer ? (
          <div className="space-y-10">
            <div className="flex flex-col justify-between gap-4 border border-[#E6DED2] bg-[#FAF8F5] p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center border border-[#D7CCB9] bg-white text-[#111111]">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#111111]">
                    {customer.firstName} {customer.lastName}
                  </h2>
                  <p className="text-sm text-[#4A4A48]">{customer.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111111] px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>

            <section>
              <div className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-[#8F6F3D]" />
                <h2 className="font-display text-2xl font-semibold text-[#111111]">
                  Order History
                </h2>
              </div>

              {customer.orders.length === 0 ? (
                <div className="mt-5 border border-[#E6DED2] bg-[#FAF8F5] p-8 text-center">
                  <p className="text-sm text-[#4A4A48]">
                    You have not placed an order under this email address yet.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToStore}
                    className="mt-5 bg-[#111111] px-6 py-3 text-xs font-semibold tracking-wider uppercase text-white hover:bg-[#2A2A2A]"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {customer.orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-col justify-between gap-4 border border-[#E6DED2] bg-white p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold tracking-wider uppercase text-[#111111]">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true" className="text-[#9E9D98]">·</span>
                          <span className="font-medium text-[#8F6F3D]">
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-[#4A4A48]">
                          Destination: {order.shippingCountry}
                        </p>
                        <p className="mt-1 text-xs text-[#6D6C68]">
                          Placed {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-left tabular-nums sm:text-right">
                        <p className="text-base font-semibold text-[#111111]">
                          {formatMoney(order.finalTotalCents, order.currencyCode)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="mx-auto max-w-md border border-[#E6DED2] bg-[#FAF8F5] p-6 sm:p-8">
            <div className="flex border-b border-[#E6DED2]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMessage(null);
                }}
                className={`w-1/2 pb-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                  mode === 'signin'
                    ? 'border-b-2 border-[#111111] text-[#111111]'
                    : 'text-[#6D6C68] hover:text-[#111111]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                className={`w-1/2 pb-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                  mode === 'register'
                    ? 'border-b-2 border-[#111111] text-[#111111]'
                    : 'text-[#6D6C68] hover:text-[#111111]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#4A4A48]">
                      First Name
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D7CCB9] bg-white px-3.5 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#4A4A48]">
                      Last Name
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D7CCB9] bg-white px-3.5 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#4A4A48]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="mt-1.5 w-full border border-[#D7CCB9] bg-white px-3.5 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#4A4A48]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full border border-[#D7CCB9] bg-white px-3.5 py-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              {errorMessage && (
                <p className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="min-h-[48px] w-full bg-[#111111] py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-white transition-colors hover:bg-[#2A2A2A] disabled:opacity-50"
              >
                {isLoading
                  ? 'Please Wait...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        )}

        <p className="mt-10 text-center text-xs text-[#6D6C68]">
          Need assistance with your account or an order? Email{' '}
          <a
            href={`mailto:${STORE_CONFIG.policies.supportEmail}`}
            className="font-medium lowercase text-[#111111] underline underline-offset-4 hover:text-[#8F6F3D]"
          >
            {STORE_CONFIG.policies.supportEmail}
          </a>{' '}
          or message WhatsApp{' '}
          <a
            href={STORE_CONFIG.policies.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#111111] underline underline-offset-4 hover:text-[#8F6F3D]"
          >
            {STORE_CONFIG.policies.supportWhatsapp}
          </a>
          .
        </p>
      </div>
    </main>
  );
}
