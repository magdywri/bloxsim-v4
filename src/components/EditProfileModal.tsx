import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  KeyRound,
  Lightbulb,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Sun,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  AutoGiftConfig,
  AutoGiftLog,
  AutoGiftPhase,
  EditProfileTab,
  FeedbackSubmission,
  Friend,
  TransactionRecord,
  UserProfile,
} from '../types/app';
import { HOME_BANNERS } from '../data/catalog';
import {
  DEFAULT_AUTO_GIFT_CONFIG,
  formatAccessCountdown,
  formatExactRobux,
  formatTimerHMS,
} from '../utils/robux';
import { lookupLiveRobloxProfileStrict } from '../utils/robloxApi';
import { RobloxPlusIcon, RobuxIcon, VerifiedBadgeIcon } from './Icons';
import { BannerArtwork, UserAvatar } from './ItemArtwork';

interface EditProfileModalProps {
  open: boolean;
  activeTab: EditProfileTab;
  onTabChange: (tab: EditProfileTab) => void;
  onClose: () => void;
  profile: UserProfile;
  robuxBalance: number;
  onSaveProfileAndBalance: (nextProfile: UserProfile, nextBalance: number) => void;
  friends: Friend[];
  onAddFriend: (username: string) => void;
  onRemoveFriend: (id: string) => void;
  transactions: TransactionRecord[];
  onClearTransactions: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  autoGiftConfig: AutoGiftConfig;
  onUpdateAutoGiftConfig: (next: AutoGiftConfig) => void;
  autoGiftRunning: boolean;
  autoGiftPhase: AutoGiftPhase;
  autoGiftLogs: AutoGiftLog[];
  onClearAutoGiftLogs: () => void;
  onToggleAutoGift: () => void;
  demoActivated: boolean;
  demoSecondsLeft: number;
  onActivateDemo: () => void;
  accessSecondsLeft: number;
  onOpenGuidedSetup: () => void;
  usernamePoolSize: number;
  feedbacks: FeedbackSubmission[];
  onSubmitFeedback: (type: 'bug' | 'feature', text: string) => void;
  onShowToast: (msg: string) => void;
}

const TABS: { id: EditProfileTab; label: string }[] = [
  { id: 'profile', label: 'Profile & Robux' },
  { id: 'autogift', label: 'Auto Gift' },
  { id: 'friends', label: 'Friends' },
  { id: 'transaction', label: 'Transaction' },
  { id: 'notifications', label: 'Notifications & Banners' },
  { id: 'settings', label: 'Settings' },
  { id: 'disclaimer', label: 'Disclaimer' },
];

const BALANCE_PRESETS = [0, 170, 1000, 10000, 49400, 100000];

const PHASE_LABELS: Record<AutoGiftPhase, string> = {
  idle: 'Idle / Stopped',
  'wait-home': 'Active - Wait Home',
  'open-modal': 'Active - Opening Modal',
  typing: 'Active - Typing Username',
  'wait-result': 'Active - Waiting Result',
  'wait-select': 'Active - Selecting User',
  'enter-amount': 'Active - Entering Amount',
  'wait-next': 'Active - Confirming Amount',
  'confirm-send': 'Active - Confirming Send',
  sending: 'Active - Sending Robux',
  'show-success': 'Active - Success Display',
  'cycle-delay': 'Active - Next Cycle Wait',
};

