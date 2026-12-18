'use strict';

const assert = require('node:assert/strict');
const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { Repository } = require('../server/lib/repository');
const { createRoutes: createAutoEcoleRoutes } = require('../server/routes/auto-ecoles');
const { createRoutes: createAdminRoutes } = require('../server/routes/admin');
const authService = require('../server/lib/auth-service');

test('auto-écoles : dépôt, confidentialité, connexion, examen admin et publication', async (t) => {
  const previous = {
    jwt: process.env.JWT_SECRET,
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD
  };
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters-long';
  process.env.ADMIN_EMAIL = 'admin-test@example.test';
  process.env.ADMIN_PASSWORD = 'TestAdminPassword-2026';
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sunupermis-schools-'));
  const repo = new Repository(directory);
  const serverApp = express();
  serverApp.use(express.json({ limit: '4mb' }));
  serverApp.use('/api/auto-ecoles', createAutoEcoleRoutes(repo, (_req, _res, next) => next()));
  serverApp.use('/api/admin', createAdminRoutes(repo));
  const server = serverApp.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
    if (previous.jwt === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous.jwt;
    if (previous.adminEmail === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = previous.adminEmail;
    if (previous.adminPassword === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = previous.adminPassword;
  });

  const schoolBody = {
    nom: 'Auto-école Essai', nomResponsable: 'Responsable Essai', telephone: '+221 77 000 0000',
    email: 'ecole@example.test', password: 'MotDePasse-Exemple-2026', adresse: 'Adresse à Dakar',
    regionId: 'dakar', ville: 'Dakar', mapsUrl: 'https://maps.google.com/?q=14.7,-17.4',
    tarif: 'Montant communiqué par l’établissement', dureeFormation: 'Durée précisée par l’établissement',
    documentsNecessaires: 'Pièce d’identité', categoriesPermis: ['B'], horaires: 'À confirmer auprès de l’établissement',
    modesPaiement: ['Espèces', 'Wave'], paiementEchelonne: true, ninea: 'NINEA-EXEMPLE', rccm: '',
    agrementNumero: 'AG-EXEMPLE', agrementDate: '2026-01-02', agrementAdresse: 'Adresse conforme à l’agrément',
    agrementFile: { name: 'agrement.pdf', type: 'application/pdf', data: 'data:application/pdf;base64,JVBERi0xLjQ=' },
    logoFile: null
  };

  const incomplete = Object.assign({}, schoolBody, { agrementFile: null });
  const rejected = await fetch(origin + '/api/auto-ecoles/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(incomplete)
  });
  assert.equal(rejected.status, 400, 'un dossier sans copie d’agrément ne doit pas être accepté');
  assert.equal(repo.listAutoEcoles().length, 0);

  const response = await fetch(origin + '/api/auto-ecoles/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(schoolBody)
  });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.autoEcole.status, 'en_attente');
  assert.equal(created.autoEcole.files, undefined);
  assert.equal(created.autoEcole.passwordHash, undefined);
  assert.match(created.reference, /^SP-/);
  assert.equal(repo.getAutoEcoleFile(created.autoEcole.id, 'agrement').name, 'agrement.pdf');

  let responseBody = await fetch(origin + '/api/auto-ecoles');
  assert.deepEqual((await responseBody.json()).autoEcoles, [], 'un dossier en attente ne doit pas apparaître dans l’annuaire');
  const schoolLogin = await fetch(origin + '/api/auto-ecoles/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: schoolBody.email, password: schoolBody.password })
  });
  assert.equal(schoolLogin.status, 200, 'l’auto-école peut retrouver son dossier');
  const schoolAccount = await schoolLogin.json();
  assert.equal(schoolAccount.autoEcole.status, 'en_attente');

  const admin = {
    id: crypto.randomUUID(), name: 'Administrateur', email: 'admin-test@example.test', role: 'admin',
    passwordHash: await authService.hashPassword('admin-only-test'), createdAt: new Date().toISOString()
  };
  repo.addUser(admin);
  const adminToken = authService.signToken({ sub: admin.id, role: 'admin' }, process.env.JWT_SECRET, 3600);
  const unauthorized = await fetch(origin + '/api/admin/auto-ecoles');
  assert.equal(unauthorized.status, 401, 'les dossiers doivent rester protégés par l’authentification admin');
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + adminToken };
  const adminList = await fetch(origin + '/api/admin/auto-ecoles', { headers });
  assert.equal(adminList.status, 200);
  const reviewedList = await adminList.json();
  assert.equal(reviewedList.autoEcoles[0].ninea, 'NINEA-EXEMPLE');
  assert.equal(reviewedList.autoEcoles[0].documents.agrement.name, 'agrement.pdf');
  assert.equal(reviewedList.autoEcoles[0].passwordHash, undefined);
  const privateFile = await fetch(origin + '/api/admin/auto-ecoles/' + created.autoEcole.id + '/agrement', { headers });
  assert.equal(privateFile.status, 200);
  assert.equal(privateFile.headers.get('cache-control'), 'no-store');

  const approved = await fetch(origin + '/api/admin/auto-ecoles/' + created.autoEcole.id + '/status', {
    method: 'PATCH', headers, body: JSON.stringify({ status: 'verifiee' })
  });
  assert.equal(approved.status, 200);
  responseBody = await fetch(origin + '/api/auto-ecoles?region=dakar');
  const published = await responseBody.json();
  assert.equal(published.autoEcoles.length, 1);
  assert.equal(published.autoEcoles[0].nom, schoolBody.nom);
  assert.equal(published.autoEcoles[0].files, undefined);
  assert.equal(published.autoEcoles[0].passwordHash, undefined);

  const rejectedWithoutReason = await fetch(origin + '/api/admin/auto-ecoles/' + created.autoEcole.id + '/status', {
    method: 'PATCH', headers, body: JSON.stringify({ status: 'rejetee', reviewNote: 'non' })
  });
  assert.equal(rejectedWithoutReason.status, 400);
});


