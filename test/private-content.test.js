'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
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


test('les anciennes banques ne sont plus servies depuis le dossier public', () => {
  for (const file of ['data-quiz.js', 'data-panneaux.js', 'data-balises.js', 'data-videos.js']) {
    assert.equal(
      fs.existsSync(path.join(__dirname, '..', 'js', file)),
      false,
      file + ' ne doit plus être public'
    );
  }
});

test('les pages pédagogiques et le service worker ne référencent plus les banques publiques', () => {
  for (const page of ['quiz.html', 'code-route.html', 'videotheque.html', 'examen.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    assert.doesNotMatch(html, /js\\/data-(?:quiz|panneaux|balises|videos)\\.js/);
  }
  const worker = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.doesNotMatch(worker, /js\\/data-(?:quiz|panneaux|balises|videos)\\.js/);
});
