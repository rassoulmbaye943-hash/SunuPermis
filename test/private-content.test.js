'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadContent } = require('../server/lib/content');

test('les contenus pédagogiques du serveur sont chargés depuis le dossier privé', () => {
  const privateDir = path.join(__dirname, '..', 'server', 'data', 'content');
  const data = loadContent(privateDir);

  assert.ok(Array.isArray(data.QUIZ_BANK) && data.QUIZ_BANK.length > 0);
  assert.ok(Array.isArray(data.PANNEAUX) && data.PANNEAUX.length > 0);
  assert.ok(Array.isArray(data.VIDEOS));
  assert.ok(Array.isArray(data.GLOSSAIRE));
});

test('le chargeur serveur utilise son dossier privé par défaut', () => {
  const data = loadContent();
  assert.ok(data.QUIZ_BANK.length > 0);
  assert.ok(data.PANNEAUX.length > 0);
});