test('auto-écoles : inscriptions réservées à l’établissement authentifié et décisions contrôlées', async (t) => {
  const previousJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters-long';
  const schoolId = crypto.randomUUID();
  const enrollmentId = crypto.randomUUID();
  const calls = [];
  const school = { id: schoolId, status: 'verifiee' };
  const repo = {
    findAutoEcoleById: async (id) => id === schoolId ? school : null,
    listSchoolEnrollments: async (id) => {
      assert.equal(id, schoolId);
      return [{ id: enrollmentId, status: 'pending_validation', amountXof: 100000 }];
    },
    reviewSchoolEnrollment: async (...args) => {
      calls.push(args);
      if (args[0] !== schoolId || args[1] !== enrollmentId) return null;
      return {
        id: enrollmentId,
        status: args[2] === 'approved' ? 'approved' : 'refund_pending',
        rejectionReason: args[3] || null
      };
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/api/auto-ecoles', createAutoEcoleRoutes(repo));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const token = authService.signToken(
    { sub: schoolId, role: 'auto_ecole' },
    process.env.JWT_SECRET,
    3600
  );
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (previousJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwt;
  });

  const noToken = await fetch(origin + '/api/auto-ecoles/enrollments');
  assert.equal(noToken.status, 401);

  const list = await fetch(origin + '/api/auto-ecoles/enrollments', { headers });
  assert.equal(list.status, 200);
  assert.equal((await list.json()).inscriptions[0].id, enrollmentId);

  const invalidReject = await fetch(origin + '/api/auto-ecoles/enrollments/' + enrollmentId, {
    method: 'PATCH', headers, body: JSON.stringify({ decision: 'rejected', reason: 'non' })
  });
  assert.equal(invalidReject.status, 400);

  const approved = await fetch(origin + '/api/auto-ecoles/enrollments/' + enrollmentId, {
    method: 'PATCH', headers, body: JSON.stringify({ decision: 'approved' })
  });
  assert.equal(approved.status, 200);
  assert.equal((await approved.json()).inscription.status, 'approved');
  assert.deepEqual(calls[0], [schoolId, enrollmentId, 'approved', null]);

  const rejected = await fetch(origin + '/api/auto-ecoles/enrollments/' + enrollmentId, {
    method: 'PATCH', headers, body: JSON.stringify({ decision: 'rejected', reason: 'Dossier incomplet' })
  });
  assert.equal(rejected.status, 200);
  assert.equal((await rejected.json()).inscription.status, 'refund_pending');
  assert.deepEqual(calls[1], [schoolId, enrollmentId, 'rejected', 'Dossier incomplet']);
});


test('demande d’inscription : authentification, tarif explicite et calcul serveur 5/95', async (t) => {
  const previousJwt = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-32-characters-long';
  const learnerId = crypto.randomUUID();
  const schoolId = crypto.randomUUID();
  const created = [];
  const school = {
    id: schoolId, status: 'verifiee', tarif: '100 000 FCFA',
    categoriesPermis: ['B', 'A']
  };
  const repo = {
    findUserById: async (id) => id === learnerId
      ? { id: learnerId, name: 'Apprenant test', email: 'learner@example.test', role: 'user' }
      : null,
    findAutoEcoleById: async (id) => id === schoolId ? school : null,
    createEnrollmentRequest: async (data) => {
      created.push(data);
      return {
        id: crypto.randomUUID(), status: 'pending_payment', amountXof: data.amountXof,
        platformCommissionXof: Math.floor(data.amountXof * 0.05),
        schoolShareXof: data.amountXof - Math.floor(data.amountXof * 0.05), created: true
      };
    }
  };
  const app = express();
  app.use(express.json());
  app.use('/api/auto-ecoles', createAutoEcoleRoutes(repo));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const token = authService.signToken({ sub: learnerId, role: 'user' }, process.env.JWT_SECRET, 3600);
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (previousJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwt;
  });

  const unauthenticated = await fetch(origin + '/api/auto-ecoles/' + schoolId + '/enrollments', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: 'B', phone: '+221 77 000 00 00' })
  });
  assert.equal(unauthenticated.status, 401);

  const invalidCategory = await fetch(origin + '/api/auto-ecoles/' + schoolId + '/enrollments', {
    method: 'POST', headers, body: JSON.stringify({ category: 'C', phone: '+221 77 000 00 00' })
  });
  assert.equal(invalidCategory.status, 400);
  assert.equal(created.length, 0);

  const response = await fetch(origin + '/api/auto-ecoles/' + schoolId + '/enrollments', {
    method: 'POST', headers, body: JSON.stringify({ category: 'B', phone: '+221 77 000 00 00' })
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.enrollment.amountXof, 100000);
  assert.equal(body.enrollment.platformCommissionXof, 5000);
  assert.equal(body.enrollment.schoolShareXof, 95000);
  assert.equal(body.enrollment.status, 'pending_payment');
  assert.equal(body.paymentAvailable, false);
  assert.equal(created[0].studentPayload.category, 'B');
  assert.equal(created[0].studentPayload.phone, '+221 77 000 00 00');
});
