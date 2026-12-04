import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTrackingHost } from './tracking.ts';

test('solo se mide en soulmarket.es', () => {
  assert.equal(isTrackingHost('soulmarket.es'), true);
});

test('dev, previews y dominios parecidos no miden', () => {
  for (const h of ['localhost', 'www.soulmarket.es', 'jasedm.github.io', 'soulmarket.es.evil.com']) {
    assert.equal(isTrackingHost(h), false, h);
  }
});
