import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AutoGiftConfig,
  AutoGiftLog,
  AutoGiftPhase,
  Friend,
  NotificationStyle,
  SendModalState,
} from '../types/app';
import {
  buildDigitTypingSteps,
  buildUsernamePool,
  computeTypingDelayMs,
  formatExactRobux,
  generateRealisticRobuxAmount,
  resolveProfileByUsername,
} from '../utils/robux';
import { AUTO_GIFT_ROBLOX_USERNAMES, shuffleUsernames } from '../data/autoGiftUsernames';
import {
  batchHydrateRobloxProfiles,
  fetchLiveRobloxProfile,
  getCachedProfileSync,
} from '../utils/robloxApi';
import { playSendRobuxSound } from '../utils/sounds';

interface UseAutoGiftParams {
  config: AutoGiftConfig;
  robuxBalance: number;
  notificationStyle: NotificationStyle;
  excludedUsernames: string[];
  demoActivated: boolean;
  onActivateDemo: () => void;
  onCloseEditProfile: () => void;
  onNavigateHome: () => void;
  onUpdateSendModal: (updater: (prev: SendModalState) => SendModalState) => void;
  onCompleteBotTransfer: (recipientDisplay: string, recipientUser: string, amount: number) => void;
  onShowToast: (msg: string) => void;
}

// Uses 340+ curated, real, diverse, non-verified Roblox accounts from autoGiftUsernames.ts

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function normalizeAutoGiftRecipient(raw: Friend): Friend {
  return {
    ...raw,
    hasVerifiedBadge: false,
    connectedYears: 0,
    mutualConnections: 0,
  };
}

