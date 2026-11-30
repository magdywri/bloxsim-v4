import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Info, Loader2, X } from 'lucide-react';
import type { BannerOption, PaymentMethod, RobuxPackage, SubscriptionPlan } from '../types/app';
import { PAYMENT_METHODS } from '../data/catalog';
import { formatExactRobux } from '../utils/robux';
import { PaymentBrandBadge, RobuxIcon } from './Icons';
import { BannerBadgeIcon } from './ItemArtwork';

interface QuickPayModalProps {
  pkg: RobuxPackage | null;
  subscription: SubscriptionPlan | null;
  selectedBanner: BannerOption;
  selectedPaymentId: string;
  onSelectPaymentId: (id: string) => void;
  onClose: () => void;
  onCompletePurchase: (robuxAdded: number, title: string, priceUsd: number, isSub: boolean) => void;
}

type PayStage = 'opening' | 'review' | 'submitting' | 'working' | 'success';

export function QuickPayModal({
  pkg,
  subscription,
  selectedBanner,
  selectedPaymentId,
  onSelectPaymentId,
  onClose,
  onCompletePurchase,
}: QuickPayModalProps) {
  const [stage, setStage] = useState<PayStage>('opening');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const timersRef = useRef<number[]>([]);

  const isOpen = Boolean(pkg || subscription);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearTimers();
    if (!isOpen) return;
    setStage('opening');
    setDropdownOpen(false);
    const t = window.setTimeout(() => setStage('review'), 900);
    timersRef.current.push(t);
    return () => clearTimers();
  }, [clearTimers, isOpen, pkg?.id, subscription?.id]);

  if (!isOpen) return null;

  const activePayment: PaymentMethod =
    PAYMENT_METHODS.find((m) => m.id === selectedPaymentId) ?? PAYMENT_METHODS[0];

  const title = pkg ? `${formatExactRobux(pkg.amount)} Robux` : `${subscription!.name} Membership`;
  const price = pkg ? pkg.price : subscription!.price;
  const robuxToGrant = pkg ? pkg.amount : (subscription?.monthlyRobux ?? 0);

  const handleClose = () => {
    clearTimers();
    onClose();
  };

  const handlePayNow = () => {
    if (stage !== 'review') return;
    clearTimers();
    setDropdownOpen(false);
    setStage('submitting');
    const t1 = window.setTimeout(() => {
      setStage('working');
      const t2 = window.setTimeout(() => {
        setStage('success');
      }, 2400);
      timersRef.current.push(t2);
    }, 4500);
    timersRef.current.push(t1);
  };

  const handleConfirmOk = () => {
    clearTimers();
    onCompletePurchase(robuxToGrant, title, price, Boolean(subscription));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Pay"
    >
      {/* Initial spinner before modal renders */}
      {stage === 'opening' && (
        <div className="flex items-center justify-center" aria-label="Loading payment dialog">
          <div className="w-9 h-9 rounded-full border-[3px] border-black/15 border-t-[#111216] dark:border-white/15 dark:border-t-white animate-spin" />
        </div>
      )}

      {/* Main Quick Pay Card */}
      {(stage === 'review' || stage === 'submitting') && (
        <div className="w-full max-w-[540px] rounded-xl bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] overflow-visible animate-modal-pop">
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <h2 className="text-[20px] font-bold tracking-tight">Quick Pay</h2>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Quick Pay"
              className="p-1 rounded-md text-[#60646C] hover:text-[#111216] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 pb-6">
            {/* Item Summary Row */}
            <div className="flex flex-wrap items-center gap-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#F4F5F7] dark:bg-[#272A32] flex items-center justify-center">
                  <RobuxIcon size={28} />
                </div>
                <div>
                  <div className="text-[16px] font-bold tabular-nums">{title}</div>
                  <div className="text-[13px] text-[#60646C] dark:text-[#9CA3AF] tabular-nums">
                    ${price.toFixed(2)}
                    {subscription ? '/month' : ''}
                  </div>
                </div>
              </div>

              {pkg?.isBonusTier && (
                <>
                  <span className="text-[20px] font-semibold text-[#60646C]">+</span>
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-lg overflow-hidden border border-black/10 shrink-0">
                      <BannerBadgeIcon banner={selectedBanner} />
                    </div>
                    <div>
                      <div className="text-[14px] font-bold leading-tight">{selectedBanner.title}</div>
                      <div className="text-[12px] text-[#60646C] dark:text-[#9CA3AF]">Bonus Virtual Item</div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Subtotal & Tax */}
            <div className="mt-3 space-y-1.5 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563] dark:text-[#9CA3AF]">Subtotal</span>
                <span className="font-medium tabular-nums">${price.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#4B5563] dark:text-[#9CA3AF]">
                  Tax
                  <Info className="w-3.5 h-3.5 text-[#8C929C]" />
                </span>
                <span className="font-medium tabular-nums">$0.00</span>
              </div>
              <div className="h-px bg-[#E5E7EB] dark:bg-[#2F333C] my-2.5" />
              <div className="flex items-center justify-between text-[15px] font-bold">
                <span>Total due</span>
                <span className="tabular-nums">${price.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Method Dropdown */}
            <div className="mt-5 relative">
              <p className="text-[13px] text-[#4B5563] dark:text-[#9CA3AF] mb-2">
                The amount will be charged to:
              </p>

              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
                aria-label="Select payment method"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#24272F] hover:border-[#9CA3AF] transition-colors"
              >
                <div className="flex items-center gap-3 text-[14px]">
                  <PaymentBrandBadge brand={activePayment.brand} />
                  <span className="font-semibold tabular-nums">{activePayment.masked}</span>
                  <span className="text-[#60646C] dark:text-[#9CA3AF] text-[13px] ml-2">
                    Exp: {activePayment.exp}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-[#60646C]" />
              </button>

              {dropdownOpen && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#24272F] border border-[#D4D7DC] dark:border-[#3A3E48] shadow-xl py-1.5 z-20 animate-modal-pop">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        onSelectPaymentId(pm.id);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-[13px] hover:bg-[#F2F4F7] dark:hover:bg-[#30343F] ${
                        pm.id === activePayment.id ? 'bg-[#EEF2FF] dark:bg-[#2B3352]' : ''
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <PaymentBrandBadge brand={pm.brand} />
                        <span className="font-semibold">{pm.label}</span>
                      </span>
                      <span className="text-[12px] text-[#6B7280] tabular-nums">{pm.masked}</span>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="mt-2.5 text-[13px] font-medium text-[#335FFF] hover:underline"
              >
                Use a different payment method
              </button>
            </div>

            {/* Legal fine print */}
            <p className="mt-4 text-[10.5px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
              I agree I am purchasing a limited license to access the product governed by the{' '}
              <span className="underline">Terms of Use</span>. By purchasing Robux, you agree to the{' '}
              <span className="underline">Terms of Use</span>, including the arbitration clause and revocation policy,
              and confirm that you are 18+ or have parent/guardian permission to make this simulated purchase.
            </p>

            {/* Footer buttons or submitting spinner */}
            <div className="mt-5 flex items-center justify-center gap-3 min-h-[42px]">
              {stage === 'submitting' ? (
                <div className="flex items-center justify-center py-1" aria-label="Processing payment">
                  <div className="w-7 h-7 rounded-full border-[2.5px] border-black/15 border-t-[#111216] dark:border-white/15 dark:border-t-white animate-spin" />
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePayNow}
                    data-testid="quickpay-confirm-btn"
                    className="px-6 py-2.5 rounded-lg bg-[#335FFF] hover:bg-[#254CE0] text-white text-[14px] font-bold transition-colors"
                  >
                    Pay Now
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-6 py-2.5 rounded-lg bg-white dark:bg-[#272A32] border border-[#D4D7DC] dark:border-[#3A3E48] hover:bg-[#F2F4F7] dark:hover:bg-[#313540] text-[14px] font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Working... Modal */}
      {stage === 'working' && (
        <div
          data-testid="quickpay-working"
          className="w-full max-w-[380px] rounded-xl bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] px-6 py-6 flex items-center gap-3.5 animate-modal-pop"
        >
          <Loader2 className="w-6 h-6 animate-spin text-[#60646C] dark:text-[#9CA3AF]" />
          <span className="text-[15px] font-medium">Working...</span>
        </div>
      )}

      {/* Purchase Successful Modal */}
      {stage === 'success' && (
        <div
          data-testid="quickpay-success"
          className="w-full max-w-[380px] rounded-xl bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] px-6 py-6 animate-modal-pop"
        >
          <p className="text-[14px] leading-relaxed text-[#1F2329] dark:text-[#E5E7EB] mb-5">
            Purchase successful, your product will be delivered shortly.
          </p>
          <button
            type="button"
            onClick={handleConfirmOk}
            data-testid="quickpay-ok-btn"
            className="px-5 py-1.5 rounded-md border border-[#D4D7DC] dark:border-[#3A3E48] hover:bg-[#F2F4F7] dark:hover:bg-[#2C303A] text-[13px] font-semibold transition-colors"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}
