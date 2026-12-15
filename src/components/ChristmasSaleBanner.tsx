import { useEffect, useState } from 'react';
import christmasGiftWrapBg from '../assets/images/christmas_giftwrap_banner_1795608409694.jpg';

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

// Target: December 25, 2026 at 11:59 PM in the visitor/store's local timezone
const CHRISTMAS_TARGET_MS = new Date(2026, 11, 25, 23, 59, 0, 0).getTime();

function computeCountdown(nowMs: number): CountdownState {
  const diff = CHRISTMAS_TARGET_MS - nowMs;
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isLive: false,
  };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function ChristmasSaleBanner() {
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    computeCountdown(Date.now())
  );

  useEffect(() => {
    let timeoutId: number | undefined;
    let isCancelled = false;

    const scheduleNextTick = () => {
      if (isCancelled) return;
      const now = Date.now();
      const nextState = computeCountdown(now);
      setCountdown(nextState);

      if (nextState.isLive) return;

      const msUntilNextSecond = 1000 - (now % 1000) + 15;
      timeoutId = window.setTimeout(scheduleNextTick, msUntilNextSecond);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
        scheduleNextTick();
      }
    };

    scheduleNextTick();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isCancelled = true;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const units = [
    { label: 'DAYS', value: padTwo(countdown.days) },
    { label: 'HOURS', value: padTwo(countdown.hours) },
    { label: 'MINUTES', value: padTwo(countdown.minutes) },
    { label: 'SECONDS', value: padTwo(countdown.seconds) },
  ];

  return (
    <aside
      aria-label="Christmas Sale Announcement"
      className="relative w-full border-b border-[#E3C9A8] bg-[#FFF8F0] text-[#24171D]"
    >
      {/* Top Tier: Gift-Wrapped Heading Band */}
      <div
        className="relative w-full overflow-hidden border-t-2 border-b-2 border-[#D4AF37] bg-[#8E101E] bg-[length:440px_auto] bg-[position:center_14%] bg-repeat-x sm:bg-[length:560px_auto]"
        style={{
          backgroundImage: `url(${christmasGiftWrapBg})`,
        }}
      >
        {/* Subtle Satin Gold Ribbon Trim + Readability Scrim Behind Text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(98,8,20,0.84)_0%,rgba(116,12,26,0.52)_58%,rgba(116,12,26,0.2)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#B8892D] via-[#F7E095] to-[#B8892D] opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#B8892D] via-[#F7E095] to-[#B8892D] opacity-90"
        />

        <div className="relative mx-auto flex w-full max-w-6xl items-center justify-center px-3 py-2.5 text-center sm:px-6 sm:py-3">
          <p className="font-display text-lg font-bold leading-tight tracking-[0.12em] uppercase text-[#FFFDF8] [text-shadow:0_2px_10px_rgba(45,4,10,0.9)] sm:text-2xl md:text-[28px]">
            MERRY CHRISTMAS SALE <span aria-hidden="true">🎄</span>
          </p>
        </div>
      </div>

      {/* Lower Tier: Live Countdown + Festive Bundle Offer Highlight */}
      <div className="relative w-full bg-gradient-to-r from-[#FFF7EE] via-[#FFFDF9] to-[#FFF7EE]">
        {/* Subtle evergreen & gold accent line */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#1D4232]/25 via-[#C9A34E]/60 to-[#1D4232]/25"
        />

        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center gap-1.5 px-3 py-1.5 text-center sm:gap-2 sm:px-6 sm:py-2">
          {/* Live Countdown Timer */}
          {countdown.isLive ? (
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center justify-center rounded-sm border border-[#D4AF37] bg-gradient-to-r from-[#7D0E1B] via-[#A81626] to-[#7D0E1B] px-5 py-1.5 font-display text-base font-bold tracking-[0.14em] uppercase text-[#FFFDF8] shadow-xs sm:text-lg"
            >
              MERRY CHRISTMAS! <span className="ml-1.5" aria-hidden="true">🎄</span>
            </div>
          ) : (
            <div
              role="timer"
              aria-live="off"
              aria-label={`Christmas sale countdown: ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, and ${countdown.seconds} seconds remaining`}
              className="flex items-center justify-center gap-1 sm:gap-2"
            >
              {units.map((unit, index) => (
                <div key={unit.label} className="flex items-center gap-1 sm:gap-2">
                  <div className="flex min-w-[46px] flex-col items-center justify-center rounded-sm border border-[#D4AF37]/80 bg-gradient-to-b from-[#9E1422] to-[#6E0D19] px-1.5 py-1 shadow-[0_2px_8px_rgba(110,13,25,0.16)] sm:min-w-[60px] sm:px-2.5 sm:py-1">
                    <span className="font-sans text-xs font-bold leading-tight tracking-tight text-[#FFFDF8] tabular-nums sm:text-base">
                      {unit.value}
                    </span>
                    <span className="font-sans text-[7.5px] font-semibold tracking-[0.1em] uppercase text-[#F8DF9C] sm:text-[8.5px]">
                      {unit.label}
                    </span>
                  </div>

                  {index < units.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="font-sans text-sm font-bold text-[#8E101E] sm:text-base"
                    >
                      :
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Accurate Festive Bundle Event Callout */}
          <div className="flex w-full items-center justify-center">
            <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-1.5 rounded-sm border border-[#D4AF37]/85 bg-gradient-to-r from-[#8A0F1D] via-[#B41727] to-[#8A0F1D] px-3 py-1 shadow-[0_3px_12px_rgba(138,15,29,0.2)] sm:px-5">
              <p className="font-sans text-[11px] font-extrabold tracking-[0.1em] uppercase text-[#FFFDF8] sm:text-xs md:text-sm">
                <span className="text-white">CHRISTMAS BUNDLE EVENT</span>{' '}
                <span className="text-[#FCE7A8]">· BUY 2, GET 1 FREE (3 UNITS TOTAL)</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
