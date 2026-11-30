import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
const NEGATIVE_CACHE_TTL_MS = 15 * 1000;
const searchCache = new Map<string, CachedValue<RobloxUserProfileDTO[]>>();
const profileCache = new Map<string, CachedValue<RobloxUserProfileDTO | null>>();
const userDetailCache = new Map<number, CachedValue<{ created?: string }>>();
const avatarCache = new Map<number, CachedValue<string>>();

const inflightProfile = new Map<string, Promise<RobloxUserProfileDTO | null>>();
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
  if (map.size > 1200) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function fetchJsonWithStatus<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = 3000
): Promise<{ ok: boolean; status: number; data: T | null }> {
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
      if (!res.ok) return { ok: false, status: res.status, data: null };
      return { ok: true, status: res.status, data: (await res.json()) as T };
    } catch {
      return { ok: false, status: 0, data: null };
    } finally {
      clearTimeout(timer);
    }
  };

  const primary = await tryFetch(url, 1800);
  if (primary.ok) return primary;

  if (url.includes('.roblox.com')) {
    const proxyUrl = url.replace('.roblox.com', '.roproxy.com');
    const fallback = await tryFetch(proxyUrl, timeoutMs);
    if (fallback.ok) return fallback;
    return fallback;
  }

  return primary;
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 3000): Promise<T | null> {
  const res = await fetchJsonWithStatus<T>(url, init, timeoutMs);
  return res.data;
}

function formatJoinedInfo(createdIso?: string, fallbackSeed = 1) {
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

async function fetchAvatarsBatch(userIds: number[]): Promise> {
  const result = new Map<number, string>();
  const missing: number[] = [];

  for (const id of userIds) {
    const cached = getCached(avatarCache, id);
    if (cached !== undefined) {
      result.set(id, cached);
    } else if (!missing.includes(id)) {
      missing.push(id);
    }
  }

  if (missing.length > 0) {
    const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${missing.join(',')}&size=150x150&format=Png&isCircular=false`;
    const data = await fetchJson<{ data?: { targetId: number; imageUrl?: string; state?: string }[] }>(
      url,
      undefined,
      3000
    );
    for (const item of data?.data ?? []) {
      if (item.targetId && item.imageUrl) {
        setCached(avatarCache, item.targetId, item.imageUrl);
        result.set(item.targetId, item.imageUrl);
      }
    }
  }

  return result;
}

async function fetchUserCreatedDate(userId: number): Promise<string | undefined> {
  const cached = getCached(userDetailCache, userId);
  if (cached !== undefined) return cached.created;
  const detail = await fetchJson<{ created?: string }>(
    `https://users.roblox.com/v1/users/${userId}`,
    undefined,
    2500
  );
  const created = detail?.created;
  if (created) {
    setCached(userDetailCache, userId, { created });
  }
  return created;
}

interface RobloxSearchOutcome {
  results: RobloxUserProfileDTO[];
  apiError: boolean;
}

const inflightSearchDetailed = new Map<string, Promise<RobloxSearchOutcome>>();

async function lookupRobloxUsers(query: string): Promise<RobloxSearchOutcome> {
  const clean = query.trim().slice(0, 40);
  if (clean.length < 2) return { results: [], apiError: false };

  const cacheKey = clean.toLowerCase();
  const cached = getCached(searchCache, cacheKey);
  if (cached !== undefined) return { results: cached, apiError: false };

  const existing = inflightSearchDetailed.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<RobloxSearchOutcome> => {
    const exactPromise = !clean.includes(' ')
      ? fetchJsonWithStatus<{
          data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
        }>(
          'https://users.roblox.com/v1/usernames/users',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
          },
          3000
        )
      : Promise.resolve({ ok: true, status: 200, data: { data: [] } });

    const canCallKeywordSearch = Date.now() >= searchEndpointCooldownUntil;
    const searchPromise = canCallKeywordSearch
      ? fetchJsonWithStatus<{
          data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
        }>(
          `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(clean)}&limit=10`,
          undefined,
          3000
        )
      : Promise.resolve({ ok: false, status: 429, data: null });

    const [exactRes, searchRes] = await Promise.all([exactPromise, searchPromise]);

    if (searchRes.status === 429) {
      searchEndpointCooldownUntil = Date.now() + 20_000;
    }

    const bothFailed = !exactRes.ok && !searchRes.ok;

    const combined: { id: number; name: string; displayName: string; hasVerifiedBadge: boolean }[] = [];
    const seen = new Set<number>();

    for (const u of exactRes.data?.data ?? []) {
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

    for (const u of searchRes.data?.data ?? []) {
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
    if (top.length === 0) {
      if (!bothFailed) {
        setCached(searchCache, cacheKey, [], NEGATIVE_CACHE_TTL_MS);
      }
      return { results: [], apiError: bothFailed };
    }

    const ids = top.map((u) => u.id);
    const avatarsMap = await fetchAvatarsBatch(ids);

    const dtos: RobloxUserProfileDTO[] = top.map((u) => {
      const cachedDetail = getCached(userDetailCache, u.id);
      const info = formatJoinedInfo(cachedDetail?.created, u.id);
      const dto: RobloxUserProfileDTO = {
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
      if (dto.avatarUrl) {
        setCached(profileCache, u.name.toLowerCase(), dto);
      }
      return dto;
    });

    setCached(searchCache, cacheKey, dtos);
    return { results: dtos, apiError: false };
  })();

  inflightSearchDetailed.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflightSearchDetailed.delete(cacheKey);
  }
}

async function lookupExactRobloxProfile(username: string): Promise<RobloxUserProfileDTO | null> {
  const clean = username.trim().replace(/^@/, '').replace(/\s+/g, '').slice(0, 40);
  if (!clean) return null;

  const key = clean.toLowerCase();
  const cached = getCached(profileCache, key);
  if (cached !== undefined) return cached;

  const existing = inflightProfile.get(key);
  if (existing) return existing;

  const task = (async () => {
    const exactRes = await fetchJson<{
      data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
    }>(
      'https://users.roblox.com/v1/usernames/users',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      },
      3000
    );

    const user = exactRes?.data?.[0];
    if (!user?.id) {
      setCached(profileCache, key, null, NEGATIVE_CACHE_TTL_MS);
      return null;
    }

    const [avatars, created] = await Promise.all([
      fetchAvatarsBatch([user.id]),
      fetchUserCreatedDate(user.id),
    ]);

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
  })();

  inflightProfile.set(key, task);
  try {
    return await task;
  } finally {
    inflightProfile.delete(key);
  }
}

