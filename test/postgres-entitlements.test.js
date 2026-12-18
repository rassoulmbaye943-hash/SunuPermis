'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PostgresRepository } = require('../server/lib/postgres-repository');

test('l’absence de la table marketplace laisse uniquement l’accès gratuit', async () => {
  const repository = Object.create(PostgresRepository.prototype);
  repository.pool = {
    query: async () => {
      const error = new Error('relation "sp_enrollments" does not exist');
      error.code = '42P01';
      throw error;
    }
  };

  const entitlements = await repository.getUserEntitlements('learner-1');
  assert.deepEqual(entitlements, { fullAccess: false, enrollment: null });
});

test('une erreur SQL autre que table absente reste une erreur', async () => {
  const repository = Object.create(PostgresRepository.prototype);
  repository.pool = {
    query: async () => {
      const error = new Error('database unavailable');
      error.code = '08006';
      throw error;
    }
  };

  await assert.rejects(repository.getUserEntitlements('learner-1'), /database unavailable/);
});
