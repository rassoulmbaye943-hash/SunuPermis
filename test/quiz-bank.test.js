'use strict';

const assert = require('node:assert/strict');
const { loadContent } = require('../server/lib/content');
const { test } = require('node:test');

const bank = loadContent().QUIZ_BANK;

test('la banque de quiz contient des questions et des thèmes valides', () => {
  assert.ok(Array.isArray(bank) && bank.length > 0, 'la banque ne doit pas être vide');
  for (const [index, question] of bank.entries()) {
    assert.equal(typeof question.q, 'string', `question ${index}: énoncé manquant`);
    assert.ok(question.q.trim(), `question ${index}: énoncé vide`);
    assert.equal(typeof question.theme, 'string', `question ${index}: thème manquant`);
    assert.ok(Array.isArray(question.rep) && question.rep.length >= 2, `question ${index}: réponses insuffisantes`);
    assert.ok(question.rep.every(answer => typeof answer === 'string' && answer.trim()), `question ${index}: réponse vide`);
    assert.ok(Number.isInteger(question.correct), `question ${index}: index de bonne réponse non entier`);
    assert.ok(question.correct >= 0 && question.correct < question.rep.length, `question ${index}: index de bonne réponse hors limites`);
    assert.equal(typeof question.exp, 'string', `question ${index}: explication manquante`);
    assert.ok(question.exp.trim(), `question ${index}: explication vide`);
  }
});

test('la banque ne contient pas deux énoncés français identiques', () => {
  const seen = new Set();
  for (const [index, question] of bank.entries()) {
    const normalized = question.q.trim().toLocaleLowerCase('fr');
    assert.equal(seen.has(normalized), false, `question dupliquée à l’index ${index}: ${question.q}`);
    seen.add(normalized);
  }
});
