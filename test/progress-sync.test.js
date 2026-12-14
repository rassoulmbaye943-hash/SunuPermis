'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const syncSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'progress-sync.js'), 'utf8');

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function setup(api, values) {
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const progress = {
    load() { return { lessonsSeen: {}, quizScores: [], examResults: [], streakDays: [], badges: [] }; },
    storageKey() { return 'sp_progress_v1_user_' + JSON.parse(localStorage.getItem('sp_user')).id; },
    refreshFromStore() {}
  };
  const window = { __SP_API: api };
  const context = { window, localStorage, SPProgress: progress, Promise, Date, Object, Array, String, Number, Math, JSON, RegExp };
  vm.runInNewContext(syncSource, context, { filename: 'js/progress-sync.js' });
  return { sync: window.SPSync, localStorage };
}

test('une synchronisation tardive ne sauvegarde pas les données après un changement de compte', async () => {
  const fetch = deferred();
  let saveCalls = 0;
  const api = {
    fetchProgress() { return fetch.promise; },
    saveProgress() { saveCalls += 1; return Promise.resolve({}); },
    on() {}
  };
  const values = new Map([
    ['sp_session', 'session-a'],
    ['sp_user', JSON.stringify({ id: 'user-a' })]
  ]);
  const { sync } = setup(api, values);
  const pending = sync.sync();
  await Promise.resolve();
  values.set('sp_session', 'session-b');
  values.set('sp_user', JSON.stringify({ id: 'user-b' }));
  fetch.resolve({ quizScores: [] });
  await pending;
  assert.equal(saveCalls, 0);
});

test('une réinitialisation tardive ne supprime pas la progression du nouveau compte', async () => {
  const reset = deferred();
  const api = {
    resetProgress() { return reset.promise; },
    on() {}
  };
  const values = new Map([
    ['sp_session', 'session-a'],
    ['sp_user', JSON.stringify({ id: 'user-a' })],
    ['sp_progress_v1_user_user-a', '{"quizScores":[]}'],
    ['sp_progress_v1_user_user-b', '{"quizScores":[{"score":1}]}']
  ]);
  const { sync } = setup(api, values);
  const pending = sync.resetProgress();
  await Promise.resolve();
  values.set('sp_session', 'session-b');
  values.set('sp_user', JSON.stringify({ id: 'user-b' }));
  reset.resolve(true);
  await assert.rejects(pending, /compte a changé/);
  assert.equal(values.has('sp_progress_v1_user_user-b'), true);
});
