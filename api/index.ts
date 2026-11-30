interface CachedValue<T> {
  value: T;
  expiresAt: number;
}

interface RobloxUserProfileDTO {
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

const CACHE_TTL_MS = 30 * 60 * 1000;
const searchCache = new Map<string, CachedValue<RobloxUserProfileDTO[]>>();
const profileCache = new Map<string, CachedValue<RobloxUserProfileDTO | null>>();
const userDetailCache = new Map<number, CachedValue<{ created?: string }>>();
const avatarCache = new Map<number, CachedValue<string>>();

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
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function fetchJsonWithFallback<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; data: T | null }> {
  const tryFetch = async (targetUrl: string, ms: number) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(targetUrl, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          ...(init?.headers ?? {}),
        },
      });
      if (!res.ok) return { ok: false, data: null };
      return { ok: true, data: (await res.json()) as T };
    } catch {
      return { ok: false, data: null };
    } finally {
      clearTimeout(timer);
    }
  };

  const primary = await tryFetch(url, 2500);
  if (primary.ok && primary.data) return primary;

  if (url.includes('.roblox.com')) {
    return await tryFetch(url.replace('.roblox.com', '.roproxy.com'), 4000);
  }
  return primary;
}

function formatJoinedInfo(createdIso?: string, fallbackSeed = 1) {
  const nowYear = new Date().getFullYear();
  if (createdIso) {
    const d = new Date(createdIso);
    if (!Number.isNaN(d.getTime())) {
      const year = d.getFullYear();
      const formatted = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      return { joinedYear: year, joinedDate: formatted, connectedYears: Math.max(0, Math.min(nowYear - year, 6)) };
    }
  }
  const year = 2018 + (Math.abs(fallbackSeed) % 6);
  return { joinedYear: year, joinedDate: `June 6, ${year}`, connectedYears: Math.max(1, Math.min(nowYear - year, 4)) };
}

async function fetchAvatarsBatch(userIds: number[]): Promise> {
  const result = new Map<number, string>();
  const missing: number[] = [];

  for (const id of userIds) {
    const cached = getCached(avatarCache, id);
    if (cached !== undefined) result.set(id, cached);
    else if (!missing.includes(id)) missing.push(id);
  }

  if (missing.length > 0) {
    const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${missing.join(',')}&size=150x150&format=Png&isCircular=false`;
    const res = await fetchJsonWithFallback<{ data?: { targetId: number; imageUrl?: string }[] }>(url);
    for (const item of res.data?.data ?? []) {
      if (item.targetId && item.imageUrl) {
        setCached(avatarCache, item.targetId, item.imageUrl);
        result.set(item.targetId, item.imageUrl);
      }
    }
  }
  return result;
}

async function lookupExactRobloxProfile(username: string): Promise<RobloxUserProfileDTO | null> {
  const clean = username.trim().replace(/^@/, '').replace(/\s+/g, '').slice(0, 40);
  if (!clean) return null;

  const key = clean.toLowerCase();
  const cached = getCached(profileCache, key);
  if (cached !== undefined) return cached;

  const exactRes = await fetchJsonWithFallback<{
    data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
  }>('https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
  });

  const user = exactRes.data?.data?.[0];
  if (!user?.id) return null;

  const [avatars, detailRes] = await Promise.all([
    fetchAvatarsBatch([user.id]),
    fetchJsonWithFallback<{ created?: string }>(`https://users.roblox.com/v1/users/${user.id}`),
  ]);

  const created = detailRes.data?.created;
  if (created) setCached(userDetailCache, user.id, { created });

  const info = formatJoinedInfo(created, user.id);
  const dto: RobloxUserProfileDTO = {
    id: user.id,
    username: user.name,
    displayName: user.displayName || user.name,
    avatarUrl: avatars.get(user.id) ?? '',
    hasVerifiedBadge: Boolean(user.hasVerifiedBadge),
    joinedYear: info.joinedYear,
    joinedDate: info.joinedDate,
    connectedYears: info.connectedYears,
    mutualConnections: 0,
  };

  setCached(profileCache, key, dto);
  return dto;
}