const app = express();
app.use(express.json({ limit: '100kb' }));

app.get('/api/roblox/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  if (!q.trim() || q.trim().length < 2) {
    res.json({ results: [], apiError: false });
    return;
  }
  const outcome = await lookupRobloxUsers(q);
  res.json(outcome);
});

app.get('/api/roblox/profile', async (req, res) => {
  const username = typeof req.query.username === 'string' ? req.query.username : '';
  if (!username.trim()) {
    res.status(400).json({ error: 'username required' });
    return;
  }
  const profile = await lookupExactRobloxProfile(username);
  res.json({ profile });
});

app.post('/api/roblox/batch-avatars', async (req, res) => {
  const raw = Array.isArray(req.body?.usernames) ? req.body.usernames : [];
  const usernames: string[] = raw
    .filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
    .map((u: string) => u.trim().slice(0, 40))
    .slice(0, 50);

  if (usernames.length === 0) {
    res.json({ profiles: {} });
    return;
  }

  const profiles: Record<string, RobloxUserProfileDTO> = {};
  const toLookup: string[] = [];

  for (const u of usernames) {
    const cached = getCached(profileCache, u.toLowerCase());
    if (cached && cached.avatarUrl) {
      profiles[u.toLowerCase()] = cached;
    } else {
      toLookup.push(u);
    }
  }

  if (toLookup.length > 0) {
    const exactRes = await fetchJson<{
      data?: { id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }[];
    }>(
      'https://users.roblox.com/v1/usernames/users',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: toLookup, excludeBannedUsers: false }),
      },
      3000
    );

    const found = exactRes?.data ?? [];
    if (found.length > 0) {
      const avatars = await fetchAvatarsBatch(found.map((u) => u.id));
      found.forEach((u) => {
        const cachedDetail = getCached(userDetailCache, u.id);
        const info = formatJoinedInfo(cachedDetail?.created, u.id);
        const dto: RobloxUserProfileDTO = {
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
        setCached(profileCache, u.name.toLowerCase(), dto);
        profiles[u.name.toLowerCase()] = dto;
      });
    }
  }

  res.json({ profiles });
});

async function startLocalServer() {
  const PORT = Number(process.env.PORT) || 5173;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startLocalServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
