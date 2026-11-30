/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Gamepad2, Hammer, Sparkles, TrendingUp, Users } from 'lucide-react';
import type {
  AppSettings,
  AutoGiftConfig,
  EditProfileTab,
  FeedbackSubmission,
  Friend,
  MarketplaceItem,
  PageView,
  RobuxPackage,
  SendModalState,
  SubscriptionPlan,
  TransactionRecord,
  UserProfile,
} from './types/app';
import { HOME_BANNERS, INITIAL_FRIENDS, MARKETPLACE_ITEMS } from './data/catalog';
import { DEFAULT_AUTO_GIFT_CONFIG, formatExactRobux, resolveProfileByUsername } from './utils/robux';
import { batchHydrateRobloxProfiles, fetchLiveRobloxProfile } from './utils/robloxApi';
import { playSendRobuxSound, setSoundsEnabled } from './utils/sounds';
import { TopNavbar } from './components/TopNavbar';
import { Sidebar } from './components/Sidebar';
import { BuyRobuxView } from './components/BuyRobuxView';
import { MarketplaceView } from './components/MarketplaceView';
import { ItemDetailView } from './components/ItemDetailView';
import { QuickPayModal } from './components/QuickPayModal';
import { SendRobuxModal } from './components/SendRobuxModal';
import { EditProfileModal } from './components/EditProfileModal';
import { GuidedSetupOverlay } from './components/GuidedSetupOverlay';
import { FloatingChat } from './components/FloatingChat';
import { Footer } from './components/Footer';
import { useAutoGift } from './hooks/useAutoGift';

const STORAGE_KEY = 'rbx_sim_state_v2';

const INITIAL_PROFILE: UserProfile = {
  displayName: 'SXB_1',
  username: 'xxzezogg',
  avatarSeed: 'SXB_1',
  avatarUrl: '/assets/extracted/avatar-sxb1.png',
  joinedDate: 'June 6, 2022',
  verifiedBadge: false,
  robloxPlusBadge: false,
  enableHeaderUsername: true,
  accessKey: 'R7F8-B3F3-DE97',
};

const INITIAL_SETTINGS: AppSettings = {
  theme: 'light',
  newPhoneModels: true,
  compactBalance: true,
  allowSpacesInSearch: false,
  soundEffects: true,
  notificationStyle: 'modal',
  selectedBannerId: 'steal-brainrot',
  language: 'English (United States)',
};

const INITIAL_SEND_MODAL: SendModalState = {
  open: false,
  mode: 'robux',
  giftItem: null,
  step: 'search',
  searchQuery: '',
  selectedRecipient: null,
  botPrefetchedRecipient: null,
  amount: 0,
  isSending: false,
  lastSentMessage: '',
  drivenByBot: false,
};

