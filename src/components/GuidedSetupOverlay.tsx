import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Search, Sparkles } from 'lucide-react';
import type { AutoGiftConfig } from '../types/app';
import { RobuxIcon } from './Icons';
import { UserAvatar } from './ItemArtwork';

interface GuidedSetupOverlayProps {
  open: boolean;
  config: AutoGiftConfig;
  onSave: (next: AutoGiftConfig) => void;
  onClose: () => void;
}

export function GuidedSetupOverlay({ open, config, onSave, onClose }: GuidedSetupOverlayProps) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<AutoGiftConfig>(config);

  useEffect(() => {
    if (open) {
      setDraft(config);
      setStep(1);
    }
  }, [open, config]);

  if (!open) return null;

  const estimatedCycleSec = Math.round(
    draft.homeScreenWaitSec +
      draft.modalOpenWaitSec +
      1.8 +
      draft.waitAfterResultSec +
      draft.waitAfterSelectSec +
      0.8 +
      draft.waitBeforeNextSec +
      draft.waitBeforeFinalSendSec +
      2.2 +
      (draft.successModalMinSec + draft.successModalMaxSec) / 2
  );

  const handleComplete = () => {
    onSave(draft);
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 flex flex-col items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Step-by-Step Guided Edit"
    >
      <div className="w-full max-w-[460px] space-y-4 animate-modal-pop">
        {/* Step Controller Card */}
        <div className="rounded-2xl bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white p-5 shadow-2xl border border-[#E5E7EB] dark:border-[#31353E]">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              <Sparkles className="w-3.5 h-3.5" />
              Auto Gift Guide · Step {step} of 6
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-[12px] font-semibold text-[#6B7280] hover:text-[#111216] dark:hover:text-white"
            >
              Close
            </button>
          </div>

          {step === 1 && (
            <>
              <h3 className="text-[16px] font-bold">1. Home Screen Pause Before Opening Send</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                When Auto Gift starts (press <span className="font-mono font-bold text-[#111216] dark:text-white">{draft.shortcutKey}</span> anytime — your sidebar avatar flashes <span className="text-emerald-600 dark:text-emerald-400 font-semibold">green</span> when ON and <span className="text-red-500 font-semibold">red</span> when OFF), it waits briefly on Home before clicking <strong>Send</strong>.
              </p>
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold">Wait before Send (sec)</span>
                  <span className="text-[11px] text-[#2563EB] font-medium">Recommended: 0.8 – 1.5s</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    step={0.1}
                    min={0.2}
                    value={draft.homeScreenWaitSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, homeScreenWaitSec: parseFloat(e.target.value) || 0.5 }))
                    }
                    className="flex-1 h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                  <span className="text-[12px] text-[#6B7280]">sec</span>
                </div>
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <h3 className="text-[16px] font-bold">2. Human Typing Speed (Username &amp; Robux)</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                Controls how fast the bot types each letter of the player&apos;s Roblox username AND how fast it types the Robux amount digit-by-digit. Higher WPM = faster typing; lower WPM = slower, calmer typing.
              </p>
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold">Typing Speed (WPM)</span>
                  <span className="text-[11px] text-[#2563EB] font-medium">Recommended: 70 – 110 WPM</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    step={5}
                    min={20}
                    max={350}
                    value={draft.typingSpeedWpm}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, typingSpeedWpm: parseInt(e.target.value, 10) || 80 }))
                    }
                    className="flex-1 h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                  <span className="text-[12px] text-[#6B7280]">WPM</span>
                </div>
              </label>
            </>
          )}

          {step === 3 && (
            <>
              <h3 className="text-[16px] font-bold">3. Selecting a Real Non-Verified Player</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                Auto Gift automatically picks real, everyday non-verified Roblox players (never your friends). Once the player card appears in search results, set how long to pause before clicking it.
              </p>
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold">Player Select Delay (sec)</span>
                  <span className="text-[11px] text-[#2563EB] font-medium">Recommended: 0.8 – 1.4s</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    step={0.1}
                    min={0.2}
                    value={draft.waitAfterResultSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, waitAfterResultSec: parseFloat(e.target.value) || 1 }))
                    }
                    className="flex-1 h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                  <span className="text-[12px] text-[#6B7280]">sec</span>
                </div>
              </label>
            </>
          )}

          {step === 4 && (
            <>
              <h3 className="text-[16px] font-bold">4. Digit-by-Digit Robux Amount &amp; Range</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                After opening the amount screen, the bot waits briefly, picks a realistic 0-ending amount inside your Min–Max range, and types it <strong>one digit at a time</strong> (<span className="font-mono">1 → 12 → 120 → 1200</span>).
              </p>
              <div className="space-y-2.5">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-semibold">Pause Before Typing Digits (sec)</span>
                    <span className="text-[11px] text-[#2563EB] font-medium">Recommended: 0.8 – 1.2s</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      value={draft.waitAfterSelectSec}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, waitAfterSelectSec: parseFloat(e.target.value) || 1 }))
                      }
                      className="flex-1 h-[36px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                    />
                    <span className="text-[12px] text-[#6B7280]">sec</span>
                  </div>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                      Min Robux
                    </span>
                    <input
                      type="number"
                      step={50}
                      min={10}
                      value={draft.amountMin}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, amountMin: Math.max(10, parseInt(e.target.value, 10) || 100) }))
                      }
                      className="mt-1 w-full h-[36px] px-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none focus:border-[#335FFF]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                      Max Robux
                    </span>
                    <input
                      type="number"
                      step={50}
                      min={10}
                      value={draft.amountMax}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, amountMax: Math.max(10, parseInt(e.target.value, 10) || 500) }))
                      }
                      className="mt-1 w-full h-[36px] px-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none focus:border-[#335FFF]"
                    />
                  </label>
                </div>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h3 className="text-[16px] font-bold">5. Confirm &amp; Press Send</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                On the confirmation card, set how long the bot waits before pressing <strong>Send</strong>. Right when pressed, the Send sound plays and the button spins realistically for ~2.2 seconds.
              </p>
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold">Confirm Send Delay (sec)</span>
                  <span className="text-[11px] text-[#2563EB] font-medium">Recommended: 0.8 – 1.5s</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    step={0.1}
                    min={0.2}
                    value={draft.waitBeforeFinalSendSec}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        waitBeforeFinalSendSec: parseFloat(e.target.value) || 1,
                      }))
                    }
                    className="flex-1 h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                  <span className="text-[12px] text-[#6B7280]">sec</span>
                </div>
              </label>
            </>
          )}

          {step === 6 && (
            <>
              <h3 className="text-[16px] font-bold">6. Success Display &amp; Next Cycle</h3>
              <p className="text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-3">
                Choose how long the &quot;You sent ... Robux&quot; confirmation stays visible before closing and moving to the next player. Estimated full cycle: <strong>~{estimatedCycleSec}s per gift</strong>.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11.5px] font-semibold">Min Visible (sec)</span>
                  <input
                    type="number"
                    step={0.5}
                    min={1}
                    value={draft.successModalMinSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, successModalMinSec: parseFloat(e.target.value) || 4 }))
                    }
                    className="mt-1 w-full h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11.5px] font-semibold">Max Visible (sec)</span>
                  <input
                    type="number"
                    step={0.5}
                    min={1}
                    value={draft.successModalMaxSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, successModalMaxSec: parseFloat(e.target.value) || 6 }))
                    }
                    className="mt-1 w-full h-[38px] px-3 rounded-lg border-2 border-[#335FFF] bg-white dark:bg-[#23262E] font-bold tabular-nums outline-none"
                  />
                </label>
              </div>
            </>
          )}

          {/* Footer dots + Next/Back */}
          <div className="mt-5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span
                  key={n}
                  className={`h-2 rounded-full transition-all ${
                    n === step ? 'w-5 bg-[#2563EB]' : n < step ? 'w-2 bg-[#93C5FD]' : 'w-2 bg-[#D1D5DB]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="px-3 py-1.5 text-[12.5px] font-semibold text-[#60646C] hover:text-[#111216] dark:hover:text-white"
                >
                  Back
                </button>
              )}
              {step < 6 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold inline-flex items-center gap-1"
                >
                  Next Step
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleComplete}
                  data-testid="guided-complete-btn"
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold inline-flex items-center gap-1"
                >
                  Save &amp; Finish
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Highlighted Target Element Preview Card */}
        <div className="rounded-2xl bg-white dark:bg-[#1E2025] p-4 shadow-xl border-2 border-[#335FFF] relative">
          <span className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10.5px] font-bold">
            Live Stage Preview
          </span>

          {step === 1 && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[13px] text-[#6B7280]">Home Balance Bar</span>
              <span className="px-3.5 py-1.5 rounded-lg bg-[#EBEDF0] dark:bg-[#2A2E37] text-[13px] font-semibold">
                ↑ Send
              </span>
            </div>
          )}

          {step === 2 && (
            <div className="relative pt-1">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <div className="h-[38px] pl-9 pr-3 rounded-full border border-[#335FFF] bg-white dark:bg-[#262932] flex items-center text-[13px] text-[#111216] dark:text-white font-medium">
                Skywalker202<span className="inline-block w-[1.5px] h-4 bg-[#335FFF] ml-0.5 animate-pulse" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex items-center gap-3 pt-1">
              <UserAvatar seed="Skywalker2020" size={40} />
              <div>
                <div className="text-[13.5px] font-bold flex items-center gap-2">
                  Skywalker2020
                  <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] text-[10px] font-bold">
                    Normal Player
                  </span>
                </div>
                <div className="text-[11.5px] text-[#6B7280]">@Skywalker2020 · Non-friend</div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col items-center gap-1.5 py-1.5">
              <div className="flex items-center justify-center gap-2">
                <RobuxIcon size={24} />
                <span className="text-[28px] font-semibold tabular-nums">1200</span>
              </div>
              <div className="text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA]">
                Typed digit-by-digit: 1 → 12 → 120 → 1200
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="py-2 rounded-xl bg-[#335FFF] text-white text-center text-[13px] font-bold">
                Send
              </div>
              <div className="py-2 rounded-xl bg-[#EBEDF0] dark:bg-[#2A2E37] text-center text-[13px] font-bold">
                Edit
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="text-center py-2">
              <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#111216] dark:border-white flex items-center justify-center mb-1.5">
                <Check className="w-5 h-5" />
              </div>
              <div className="text-[13px] font-semibold">You sent 1,200 Robux</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
