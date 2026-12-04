import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConsent, makeConsent } from './consent.ts';

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 4);

test('sin decisión guardada → null', () => {
  assert.equal(parseConsent(null, now), null);
});

test('JSON corrupto → null', () => {
  assert.equal(parseConsent('{oops', now), null);
});

test('forma incorrecta → null', () => {
  assert.equal(parseConsent(JSON.stringify({ analytics: true, ads: 'yes', v: 1, ts: now }), now), null);
});

test('otra versión → null', () => {
  assert.equal(parseConsent(JSON.stringify({ ...makeConsent(true, false, now), v: 2 }), now), null);
});

test('decisión vigente se respeta', () => {
  assert.deepEqual(
    parseConsent(JSON.stringify(makeConsent(true, false, now)), now + 364 * DAY),
    { analytics: true, ads: false, v: 1, ts: now },
  );
});

test('caduca a los 12 meses', () => {
  assert.equal(parseConsent(JSON.stringify(makeConsent(true, true, now)), now + 366 * DAY), null);
});
