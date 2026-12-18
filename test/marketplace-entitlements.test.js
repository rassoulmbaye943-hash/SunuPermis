'use strict';

const assert = require('node:assert/strict');
const express = require('express');
const crypto = require('node:crypto');
const { test } = require('node:test');
const authService = require('../server/lib/auth-service');
const { createRoutes } = require('../server/routes/users');

test('droits apprenant : endpoint authentifié et état fourni par le repository', async (t) => {
  const previousJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters-long';
  const userId = crypto.randomUUID();
  const expected = {
    fullAccess: true,
    enrollment: { id: crypto.randomUUID(), status: 'approved', schoolName: 'Auto-école test' }
  };
  const repo = {
    findUserById: async (id) => id === userId
      ? { id: userId, name: 'Apprenant test', email: 'learner@example.test', role: 'user' }
      : null,
    getUserEntitlements: async (id) => {
      assert.equal(id, userId);
      return expected;
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createRoutes(repo, (_req, _res, next) => next()));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const token = authService.signToken({ sub: userId, role: 'user' }, process.env.JWT_SECRET, 3600);

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (previousJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwt;
  });

  const unauthorized = await fetch(origin + '/api/me/entitlements');
  assert.equal(unauthorized.status, 401);

  const response = await fetch(origin + '/api/me/entitlements', {
    headers: { Authorization: 'Bearer ' + token }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), expected);
});