export function EditProfileModal({
  open,
  activeTab,
  onTabChange,
  onClose,
  profile,
  robuxBalance,
  onSaveProfileAndBalance,
  friends,
  onAddFriend,
  onRemoveFriend,
  transactions,
  onClearTransactions,
  settings,
  onUpdateSettings,
  autoGiftConfig,
  onUpdateAutoGiftConfig,
  autoGiftRunning,
  autoGiftPhase,
  autoGiftLogs,
  onClearAutoGiftLogs,
  onToggleAutoGift,
  demoActivated,
  demoSecondsLeft,
  onActivateDemo,
  accessSecondsLeft,
  onOpenGuidedSetup,
  usernamePoolSize,
  feedbacks,
  onSubmitFeedback,
  onShowToast,
}: EditProfileModalProps) {
  const [draftProfile, setDraftProfile] = useState<UserProfile>(profile);
  const [draftBalance, setDraftBalance] = useState<string>(String(robuxBalance));
  const [fetchedNotice, setFetchedNotice] = useState<boolean>(false);
  const [fetchErrorNotice, setFetchErrorNotice] = useState<string | null>(null);
  const [isFetchingProfile, setIsFetchingProfile] = useState<boolean>(false);
  const [newFriendInput, setNewFriendInput] = useState('');
  const [txFilter, setTxFilter] = useState<'all' | 'purchase' | 'send-robux' | 'gift-item'>('all');
  const [draftNotificationStyle, setDraftNotificationStyle] = useState(settings.notificationStyle);
  const [draftBannerId, setDraftBannerId] = useState(settings.selectedBannerId);
  const [draftAutoConfig, setDraftAutoConfig] = useState<AutoGiftConfig>(autoGiftConfig);
  const [editingAutoConfig, setEditingAutoConfig] = useState(true);
  const [listeningShortcut, setListeningShortcut] = useState(false);
  const [demoConfirmOpen, setDemoConfirmOpen] = useState(false);
  const [feedbackModalType, setFeedbackModalType] = useState<'bug' | 'feature' | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [modalTick, setModalTick] = useState(0);
  const tabListRef = useRef<HTMLDivElement>(null);

  const scrollTabs = (delta: number) => {
    tabListRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!open) {
      setModalTick(0);
      return;
    }
    const id = window.setInterval(() => setModalTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const liveAccessSecondsLeft = Math.max(0, accessSecondsLeft - modalTick);
  const liveDemoSecondsLeft = demoActivated ? Math.max(0, demoSecondsLeft - modalTick) : demoSecondsLeft;

  useEffect(() => {
    if (open) {
      setDraftProfile(profile);
      setDraftBalance(String(robuxBalance));
      setDraftNotificationStyle(settings.notificationStyle);
      setDraftBannerId(settings.selectedBannerId);
      setDraftAutoConfig(autoGiftConfig);
      setFetchedNotice(false);
      setFetchErrorNotice(null);
    }
  }, [open, profile, robuxBalance, settings.notificationStyle, settings.selectedBannerId, autoGiftConfig]);

  useEffect(() => {
    if (!listeningShortcut) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const keyName = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const next = { ...draftAutoConfig, shortcutKey: keyName };
      setDraftAutoConfig(next);
      onUpdateAutoGiftConfig(next);
      setListeningShortcut(false);
      onShowToast(`Auto Gift shortcut set to ${keyName}`);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listeningShortcut, draftAutoConfig, onUpdateAutoGiftConfig, onShowToast]);

  if (!open) return null;

  const handleFetchProfile = async () => {
    const query = draftProfile.username.trim();
    if (!query || isFetchingProfile) return;
    setIsFetchingProfile(true);
    setFetchedNotice(false);
    setFetchErrorNotice(null);
    try {
      const resolved = await lookupLiveRobloxProfileStrict(query);
      if (!resolved) {
        setFetchErrorNotice(`No Roblox user found with username "@${query}". Check the spelling and try again.`);
        return;
      }
      const updated: UserProfile = {
        ...draftProfile,
        displayName: resolved.displayName,
        username: resolved.username,
        avatarSeed: resolved.avatarSeed,
        avatarUrl: resolved.avatarUrl ?? draftProfile.avatarUrl,
        verifiedBadge: resolved.hasVerifiedBadge ?? draftProfile.verifiedBadge,
        joinedDate:
          resolved.joinedDate ??
          (resolved.username.toLowerCase() === 'xxzezogg'
            ? 'June 6, 2022'
            : `May 12, ${resolved.joinedYear}`),
      };
      setDraftProfile(updated);
      setFetchedNotice(true);
      onSaveProfileAndBalance(updated, robuxBalance);
    } finally {
      setIsFetchingProfile(false);
    }
  };

  const handleSaveProfileTab = () => {
    const parsedBalance = Math.max(0, parseInt(draftBalance.replace(/[^0-9]/g, ''), 10) || 0);
    onSaveProfileAndBalance(draftProfile, parsedBalance);
    onShowToast('Changes saved successfully');
    onClose();
  };

  const handleCopyKey = () => {
    navigator.clipboard?.writeText(draftProfile.accessKey).catch(() => {});
    onShowToast('Access key copied to clipboard');
  };

  const handleSaveAutoConfig = () => {
    const sanitized: AutoGiftConfig = {
      ...draftAutoConfig,
      homeScreenWaitSec: Math.max(0.2, Number(draftAutoConfig.homeScreenWaitSec) || 1),
      modalOpenWaitSec: Math.max(0.2, Number(draftAutoConfig.modalOpenWaitSec) || 1.2),
      typingSpeedWpm: Math.max(20, Math.min(350, Number(draftAutoConfig.typingSpeedWpm) || 80)),
      waitAfterResultSec: Math.max(0.2, Number(draftAutoConfig.waitAfterResultSec) || 1),
      waitAfterSelectSec: Math.max(0.2, Number(draftAutoConfig.waitAfterSelectSec) || 1),
      waitBeforeNextSec: Math.max(0.2, Number(draftAutoConfig.waitBeforeNextSec) || 1.2),
      waitBeforeFinalSendSec: Math.max(0.2, Number(draftAutoConfig.waitBeforeFinalSendSec) || 1),
      successModalMinSec: Math.max(1, Number(draftAutoConfig.successModalMinSec) || 4),
      successModalMaxSec: Math.max(
        Math.max(1, Number(draftAutoConfig.successModalMinSec) || 4),
        Number(draftAutoConfig.successModalMaxSec) || 6
      ),
      amountMin: Math.max(10, Number(draftAutoConfig.amountMin) || 500),
      amountMax: Math.max(
        Math.max(10, Number(draftAutoConfig.amountMin) || 500),
        Number(draftAutoConfig.amountMax) || 1500
      ),
      cycleDelayMinSec: Math.max(0.3, Number(draftAutoConfig.cycleDelayMinSec) || 1.5),
      cycleDelayMaxSec: Math.max(
        Math.max(0.3, Number(draftAutoConfig.cycleDelayMinSec) || 1.5),
        Number(draftAutoConfig.cycleDelayMaxSec) || 3
      ),
    };
    setDraftAutoConfig(sanitized);
    onUpdateAutoGiftConfig(sanitized);
    onShowToast('Auto Gift timing configuration saved');
  };

  const filteredTx = transactions.filter((t) => txFilter === 'all' || t.type === txFilter);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
    >
      <div className="w-full max-w-[540px] max-h-[88vh] rounded-2xl bg-white dark:bg-[#1E2025] text-[#111216] dark:text-white shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] flex flex-col overflow-hidden animate-modal-pop">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-[#1E2A4A] border border-[#D6E4FF] dark:border-[#2B3D6B] flex items-center justify-center text-[#111216] dark:text-white">
              <RobloxPlusIcon size={20} />
            </div>
            <div>
              <h2 className="text-[17px] font-bold leading-tight">Edit Profile</h2>
              <p className="text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                Customize your account experience
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onTabChange('profile')}
              aria-label="Quick edit profile"
              className="p-1.5 rounded-lg text-[#60646C] hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Edit Profile"
              className="p-1.5 rounded-lg text-[#60646C] hover:text-[#111216] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Tabs Bar with Left/Right Arrows */}
        <div className="relative flex items-center border-b border-[#EBEDF0] dark:border-[#2C3038] shrink-0">
          <button
            type="button"
            onClick={() => scrollTabs(-160)}
            aria-label="Scroll tabs left"
            className="px-1.5 py-2.5 text-[#6B7280] hover:text-[#111216] dark:hover:text-white shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div
            ref={tabListRef}
            role="tablist"
            aria-label="Edit Profile sections"
            className="flex items-center gap-1 overflow-x-auto flex-1 no-scrollbar"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  data-testid={`edit-tab-${tab.id}`}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3 py-2.5 text-[12.5px] font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-[#111216] dark:border-white text-[#111216] dark:text-white'
                      : 'border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111216] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => scrollTabs(160)}
            aria-label="Scroll tabs right"
            className="px-1.5 py-2.5 text-[#6B7280] hover:text-[#111216] dark:hover:text-white shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* TAB 1: PROFILE & ROBUX */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Access Key Status Card */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#31353E] bg-[#F9FAFB] dark:bg-[#23262E] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-[12.5px] font-bold">Access Key Status</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#E5E7EB] dark:bg-[#313540] text-[10px] font-bold tracking-wide">
                        {demoActivated ? 'FREE DEMO' : 'BASIC'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 pl-4">
                      6-Hour Session Active
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Time Remaining
                    </div>
                    <div className="text-[12.5px] font-bold font-mono tabular-nums">
                      {formatAccessCountdown(liveAccessSecondsLeft)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#31353E] flex items-center justify-between gap-2">
                  <div className="text-[11.5px] font-mono text-[#4B5563] dark:text-[#D1D5DB] truncate">
                    Key: <span className="font-bold text-[#111216] dark:text-white">{draftProfile.accessKey}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D4D7DC] dark:border-[#3A3E48] text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Copy className="w-3 h-3" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowToast('Session refreshed locally')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-[11px] font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <LogOut className="w-3 h-3" />
                      Log Out
                    </button>
                  </div>
                </div>
              </div>

              {/* Roblox Profile */}
              <div>
                <h3 className="text-[14px] font-bold">Roblox Profile</h3>
                <p className="text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] mb-3">My Roblox profile</p>

                {/* Preview Card */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F5F7] dark:bg-[#252830] mb-3.5">
                  <UserAvatar
                    seed={draftProfile.avatarSeed}
                    avatarUrl={draftProfile.avatarUrl}
                    size={46}
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold flex items-center gap-1.5 truncate">
                      <span>{draftProfile.displayName}</span>
                      {draftProfile.verifiedBadge && <VerifiedBadgeIcon size={14} />}
                      {draftProfile.robloxPlusBadge && <RobloxPlusIcon size={14} />}
                    </div>
                    <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      @{draftProfile.username}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                      Joined {draftProfile.joinedDate}
                    </div>
                  </div>
                </div>

                {/* Display Name */}
                <label className="block mb-3">
                  <span className="text-[12px] font-semibold text-[#393B3D] dark:text-[#D1D5DB]">
                    Display Name
                  </span>
                  <input
                    type="text"
                    value={draftProfile.displayName}
                    onChange={(e) => setDraftProfile((p) => ({ ...p, displayName: e.target.value }))}
                    className="mt-1 w-full h-[38px] px-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] text-[13.5px] outline-none focus:border-[#335FFF]"
                  />
                </label>

                {/* Username + Fetch Profile */}
                <div className="mb-3">
                  <label
                    htmlFor="profile-username-input"
                    className="block text-[12px] font-semibold text-[#393B3D] dark:text-[#D1D5DB] mb-1"
                  >
                    Username
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="profile-username-input"
                      type="text"
                      data-testid="profile-username-input"
                      value={draftProfile.username}
                      onChange={(e) => setDraftProfile((p) => ({ ...p, username: e.target.value }))}
                      className="flex-1 h-[38px] px-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] text-[13.5px] outline-none focus:border-[#335FFF]"
                    />
                    <button
                      type="button"
                      disabled={isFetchingProfile}
                      onClick={handleFetchProfile}
                      data-testid="fetch-profile-btn"
                      className="px-4 h-[38px] rounded-lg bg-[#0077FF] hover:bg-[#0064D6] disabled:opacity-75 text-white text-[13px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {isFetchingProfile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      {isFetchingProfile ? 'Fetching...' : 'Fetch Profile'}
                    </button>
                  </div>
                  {fetchedNotice && (
                    <p className="mt-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                      Profile loaded from Roblox. You can edit the display name above before saving.
                    </p>
                  )}
                  {fetchErrorNotice && (
                    <p
                      data-testid="fetch-profile-error"
                      className="mt-1.5 text-[12px] font-medium text-red-600 dark:text-red-400"
                    >
                      {fetchErrorNotice}
                    </p>
                  )}
                </div>

                {/* Display name icons */}
                <div className="mb-3.5">
                  <div className="text-[12px] font-semibold text-[#393B3D] dark:text-[#D1D5DB] mb-1.5">
                    Display name icons
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile((p) => ({ ...p, verifiedBadge: !p.verifiedBadge }))
                      }
                      className={`h-[40px] px-3 rounded-lg border flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors ${
                        draftProfile.verifiedBadge
                          ? 'border-[#335FFF] bg-[#EEF2FF] dark:bg-[#252E4D]'
                          : 'border-[#E5E7EB] dark:border-[#31353E] bg-[#F7F8FA] dark:bg-[#23262E]'
                      }`}
                    >
                      <VerifiedBadgeIcon size={15} />
                      <span>Verified badge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile((p) => ({ ...p, robloxPlusBadge: !p.robloxPlusBadge }))
                      }
                      className={`h-[40px] px-3 rounded-lg border flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors ${
                        draftProfile.robloxPlusBadge
                          ? 'border-[#335FFF] bg-[#EEF2FF] dark:bg-[#252E4D]'
                          : 'border-[#E5E7EB] dark:border-[#31353E] bg-[#F7F8FA] dark:bg-[#23262E]'
                      }`}
                    >
                      <RobloxPlusIcon size={15} />
                      <span>Roblox Plus</span>
                    </button>
                  </div>
                </div>

                {/* Enable username on header toggle */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-[#EBEDF0] dark:border-[#2C3038] bg-[#F9FAFB] dark:bg-[#23262E]">
                  <div>
                    <div className="text-[13px] font-bold">Enable username on header</div>
                    <div className="text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                      Show your display name to the left of the bell icon
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={draftProfile.enableHeaderUsername}
                    onChange={(v) => setDraftProfile((p) => ({ ...p, enableHeaderUsername: v }))}
                    label="Enable username on header"
                  />
                </div>
              </div>

              {/* Robux Balance Amount */}
              <div>
                <h3 className="text-[14px] font-bold">Robux Balance Amount</h3>
                <p className="text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                  Enter the amount of Robux you want in your balance
                </p>

                <div className="relative mb-3">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <RobuxIcon size={16} />
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Robux balance amount"
                    data-testid="edit-balance-input"
                    value={draftBalance}
                    onChange={(e) => setDraftBalance(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full h-[40px] pl-9 pr-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] text-[14px] font-bold tabular-nums outline-none focus:border-[#335FFF]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {BALANCE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      data-testid={`balance-preset-${preset}`}
                      onClick={() => setDraftBalance(String(preset))}
                      className="h-[36px] rounded-lg border border-[#E5E7EB] dark:border-[#31353E] bg-[#F7F8FA] dark:bg-[#23262E] hover:border-[#335FFF] flex items-center justify-center gap-1.5 text-[13px] font-bold tabular-nums transition-colors"
                    >
                      <RobuxIcon size={13} />
                      <span>{formatExactRobux(preset)}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleSaveProfileTab}
                  data-testid="save-profile-changes-btn"
                  className="w-full py-2.5 rounded-xl bg-[#0077FF] hover:bg-[#0064D6] text-white text-[14px] font-bold transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: AUTO GIFT */}
          {activeTab === 'autogift' && (
            <div className="space-y-4">
              {/* Verified Account Strip */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-[#E5E7EB] dark:border-[#31353E] bg-[#F9FAFB] dark:bg-[#23262E]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#6B4E3D] text-white font-bold flex items-center justify-center text-sm shrink-0">
                    T
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-bold">Tik Tok</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#E0EDFF] dark:bg-[#1E3A5F] text-[#0066FF] dark:text-[#60A5FA] text-[10px] font-bold">
                        Google Verified
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B7280] truncate">tiktokastixtix@gmail.com</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onShowToast('Demo account connected locally')}
                  className="text-[11.5px] font-semibold text-red-500 hover:underline shrink-0"
                >
                  Sign Out
                </button>
              </div>

              {/* Demo Timer Card */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#31353E] bg-[#F9FAFB] dark:bg-[#23262E] p-4">
                <div className="flex items-center gap-1.5 text-[11.5px] font-semibold mb-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      demoActivated ? 'bg-emerald-500' : 'bg-[#6366F1]'
                    }`}
                  />
                  <span className={demoActivated ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#4F46E5] dark:text-[#818CF8]'}>
                    {demoActivated
                      ? 'Free demo active · time remaining'
                      : 'Free demo available · timer starts after confirmation'}
                  </span>
                </div>

                <div
                  data-testid="autogift-demo-timer"
                  className="text-[26px] font-extrabold font-mono tabular-nums tracking-tight mb-3"
                >
                  {formatTimerHMS(liveDemoSecondsLeft)}
                </div>

                <div className="space-y-2">
                  {!demoActivated && (
                    <button
                      type="button"
                      onClick={() => setDemoConfirmOpen(true)}
                      data-testid="activate-demo-btn"
                      className="w-full py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[13.5px] font-bold transition-colors"
                    >
                      Activate Demo · 80 min
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!demoActivated) onActivateDemo();
                      onShowToast('Unlimited Auto Gift simulator mode unlocked');
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#5B4DF5] to-[#6D28D9] hover:opacity-95 text-white text-[13.5px] font-bold transition-opacity"
                  >
                    Upgrade
                  </button>
                </div>
              </div>

              {/* BOT STATUS & Main Start/Stop Button */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#31353E] p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Bot Status
                    </div>
                    <div
                      data-testid="bot-status-label"
                      className="flex items-center gap-1.5 text-[13px] font-bold mt-0.5"
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          autoGiftRunning ? 'bg-emerald-500' : 'bg-[#9CA3AF]'
                        }`}
                      />
                      <span>{PHASE_LABELS[autoGiftPhase]}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Usernames Pool
                    </div>
                    <div className="text-[12.5px] font-bold text-[#335FFF] tabular-nums mt-0.5">
                      {formatExactRobux(usernamePoolSize)} Loaded
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!demoActivated && !autoGiftRunning}
                  onClick={onToggleAutoGift}
                  data-testid="start-stop-autogift-btn"
                  className={`w-full py-3 rounded-xl text-white text-[14px] font-bold flex items-center justify-center gap-2 ${
                    autoGiftRunning
                      ? 'bg-[#EF4444] hover:bg-[#DC2626]'
                      : demoActivated
                        ? 'bg-[#059669] hover:bg-[#047857]'
                        : 'bg-[#9CA3AF] cursor-not-allowed opacity-70'
                  }`}
                >
                  {autoGiftRunning ? (
                    <>
                      <Square className="w-4 h-4 fill-current" />
                      <span>Stop Auto Gift ({autoGiftConfig.shortcutKey})</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Auto Gift ({autoGiftConfig.shortcutKey})</span>
                    </>
                  )}
                </button>

                {/* Keep Screen Awake */}
                <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#F7F8FA] dark:bg-[#23262E]">
                  <span className="text-[12.5px] font-semibold">Keep Screen Awake (No-Sleep)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = {
                        ...draftAutoConfig,
                        keepScreenAwake: !draftAutoConfig.keepScreenAwake,
                      };
                      setDraftAutoConfig(next);
                      onUpdateAutoGiftConfig(next);
                    }}
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      draftAutoConfig.keepScreenAwake
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[#E5E7EB] dark:bg-[#353945] text-[#4B5563] dark:text-[#D1D5DB]'
                    }`}
                  >
                    {draftAutoConfig.keepScreenAwake ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* PC Shortcut Key + Step-by-Step Guided Edit */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#6B7280] font-medium">PC Shortcut Key</span>
                    <button
                      type="button"
                      onClick={() => setListeningShortcut(true)}
                      className="px-2.5 py-1 rounded-md border border-[#D4D7DC] dark:border-[#3A3E48] text-[12px] font-bold font-mono text-[#335FFF] hover:bg-[#EEF2FF] dark:hover:bg-[#252E4D]"
                    >
                      {listeningShortcut ? 'Press key...' : draftAutoConfig.shortcutKey}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenGuidedSetup}
                    data-testid="open-guided-edit-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] text-[12px] font-bold hover:bg-[#DBEAFE] transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Step-by-Step Guided Edit
                  </button>
                </div>
              </div>

              {/* HOW AUTO GIFT WORKS - CLEAR QUICK GUIDE */}
              <div
                data-testid="autogift-guide-card"
                className="rounded-xl border border-[#DCE6FF] dark:border-[#243254] bg-[#F5F8FF] dark:bg-[#1A2133] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                    <h3 className="text-[13px] font-bold text-[#111216] dark:text-white">
                      How Auto Gift Works
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                    Press {draftAutoConfig.shortcutKey} anytime
                  </span>
                </div>

                <ol className="space-y-2 text-[12px] text-[#374151] dark:text-[#CBD5E1]">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      <strong className="text-[#111216] dark:text-white">Quick Toggle &amp; Visual Flash:</strong>{' '}
                      Press <span className="font-mono font-bold">{draftAutoConfig.shortcutKey}</span> or click{' '}
                      <strong className="text-[#111216] dark:text-white">Start Auto Gift</strong>. Your top-left avatar
                      flashes <strong className="text-emerald-600 dark:text-emerald-400">green</strong> (1s) when ON and{' '}
                      <strong className="text-red-500">red</strong> (1s) when OFF.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      <strong className="text-[#111216] dark:text-white">Real Normal Players Only:</strong>{' '}
                      Automatically picks everyday non-verified Roblox accounts (never friends) and types their username
                      letter-by-letter at your WPM speed.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      <strong className="text-[#111216] dark:text-white">Digit-by-Digit Robux Typing:</strong>{' '}
                      Picks a natural 0-ending amount within your Min–Max range and types it one digit at a time
                      (e.g. <span className="font-mono font-semibold">1 → 12 → 120 → 1200</span>).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span>
                      <strong className="text-[#111216] dark:text-white">Realistic Send &amp; Auto Loop:</strong>{' '}
                      Confirms the gift with the Send sound &amp; spinner, deducts your balance, waits your cycle delay,
                      and repeats smoothly until you stop or balance drops below Min.
                    </span>
                  </li>
                </ol>
              </div>

              {/* HUMAN BEHAVIOR & TIMING CONFIGURATION */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#31353E] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563] dark:text-[#9CA3AF]">
                    Human Behavior &amp; Timing Configuration
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAutoConfig((v) => !v)}
                      className="px-2 py-1 rounded text-[11px] font-semibold border border-[#D4D7DC] dark:border-[#3A3E48] hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAutoConfig(DEFAULT_AUTO_GIFT_CONFIG);
                        onUpdateAutoGiftConfig(DEFAULT_AUTO_GIFT_CONFIG);
                        onShowToast('Timing configuration reset to defaults');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-[#D4D7DC] dark:border-[#3A3E48] hover:bg-[#F2F4F7] dark:hover:bg-[#2A2E37]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAutoConfig}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold bg-[#335FFF] text-white hover:bg-[#254CE0]"
                    >
                      <Save className="w-3 h-3" />
                      Save
                    </button>
                  </div>
                </div>

                {/* Quick Speed Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[#6B7280] mr-1">Speed Presets:</span>
                  {[
                    {
                      label: 'Natural (Recommended)',
                      patch: {
                        homeScreenWaitSec: 1.0,
                        modalOpenWaitSec: 1.2,
                        typingSpeedWpm: 80,
                        waitAfterResultSec: 1.0,
                        waitAfterSelectSec: 1.0,
                        waitBeforeNextSec: 1.2,
                        waitBeforeFinalSendSec: 1.0,
                        cycleDelayMinSec: 1.5,
                        cycleDelayMaxSec: 3.0,
                      },
                    },
                    {
                      label: 'Fast Stream',
                      patch: {
                        homeScreenWaitSec: 0.6,
                        modalOpenWaitSec: 0.7,
                        typingSpeedWpm: 125,
                        waitAfterResultSec: 0.6,
                        waitAfterSelectSec: 0.6,
                        waitBeforeNextSec: 0.7,
                        waitBeforeFinalSendSec: 0.6,
                        cycleDelayMinSec: 0.8,
                        cycleDelayMaxSec: 1.6,
                      },
                    },
                    {
                      label: 'Chill / Slow',
                      patch: {
                        homeScreenWaitSec: 1.8,
                        modalOpenWaitSec: 1.8,
                        typingSpeedWpm: 55,
                        waitAfterResultSec: 1.6,
                        waitAfterSelectSec: 1.5,
                        waitBeforeNextSec: 1.6,
                        waitBeforeFinalSendSec: 1.5,
                        cycleDelayMinSec: 2.5,
                        cycleDelayMaxSec: 5.0,
                      },
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const next = { ...draftAutoConfig, ...preset.patch };
                        setDraftAutoConfig(next);
                        onUpdateAutoGiftConfig(next);
                        onShowToast(`Applied "${preset.label}" speed preset`);
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#282C35] dark:hover:bg-[#333844] text-[#111216] dark:text-[#E5E7EB] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <NumberField
                    label="Home Screen Wait (sec)"
                    hint="Pause on Home before opening Send"
                    value={draftAutoConfig.homeScreenWaitSec}
                    disabled={!editingAutoConfig}
                    step={0.1}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, homeScreenWaitSec: v }))}
                  />
                  <NumberField
                    label="Modal Open Wait (sec)"
                    hint="Pause after modal opens before typing"
                    value={draftAutoConfig.modalOpenWaitSec}
                    disabled={!editingAutoConfig}
                    step={0.1}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, modalOpenWaitSec: v }))}
                  />
                  <NumberField
                    label="Typing Speed (WPM)"
                    hint="Username letters & Robux digits speed"
                    value={draftAutoConfig.typingSpeedWpm}
                    disabled={!editingAutoConfig}
                    step={5}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, typingSpeedWpm: v }))}
                  />
                  <NumberField
                    label="Wait After Result Appears (sec)"
                    hint="Pause before clicking the player card"
                    value={draftAutoConfig.waitAfterResultSec}
                    disabled={!editingAutoConfig}
                    step={0.1}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, waitAfterResultSec: v }))}
                  />
                  <NumberField
                    label="Wait After Select (sec)"
                    hint="Pause before typing digits one-by-one"
                    value={draftAutoConfig.waitAfterSelectSec}
                    disabled={!editingAutoConfig}
                    step={0.1}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, waitAfterSelectSec: v }))}
                  />
                  <NumberField
                    label="Wait Before Next (sec)"
                    hint="Pause after typing amount before Next"
                    value={draftAutoConfig.waitBeforeNextSec}
                    disabled={!editingAutoConfig}
                    step={0.1}
                    onChange={(v) => setDraftAutoConfig((c) => ({ ...c, waitBeforeNextSec: v }))}
                  />
                  <div className="col-span-2">
                    <NumberField
                      label="Wait Before Final Send Click (sec)"
                      hint="Pause on confirmation card before pressing Send"
                      value={draftAutoConfig.waitBeforeFinalSendSec}
                      disabled={!editingAutoConfig}
                      step={0.1}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, waitBeforeFinalSendSec: v }))}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#EBEDF0] dark:border-[#2C3038]">
                  <div className="text-[12px] font-bold mb-1">Modal Style Success Display Duration (sec)</div>
                  <p className="text-[11px] text-[#6B7280] mb-2">
                    If Modal Style is chosen in Notification Settings, keep modal on screen for this random duration before closing.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField
                      label="Min Duration (sec)"
                      value={draftAutoConfig.successModalMinSec}
                      disabled={!editingAutoConfig}
                      step={0.5}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, successModalMinSec: v }))}
                    />
                    <NumberField
                      label="Max Duration (sec)"
                      value={draftAutoConfig.successModalMaxSec}
                      disabled={!editingAutoConfig}
                      step={0.5}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, successModalMaxSec: v }))}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#EBEDF0] dark:border-[#2C3038]">
                  <div className="text-[12px] font-bold mb-2">Robux Amount Range (Typed Digit-by-Digit)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField
                      label="Minimum"
                      value={draftAutoConfig.amountMin}
                      disabled={!editingAutoConfig}
                      step={50}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, amountMin: v }))}
                    />
                    <NumberField
                      label="Maximum"
                      value={draftAutoConfig.amountMax}
                      disabled={!editingAutoConfig}
                      step={50}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, amountMax: v }))}
                    />
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-[#6B7280]">
                    Generates natural 0-ending amounts (e.g. 500, 600, 1200, 1500) and types each digit one-by-one.
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EBEDF0] dark:border-[#2C3038]">
                  <div className="text-[12px] font-bold mb-2">Wait Delay Between Gift Cycles (sec)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField
                      label="Min Wait (sec)"
                      value={draftAutoConfig.cycleDelayMinSec}
                      disabled={!editingAutoConfig}
                      step={0.5}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, cycleDelayMinSec: v }))}
                    />
                    <NumberField
                      label="Max Wait (sec)"
                      value={draftAutoConfig.cycleDelayMaxSec}
                      disabled={!editingAutoConfig}
                      step={0.5}
                      onChange={(v) => setDraftAutoConfig((c) => ({ ...c, cycleDelayMaxSec: v }))}
                    />
                  </div>
                </div>
              </div>

              {/* ACTIVITY CONSOLE */}
              <div className="rounded-xl bg-[#0F172A] text-[#E2E8F0] p-3.5 font-mono text-[11px]">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                  <span className="font-bold tracking-wider text-[#94A3B8]">ACTIVITY CONSOLE</span>
                  <button
                    type="button"
                    onClick={onClearAutoGiftLogs}
                    className="text-[10.5px] text-[#94A3B8] hover:text-white"
                  >
                    Clear
                  </button>
                </div>
                <div className="max-h-[150px] overflow-y-auto space-y-1.5">
                  {autoGiftLogs.map((log) => (
                    <div
                      key={log.id}
                      className={
                        log.level === 'success'
                          ? 'text-emerald-400'
                          : log.level === 'warn'
                            ? 'text-amber-300'
                            : log.level === 'system'
                              ? 'text-sky-300'
                              : 'text-slate-300'
                      }
                    >
                      [{log.time}] {log.message}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FRIENDS */}
          {activeTab === 'friends' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="add-friend-input"
                  className="block text-[12px] font-semibold text-[#393B3D] dark:text-[#D1D5DB] mb-1.5"
                >
                  Friend Username
                </label>
                <div className="flex gap-2">
                  <input
                    id="add-friend-input"
                    type="text"
                    value={newFriendInput}
                    onChange={(e) => setNewFriendInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newFriendInput.trim()) {
                        onAddFriend(newFriendInput.trim());
                        setNewFriendInput('');
                      }
                    }}
                    placeholder="Enter username to add"
                    className="flex-1 h-[38px] px-3 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] text-[13.5px] outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFriendInput.trim()) return;
                      onAddFriend(newFriendInput.trim());
                      setNewFriendInput('');
                    }}
                    className="px-4 h-[38px] rounded-lg bg-[#0077FF] hover:bg-[#0064D6] text-white text-[13px] font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add Friend
                  </button>
                </div>
              </div>

              <div className="text-[12px] text-[#6B7280] font-medium">
                {friends.length}/200 friends added
              </div>

              <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-[#EBEDF0] dark:border-[#2C3038] bg-[#F9FAFB] dark:bg-[#23262E]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar seed={friend.avatarSeed} avatarUrl={friend.avatarUrl} size={38} />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold truncate">{friend.displayName}</div>
                        <div className="text-[11.5px] text-[#6B7280] truncate">@{friend.username}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFriend(friend.id)}
                      aria-label={`Remove friend ${friend.displayName}`}
                      className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onShowToast('Friends list saved');
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-[#0077FF] hover:bg-[#0064D6] text-white text-[14px] font-bold"
              >
                Save Changes
              </button>
            </div>
          )}

          {/* TAB 4: TRANSACTION */}
          {activeTab === 'transaction' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'purchase', 'send-robux', 'gift-item'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTxFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-[12px] font-semibold ${
                        txFilter === f
                          ? 'bg-[#111216] text-white dark:bg-white dark:text-[#111216]'
                          : 'bg-[#F2F4F7] dark:bg-[#252830] text-[#4B5563] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {f === 'all' ? 'All' : f === 'purchase' ? 'Purchases' : f === 'send-robux' ? 'Sent Robux' : 'Gifts'}
                    </button>
                  ))}
                </div>
                {transactions.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTransactions}
                    className="text-[11.5px] font-semibold text-red-500 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              {filteredTx.length === 0 ? (
                <div className="py-14 text-center text-[13px] text-[#6B7280]">
                  No transactions recorded yet. Buy Robux or send a gift to see activity here.
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {filteredTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#EBEDF0] dark:border-[#2C3038] bg-[#F9FAFB] dark:bg-[#23262E]"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold truncate flex items-center gap-1.5">
                          <span>{tx.title}</span>
                          {tx.isAutoGift && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              Auto
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#6B7280] mt-0.5">
                          {tx.recipient ? `Recipient: ${tx.recipient}` : 'Account Balance'} · {tx.timestamp}
                        </div>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-[13.5px] font-extrabold tabular-nums shrink-0 ${
                          tx.type === 'purchase' || tx.type === 'subscription'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[#111216] dark:text-white'
                        }`}
                      >
                        <span>{tx.type === 'purchase' || tx.type === 'subscription' ? '+' : '-'}</span>
                        <RobuxIcon size={13} />
                        <span>{formatExactRobux(tx.amount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: NOTIFICATIONS & BANNERS */}
          {activeTab === 'notifications' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-[14px] font-bold">Notifications &amp; Banners</h3>
                <p className="text-[12px] font-semibold mt-2">Success Notification Style</p>
                <p className="text-[11.5px] text-[#6B7280] mb-3">
                  Choose how you want to see the success message after sending Robux
                </p>

                <div className="space-y-3">
                  {/* Toast Style Option */}
                  <button
                    type="button"
                    onClick={() => setDraftNotificationStyle('toast')}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition-colors ${
                      draftNotificationStyle === 'toast'
                        ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                        : 'border-[#E5E7EB] dark:border-[#31353E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2.5">
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          draftNotificationStyle === 'toast' ? 'border-[#0077FF]' : 'border-[#9CA3AF]'
                        }`}
                      >
                        {draftNotificationStyle === 'toast' && (
                          <span className="w-2 h-2 rounded-full bg-[#0077FF]" />
                        )}
                      </span>
                      <span className="text-[13px] font-bold">Toast Style</span>
                    </div>
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#181A1F] text-white text-[12px] font-semibold">
                      <span className="w-4 h-4 rounded-full bg-white text-[#181A1F] flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      You sent 100 Robux
                    </div>
                  </button>

                  {/* Modal Style Option */}
                  <button
                    type="button"
                    onClick={() => setDraftNotificationStyle('modal')}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition-colors ${
                      draftNotificationStyle === 'modal'
                        ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                        : 'border-[#E5E7EB] dark:border-[#31353E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2.5">
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          draftNotificationStyle === 'modal' ? 'border-[#0077FF]' : 'border-[#9CA3AF]'
                        }`}
                      >
                        {draftNotificationStyle === 'modal' && (
                          <span className="w-2 h-2 rounded-full bg-[#0077FF]" />
                        )}
                      </span>
                      <span className="text-[13px] font-bold">Modal Style</span>
                    </div>

                    <div className="rounded-xl border border-[#E5E7EB] dark:border-[#31353E] bg-white dark:bg-[#1E2025] p-3 text-center">
                      <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                        <span>← Send Robux</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <RobuxIcon size={11} /> 345
                        </span>
                      </div>
                      <div className="w-9 h-9 mx-auto rounded-full border-2 border-[#111216] dark:border-white flex items-center justify-center mb-1.5">
                        <Check className="w-4 h-4" />
                      </div>
                      <div className="text-[11.5px] font-medium">You sent 10 Robux</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Choose Home Banner */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-bold">Choose Home Banner</h3>
                  <span className="text-[11.5px] font-semibold text-[#6B7280]">
                    {HOME_BANNERS.length} saved
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6B7280] mb-3">
                  This banner is shown on the main Buy Robux page
                </p>

                <div className="space-y-2">
                  {HOME_BANNERS.map((banner) => {
                    const selected = draftBannerId === banner.id;
                    return (
                      <button
                        key={banner.id}
                        type="button"
                        onClick={() => setDraftBannerId(banner.id)}
                        className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border-2 text-left transition-colors ${
                          selected
                            ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                            : 'border-[#E5E7EB] dark:border-[#31353E] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <BannerArtwork banner={banner} compact />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-bold truncate">{banner.title}</span>
                              {banner.isDefault && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                  Default
                                </span>
                              )}
                            </div>
                            <div className="text-[11.5px] text-[#6B7280]">{banner.subtitle}</div>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                            selected
                              ? 'bg-[#0077FF] text-white'
                              : 'border-2 border-[#CBD5E1] dark:border-[#4B5563]'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({
                    notificationStyle: draftNotificationStyle,
                    selectedBannerId: draftBannerId,
                  });
                  onShowToast('Notifications & banner updated');
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-[#0077FF] hover:bg-[#0064D6] text-white text-[14px] font-bold"
              >
                Save Changes
              </button>
            </div>
          )}

          {/* TAB 6: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-[14px] font-bold">Appearance</h3>
                <p className="text-[11.5px] text-[#6B7280] mb-3">Choose how Buy Robux looks on this device.</p>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    data-testid="theme-light-btn"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    className={`h-[44px] rounded-xl border-2 flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors ${
                      settings.theme === 'light'
                        ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                        : 'border-[#E5E7EB] dark:border-[#31353E]'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    Light mode
                  </button>
                  <button
                    type="button"
                    data-testid="theme-dark-btn"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    className={`h-[44px] rounded-xl border-2 flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors ${
                      settings.theme === 'dark'
                        ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                        : 'border-[#E5E7EB] dark:border-[#31353E]'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    Dark mode
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'auto' })}
                    className={`h-[44px] rounded-xl border-2 flex items-center justify-center gap-2 text-[13px] font-semibold transition-colors ${
                      settings.theme === 'auto'
                        ? 'border-[#0077FF] bg-[#F5F9FF] dark:bg-[#1C2538]'
                        : 'border-[#E5E7EB] dark:border-[#31353E]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Auto
                  </button>
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-[#EBEDF0] dark:border-[#2C3038]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-bold">New phone models</div>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Bottom-sheet style for Send, Send Robux and Success modals on phone. Turn off to show the old models.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.newPhoneModels}
                    onChange={(v) => onUpdateSettings({ newPhoneModels: v })}
                    label="New phone models"
                  />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-bold">Compact Robux balance (10K+ / M+)</div>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Shorten Robux balance in the header (e.g. 9,999 → 9,999, 10,000 → 10K+, 14,999 → 14K+, 100,500 → 100K+, 1M+, 1B+, 1T+). Turn off to show the exact full number.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.compactBalance}
                    onChange={(v) => onUpdateSettings({ compactBalance: v })}
                    label="Compact Robux balance"
                  />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-bold">Allow spaces in Send Robux search</div>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Allow typing spaces inside the username search box in the Send Robux modal. Disabled by default.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.allowSpacesInSearch}
                    onChange={(v) => onUpdateSettings({ allowSpacesInSearch: v })}
                    label="Allow spaces in Send Robux search"
                  />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[13px] font-bold">Roblox Sound Effects</div>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Play authentic audio chimes when sending Robux, gifting Marketplace items, or completing Quick Pay purchases.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.soundEffects}
                    onChange={(v) => onUpdateSettings({ soundEffects: v })}
                    label="Roblox Sound Effects"
                  />
                </div>
              </div>

              {/* Help & Feedback */}
              <div className="pt-3 border-t border-[#EBEDF0] dark:border-[#2C3038]">
                <h3 className="text-[14px] font-bold">Help &amp; Feedback</h3>
                <p className="text-[11.5px] text-[#6B7280] mb-3">
                  Help us improve. Send a bug report or a feature suggestion.
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <button
                    type="button"
                    onClick={() => setFeedbackModalType('bug')}
                    className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#31353E] hover:bg-[#F7F8FA] dark:hover:bg-[#252830] flex items-center gap-2.5 text-left"
                  >
                    <Bug className="w-4 h-4 text-red-500 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-bold">Report a Bug</div>
                      <div className="text-[10.5px] text-[#6B7280]">Something not working?</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackModalType('feature')}
                    className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#31353E] hover:bg-[#F7F8FA] dark:hover:bg-[#252830] flex items-center gap-2.5 text-left"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <div className="text-[12.5px] font-bold">Suggest a Feature</div>
                      <div className="text-[10.5px] text-[#6B7280]">Share your idea</div>
                    </div>
                  </button>
                </div>

                {feedbackModalType && (
                  <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#23262E] border border-[#E5E7EB] dark:border-[#31353E] space-y-2 mb-3">
                    <div className="text-[12px] font-bold">
                      {feedbackModalType === 'bug' ? 'Describe the bug' : 'Describe your suggestion'}
                    </div>
                    <textarea
                      rows={2}
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Write details here..."
                      className="w-full p-2 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#1E2025] text-[12.5px] outline-none focus:border-[#335FFF]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedbackModalType(null);
                          setFeedbackText('');
                        }}
                        className="px-3 py-1 rounded-lg text-[12px] font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!feedbackText.trim()) return;
                          onSubmitFeedback(feedbackModalType, feedbackText.trim());
                          setFeedbackText('');
                          setFeedbackModalType(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#335FFF] text-white text-[12px] font-bold"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                )}

                {feedbacks.length === 0 ? (
                  <p className="text-[11.5px] text-[#9CA3AF]">No submissions yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {feedbacks.map((fb) => (
                      <div
                        key={fb.id}
                        className="p-2.5 rounded-lg bg-[#F7F8FA] dark:bg-[#23262E] text-[12px] flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          <strong className="uppercase text-[10px] mr-1.5">[{fb.type}]</strong>
                          {fb.text}
                        </span>
                        <span className="text-[10.5px] text-[#6B7280] shrink-0">{fb.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: DISCLAIMER */}
          {activeTab === 'disclaimer' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[13.5px] font-bold text-amber-900 dark:text-amber-200">
                    Educational Purpose Only
                  </h3>
                  <p className="text-[12.5px] leading-relaxed text-amber-800 dark:text-amber-300/90 mt-1">
                    This website is a <strong>simulation</strong> built purely for <strong>educational and fun purposes</strong>. It does not send, sell, or transfer any real Robux, currency, or items.
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-[12.5px] leading-relaxed text-[#4B5563] dark:text-[#C5C8CE]">
                <p>
                  <strong className="text-[#111216] dark:text-white">No Real Transactions:</strong> All balances, profile data, friends, and &quot;sent Robux&quot; are stored only in your own browser. Nothing is real and no money is involved.
                </p>
                <p>
                  <strong className="text-[#111216] dark:text-white">Fair Use:</strong> Please do not misuse this website, attempt to attack it, or use it for any deceptive activity.
                </p>
                <p>
                  <strong className="text-[#111216] dark:text-white">Trademarks:</strong> All Roblox assets, logos, and trademarks belong to Roblox Corporation. This project is not affiliated with or endorsed by Roblox.
                </p>
                <p>
                  <strong className="text-[#111216] dark:text-white">No Liability:</strong> This project is provided &quot;as is&quot; without any warranty. The creators are not responsible for how you use it.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Start Your Free Demo Confirmation Sub-Modal (01:11) */}
      {demoConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Start your free demo"
        >
          <div className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-[#1E2025] p-6 text-center shadow-2xl border border-[#E5E7EB] dark:border-[#31353E] animate-modal-pop">
            <div className="w-11 h-11 rounded-full bg-[#EEF2FF] dark:bg-[#252E4D] text-[#4F46E5] flex items-center justify-center mx-auto mb-3">
              <span className="w-4 h-4 rounded-full bg-[#4F46E5]" />
            </div>
            <h3 className="text-[17px] font-bold">Start your free demo?</h3>
            <p className="text-[12.5px] leading-relaxed text-[#60646C] dark:text-[#9CA3AF] mt-2 mb-5">
              Your 80 minute timer will begin as soon as you choose Yes. Remaining time follows your local session across views.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDemoConfirmOpen(false)}
                className="py-2.5 rounded-xl bg-[#F2F4F7] dark:bg-[#2A2E37] text-[13px] font-semibold hover:bg-[#E5E7EB]"
              >
                No, not yet
              </button>
              <button
                type="button"
                data-testid="confirm-start-demo-btn"
                onClick={() => {
                  onActivateDemo();
                  setDemoConfirmOpen(false);
                }}
                className="py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[13px] font-bold"
              >
                Yes, start demo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
        checked ? 'bg-[#0077FF]' : 'bg-[#D1D5DB] dark:bg-[#4B5563]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function NumberField({
  label,
  hint,
  value,
  disabled,
  step = 1,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  disabled?: boolean;
  step?: number;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block">
      <span className="block text-[11px] font-medium text-[#4B5563] dark:text-[#9CA3AF] mb-1">
        {label}
      </span>
      <input
        type="number"
        step={step}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full h-[34px] px-2.5 rounded-lg border border-[#D4D7DC] dark:border-[#3A3E48] bg-white dark:bg-[#23262E] text-[13px] font-semibold tabular-nums outline-none focus:border-[#335FFF] disabled:opacity-60"
      />
      {hint && (
        <span className="block mt-0.5 text-[10px] leading-snug text-[#6B7280] dark:text-[#9CA3AF]">
          {hint}
        </span>
      )}
    </label>
  );
}
