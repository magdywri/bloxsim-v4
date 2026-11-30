import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Gift,
  Globe,
  Plus,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { BannerOption, RobuxPackage, SubscriptionPlan } from '../types/app';
import {
  BONUS_ROBUX_PACKAGES,
  FAQ_ITEMS,
  STANDARD_ROBUX_PACKAGES,
  SUBSCRIPTION_PLANS,
} from '../data/catalog';
import { formatExactRobux } from '../utils/robux';
import { RobuxIcon, SendBoxIcon } from './Icons';
import { BannerArtwork } from './ItemArtwork';
import { Footer } from './Footer';

interface BuyRobuxViewProps {
  robuxBalance: number;
  selectedBanner: BannerOption;
  onOpenSendRobux: () => void;
  onSelectPackage: (pkg: RobuxPackage) => void;
  onSelectSubscription: (plan: SubscriptionPlan) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  onShowToast: (msg: string) => void;
  highlightSendBtn?: boolean;
}

/**
 * Subtle wavy wireframe mesh backdrop behind "Enjoy up to 25% more Robux" matching image_8399934e.png.
 */
const WavyHeroBackdrop = React.memo(function WavyHeroBackdrop() {
  const hLines = Array.from({ length: 14 }, (_, i) => i);
  const vLines = Array.from({ length: 24 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 960 220"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-65 dark:opacity-15"
    >
      <defs>
        <radialGradient id="mesh-fade" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="70%" stopColor="white" stopOpacity="0.65" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="mesh-mask">
          <rect width="960" height="220" fill="url(#mesh-fade)" />
        </mask>
      </defs>
      <g mask="url(#mesh-mask)" stroke="#CBD5E1" strokeWidth="0.85" fill="none">
        {hLines.map((i) => {
          const y = 12 + i * 16;
          const wave = Math.sin(i * 0.55) * 18;
          return (
            <path
              key={`h-${i}`}
              d={`M 0 ${y} Q 240 ${y - 14 + wave}, 480 ${y + wave * 0.4} T 960 ${y - wave * 0.5}`}
            />
          );
        })}
        {vLines.map((i) => {
          const x = 20 + i * 40;
          const bend = Math.cos(i * 0.4) * 20;
          return (
            <path
              key={`v-${i}`}
              d={`M ${x} 0 Q ${x + bend} 110, ${x - bend * 0.6} 220`}
            />
          );
        })}
      </g>
    </svg>
  );
});

export const BuyRobuxView = React.memo(function BuyRobuxView({
  robuxBalance,
  selectedBanner,
  onOpenSendRobux,
  onSelectPackage,
  onSelectSubscription,
  language,
  onLanguageChange,
  onShowToast,
  highlightSendBtn = false,
}: BuyRobuxViewProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  return (
    <main className="flex-1 min-w-0 bg-white dark:bg-[#121417]">
      {/* Hero area with wavy mesh backdrop + top-right pill balance & Send button */}
      <div className="relative overflow-hidden">
        <WavyHeroBackdrop />

        {/* Top right rounded pill [Robux 8,450 | ↑_ Send] */}
        <div className="relative z-10 w-full max-w-[980px] mx-auto px-4 sm:px-6 pt-3 flex items-center justify-end">
          <div className="inline-flex items-center gap-3.5 pl-4 pr-2 py-1.5 rounded-full bg-[#F5F6F8]/95 dark:bg-[#1E2025]/95 border border-[#ECEEF2] dark:border-[#2C3038] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <div
              data-testid="page-robux-balance"
              className="inline-flex items-center gap-2 text-[20px] font-bold tabular-nums text-[#111216] dark:text-white tracking-[-0.015em]"
            >
              <RobuxIcon size={23} />
              <span>{formatExactRobux(robuxBalance)}</span>
            </div>

            <button
              type="button"
              onClick={onOpenSendRobux}
              data-testid="open-send-robux-btn"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E2E5EA] hover:bg-[#D5D9E1] dark:bg-[#2A2E37] dark:hover:bg-[#353A46] text-[13.5px] font-semibold text-[#111216] dark:text-white transition-all whitespace-nowrap shrink-0 ${
                highlightSendBtn ? 'ring-4 ring-[#335FFF] ring-offset-2 relative z-[65]' : ''
              }`}
            >
              <SendBoxIcon size={15} />
              <span>Send</span>
            </button>
          </div>
        </div>

        {/* Hero Title */}
        <section className="relative z-10 w-full max-w-[740px] mx-auto px-4 sm:px-6 pt-6 pb-9 text-center">
          <h1 className="text-[38px] sm:text-[46px] font-bold leading-[1.12] tracking-[-0.025em] text-[#111216] dark:text-white text-balance">
            Enjoy up to 25%
            <br />
            more Robux
          </h1>
        </section>
      </div>

      {/* Bonus item we picked for you */}
      <section className="w-full max-w-[760px] mx-auto px-4 sm:px-6">
        <h2 className="text-[19px] font-bold tracking-[-0.015em] text-[#111216] dark:text-white mb-3">
          Bonus item we picked for you
        </h2>

        <div className="rounded-xl border border-[#E5E7EB] dark:border-[#2B2E35] bg-[#FAFAFB] dark:bg-[#191B1F] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <BannerArtwork banner={selectedBanner} />

          <div className="divide-y divide-[#ECEEF2] dark:divide-[#262930] px-4 sm:px-6 py-1">
            {BONUS_ROBUX_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <RobuxIcon size={24} />
                    <span className="text-[20px] sm:text-[22px] font-bold tabular-nums tracking-[-0.015em] text-[#111216] dark:text-white">
                      {formatExactRobux(pkg.amount)}
                    </span>
                  </div>

                  {/* Strike-through crossing both muted Robux icon & original amount */}
                  <div className="relative inline-flex items-center gap-1 text-[#8C929C] dark:text-[#6B7280] text-[15px] font-medium tabular-nums after:content-[''] after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.5px] after:bg-[#8C929C] dark:after:bg-[#6B7280]">
                    <RobuxIcon size={16} muted />
                    <span>{formatExactRobux(pkg.originalAmount)}</span>
                  </div>

                  {pkg.bonusMore && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EFF1F4] dark:bg-[#262932] text-[11px] font-semibold text-[#111216] dark:text-[#D1D5DB] tabular-nums">
                      + {formatExactRobux(pkg.bonusMore)} more
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPackage(pkg)}
                  data-testid={`buy-pkg-${pkg.amount}`}
                  className="w-[140px] sm:w-[196px] h-[38px] rounded-lg bg-[#E4E7EC] hover:bg-[#D5D9E1] dark:bg-[#2A2E37] dark:hover:bg-[#353A46] text-[14px] font-semibold tabular-nums text-[#111216] dark:text-white transition-colors shrink-0"
                >
                  ${pkg.price.toFixed(2)}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Robux packages */}
      <section id="section-packages" className="w-full max-w-[760px] mx-auto px-4 sm:px-6 mt-10">
        <h2 className="text-[19px] font-bold tracking-[-0.015em] text-[#111216] dark:text-white">
          Robux packages
        </h2>
        <p className="text-[12px] text-[#60646C] dark:text-[#9CA3AF] mt-1 mb-4">
          By purchasing Robux, you agree to our Terms of Use, including the arbitration clause and revocation policy.
        </p>

        <div className="divide-y divide-[#EBEDF0] dark:divide-[#262930]">
          {STANDARD_ROBUX_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="flex items-center justify-between gap-3 py-3.5"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                <div className="inline-flex items-center gap-2">
                  <RobuxIcon size={24} />
                  <span className="text-[20px] sm:text-[22px] font-bold tabular-nums tracking-[-0.015em] text-[#111216] dark:text-white">
                    {formatExactRobux(pkg.amount)}
                  </span>
                </div>

                <div className="relative inline-flex items-center gap-1 text-[#8C929C] dark:text-[#6B7280] text-[15px] font-medium tabular-nums after:content-[''] after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.5px] after:bg-[#8C929C] dark:after:bg-[#6B7280]">
                  <RobuxIcon size={16} muted />
                  <span>{formatExactRobux(pkg.originalAmount)}</span>
                </div>

                {pkg.bonusMore && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EFF1F4] dark:bg-[#262932] text-[11px] font-semibold text-[#111216] dark:text-[#D1D5DB] tabular-nums">
                    + {formatExactRobux(pkg.bonusMore)} more
                  </span>
                )}

                {pkg.isForYou && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                    <Sparkles className="w-3 h-3" />
                    For you
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectPackage(pkg)}
                data-testid={`buy-pkg-${pkg.amount}`}
                className={`w-[140px] sm:w-[196px] h-[38px] rounded-lg text-[14px] font-semibold tabular-nums transition-colors shrink-0 ${
                  pkg.isForYou
                    ? 'bg-[#335FFF] hover:bg-[#264EE0] text-white'
                    : 'bg-[#D5D9E1] hover:bg-[#C6CBD5] dark:bg-[#2A2E37] dark:hover:bg-[#353A46] text-[#111216] dark:text-white'
                }`}
              >
                ${pkg.price.toFixed(2)}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* New on Roblox (Roblox Plus Subscriptions) */}
      <section id="section-roblox-plus" className="w-full max-w-[760px] mx-auto px-4 sm:px-6 mt-12">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#111216] dark:text-white" />
            <h2 className="text-[20px] font-bold tracking-[-0.015em] text-[#111216] dark:text-white">
              New on Roblox
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onShowToast('Roblox Plus includes monthly Robux, 10% savings, and free gifting')}
            className="text-[13px] font-semibold text-[#111216] dark:text-white underline underline-offset-2 hover:opacity-75"
          >
            Learn more
          </button>
        </div>

        <div className="relative">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-[#E5E7EB] dark:border-[#2B2E35] bg-white dark:bg-[#191B1F] p-5 flex flex-col justify-between min-h-[250px]"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-5">
                    <h3 className="text-[16px] font-bold text-[#111216] dark:text-white">{plan.name}</h3>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      {plan.originalPrice && (
                        <span className="text-[13px] line-through text-[#8C929C]">
                          ${plan.originalPrice.toFixed(2)}
                        </span>
                      )}
                      <span className="text-[15px] font-bold text-[#111216] dark:text-white">
                        ${plan.price.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[12.5px] leading-snug text-[#393B3D] dark:text-[#C5C8CE]"
                      >
                        <span className="mt-0.5 text-[#111216] dark:text-white shrink-0">
                          {feat.icon === 'tag' && <Tag className="w-3.5 h-3.5" />}
                          {feat.icon === 'globe' && <Globe className="w-3.5 h-3.5" />}
                          {feat.icon === 'gift' && <Gift className="w-3.5 h-3.5" />}
                          {feat.icon === 'plus' && <Plus className="w-3.5 h-3.5" />}
                          {feat.icon === 'robux' && <RobuxIcon size={14} />}
                          {feat.icon === 'value' && <Tag className="w-3.5 h-3.5" />}
                        </span>
                        <span>{feat.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSubscription(plan)}
                  className="w-full py-2.5 rounded-lg bg-[#EBEDF0] hover:bg-[#DFE2E7] dark:bg-[#2A2E37] dark:hover:bg-[#353A46] text-[13px] font-semibold tabular-nums text-[#111216] dark:text-white transition-colors"
                >
                  ${plan.price.toFixed(2)}/month
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-label="Next subscription plans"
            onClick={() => onShowToast('Viewing all available Roblox Plus tiers')}
            className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-[#111216] dark:bg-white text-white dark:text-[#111216] shadow-md absolute -right-4 top-1/2 -translate-y-1/2 hover:scale-105 transition-transform"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full max-w-[760px] mx-auto px-4 sm:px-6 mt-14">
        <h2 className="text-[20px] font-bold tracking-[-0.015em] text-[#111216] dark:text-white mb-4">
          FAQ
        </h2>

        <div className="space-y-3">
          {FAQ_ITEMS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={faq.q}
                className="rounded-xl border border-[#E5E7EB] dark:border-[#2B2E35] bg-white dark:bg-[#191B1F] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left text-[14px] font-semibold text-[#111216] dark:text-white hover:bg-[#F7F8FA] dark:hover:bg-[#22252C] transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#60646C] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Footer language={language} onLanguageChange={onLanguageChange} onShowInfo={onShowToast} />
    </main>
  );
});