async function lookupRobloxUsers(query: string) {
  const clean = query.trim().replace(/^@/, '').slice(0, 40);
  if (clean.length < 2) return { results: [], apiError: false };

  const cacheKey = clean.toLowerCase();
  const cached = getCached(searchCache, cacheKey);
  if (cached !== undefined) return { results: cached, apiError: false };

  const [exactRes, searchRes] = await Promise.all([
    !clean.includes(' ')
      ? fetchJsonWithFallback<{ data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[] }>(
          'https://users.roblox.com/v1/usernames/users',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
          }
        )
      : Promise.resolve({ ok: true, data: { data: [] } }),
    fetchJsonWithFallback<{ data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[] }>(
      `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(clean)}&limit=10`
    ),
  ]);

  const combined: { id: number; name: string; displayName: string; hasVerifiedBadge: boolean }[] = [];
  const seen = new Set<number>();

  for (const u of [...(exactRes.data?.data ?? []), ...(searchRes.data?.data ?? [])]) {
    if (u.id && !seen.has(u.id)) {
      seen.add(u.id);
      combined.push({
        id: u.id,
        name: u.name,
        displayName: u.displayName || u.name,
        hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
      });
    }
  }

  const top = combined.slice(0, 8);
  if (top.length === 0) return { results: [], apiError: !exactRes.ok && !searchRes.ok };

  const avatarsMap = await fetchAvatarsBatch(top.map((u) => u.id));
  const dtos: RobloxUserProfileDTO[] = top.map((u) => {
    const info = formatJoinedInfo(getCached(userDetailCache, u.id)?.created, u.id);
    return {
      id: u.id,
      username: u.name,
      displayName: u.displayName,
      avatarUrl: avatarsMap.get(u.id) ?? '',
      hasVerifiedBadge: u.hasVerifiedBadge,
      joinedYear: info.joinedYear,
      joinedDate: info.joinedDate,
      connectedYears: info.connectedYears,
      mutualConnections: 0,
    };
  });

  setCached(searchCache, cacheKey, dtos);
  return { results: dtos, apiError: false };
}

export default async function handler(req: any, res: any) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname.endsWith('/api/roblox/profile')) {
    const username = url.searchParams.get('username') || '';
    if (!username.trim()) return res.status(400).json({ error: 'username required' });
    const profile = await lookupExactRobloxProfile(username);
    return res.status(200).json({ profile });
  }

  if (pathname.endsWith('/api/roblox/search')) {
    const q = url.searchParams.get('q') || '';
    if (q.trim().length < 2) return res.status(200).json({ results: [], apiError: false });
    const outcome = await lookupRobloxUsers(q);
    return res.status(200).json(outcome);
  }

  if (pathname.endsWith('/api/roblox/batch-avatars')) {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const raw = Array.isArray(body.usernames) ? body.usernames : [];
    const usernames = raw
      .filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
      .map((u: string) => u.trim().slice(0, 40))
      .slice(0, 50);

    if (usernames.length === 0) return res.status(200).json({ profiles: {} });

    const exactRes = await fetchJsonWithFallback<{
      data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
    }>('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames, excludeBannedUsers: false }),
    });

    const found = exactRes.data?.data ?? [];
    const profiles: Record<string, RobloxUserProfileDTO> = {};
    if (found.length > 0) {
      const avatars = await fetchAvatarsBatch(found.map((u) => u.id));
      for (const u of found) {
        const info = formatJoinedInfo(undefined, u.id);
        profiles[u.name.toLowerCase()] = {
          id: u.id,
          username: u.name,
          displayName: u.displayName || u.name,
          avatarUrl: avatars.get(u.id) ?? '',
          hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
          joinedYear: info.joinedYear,
          joinedDate: info.joinedDate,
          connectedYears: info.connectedYears,
          mutualConnections: 0,
        };
      }
    }
    return res.status(200).json({ profiles });
  }

  return res.status(404).json({ error: 'Not found' });
}
