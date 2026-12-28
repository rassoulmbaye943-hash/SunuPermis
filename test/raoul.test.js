'use strict';

// Tests de résilience Groq : contexte borné, erreurs explicites et délais dépassés.

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRoutes } = require('../server/routes/raoul');

function postHandler(router) {
  const layer = router.stack.find((item) => item.route && item.route.path === '/' && item.route.methods.post);
  assert.ok(layer, 'route POST / introuvable');
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function response() {
  return {
    statusCode: 200,
    payload: undefined,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.payload = value; return this; }
  };
}

function restoreEnvironment(name, previous, existed) {
  if (existed) process.env[name] = previous;
  else delete process.env[name];
}

test('Raoul envoie les messages à Groq avec une clé serveur et convertit le format de discussion', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousModel = process.env.GROQ_MODEL;
  const hadModel = Object.hasOwn(process.env, 'GROQ_MODEL');
  const previousFetch = global.fetch;
  let capturedRequest;

  process.env.GROQ_API_KEY = 'test-placeholder';
  delete process.env.GROQ_MODEL;
  global.fetch = async (url, options) => {
    capturedRequest = { url, options };
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Réponse de test.' } }] })
    };
  };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    restoreEnvironment('GROQ_MODEL', previousModel, hadModel);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: {
    message: 'Quelle est la règle ?',
    historique: [
      { role: 'user', text: 'Que signifie ce panneau ?' },
      { role: 'raoul', text: 'Il annonce un danger.' },
      { role: 'user', text: 'Quelle est la règle ?' }
    ]
  } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.reponse, 'Réponse de test.');
  assert.equal(capturedRequest.url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(capturedRequest.options.headers.Authorization, 'Bearer test-placeholder');
  const body = JSON.parse(capturedRequest.options.body);
  assert.equal(body.model, 'openai/gpt-oss-20b');
  assert.equal(body.stream, false);
  assert.equal(body.temperature, 0.5);
  assert.equal(body.max_completion_tokens, 1200);
  assert.match(body.messages[0].content, /questions générales licites et sûres/i);
  assert.match(body.messages[0].content, /privilégier le contexte sénégalais/i);
  assert.match(body.messages[0].content, /message principalement en wolof/i);
  assert.match(body.messages[0].content, /Le client sait afficher les titres, listes et paragraphes/i);
  assert.match(body.messages[0].content, /uniquement s'ils sont directement pertinents/i);
  assert.deepEqual(body.messages.map((item) => item.role), ['system', 'user', 'assistant', 'user']);
  assert.equal(body.messages.at(-1).content, 'Quelle est la règle ?');
  assert.match(body.messages[0].content, /Traiter toutes les parties d'une demande/i);
  assert.match(body.messages[0].content, /Question simple : réponse directe et concise/i);
  assert.match(body.messages[0].content, /Ne jamais inventer de règles sénégalaises, tarifs/i);
  assert.equal(Object.hasOwn(body, 'max_tokens'), false, 'ne pas envoyer le paramètre déprécié max_tokens');
  assert.ok(!capturedRequest.options.body.includes('test-placeholder'), 'la clé ne doit jamais être dans le corps JSON');
});

test('Raoul normalise les fins de ligne tout en préservant le Markdown et les retours à la ligne', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '**En bref**\r\n\r\n### Étapes\r\n- Premier point\r\n1. Deuxième point\r\n' } }]
    })
  });
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Explique en deux points.' } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.reponse, '**En bref**\n\n### Étapes\n- Premier point\n1. Deuxième point');
});

