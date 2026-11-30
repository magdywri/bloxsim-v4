import type { AutoGiftConfig, Friend } from '../types/app';

/**
 * Formats a Robux balance for the top navbar.
 * Rules match the Settings description:
 * 9,999 -> "9,999", 10,000 -> "10K+", 14,999 -> "14K+", 100,500 -> "100K+", 1M+, 1B+, 1T+.
 */
export function formatCompactRobux(amount: number, compact: boolean): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (!compact || safe < 10_000) {
    return safe.toLocaleString('en-US');
  }
  if (safe >= 1_000_000_000_000) {
    return `${Math.floor(safe / 1_000_000_000_000)}T+`;
  }
  if (safe >= 1_000_000_000) {
    return `${Math.floor(safe / 1_000_000_000)}B+`;
  }
  if (safe >= 1_000_000) {
    return `${Math.floor(safe / 1_000_000)}M+`;
  }
  return `${Math.floor(safe / 1_000)}K+`;
}

export function formatExactRobux(amount: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  return safe.toLocaleString('en-US');
}

export function formatTimerHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatAccessCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

/**
 * Generates natural human-looking Robux amounts ending in 0 (prefers multiples of 50 or 100
 * when range allows, otherwise multiples of 10), capped by current balance.
 * Returns null if balance cannot satisfy even the minimum.
 */
export function generateRealisticRobuxAmount(
  minAmount: number,
  maxAmount: number,
  currentBalance: number,
  randomFn: () => number = Math.random
): number | null {
  const low = Math.max(10, Math.ceil(minAmount / 10) * 10);
  const cappedHigh = Math.min(Math.floor(maxAmount / 10) * 10, Math.floor(currentBalance / 10) * 10);
  if (cappedHigh < low || currentBalance < low) {
    return null;
  }

  // Prefer human-looking multiples of 100 when possible (like 500, 600, 1200, 1500, 2500)
  const step = cappedHigh - low >= 200 ? 100 : cappedHigh - low >= 50 ? 50 : 10;
  const firstStep = Math.ceil(low / step) * step;
  const lastStep = Math.floor(cappedHigh / step) * step;

  if (lastStep >= firstStep) {
    const count = Math.floor((lastStep - firstStep) / step) + 1;
    const picked = firstStep + Math.floor(randomFn() * count) * step;
    return Math.min(picked, currentBalance);
  }

  const fallbackSteps = Math.floor((cappedHigh - low) / 10) + 1;
  return low + Math.floor(randomFn() * fallbackSteps) * 10;
}

/**
 * Computes average milliseconds per character for a given typing speed in WPM.
 * Standard WPM assumes 5 characters per word -> msPerChar = 60000 / (wpm * 5).
 */
export function computeTypingDelayMs(wpm: number): number {
  const clamped = Math.max(15, Math.min(400, Number.isFinite(wpm) ? wpm : 80));
  return Math.round(60_000 / (clamped * 5));
}

/**
 * Splits a positive Robux amount into progressive digit-by-digit typing steps.
 * Example: 1200 -> [1, 12, 120, 1200]
 */
export function buildDigitTypingSteps(amount: number): number[] {
  const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  const digits = String(safe);
  const steps: number[] = [];
  for (let i = 1; i <= digits.length; i++) {
    steps.push(parseInt(digits.slice(0, i), 10));
  }
  return steps;
}

export function sanitizeSearchQuery(raw: string, allowSpaces: boolean): string {
  return allowSpaces ? raw : raw.replace(/\s+/g, '');
}

const KNOWN_DIRECTORY: Record<string, { displayName: string; username: string; joinedYear: number; connectedYears: number }> = {
  xxzezogg: { displayName: 'SXB_1', username: 'xxzezogg', joinedYear: 2022, connectedYears: 4 },
  xxzezo: { displayName: 'xXZezo', username: 'xXZezo', joinedYear: 2021, connectedYears: 3 },
  '111222auto555666': { displayName: '111222auto555666', username: '111222auto555666', joinedYear: 2018, connectedYears: 0 },
  sufii: { displayName: 'Sufii', username: 'Sufii', joinedYear: 2020, connectedYears: 5 },
  robloxianpro: { displayName: 'RobloxianPro', username: 'RobloxianPro', joinedYear: 2019, connectedYears: 2 },
};

/**
 * Resolves a profile from the local directory or builds a deterministic realistic profile
 * for any entered Roblox username.
 */
