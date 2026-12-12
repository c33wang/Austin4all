import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../lib/ratelimit.js';

test('rate limit: blocks after the maximum, per visitor, and frees up later', () => {
  let t = 0;
  const allow = createRateLimiter({ max: 3, windowMs: 1000, now: () => t });
  assert.ok(allow('a') && allow('a') && allow('a'));
  assert.equal(allow('a'), false);
  assert.equal(allow('b'), true);
  t = 1001;
  assert.equal(allow('a'), true);
});
