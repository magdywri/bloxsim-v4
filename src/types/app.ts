export type PageView = 'home' | 'marketplace' | 'item-detail' | 'charts' | 'create';

export type EditProfileTab =
  | 'profile'
  | 'autogift'
  | 'friends'
  | 'transaction'
  | 'notifications'
  | 'settings'
  | 'disclaimer';

export type NotificationStyle = 'toast' | 'modal';

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface UserProfile {
  displayName: string;
  username: string;
  avatarSeed: string;
  avatarUrl?: string;
  joinedDate: string;
  verifiedBadge: boolean;
  robloxPlusBadge: boolean;
  enableHeaderUsername: boolean;
  accessKey: string;
}

export interface Friend {
  id: string;
  displayName: string;
  username: string;
  avatarSeed: string;
  avatarUrl?: string;
  hasVerifiedBadge?: boolean;
  connectedYears: number;
  mutualConnections: number;
  joinedYear: number;
  joinedDate?: string;
}

export interface RobuxPackage {
  id: string;
  amount: number;
  originalAmount: number;
  bonusMore?: number;
  price: number;
  isBonusTier: boolean;
  isForYou?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  monthlyRobux?: number;
  features: { icon: 'tag' | 'globe' | 'gift' | 'plus' | 'robux' | 'value'; text: string }[];
}

export interface BannerOption {
  id: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  isDefault?: boolean;
  accentFrom: string;
  accentTo: string;
  artworkId: 'steal-brainrot' | 'ink-game' | 'rivals-1' | 'rivals-2' | 'aot-rev';
  thumbSrc: string;
  heroSrc?: string;
}

export interface MarketplaceItem {
  id: string;
  name: string;
  creator: string;
  creatorVerified?: boolean;
  price: number;
  owned?: boolean;
  favorites: string;
  tradable: boolean;
  type: string;
  placement: string;
  created: string;
  description: string;
  tags: string[];
  category: string;
  salesType: 'Buyable' | 'Limited';
  limitedBadge?: 'LIMITED' | 'LIMITED U';
  artworkId: string;
  imageSrc: string;
  heroSrc?: string;
  includedParts?: { name: string; partType: string; artworkId: string; imageSrc: string }[];
}

export interface PaymentMethod {
  id: string;
  brand: 'visa' | 'mastercard' | 'paypal' | 'discover' | 'amex';
  label: string;
  masked: string;
  exp: string;
}

export interface TransactionRecord {
  id: string;
  type: 'purchase' | 'send-robux' | 'gift-item' | 'subscription';
  title: string;
  recipient?: string;
  amount: number;
  priceUsd?: number;
  isAutoGift?: boolean;
  timestamp: string;
}

export interface AutoGiftConfig {
  homeScreenWaitSec: number;
  modalOpenWaitSec: number;
  typingSpeedWpm: number;
  waitAfterResultSec: number;
  waitAfterSelectSec: number;
  waitBeforeNextSec: number;
  waitBeforeFinalSendSec: number;
  successModalMinSec: number;
  successModalMaxSec: number;
  amountMin: number;
  amountMax: number;
  cycleDelayMinSec: number;
  cycleDelayMaxSec: number;
  keepScreenAwake: boolean;
  shortcutKey: string;
}

export type AutoGiftPhase =
  | 'idle'
  | 'wait-home'
  | 'open-modal'
  | 'typing'
  | 'wait-result'
  | 'wait-select'
  | 'enter-amount'
  | 'wait-next'
  | 'confirm-send'
  | 'sending'
  | 'show-success'
  | 'cycle-delay';

export interface AutoGiftLog {
  id: string;
  time: string;
  level: 'system' | 'info' | 'success' | 'warn';
  message: string;
}

export interface AppSettings {
  theme: ThemeMode;
  newPhoneModels: boolean;
  compactBalance: boolean;
  allowSpacesInSearch: boolean;
  soundEffects: boolean;
  notificationStyle: NotificationStyle;
  selectedBannerId: string;
  language: string;
}

export interface FeedbackSubmission {
  id: string;
  type: 'bug' | 'feature';
  text: string;
  timestamp: string;
}

export interface SendModalState {
  open: boolean;
  mode: 'robux' | 'gift';
  giftItem: MarketplaceItem | null;
  step: 'search' | 'amount' | 'confirm' | 'insufficient' | 'success';
  searchQuery: string;
  selectedRecipient: Friend | null;
  botPrefetchedRecipient?: Friend | null;
  amount: number;
  isSending: boolean;
  lastSentMessage: string;
  drivenByBot: boolean;
}