export function resolveProfileByUsername(rawUsername: string): Friend {
  const clean = rawUsername.trim().replace(/\s+/g, '') || 'Player';
  const lower = clean.toLowerCase();
  const known = KNOWN_DIRECTORY[lower];
  if (known) {
    return {
      id: `user-${lower}`,
      displayName: known.displayName,
      username: known.username,
      avatarSeed: known.username,
      connectedYears: known.connectedYears,
      mutualConnections: 0,
      joinedYear: known.joinedYear,
    };
  }
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) % 10_000;
  }
  return {
    id: `user-${lower}`,
    displayName: clean,
    username: clean,
    avatarSeed: clean,
    connectedYears: hash % 5,
    mutualConnections: hash % 3,
    joinedYear: 2017 + (hash % 8),
  };
}

export function searchRecipients(
  rawQuery: string,
  friends: Friend[],
  allowSpaces: boolean
): { matchedFriends: Friend[]; peopleResults: Friend[] } {
  const query = sanitizeSearchQuery(rawQuery, allowSpaces).trim();
  if (!query) {
    return { matchedFriends: friends, peopleResults: [] };
  }
  const lower = query.toLowerCase();
  const matchedFriends = friends.filter(
    (f) => f.username.toLowerCase().includes(lower) || f.displayName.toLowerCase().includes(lower)
  );

  // Never fabricate fake placeholder users for unknown Roblox usernames; live API populates People results.
  return { matchedFriends, peopleResults: [] };
}

const USERNAME_PREFIXES = [
  '111222auto', 'xXShadow', 'NovaKitsune', 'VortexBlox', 'KairoPlayz', 'SufiiFan',
  'MochiStar', 'FrostByte', 'AetherKing', 'LunaCraft', 'PixelDrift', 'HyperVoid',
  'ZenoGaming', 'SolarisYT', 'CyberNinja', 'KiraBlox', 'StormRider', 'EchoSpark',
  'BlazeCore', 'MysticFox', 'CrimsonAce', 'ArcticWolf', 'NeonPulse', 'TitanX',
  'VelvetSky', 'AstroKid', 'GhostBlade', 'MapleLeaf', 'CobaltWave', 'OrionPro',
  'DracoFire', 'PrismLight', 'RiftWalker', 'NyxShadow', 'BreezeBoy', 'JadeTiger',
];

const USERNAME_SUFFIXES = [
  '555666', '99', '2024', 'YT', '_RBX', 'Pro', '777', 'X', 'Gaming', '01',
  '2025', 'Official', 'HD', '9000', '_TV', '42', '88', 'Real', 'GG', '123',
  '360', 'Max', 'Plays', 'Dev', 'Live', '505', '999', '247', 'Club', 'Prime',
  '007', '404', '808', '321', 'Boss', 'Hero', 'Star', 'V2', 'Jr', 'VIP',
];

/**
 * Generates a deterministic pool of usernames matching the video's 5,344 loaded count.
 */
export function buildUsernamePool(targetCount = 5344): string[] {
  const pool: string[] = [
    '111222auto555666',
    'xxzezogg',
    'xXZezo',
    'RobloxianPro',
    'KairoPlayz777',
    'NovaKitsune_RBX',
    'VortexBlox2025',
    'MochiStar99',
  ];
  const seen = new Set(pool);

  for (let round = 0; pool.length < targetCount; round++) {
    for (let i = 0; i < USERNAME_PREFIXES.length && pool.length < targetCount; i++) {
      for (let j = 0; j < USERNAME_SUFFIXES.length && pool.length < targetCount; j++) {
        const suffix = round === 0 ? USERNAME_SUFFIXES[j] : `${USERNAME_SUFFIXES[j]}${round}`;
        const candidate = `${USERNAME_PREFIXES[i]}${suffix}`;
        if (!seen.has(candidate)) {
          seen.add(candidate);
          pool.push(candidate);
        }
      }
    }
  }
  return pool;
}

export const DEFAULT_AUTO_GIFT_CONFIG: AutoGiftConfig = {
  homeScreenWaitSec: 1.0,
  modalOpenWaitSec: 1.2,
  typingSpeedWpm: 80,
  waitAfterResultSec: 1.0,
  waitAfterSelectSec: 1.0,
  waitBeforeNextSec: 1.2,
  waitBeforeFinalSendSec: 1.0,
  successModalMinSec: 4,
  successModalMaxSec: 6,
  amountMin: 500,
  amountMax: 1500,
  cycleDelayMinSec: 1.5,
  cycleDelayMaxSec: 3.0,
  keepScreenAwake: false,
  shortcutKey: 'F4',
};
