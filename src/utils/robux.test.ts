import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTO_GIFT_ROBLOX_USERNAMES, shuffleUsernames } from '../data/autoGiftUsernames';
import { INITIAL_FRIENDS } from '../data/catalog';
import {
  buildDigitTypingSteps,
  buildUsernamePool,
  computeTypingDelayMs,
  formatAccessCountdown,
  formatCompactRobux,
  formatTimerHMS,
  generateRealisticRobuxAmount,
  resolveProfileByUsername,
  sanitizeSearchQuery,
  searchRecipients,
} from './robux';

import {
  ROPROXY_ENDPOINTS,
  batchHydrateRobloxProfiles,
  chunkArray,
  dtoToFriend,
  fetchLiveRobloxProfile,
  formatJoinedInfo,
  searchLiveRobloxUsersDetailed,
} from './robloxApi';

test('formatCompactRobux formats balances cleanly in compact and exact modes', () => {
  assert.equal(formatCompactRobux(0, true), '0');
  assert.equal(formatCompactRobux(9999, true), '9,999');
  assert.equal(formatCompactRobux(10000, true), '10K+');
  assert.equal(formatCompactRobux(14999, true), '14K+');
  assert.equal(formatCompactRobux(21500, true), '21K+');
  assert.equal(formatCompactRobux(69000, true), '69K+');
  assert.equal(formatCompactRobux(100500, true), '100K+');
  assert.equal(formatCompactRobux(1_250_000, true), '1M+');
  assert.equal(formatCompactRobux(24000, false), '24,000');
});

test('generateRealisticRobuxAmount returns 0-ending amounts within range and respects balance', () => {
  const amt1 = generateRealisticRobuxAmount(500, 1500, 21500, () => 0.1);
  assert.notEqual(amt1, null);
  assert.equal((amt1 as number) % 10, 0);
  assert.ok((amt1 as number) >= 500 && (amt1 as number) <= 1500);

  const capped = generateRealisticRobuxAmount(500, 2000, 700, () => 0.99);
  assert.equal(capped, 700);

  const insufficient = generateRealisticRobuxAmount(500, 1500, 200, () => 0.5);
  assert.equal(insufficient, null);
});

test('buildDigitTypingSteps breaks amounts into progressive digit-by-digit values', () => {
  assert.deepEqual(buildDigitTypingSteps(1200), [1, 12, 120, 1200]);
  assert.deepEqual(buildDigitTypingSteps(500), [5, 50, 500]);
  assert.deepEqual(buildDigitTypingSteps(25), [2, 25]);
  assert.deepEqual(buildDigitTypingSteps(0), [0]);
});

test('AUTO_GIFT_ROBLOX_USERNAMES has 300+ unique, mostly non-numeric accounts with zero friends overlap', () => {
  assert.ok(
    AUTO_GIFT_ROBLOX_USERNAMES.length >= 300,
    `Expected >=300 curated usernames, got ${AUTO_GIFT_ROBLOX_USERNAMES.length}`
  );
  const lowerSet = new Set(AUTO_GIFT_ROBLOX_USERNAMES.map((u) => u.toLowerCase()));
  assert.equal(lowerSet.size, AUTO_GIFT_ROBLOX_USERNAMES.length, 'No duplicate usernames allowed');

  const noDigitCount = AUTO_GIFT_ROBLOX_USERNAMES.filter((u) => !/\d/.test(u)).length;
  assert.ok(
    noDigitCount / AUTO_GIFT_ROBLOX_USERNAMES.length >= 0.85,
    'At least 85% of usernames should have zero digits'
  );

  const friendUsernames = new Set(INITIAL_FRIENDS.map((f) => f.username.toLowerCase()));
  for (const name of AUTO_GIFT_ROBLOX_USERNAMES) {
    assert.ok(!friendUsernames.has(name.toLowerCase()), `Found friend overlap: ${name}`);
  }

  const shuffled = shuffleUsernames(AUTO_GIFT_ROBLOX_USERNAMES, () => 0.42);
  assert.equal(shuffled.length, AUTO_GIFT_ROBLOX_USERNAMES.length);
  assert.equal(new Set(shuffled.map((u) => u.toLowerCase())).size, AUTO_GIFT_ROBLOX_USERNAMES.length);
});

