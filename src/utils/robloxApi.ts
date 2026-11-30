import type { Friend } from '../types/app';
import { resolveProfileByUsername } from './robux';

export interface LiveRobloxProfile {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  hasVerifiedBadge: boolean;
  joinedYear: number;
  joinedDate: string;
  connectedYears: number;
  mutualConnections: number;
}

interface CachedSearchEntry {
  results: Friend[];
  expiresAt: number;
}

const clientSearchCache = new Map<string, CachedSearchEntry>();
const clientProfileCache = new Map<string, Friend>();

function dtoToFriend(dto: LiveRobloxProfile): Friend {
  return {
    id: `rbx-${dto.id}`,
    displayName: dto.displayName || dto.username,
    username: dto.username,
    avatarSeed: dto.username,
    avatarUrl: dto.avatarUrl || undefined,
    hasVerifiedBadge: dto.hasVerifiedBadge,
    connectedYears: dto.connectedYears,
    mutualConnections: dto.mutualConnections,
    joinedYear: dto.joinedYear,
    joinedDate: dto.joinedDate,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 2800
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function getCachedSearchSync(query: string): Friend[] | undefined {
  const key = query.trim().toLowerCase();
  if (key.length < 2) return undefined;
  const entry = clientSearchCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    clientSearchCache.delete(key);
    return undefined;
  }
  return entry.results;
}

export function getCachedProfileSync(username: string): Friend | undefined {
  const key = username.trim().replace(/\s+/g, '').toLowerCase();
  if (!key) return undefined;
  return clientProfileCache.get(key);
}

export interface SearchLiveResult {
  results: Friend[];
  apiError: boolean;
}

export async function searchLiveRobloxUsersDetailed(
  query: string,
  signal?: AbortSignal
): Promise<SearchLiveResult> {
  const clean = query.trim();
  if (clean.length < 2) return { results: [], apiError: false };
  const key = clean.toLowerCase();

  const cached = getCachedSearchSync(clean);
  if (cached !== undefined) return { results: cached, apiError: false };

  try {
    const res = await fetchWithTimeout(
      `/api/roblox/search?q=${encodeURIComponent(clean)}`,
      { signal },
      2800
    );
    if (!res.ok) return { results: [], apiError: true };
    const data = (await res.json()) as { results?: LiveRobloxProfile[]; apiError?: boolean };
    const list = (data.results ?? []).map(dtoToFriend);
    const apiError = Boolean(data.apiError);

    if (!apiError) {
      const ttl = list.length > 0 ? 15 * 60 * 1000 : 15 * 1000;
      clientSearchCache.set(key, { results: list, expiresAt: Date.now() + ttl });
      for (const f of list) {
        clientProfileCache.set(f.username.toLowerCase(), f);
      }
    }
    return { results: list, apiError };
  } catch {
    return { results: [], apiError: true };
  }
}

export async function searchLiveRobloxUsers(
  query: string,
  signal?: AbortSignal
): Promise<Friend[]> {
  const { results } = await searchLiveRobloxUsersDetailed(query, signal);
  return results;
}

export async function lookupLiveRobloxProfileStrict(username: string): Promise<Friend | null> {
  const clean = username.trim().replace(/\s+/g, '');
  if (!clean) return null;
  const key = clean.toLowerCase();

  const cached = clientProfileCache.get(key);
  if (cached) return cached;

  try {
    const res = await fetchWithTimeout(
      `/api/roblox/profile?username=${encodeURIComponent(clean)}`,
      {},
      2600
    );
    if (res.ok) {
      const data = (await res.json()) as { profile?: LiveRobloxProfile | null };
      if (data.profile) {
        const friend = dtoToFriend(data.profile);
        clientProfileCache.set(key, friend);
        return friend;
      }
    }
  } catch {
    // Return null so UI shows a clear not-found/error notice
  }
  return null;
}

export async function fetchLiveRobloxProfile(username: string): Promise<Friend> {
  const clean = username.trim().replace(/\s+/g, '');
  if (!clean) return resolveProfileByUsername('Player');
  const live = await lookupLiveRobloxProfileStrict(clean);
  if (live) return live;
  return resolveProfileByUsername(clean);
}

export async function batchHydrateRobloxProfiles(
  usernames: string[]
): Promise<Record<string, Friend>> {
  const unique = Array.from(new Set(usernames.map((u) => u.trim()).filter(Boolean))).slice(0, 50);
  if (unique.length === 0) return {};

  try {
    const res = await fetchWithTimeout(
      '/api/roblox/batch-avatars',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: unique }),
      },
      3200
    );
    if (!res.ok) return {};
    const data = (await res.json()) as { profiles?: Record<string, LiveRobloxProfile> };
    const out: Record<string, Friend> = {};
    for (const [k, dto] of Object.entries(data.profiles ?? {})) {
      const friend = dtoToFriend(dto);
      clientProfileCache.set(k.toLowerCase(), friend);
      out[k.toLowerCase()] = friend;
    }
    return out;
  } catch {
    return {};
  }
}
