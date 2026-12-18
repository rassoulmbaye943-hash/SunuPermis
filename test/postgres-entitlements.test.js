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


test('un statut approved sans paiement confirmé ne débloque pas les contenus', async () => {
  const repository = Object.create(PostgresRepository.prototype);
  repository.pool = {
    query: async () => ({
      rows: [{
        id: 'enrollment-1',
        school_id: 'school-1',
        status: 'approved',
        amount_xof: 100000,
        platform_commission_bps: 500,
        platform_commission_xof: 5000,
        school_share_xof: 95000,
        paid_at: new Date(),
        reviewed_at: new Date(),
        school_name: 'Auto-école test',
        payment_confirmed: false
      }]
    })
  };
  const entitlements = await repository.getUserEntitlements('learner-1');
  assert.equal(entitlements.fullAccess, false);
  assert.equal(entitlements.enrollment.status, 'approved');
});

test('l’accès complet exige le statut approved, paid_at et une transaction successful', async () => {
  const repository = Object.create(PostgresRepository.prototype);
  repository.pool = {
    query: async () => ({
      rows: [{
        id: 'enrollment-1',
        school_id: 'school-1',
        status: 'approved',
        amount_xof: 100000,
        platform_commission_bps: 500,
        platform_commission_xof: 5000,
        school_share_xof: 95000,
        paid_at: new Date(),
        reviewed_at: new Date(),
        school_name: 'Auto-école test',
        payment_confirmed: true
      }]
    })
  };
  const entitlements = await repository.getUserEntitlements('learner-1');
  assert.equal(entitlements.fullAccess, true);
});
