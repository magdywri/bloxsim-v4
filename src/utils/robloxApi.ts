import type { Friend } from '../types/app';
import { resolveProfileByUsername } from './robux';

export const ROPROXY_ENDPOINTS = {
  usernames: 'https://users.roproxy.com/v1/usernames/users',
  search: 'https://users.roproxy.com/v1/users/search',
  userDetail: (userId: number) => `https://users.roproxy.com/v1/users/${userId}`,
  avatarHeadshot: 'https://thumbnails.roproxy.com/v1/users/avatar-headshot',
} as const;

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

interface CachedValue<T> {
  value: T;
  expiresAt: number;
}

interface RobloxUserSummary {
  id: number;
  name: string;
  displayName?: string;
  hasVerifiedBadge?: boolean;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const NEGATIVE_CACHE_TTL_MS = 15 * 1000;
const MAX_CACHE_SIZE = 1200;

const clientSearchCache = new Map<string, CachedValue<Friend[]>>();
const clientProfileCache = new Map<string, CachedValue<Friend | null>>();
const clientUserDetailCache = new Map<number, CachedValue<{ created?: string }>>();
const clientAvatarCache = new Map<number, CachedValue<string>>();

const inflightSearch = new Map<string, Promise<SearchLiveResult>>();
const inflightProfile = new Map<string, Promise<Friend | null>>();

let searchEndpointCooldownUntil = 0;

function getCached<K, V>(map: Map<K, CachedValue<V>>, key: K): V | undefined {
  const entry = map.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached<K, V>(map: Map<K, CachedValue<V>>, key: K, value: V, ttlMs = CACHE_TTL_MS) {
  if (map.size > MAX_CACHE_SIZE) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [items];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function formatJoinedInfo(createdIso?: string, fallbackSeed = 1) {
  const nowYear = new Date().getFullYear();
  if (createdIso) {
    const d = new Date(createdIso);
    if (!Number.isNaN(d.getTime())) {
      const year = d.getFullYear();
      const formatted = d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      const connected = Math.max(0, Math.min(nowYear - year, 6));
      return { joinedYear: year, joinedDate: formatted, connectedYears: connected };
    }
  }
  const year = 2018 + (Math.abs(fallbackSeed) % 6);
  return {
    joinedYear: year,
    joinedDate: `June 6, ${year}`,
    connectedYears: Math.max(1, Math.min(nowYear - year, 4)),
  };
}

export function dtoToFriend(dto: LiveRobloxProfile): Friend {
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

async function fetchJsonWithStatus<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 3200
): Promise<{ ok: boolean; status: number; aborted: boolean; data: T | null }> {
  const controller = new AbortController();
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      return { ok: false, status: 0, aborted: true, data: null };
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      return { ok: false, status: res.status, aborted: false, data: null };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, aborted: false, data };
  } catch {
    return {
      ok: false,
      status: 0,
      aborted: Boolean(externalSignal?.aborted),
      data: null,
    };
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function fetchAvatarsBatch(userIds: number[], signal?: AbortSignal): Promise<Map<number, string>> {
  const result = new Map<number, string>();
  const missing: number[] = [];

  for (const id of userIds) {
    const cached = getCached(clientAvatarCache, id);
    if (cached !== undefined) {
      result.set(id, cached);
    } else if (!missing.includes(id)) {
      missing.push(id);
    }
  }

  if (missing.length > 0) {
    const batches = chunkArray(missing, 50);
    await Promise.all(
      batches.map(async (batch) => {
        const url = `${ROPROXY_ENDPOINTS.avatarHeadshot}?userIds=${batch.join(',')}&size=150x150&format=Png&isCircular=false`;
        const res = await fetchJsonWithStatus<{
          data?: { targetId: number; imageUrl?: string; state?: string }[];
        }>(url, { signal }, 3200);
        if (!res.ok || !res.data?.data) return;
        for (const item of res.data.data) {
          if (item.targetId && item.imageUrl) {
            setCached(clientAvatarCache, item.targetId, item.imageUrl);
            result.set(item.targetId, item.imageUrl);
          }
        }
      })
    );
  }

  return result;
}

async function fetchUserCreatedDate(userId: number): Promise<string | undefined> {
  const cached = getCached(clientUserDetailCache, userId);
  if (cached !== undefined) return cached.created;

  const res = await fetchJsonWithStatus<{ created?: string }>(
    ROPROXY_ENDPOINTS.userDetail(userId),
    {},
    2600
  );
  const created = res.data?.created;
  if (created) {
    setCached(clientUserDetailCache, userId, { created });
  }
  return created;
}

function buildFriendFromSummary(
  u: RobloxUserSummary,
  avatarsMap: Map<number, string>,
  createdIso?: string
): Friend {
  const info = formatJoinedInfo(createdIso, u.id);
  const dto: LiveRobloxProfile = {
    id: u.id,
    username: u.name,
    displayName: u.displayName || u.name,
    avatarUrl: avatarsMap.get(u.id) ?? '',
    hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
    joinedYear: info.joinedYear,
    joinedDate: info.joinedDate,
    connectedYears: info.connectedYears,
    mutualConnections: 0,
  };
  return dtoToFriend(dto);
}

export function getCachedSearchSync(query: string): Friend[] | undefined {
  const key = query.trim().toLowerCase();
  if (key.length < 2) return undefined;
  return getCached(clientSearchCache, key);
}

export function getCachedProfileSync(username: string): Friend | undefined {
  const key = username.trim().replace(/\s+/g, '').toLowerCase();
  if (!key) return undefined;
  const cached = getCached(clientProfileCache, key);
  return cached ?? undefined;
}

export interface SearchLiveResult {
  results: Friend[];
  apiError: boolean;
}

export async function searchLiveRobloxUsersDetailed(
  query: string,
  signal?: AbortSignal
): Promise<SearchLiveResult> {
  const clean = query.trim().slice(0, 40);
  if (clean.length < 2) return { results: [], apiError: false };
  const key = clean.toLowerCase();

  const cached = getCached(clientSearchCache, key);
  if (cached !== undefined) return { results: cached, apiError: false };

  const existing = inflightSearch.get(key);
  if (existing && !signal) return existing;

  const task = (async (): Promise<SearchLiveResult> => {
    const exactPromise = !clean.includes(' ')
      ? fetchJsonWithStatus<{ data?: RobloxUserSummary[] }>(
          ROPROXY_ENDPOINTS.usernames,
          {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
            signal,
          },
          3200
        )
      : Promise.resolve({ ok: true, status: 200, aborted: false, data: { data: [] } });

    const canCallKeywordSearch = Date.now() >= searchEndpointCooldownUntil;
    const searchPromise = canCallKeywordSearch
      ? fetchJsonWithStatus<{ data?: RobloxUserSummary[] }>(
          `${ROPROXY_ENDPOINTS.search}?keyword=${encodeURIComponent(clean)}&limit=10`,
          { signal },
          3200
        )
      : Promise.resolve({ ok: false, status: 429, aborted: false, data: null });

    const [exactRes, searchRes] = await Promise.all([exactPromise, searchPromise]);

    if (exactRes.aborted || searchRes.aborted || signal?.aborted) {
      return { results: [], apiError: false };
    }

    if (searchRes.status === 429) {
      // Cool down keyword search briefly so exact username lookup stays snappy & non-blocking
      searchEndpointCooldownUntil = Date.now() + 25_000;
    }

    const bothFailed = !exactRes.ok && !searchRes.ok;

    const combined: RobloxUserSummary[] = [];
    const seen = new Set<number>();

    for (const u of exactRes.data?.data ?? []) {
      if (u.id && !seen.has(u.id)) {
        seen.add(u.id);
        combined.push(u);
      }
    }
    for (const u of searchRes.data?.data ?? []) {
      if (u.id && !seen.has(u.id)) {
        seen.add(u.id);
        combined.push(u);
      }
    }

    const top = combined.slice(0, 8);
    if (top.length === 0) {
      if (!bothFailed) {
        setCached(clientSearchCache, key, [], NEGATIVE_CACHE_TTL_MS);
      }
      return { results: [], apiError: bothFailed };
    }

    const avatarsMap = await fetchAvatarsBatch(
      top.map((u) => u.id),
      signal
    );

    if (signal?.aborted) {
      return { results: [], apiError: false };
    }

    const list = top.map((u) => {
      const cachedDetail = getCached(clientUserDetailCache, u.id);
      const friend = buildFriendFromSummary(u, avatarsMap, cachedDetail?.created);
      if (friend.avatarUrl) {
        setCached(clientProfileCache, u.name.toLowerCase(), friend);
      }
      return friend;
    });

    setCached(clientSearchCache, key, list, 15 * 60 * 1000);
    return { results: list, apiError: false };
  })();

  if (!signal) {
    inflightSearch.set(key, task);
  }
  try {
    return await task;
  } finally {
    if (!signal) {
      inflightSearch.delete(key);
    }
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
  const clean = username.trim().replace(/\s+/g, '').slice(0, 40);
  if (!clean) return null;
  const key = clean.toLowerCase();

  const cached = getCached(clientProfileCache, key);
  if (cached !== undefined) return cached;

  const existing = inflightProfile.get(key);
  if (existing) return existing;

  const task = (async (): Promise<Friend | null> => {
    const exactRes = await fetchJsonWithStatus<{ data?: RobloxUserSummary[] }>(
      ROPROXY_ENDPOINTS.usernames,
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      },
      3200
    );

    if (!exactRes.ok) {
      // Transient rate limit / network error: don't cache as non-existent
      return null;
    }

    const user = exactRes.data?.data?.[0];
    if (!user?.id) {
      setCached(clientProfileCache, key, null, NEGATIVE_CACHE_TTL_MS);
      return null;
    }

    const [avatars, created] = await Promise.all([
      fetchAvatarsBatch([user.id]),
      fetchUserCreatedDate(user.id),
    ]);

    const friend = buildFriendFromSummary(user, avatars, created);
    setCached(clientProfileCache, key, friend);
    return friend;
  })();

  inflightProfile.set(key, task);
  try {
    return await task;
  } finally {
    inflightProfile.delete(key);
  }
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

  const out: Record<string, Friend> = {};
  const toLookup: string[] = [];

  for (const name of unique) {
    const cached = getCached(clientProfileCache, name.toLowerCase());
    if (cached && cached.avatarUrl) {
      out[name.toLowerCase()] = cached;
    } else {
      toLookup.push(name);
    }
  }

  if (toLookup.length === 0) return out;

  try {
    const exactRes = await fetchJsonWithStatus<{ data?: RobloxUserSummary[] }>(
      ROPROXY_ENDPOINTS.usernames,
      {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ usernames: toLookup, excludeBannedUsers: false }),
      },
      3600
    );
    const found = exactRes.data?.data ?? [];
    if (found.length === 0) return out;

    const avatars = await fetchAvatarsBatch(found.map((u) => u.id));
    for (const u of found) {
      const cachedDetail = getCached(clientUserDetailCache, u.id);
      const friend = buildFriendFromSummary(u, avatars, cachedDetail?.created);
      setCached(clientProfileCache, u.name.toLowerCase(), friend);
      out[u.name.toLowerCase()] = friend;
    }
    return out;
  } catch {
    return out;
  }
}
