'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { FREE_LIMITS, applyContentLimit } = require('../server/lib/content-access');

test('les quotas gratuits restent fixes et indépendants des filtres du navigateur', () => {
  assert.deepEqual(FREE_LIMITS, { questions: 5, panneaux: 10, videos: 3, examens: 0 });
  assert.equal(applyContentLimit(Array.from({ length: 20 }, (_, i) => i), {
    fullAccess: false, limit: FREE_LIMITS.questions
  }).length, 5);
  assert.equal(applyContentLimit(Array.from({ length: 20 }, (_, i) => i), {
    fullAccess: false, limit: FREE_LIMITS.panneaux
  }).length, 10);
  assert.equal(applyContentLimit(Array.from({ length: 20 }, (_, i) => i), {
    fullAccess: false, limit: FREE_LIMITS.videos
  }).length, 3);
});

test('un apprenant approuvé conserve tous les contenus', () => {
  const content = Array.from({ length: 20 }, (_, i) => i);
  assert.equal(applyContentLimit(content, { fullAccess: true, limit: Infinity }).length, 20);
});

test('une donnée invalide ne produit pas de contenu', () => {
  assert.deepEqual(applyContentLimit(null, { fullAccess: true }), []);
});


test('les examens blancs ne sont pas inclus dans les quotas gratuits', () => {
  assert.equal(FREE_LIMITS.examens, 0);
});
