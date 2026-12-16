'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { normalizeConnectionString } = require('../server/lib/postgres-repository');

test('normalise les modes SSL historiques vers verify-full sans exposer la chaîne', () => {
  for (const sslmode of ['prefer', 'require', 'verify-ca']) {
    const source = `postgresql://app:placeholder@example.test:5432/sunupermis?sslmode=${sslmode}&connect_timeout=10`;
    const result = new URL(normalizeConnectionString(source));
    assert.equal(result.searchParams.get('sslmode'), 'verify-full');
    assert.equal(result.searchParams.get('connect_timeout'), '10');
    assert.equal(result.hostname, 'example.test');
  }
});

test('conserve les modes SSL explicites qui ne sont pas concernés par l’avertissement', () => {
  const source = 'postgresql://app:placeholder@example.test:5432/sunupermis?sslmode=disable';
  const result = new URL(normalizeConnectionString(source));
  assert.equal(result.searchParams.get('sslmode'), 'disable');
});