function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function nowShortTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [currentView, setCurrentView] = useState<PageView>('home');
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem>(MARKETPLACE_ITEMS[0]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const [profile, setProfile] = useState<UserProfile>(() => saved?.profile ?? INITIAL_PROFILE);
  const [robuxBalance, setRobuxBalance] = useState<number>(() =>
    typeof saved?.robuxBalance === 'number' ? saved.robuxBalance : 8450
  );
  const [friends, setFriends] = useState<Friend[]>(() => saved?.friends ?? INITIAL_FRIENDS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(() => saved?.transactions ?? []);
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...INITIAL_SETTINGS,
    ...(saved?.settings ?? {}),
  }));
  const [autoGiftConfig, setAutoGiftConfig] = useState<AutoGiftConfig>(() => ({
    ...DEFAULT_AUTO_GIFT_CONFIG,
    ...(saved?.autoGiftConfig ?? {}),
  }));
  const [cartIds, setCartIds] = useState<string[]>(() => saved?.cartIds ?? []);
  const [feedbacks, setFeedbacks] = useState<FeedbackSubmission[]>(() => saved?.feedbacks ?? []);

  // Modals
  const [quickPayPkg, setQuickPayPkg] = useState<RobuxPackage | null>(null);
  const [quickPaySub, setQuickPaySub] = useState<SubscriptionPlan | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('pm-visa');

  const [sendModal, setSendModal] = useState<SendModalState>(INITIAL_SEND_MODAL);

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editProfileTab, setEditProfileTab] = useState<EditProfileTab>('profile');
  const [guidedSetupOpen, setGuidedSetupOpen] = useState(false);

  // Timestamp-based timers (zero 1-second full-App re-renders or main-thread lag!)
  const sessionStartRef = useRef<number>(Date.now());
  const [demoActivated, setDemoActivated] = useState<boolean>(() => Boolean(saved?.demoActivated));
  const [demoBaseSeconds] = useState<number>(() =>
    typeof saved?.demoSecondsLeft === 'number' ? saved.demoSecondsLeft : 80 * 60
  );
  const demoStartedAtRef = useRef<number | null>(saved?.demoActivated ? Date.now() : null);

  const computeAccessSecondsLeft = () => {
    const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
    return Math.max(0, 5 * 3600 + 55 * 60 + 39 - elapsed);
  };

  const computeDemoSecondsLeft = () => {
    if (!demoActivated || !demoStartedAtRef.current) return demoBaseSeconds;
    const elapsed = Math.floor((Date.now() - demoStartedAtRef.current) / 1000);
    return Math.max(0, demoBaseSeconds - elapsed);
  };

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Debounced persist to localStorage (never blocks main thread on rapid updates)
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            profile,
            robuxBalance,
            friends,
            transactions: transactions.slice(0, 80),
            settings,
            autoGiftConfig,
            cartIds,
            feedbacks,
            demoActivated,
            demoSecondsLeft: computeDemoSecondsLeft(),
          })
        );
      } catch {
        // Ignore storage quota issues
      }
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    profile,
    robuxBalance,
    friends,
    transactions,
    settings,
    autoGiftConfig,
    cartIds,
    feedbacks,
    demoActivated,
  ]);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const isDark =
        settings.theme === 'dark' ||
        (settings.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', isDark);
    };
    apply();
    if (settings.theme === 'auto') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  // Keep Web Audio sound effects setting synced
  useEffect(() => {
    setSoundsEnabled(settings.soundEffects);
  }, [settings.soundEffects]);

  // Background-hydrate real Roblox 3D avatars for friends without an avatarUrl
  useEffect(() => {
    const missing = friends.filter((f) => !f.avatarUrl).map((f) => f.username);
    if (missing.length === 0) return;
    let active = true;
    batchHydrateRobloxProfiles(missing)
      .then((hydrated) => {
        if (!active || Object.keys(hydrated).length === 0) return;
        setFriends((prev) =>
          prev.map((f) => {
            if (f.avatarUrl) return f;
            const match = hydrated[f.username.toLowerCase()];
            if (!match?.avatarUrl) return f;
            return {
              ...f,
              avatarUrl: match.avatarUrl,
              hasVerifiedBadge: match.hasVerifiedBadge,
              joinedYear: match.joinedYear || f.joinedYear,
              joinedDate: match.joinedDate || f.joinedDate,
            };
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // Run once on mount for initial unhydrated friends
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedBanner = useMemo(
    () => HOME_BANNERS.find((b) => b.id === settings.selectedBannerId) ?? HOME_BANNERS[3],
    [settings.selectedBannerId]
  );

  const excludedAutoGiftUsernames = useMemo(
    () => [
      profile.username,
      profile.displayName,
      ...friends.flatMap((f) => [f.username, f.displayName]),
    ],
    [friends, profile.displayName, profile.username]
  );

  const handleActivateDemo = useCallback(() => {
    if (!demoStartedAtRef.current) {
      demoStartedAtRef.current = Date.now();
    }
    setDemoActivated(true);
  }, []);

  const handleCompleteBotTransfer = useCallback(
    (recipientDisplay: string, recipientUser: string, amount: number) => {
      setRobuxBalance((prev) => Math.max(0, prev - amount));
      setTransactions((prev) => [
        {
          id: `tx-${Date.now()}-${Math.random()}`,
          type: 'send-robux',
          title: `Sent ${formatExactRobux(amount)} Robux`,
          recipient: `${recipientDisplay} (@${recipientUser})`,
          amount,
          isAutoGift: true,
          timestamp: nowShortTime(),
        },
        ...prev,
      ]);
    },
    []
  );

  const autoGift = useAutoGift({
    config: autoGiftConfig,
    robuxBalance,
    notificationStyle: settings.notificationStyle,
    excludedUsernames: excludedAutoGiftUsernames,
    demoActivated,
    onActivateDemo: handleActivateDemo,
    onCloseEditProfile: () => setEditProfileOpen(false),
    onNavigateHome: () => setCurrentView('home'),
    onUpdateSendModal: setSendModal,
    onCompleteBotTransfer: handleCompleteBotTransfer,
    onShowToast: showToast,
  });

  // 1-second green (ON) / red (OFF) flash around top-left Sidebar avatar when Auto Gift toggles
  const [autoGiftFlash, setAutoGiftFlash] = useState<'none' | 'on' | 'off'>('none');
  const [autoGiftFlashKey, setAutoGiftFlashKey] = useState(0);
  const prevAutoGiftRunningRef = useRef<boolean>(false);

  useEffect(() => {
    if (prevAutoGiftRunningRef.current === autoGift.running) return;
    prevAutoGiftRunningRef.current = autoGift.running;
    setAutoGiftFlash(autoGift.running ? 'on' : 'off');
    setAutoGiftFlashKey((k) => k + 1);
    const t = window.setTimeout(() => {
      setAutoGiftFlash('none');
    }, 1050);
    return () => window.clearTimeout(t);
  }, [autoGift.running]);

  const handleOpenEditProfile = useCallback((tab: EditProfileTab = 'profile') => {
    setEditProfileTab(tab);
    setEditProfileOpen(true);
  }, []);

  const handleOpenSendRobux = useCallback(() => {
    setSendModal({
      open: true,
      mode: 'robux',
      giftItem: null,
      step: 'search',
      searchQuery: '',
      selectedRecipient: null,
      amount: 0,
      isSending: false,
      lastSentMessage: '',
      drivenByBot: false,
    });
  }, []);

  const handleOpenGiftModal = useCallback((item: MarketplaceItem) => {
    setSendModal({
      open: true,
      mode: 'gift',
      giftItem: item,
      step: 'search',
      searchQuery: '',
      selectedRecipient: null,
      amount: item.price,
      isSending: false,
      lastSentMessage: '',
      drivenByBot: false,
    });
  }, []);

  const handleCloseSendModal = useCallback(() => {
    if (autoGift.running) {
      autoGift.stop('Auto Gift paused (modal closed).');
    }
    setSendModal(INITIAL_SEND_MODAL);
  }, [autoGift]);

  const handleExecuteManualSend = useCallback(() => {
    if (!sendModal.selectedRecipient || sendModal.isSending) return;
    const isGift = sendModal.mode === 'gift' && sendModal.giftItem !== null;
    const amount = isGift && sendModal.giftItem ? sendModal.giftItem.price : sendModal.amount;
    if (amount <= 0 || amount > robuxBalance) {
      setSendModal((prev) => ({ ...prev, step: 'insufficient' }));
      return;
    }

    playSendRobuxSound();
    setSendModal((prev) => ({ ...prev, isSending: true }));
    window.setTimeout(() => {
      const recipient = sendModal.selectedRecipient!;
      const successText =
        isGift && sendModal.giftItem
          ? `You sent "${sendModal.giftItem.name}" as a gift`
          : `You sent ${formatExactRobux(amount)} Robux`;

      setRobuxBalance((prev) => Math.max(0, prev - amount));
      setTransactions((prev) => [
        {
          id: `tx-${Date.now()}`,
          type: isGift ? 'gift-item' : 'send-robux',
          title:
            isGift && sendModal.giftItem
              ? `Gifted ${sendModal.giftItem.name}`
              : `Sent ${formatExactRobux(amount)} Robux`,
          recipient: `${recipient.displayName} (@${recipient.username})`,
          amount,
          timestamp: nowShortTime(),
        },
        ...prev,
      ]);

      if (settings.notificationStyle === 'toast') {
        setSendModal(INITIAL_SEND_MODAL);
        showToast(successText);
      } else {
        setSendModal((prev) => ({
          ...prev,
          isSending: false,
          step: 'success',
          lastSentMessage: successText,
        }));
      }
    }, 2400);
  }, [robuxBalance, sendModal, settings.notificationStyle, showToast]);

  const handleCompletePurchase = useCallback(
    (robuxAdded: number, title: string, priceUsd: number, isSub: boolean) => {
      if (robuxAdded > 0) {
        setRobuxBalance((prev) => prev + robuxAdded);
      }
      if (isSub) {
        setProfile((p) => ({ ...p, robloxPlusBadge: true }));
      }
      setTransactions((prev) => [
        {
          id: `tx-${Date.now()}`,
          type: isSub ? 'subscription' : 'purchase',
          title,
          amount: robuxAdded,
          priceUsd,
          timestamp: nowShortTime(),
        },
        ...prev,
      ]);
    },
    []
  );

  const handleToggleCart = useCallback((itemId: string) => {
    setCartIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  }, []);

  const handleCheckoutCart = useCallback(
    (items: MarketplaceItem[]) => {
      const total = items.reduce((s, i) => s + i.price, 0);
      if (total > robuxBalance) {
        showToast(`Need ${formatExactRobux(total)} Robux to buy cart items`);
        return;
      }
      setRobuxBalance((prev) => Math.max(0, prev - total));
      setCartIds([]);
      setTransactions((prev) => [
        {
          id: `tx-${Date.now()}`,
          type: 'gift-item',
          title: `Purchased ${items.length} Marketplace item${items.length > 1 ? 's' : ''}`,
          amount: total,
          timestamp: nowShortTime(),
        },
        ...prev,
      ]);
      showToast(`Purchased ${items.length} item${items.length > 1 ? 's' : ''} for ${formatExactRobux(total)} Robux`);
    },
    [robuxBalance, showToast]
  );

  const handleScrollToSection = useCallback((sectionId: string) => {
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#121417] text-[#111216] dark:text-[#F2F4F7]">
      {/* Sleek Top Toast Notification (matches 01:17 & 03:20) */}
      {toastMsg && (
        <div
          role="status"
          data-testid="app-toast"
          className="fixed top-3.5 left-1/2 z-[80] flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#181A1F] text-white text-[13px] font-semibold shadow-2xl border border-white/10 animate-toast-drop whitespace-nowrap"
        >
          <span className="w-4 h-4 rounded-full bg-white text-[#181A1F] flex items-center justify-center shrink-0">
            <Check className="w-3 h-3" strokeWidth={3} />
          </span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <TopNavbar
        currentView={currentView}
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        profile={profile}
        robuxBalance={robuxBalance}
        compactBalance={settings.compactBalance}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        onOpenEditProfile={handleOpenEditProfile}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        onShowToast={showToast}
        transactions={transactions}
      />

      {/* Body Shell: Left Sidebar + Active Main Page */}
      <div className="flex flex-1 min-h-[calc(100vh-44px)]">
        <Sidebar
          profile={profile}
          currentView={currentView}
          friendsCount={friends.length}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onOpenEditProfile={handleOpenEditProfile}
          onNavigate={(view) => {
            setCurrentView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onScrollToSection={handleScrollToSection}
          autoGiftFlash={autoGiftFlash}
          autoGiftFlashKey={autoGiftFlashKey}
        />

        {currentView === 'home' && (
          <BuyRobuxView
            robuxBalance={robuxBalance}
            selectedBanner={selectedBanner}
            onOpenSendRobux={handleOpenSendRobux}
            onSelectPackage={(pkg) => {
              setQuickPaySub(null);
              setQuickPayPkg(pkg);
            }}
            onSelectSubscription={(plan) => {
              setQuickPayPkg(null);
              setQuickPaySub(plan);
            }}
            language={settings.language}
            onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
            onShowToast={showToast}
            highlightSendBtn={guidedSetupOpen}
          />
        )}

        {currentView === 'marketplace' && (
          <MarketplaceView
            initialSearch={globalSearch}
            cartIds={cartIds}
            onToggleCart={handleToggleCart}
            onClearCart={() => setCartIds([])}
            onSelectItem={(item) => {
              setSelectedItem(item);
              setCurrentView('item-detail');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoBuyRobux={() => setCurrentView('home')}
            onCheckoutCart={handleCheckoutCart}
            language={settings.language}
            onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
            onShowToast={showToast}
          />
        )}

        {currentView === 'item-detail' && (
          <ItemDetailView
            item={selectedItem}
            cartCount={cartIds.length}
            onAddToCart={handleToggleCart}
            onOpenGiftModal={handleOpenGiftModal}
            onSelectItem={(item) => {
              setSelectedItem(item);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            language={settings.language}
            onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
            onShowToast={showToast}
          />
        )}

        {currentView === 'charts' && (
          <main className="flex-1 min-w-0 bg-white dark:bg-[#121417] px-5 sm:px-8 pt-6">
            <div className="max-w-[1040px] mx-auto">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-[28px] font-extrabold tracking-tight">Charts</h1>
                  <p className="text-[13px] text-[#60646C] dark:text-[#9CA3AF]">
                    Top Trending Experiences &amp; Featured Bonus Games
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('home')}
                  className="px-4 py-2 rounded-lg bg-[#335FFF] text-white text-[13px] font-bold"
                >
                  Buy Robux
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { title: '[🎃] Steal a Brainrot', active: '412.8K', rating: '94%', tag: '2x Money Bonus' },
                  { title: '[⚡] RIVALS', active: '286.4K', rating: '96%', tag: 'Skin Case 1 & 2' },
                  { title: '[🎨] Ink Game', active: '198.2K', rating: '92%', tag: 'Custom Player Tag' },
                  { title: 'Attack on Titan Revolution', active: '141.9K', rating: '95%', tag: '10x Spins Bonus' },
                  { title: 'Dress To Impress', active: '322.5K', rating: '93%', tag: 'Seasonal Event' },
                  { title: 'Blox Fruits', active: '504.1K', rating: '91%', tag: 'Top Playing' },
                ].map((game) => (
                  <div
                    key={game.title}
                    className="rounded-xl border border-[#E5E7EB] dark:border-[#2B2E35] bg-[#F7F8FA] dark:bg-[#191B1F] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[#335FFF] text-[12px] font-bold mb-1.5">
                        <TrendingUp className="w-4 h-4" />
                        <span>{game.tag}</span>
                      </div>
                      <h2 className="text-[16px] font-bold">{game.title}</h2>
                      <div className="mt-2 flex items-center gap-4 text-[12.5px] text-[#60646C] dark:text-[#9CA3AF] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> {game.active} Playing
                        </span>
                        <span>{game.rating} Rating</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('home');
                        showToast(`Viewing Robux bonuses for ${game.title}`);
                      }}
                      className="w-full py-2 rounded-lg bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-[13px] font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Gamepad2 className="w-4 h-4" />
                      Claim Bonus in Store
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <Footer
              language={settings.language}
              onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
              onShowInfo={showToast}
            />
          </main>
        )}

        {currentView === 'create' && (
          <main className="flex-1 min-w-0 bg-white dark:bg-[#121417] px-5 sm:px-8 pt-6">
            <div className="max-w-[820px] mx-auto py-8">
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#2B2E35] bg-[#F7F8FA] dark:bg-[#191B1F] p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#335FFF]/10 text-[#335FFF] flex items-center justify-center mx-auto mb-4">
                  <Hammer className="w-6 h-6" />
                </div>
                <h1 className="text-[26px] font-extrabold tracking-tight">Creator Hub &amp; Auto Gift Studio</h1>
                <p className="text-[14px] text-[#60646C] dark:text-[#9CA3AF] mt-2 max-w-[520px] mx-auto">
                  Customize your simulated profile, switch Home Store banners, configure realistic Auto Gift timings, or explore Marketplace items.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenEditProfile('autogift')}
                    className="px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[13.5px] font-bold inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Open Auto Gift Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('marketplace')}
                    className="px-5 py-2.5 rounded-xl bg-[#335FFF] hover:bg-[#254CE0] text-white text-[13.5px] font-bold"
                  >
                    Browse Marketplace
                  </button>
                </div>
              </div>
            </div>
            <Footer
              language={settings.language}
              onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
              onShowInfo={showToast}
            />
          </main>
        )}
      </div>

      {/* Floating Bottom-Right Chat Tab */}
      <FloatingChat friends={friends} />

      {/* Quick Pay Modal */}
      <QuickPayModal
        pkg={quickPayPkg}
        subscription={quickPaySub}
        selectedBanner={selectedBanner}
        selectedPaymentId={selectedPaymentId}
        onSelectPaymentId={setSelectedPaymentId}
        onClose={() => {
          setQuickPayPkg(null);
          setQuickPaySub(null);
        }}
        onCompletePurchase={handleCompletePurchase}
      />

      {/* Send Robux & Send Gift Modal */}
      <SendRobuxModal
        state={sendModal}
        robuxBalance={robuxBalance}
        friends={friends}
        allowSpacesInSearch={settings.allowSpacesInSearch}
        newPhoneModels={settings.newPhoneModels}
        onUpdateState={setSendModal}
        onClose={handleCloseSendModal}
        onGoToBuyRobux={() => {
          handleCloseSendModal();
          setCurrentView('home');
          handleScrollToSection('section-packages');
        }}
        onExecuteSend={handleExecuteManualSend}
      />

      {/* Edit Profile 7-Tab Modal */}
      <EditProfileModal
        open={editProfileOpen}
        activeTab={editProfileTab}
        onTabChange={setEditProfileTab}
        onClose={() => setEditProfileOpen(false)}
        profile={profile}
        robuxBalance={robuxBalance}
        onSaveProfileAndBalance={(nextProfile, nextBalance) => {
          setProfile(nextProfile);
          setRobuxBalance(nextBalance);
        }}
        friends={friends}
        onAddFriend={(username) => {
          const clean = username.trim();
          if (!clean) return;
          if (friends.some((f) => f.username.toLowerCase() === clean.toLowerCase())) {
            showToast(`${clean} is already in your friends list`);
            return;
          }
          const tempId = `friend-${Date.now()}`;
          const fallback = resolveProfileByUsername(clean);
          setFriends((prev) => [{ ...fallback, id: tempId }, ...prev]);
          showToast(`Added ${fallback.displayName} to friends`);
          fetchLiveRobloxProfile(clean)
            .then((live) => {
              if (!live.avatarUrl) return;
              setFriends((prev) =>
                prev.map((f) =>
                  f.id === tempId
                    ? {
                        ...f,
                        displayName: live.displayName || f.displayName,
                        username: live.username || f.username,
                        avatarUrl: live.avatarUrl,
                        hasVerifiedBadge: live.hasVerifiedBadge,
                        joinedYear: live.joinedYear || f.joinedYear,
                        joinedDate: live.joinedDate || f.joinedDate,
                      }
                    : f
                )
              );
            })
            .catch(() => {});
        }}
        onRemoveFriend={(id) => {
          setFriends((prev) => prev.filter((f) => f.id !== id));
          showToast('Friend removed');
        }}
        transactions={transactions}
        onClearTransactions={() => {
          setTransactions([]);
          showToast('Transaction history cleared');
        }}
        settings={settings}
        onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        autoGiftConfig={autoGiftConfig}
        onUpdateAutoGiftConfig={setAutoGiftConfig}
        autoGiftRunning={autoGift.running}
        autoGiftPhase={autoGift.phase}
        autoGiftLogs={autoGift.logs}
        onClearAutoGiftLogs={autoGift.clearLogs}
        onToggleAutoGift={autoGift.toggle}
        demoActivated={demoActivated}
        demoSecondsLeft={computeDemoSecondsLeft()}
        onActivateDemo={() => {
          handleActivateDemo();
          showToast('Free 80-minute Auto Gift demo activated');
        }}
        accessSecondsLeft={computeAccessSecondsLeft()}
        onOpenGuidedSetup={() => {
          setEditProfileOpen(false);
          setCurrentView('home');
          setGuidedSetupOpen(true);
        }}
        usernamePoolSize={autoGift.usernamePoolSize}
        feedbacks={feedbacks}
        onSubmitFeedback={(type, text) => {
          setFeedbacks((prev) => [
            { id: `fb-${Date.now()}`, type, text, timestamp: nowShortTime() },
            ...prev,
          ]);
          showToast('Feedback submitted locally');
        }}
        onShowToast={showToast}
      />

      {/* Step-by-Step Guided Edit 6-Step Wizard */}
      <GuidedSetupOverlay
        open={guidedSetupOpen}
        config={autoGiftConfig}
        onSave={(next) => {
          setAutoGiftConfig(next);
          showToast('Guided Auto Gift setup completed');
          setEditProfileTab('autogift');
          setEditProfileOpen(true);
        }}
        onClose={() => {
          setGuidedSetupOpen(false);
          setEditProfileTab('autogift');
          setEditProfileOpen(true);
        }}
      />
    </div>
  );
}