export function useAutoGift({
  config,
  robuxBalance,
  notificationStyle,
  excludedUsernames,
  demoActivated,
  onActivateDemo,
  onCloseEditProfile,
  onNavigateHome,
  onUpdateSendModal,
  onCompleteBotTransfer,
  onShowToast,
}: UseAutoGiftParams) {
  const usernamePool = useMemo(() => {
    const base = buildUsernamePool(5344);
    const seen = new Set(AUTO_GIFT_ROBLOX_USERNAMES.map((u) => u.toLowerCase()));
    const filtered = base.filter((u) => !seen.has(u.toLowerCase()));
    return [
      ...AUTO_GIFT_ROBLOX_USERNAMES,
      ...filtered.slice(0, Math.max(0, 5344 - AUTO_GIFT_ROBLOX_USERNAMES.length)),
    ];
  }, []);

  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<AutoGiftPhase>('idle');
  const [logs, setLogs] = useState<AutoGiftLog[]>(() => [
    {
      id: 'init-1',
      time: 'SYSTEM',
      level: 'system',
      message: 'Auto Gifter initialized. Press F4 to start.',
    },
    {
      id: 'init-2',
      time: nowTime(),
      level: 'info',
      message: 'Loaded 5,344 usernames from /assets/data/u_list.txt',
    },
  ]);

  const runningRef = useRef(false);
  const runIdRef = useRef(0);
  const balanceRef = useRef(robuxBalance);
  const configRef = useRef(config);
  const notifStyleRef = useRef(notificationStyle);
  const demoActivatedRef = useRef(demoActivated);
  const excludedSetRef = useRef<Set<string>>(new Set());
  const shuffledRealPoolRef = useRef<string[]>(shuffleUsernames(AUTO_GIFT_ROBLOX_USERNAMES));
  const poolIndexRef = useRef(0);
  const hydratedChunksRef = useRef<Set<number>>(new Set());
  const timersRef = useRef<number[]>([]);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  balanceRef.current = robuxBalance;
  configRef.current = config;
  notifStyleRef.current = notificationStyle;
  demoActivatedRef.current = demoActivated;
  excludedSetRef.current = new Set(
    excludedUsernames.map((u) => u.trim().toLowerCase()).filter(Boolean)
  );

  const appendLog = useCallback((level: AutoGiftLog['level'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-80),
      { id: `${Date.now()}-${Math.random()}`, time: nowTime(), level, message },
    ]);
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const sleep = useCallback((ms: number, runId: number): Promise<boolean> => {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        resolve(runningRef.current && runIdRef.current === runId);
      }, Math.max(20, ms));
      timersRef.current.push(id);
    });
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  const prewarmNormalBatch = useCallback((cursor: number) => {
    const chunkSize = 35;
    const list = shuffledRealPoolRef.current;
    const chunkIdx = Math.floor((cursor % list.length) / chunkSize);
    if (hydratedChunksRef.current.has(chunkIdx)) return;
    hydratedChunksRef.current.add(chunkIdx);
    const slice = list.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
    if (slice.length > 0) {
      batchHydrateRobloxProfiles(slice).catch(() => {});
    }
  }, []);

  const pickNextNonFriendUsername = useCallback((): string => {
    let list = shuffledRealPoolRef.current;
    if (poolIndexRef.current >= list.length) {
      // Completed full shuffled cycle -> reshuffle cleanly for fresh variety
      shuffledRealPoolRef.current = shuffleUsernames(AUTO_GIFT_ROBLOX_USERNAMES);
      hydratedChunksRef.current.clear();
      poolIndexRef.current = 0;
      list = shuffledRealPoolRef.current;
    }

    const total = list.length;
    for (let attempt = 0; attempt < total; attempt++) {
      const idx = (poolIndexRef.current + attempt) % total;
      const candidate = list[idx];
      if (!excludedSetRef.current.has(candidate.toLowerCase())) {
        poolIndexRef.current = idx + 1;
        prewarmNormalBatch(idx);
        // Also warm the upcoming chunk slightly ahead when near chunk end
        if ((idx + 5) % 35 === 0) {
          prewarmNormalBatch(idx + 5);
        }
        return candidate;
      }
    }
    return 'velvetmoons';
  }, [prewarmNormalBatch]);

  const stop = useCallback(
    (reason?: string) => {
      if (!runningRef.current) return;
      runningRef.current = false;
      runIdRef.current += 1;
      clearAllTimers();
      releaseWakeLock();
      setRunning(false);
      setPhase('idle');
      appendLog('warn', reason ?? 'Auto Gift stopped by user.');
    },
    [appendLog, clearAllTimers, releaseWakeLock]
  );

  const runLoop = useCallback(
    async (runId: number) => {
      // Pre-warm first batch immediately in background (1 fast batch request for 37 real normal accounts)
      prewarmNormalBatch(poolIndexRef.current);

      while (runningRef.current && runIdRef.current === runId) {
        try {
          const cfg = configRef.current;
          const currentBal = balanceRef.current;

          const chosenAmount = generateRealisticRobuxAmount(cfg.amountMin, cfg.amountMax, currentBal);
          if (chosenAmount === null) {
            appendLog(
              'warn',
              `Paused: Balance (${formatExactRobux(currentBal)}) is below minimum gift amount (${formatExactRobux(cfg.amountMin)}).`
            );
            onShowToast('Auto Gift stopped: insufficient Robux balance');
            stop('Stopped due to insufficient balance.');
            return;
          }

          // Pick a real everyday non-verified account that is NEVER in Friends
          const targetUsername = pickNextNonFriendUsername();
          const fallbackProfile = normalizeAutoGiftRecipient(resolveProfileByUsername(targetUsername));
          const cachedSync = getCachedProfileSync(targetUsername);

          const liveProfilePromise: Promise<Friend> = cachedSync
            ? Promise.resolve(normalizeAutoGiftRecipient(cachedSync))
            : Promise.race<Friend>([
                fetchLiveRobloxProfile(targetUsername)
                  .then((p) => normalizeAutoGiftRecipient(p))
                  .catch(() => fallbackProfile),
                new Promise<Friend>((resolve) => {
                  const tid = window.setTimeout(() => resolve(fallbackProfile), 1800);
                  timersRef.current.push(tid);
                }),
              ]);

          // 1. Wait on Home Screen
          setPhase('wait-home');
          if (!(await sleep(cfg.homeScreenWaitSec * 1000, runId))) return;

          // 2. Open Send Robux modal
          setPhase('open-modal');
          onUpdateSendModal(() => ({
            open: true,
            mode: 'robux',
            giftItem: null,
            step: 'search',
            searchQuery: '',
            selectedRecipient: null,
            botPrefetchedRecipient: null,
            amount: 0,
            isSending: false,
            lastSentMessage: '',
            drivenByBot: true,
          }));
          if (!(await sleep(cfg.modalOpenWaitSec * 1000, runId))) return;

          // 3. Type target username realistically character-by-character
          setPhase('typing');
          appendLog('info', `Searching target player: @${targetUsername}`);

          const baseCharMs = computeTypingDelayMs(cfg.typingSpeedWpm);
          let typed = '';
          for (let i = 0; i < targetUsername.length; i++) {
            typed += targetUsername[i];
            const snap = typed;
            onUpdateSendModal((prev) => ({ ...prev, searchQuery: snap }));
            const jitter = baseCharMs * (0.75 + Math.random() * 0.5);
            if (!(await sleep(jitter, runId))) return;
          }

          // 4. Resolve pre-fetched normal profile (bounded by 1.8s race so NEVER hangs) and show result
          const recipient = await liveProfilePromise;
          if (!runningRef.current || runIdRef.current !== runId) return;

          setPhase('wait-result');
          onUpdateSendModal((prev) => ({
            ...prev,
            botPrefetchedRecipient: recipient,
          }));
          if (!(await sleep(cfg.waitAfterResultSec * 1000, runId))) return;

          // 5. Select recipient profile
          setPhase('wait-select');
          onUpdateSendModal((prev) => ({
            ...prev,
            selectedRecipient: recipient,
            step: 'amount',
            amount: 0,
          }));
          if (!(await sleep(cfg.waitAfterSelectSec * 1000, runId))) return;

          // 6. Type realistic 0-ending Robux amount one digit at a time (e.g. 1 -> 12 -> 120 -> 1200)
          setPhase('enter-amount');
          const digitSteps = buildDigitTypingSteps(chosenAmount);
          const digitBaseMs = Math.max(
            115,
            Math.min(280, Math.round(computeTypingDelayMs(cfg.typingSpeedWpm) * 1.15))
          );
          for (let i = 0; i < digitSteps.length; i++) {
            const partialAmount = digitSteps[i];
            onUpdateSendModal((prev) => ({ ...prev, amount: partialAmount }));
            if (i < digitSteps.length - 1) {
              const digitJitter = digitBaseMs * (0.8 + Math.random() * 0.45);
              if (!(await sleep(digitJitter, runId))) return;
            }
          }
          appendLog(
            'info',
            `Typed ${formatExactRobux(chosenAmount)} Robux digit-by-digit for ${recipient.displayName}`
          );

          // 7. Wait before clicking Next
          setPhase('wait-next');
          if (!(await sleep(cfg.waitBeforeNextSec * 1000, runId))) return;

          // 8. Move to Confirmation Screen
          setPhase('confirm-send');
          onUpdateSendModal((prev) => ({ ...prev, step: 'confirm' }));
          if (!(await sleep(cfg.waitBeforeFinalSendSec * 1000, runId))) return;

          // 9. Click Send (play send sound right on press + realistic 2.2s circular spinner state)
          setPhase('sending');
          playSendRobuxSound();
          onUpdateSendModal((prev) => ({ ...prev, isSending: true }));
          if (!(await sleep(2200, runId))) return;

          // 10. Commit balance deduction & log transaction
          onCompleteBotTransfer(recipient.displayName, recipient.username, chosenAmount);
          balanceRef.current = Math.max(0, balanceRef.current - chosenAmount);
          const msg = `You sent ${formatExactRobux(chosenAmount)} Robux`;
          appendLog(
            'success',
            `Sent ${formatExactRobux(chosenAmount)} Robux to @${recipient.username} (Balance: ${formatExactRobux(balanceRef.current)})`
          );

          // 11. Show Success Modal or Toast
          setPhase('show-success');
          if (notifStyleRef.current === 'toast') {
            onUpdateSendModal((prev) => ({
              ...prev,
              open: false,
              isSending: false,
              drivenByBot: false,
              botPrefetchedRecipient: null,
            }));
            onShowToast(msg);
            if (!(await sleep(1800, runId))) return;
          } else {
            onUpdateSendModal((prev) => ({
              ...prev,
              isSending: false,
              step: 'success',
              lastSentMessage: msg,
            }));
            const minMs = cfg.successModalMinSec * 1000;
            const maxMs = Math.max(minMs, cfg.successModalMaxSec * 1000);
            const holdMs = minMs + Math.random() * (maxMs - minMs);
            if (!(await sleep(holdMs, runId))) return;

            onUpdateSendModal((prev) => ({
              ...prev,
              open: false,
              drivenByBot: false,
              botPrefetchedRecipient: null,
            }));
          }

          // 12. Cycle delay before next gift
          setPhase('cycle-delay');
          const cMin = cfg.cycleDelayMinSec * 1000;
          const cMax = Math.max(cMin, cfg.cycleDelayMaxSec * 1000);
          const cycleMs = cMin + Math.random() * (cMax - cMin);
          if (!(await sleep(cycleMs, runId))) return;
        } catch {
          // Never allow any transient error to stall or break the Auto Gift loop on stream
          if (!(await sleep(1000, runId))) return;
        }
      }
    },
    [
      appendLog,
      onCompleteBotTransfer,
      onShowToast,
      onUpdateSendModal,
      pickNextNonFriendUsername,
      prewarmNormalBatch,
      sleep,
      stop,
    ]
  );

  const start = useCallback(() => {
    if (runningRef.current) return;
    if (!demoActivatedRef.current) {
      onActivateDemo();
    }
    runningRef.current = true;
    const nextRunId = runIdRef.current + 1;
    runIdRef.current = nextRunId;
    setRunning(true);
    setPhase('wait-home');
    appendLog('system', `Auto Gift started (${configRef.current.shortcutKey} to stop).`);

    // Request Wake Lock if enabled
    if (configRef.current.keepScreenAwake && 'wakeLock' in navigator) {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      nav.wakeLock
        ?.request('screen')
        .then((lock) => {
          wakeLockRef.current = lock;
        })
        .catch(() => {});
    }

    onNavigateHome();
    onCloseEditProfile();
    void runLoop(nextRunId);
  }, [appendLog, onActivateDemo, onCloseEditProfile, onNavigateHome, runLoop]);

  const toggle = useCallback(() => {
    if (runningRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  // Global keyboard shortcut (default F4)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const configured =
        configRef.current.shortcutKey.length === 1
          ? configRef.current.shortcutKey.toUpperCase()
          : configRef.current.shortcutKey;

      // Function keys like F4 work anywhere; single letters skip text inputs
      if (key === configured && (configured.startsWith('F') || !isInput)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      clearAllTimers();
      releaseWakeLock();
    };
  }, [clearAllTimers, releaseWakeLock]);

  return {
    running,
    phase,
    logs,
    usernamePoolSize: usernamePool.length,
    start,
    stop,
    toggle,
    clearLogs: () =>
      setLogs([
        {
          id: `clr-${Date.now()}`,
          time: 'SYSTEM',
          level: 'system',
          message: `Console cleared. Press ${configRef.current.shortcutKey} to toggle Auto Gift.`,
        },
      ]),
  };
}
