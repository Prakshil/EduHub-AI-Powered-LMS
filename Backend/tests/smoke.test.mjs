import test from 'node:test';
import assert from 'node:assert/strict';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import { getCache, setCache } from '../utils/simpleCache.js';

test('ApiResponse shapes success payload', () => {
  const r = new ApiResponse(200, { ok: true }, 'Done');
  assert.equal(r.success, true);
  assert.equal(r.statusCode, 200);
  assert.equal(r.message, 'Done');
  assert.deepEqual(r.data, { ok: true });
});

test('ApiResponse includes meta when provided', () => {
  const r = new ApiResponse(200, [], 'ok', { page: 1 });
  assert.deepEqual(r.meta, { page: 1 });
});

test('ApiError sets status and message', () => {
  const e = new ApiError(400, 'Bad request');
  assert.equal(e.statusCode, 400);
  assert.equal(e.message, 'Bad request');
  assert.equal(e.success, false);
});

test('simpleCache stores and expires values', async () => {
  setCache('k1', { v: 1 }, 1);
  assert.deepEqual(getCache('k1'), { v: 1 });
  setCache('k2', { v: 2 }, 0);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(getCache('k2'), null);
});