test('Raoul réserve la base SunuPermis aux questions pertinentes', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  let capturedBody;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async (url, options) => {
    capturedBody = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Réponse de test.' } }] }) };
  };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const general = response();
  await route({ body: { message: 'Explique pourquoi les saisons changent.' } }, general);
  assert.equal(general.statusCode, 200);
  assert.deepEqual(general.payload.references, []);
  assert.match(capturedBody.messages[0].content, /Aucun passage pertinent trouvé/);

  const sunuPermis = response();
  await route({ body: { message: 'Comment obtenir le permis ?' } }, sunuPermis);
  assert.equal(sunuPermis.statusCode, 200);
  assert.ok(sunuPermis.payload.references.length > 0);
});

test('Raoul répond 503 sans GROQ_API_KEY sans appeler le fournisseur', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  delete process.env.GROQ_API_KEY;
  global.fetch = async () => { throw new Error('fetch ne devrait pas être appelé'); };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Bonjour' } }, res);

  assert.equal(res.statusCode, 503);
  assert.match(res.payload.erreur, /GROQ_API_KEY/);
});

test('Raoul masque les erreurs de réponse du fournisseur', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  const previousConsoleError = console.error;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async () => ({ ok: false, status: 401 });
  console.error = () => {};
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
    console.error = previousConsoleError;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Bonjour' } }, res);

  assert.equal(res.statusCode, 503);
  assert.match(res.payload.erreur, /problème de configuration/i);
});

test('Raoul détecte le wolof sans accents et retrouve le contexte du code de la route', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  let capturedBody;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async (url, options) => {
    capturedBody = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Waaw, maa ngi lay ndimbal.' } }] }) };
  };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Feu rouge bi lan laa war a def?' } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.langue, 'wo');
  assert.ok(res.payload.references.length > 0, 'une question wolof de conduite doit retrouver la base');
  assert.match(capturedBody.messages[0].content, /réponds en wolof sénégalais naturel/i);
  assert.match(capturedBody.messages[0].content, /bëgg.*begg/i);
});

test('Raoul utilise l’indice de transcription wolof pour une phrase courte sans marqueur', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'Jërëjëf.' } }] }) });
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Oui', langue: 'wo', mode: 'voice' } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.langue, 'wo');
});


test('Raoul limite la taille totale de l’historique envoyé à Groq', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  let capturedBody;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async (url, options) => {
    capturedBody = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Réponse de test.' } }] }) };
  };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const historique = Array.from({ length: 12 }, (_, index) => ({
    role: index % 2 ? 'raoul' : 'user',
    text: String(index).repeat(2000)
  }));
  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Question actuelle', historique } }, res);

  assert.equal(res.statusCode, 200);
  const contenusHistorique = capturedBody.messages.slice(1, -1);
  const tailleHistorique = contenusHistorique.reduce((total, item) => total + item.content.length, 0);
  assert.ok(tailleHistorique <= 8000, 'l’historique doit rester sous le budget global');
  assert.ok(contenusHistorique.length <= 12);
  assert.equal(capturedBody.messages.at(-1).content, 'Question actuelle');
});

test('Raoul renvoie un statut explicite lorsque Groq limite le débit', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async () => ({
    ok: false,
    status: 429,
    json: async () => ({ error: { code: 'rate_limit_exceeded' } })
  });
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Bonjour' } }, res);

  assert.equal(res.statusCode, 429);
  assert.match(res.payload.erreur, /beaucoup de demandes/i);
});

test('Raoul distingue un délai dépassé d’une erreur fournisseur générique', async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const hadKey = Object.hasOwn(process.env, 'GROQ_API_KEY');
  const previousFetch = global.fetch;
  process.env.GROQ_API_KEY = 'test-placeholder';
  global.fetch = async () => {
    const error = new Error('timeout');
    error.name = 'TimeoutError';
    throw error;
  };
  t.after(() => {
    restoreEnvironment('GROQ_API_KEY', previousKey, hadKey);
    global.fetch = previousFetch;
  });

  const route = postHandler(createRoutes());
  const res = response();
  await route({ body: { message: 'Bonjour' } }, res);

  assert.equal(res.statusCode, 504);
  assert.match(res.payload.erreur, /trop de temps/i);
});
