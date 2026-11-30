import test from 'node:test';
import assert from 'node:assert/strict';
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