test('buildUsernamePool produces exactly 5,344 unique usernames starting with known target', () => {
  const pool = buildUsernamePool(5344);
  assert.equal(pool.length, 5344);
  assert.equal(new Set(pool).size, 5344);
  assert.equal(pool[0], '111222auto555666');
});

test('searchRecipients filters local friends cleanly without fabricating fake unknown Roblox users', () => {
  const sampleFriends = [
    {
      id: 'f1',
      displayName: 'tusirena96',
      username: 'tusirena96',
      avatarSeed: 'tusirena96',
      connectedYears: 2,
      mutualConnections: 3,
      joinedYear: 2021,
    },
  ];

  assert.equal(sanitizeSearchQuery('xx zezo gg', false), 'xxzezogg');
  assert.equal(sanitizeSearchQuery('xx zezo gg', true), 'xx zezo gg');

  const friendMatch = searchRecipients('tusirena', sampleFriends, false);
  assert.equal(friendMatch.matchedFriends.length, 1);
  assert.equal(friendMatch.peopleResults.length, 0);

  const nonexistent = searchRecipients('magtdvcxv', sampleFriends, false);
  assert.equal(nonexistent.matchedFriends.length, 0);
  assert.equal(nonexistent.peopleResults.length, 0);

  const profile = resolveProfileByUsername('xxzezogg');
  assert.equal(profile.displayName, 'SXB_1');
  assert.equal(profile.joinedYear, 2022);
});

test('timers and typing delay calculations are accurate', () => {
  assert.equal(formatTimerHMS(4800), '1:20:00');
  assert.equal(formatTimerHMS(4799), '1:19:59');
  assert.equal(formatAccessCountdown(21339), '5h 55m 39s');
  assert.equal(computeTypingDelayMs(80), 150);
  assert.equal(computeTypingDelayMs(120), 100);
});

test('robloxApi uses direct roproxy.com endpoints and gracefully handles rate limits', async () => {
  assert.equal(ROPROXY_ENDPOINTS.usernames, 'https://users.roproxy.com/v1/usernames/users');
  assert.equal(ROPROXY_ENDPOINTS.search, 'https://users.roproxy.com/v1/users/search');
  assert.equal(ROPROXY_ENDPOINTS.userDetail(156), 'https://users.roproxy.com/v1/users/156');
  assert.equal(
    ROPROXY_ENDPOINTS.avatarHeadshot,
    'https://thumbnails.roproxy.com/v1/users/avatar-headshot'
  );

  assert.deepEqual(chunkArray([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  const joined = formatJoinedInfo('2020-05-15T00:00:00Z', 123);
  assert.equal(joined.joinedYear, 2020);

  const friend = dtoToFriend({
    id: 156,
    username: 'builderman',
    displayName: 'builderman',
    avatarUrl: 'https://tr.rbxcdn.com/example.png',
    hasVerifiedBadge: true,
    joinedYear: 2006,
    joinedDate: 'February 27, 2006',
    connectedYears: 6,
    mutualConnections: 0,
  });
  assert.equal(friend.id, 'rbx-156');
  assert.equal(friend.avatarUrl, 'https://tr.rbxcdn.com/example.png');

  const originalFetch = globalThis.fetch;
  const calledUrls: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calledUrls.push(url);
    return new Response(JSON.stringify({ errors: [{ code: 0, message: 'Too Many Requests' }] }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const searchRes = await searchLiveRobloxUsersDetailed('rateLimitCheck');
    assert.equal(searchRes.apiError, true);
    assert.deepEqual(searchRes.results, []);

    const fallbackProfile = await fetchLiveRobloxProfile('velvetmoons');
    assert.equal(fallbackProfile.username, 'velvetmoons');

    const batchRes = await batchHydrateRobloxProfiles(['velvetmoons']);
    assert.deepEqual(batchRes, {});

    assert.ok(calledUrls.length >= 2);
    for (const u of calledUrls) {
      assert.ok(u.startsWith('https://users.roproxy.com/'), `Expected roproxy.com URL, got: ${u}`);
      assert.ok(!u.includes('/api/roblox/'), `Unexpected /api/roblox call: ${u}`);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
