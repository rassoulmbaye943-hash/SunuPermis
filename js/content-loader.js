/* Chargement des contenus pédagogiques via les API authentifiées.
   Les réponses privées ne sont volontairement pas stockées dans Cache Storage. */
(function () {
  'use strict';
  var api = window.__SP_API;
  var page = location.pathname.split('/').pop();
  var resources = [];
  if (page === 'quiz.html') resources = ['questions', 'panneaux'];
  else if (page === 'code-route.html') resources = ['panneaux'];
  else if (page === 'videotheque.html') resources = ['videos'];
  else if (page === 'examen.html') resources = ['examens'];

  function showAccessError(message) {
    var target = (page === 'examen.html' && document.getElementById('examPicker')) ||
      document.getElementById('quizArea') ||
      document.getElementById('examRoot') ||
      document.getElementById('signGrid') ||
      document.getElementById('vidGrid') ||
      document.querySelector('main');
    if (!target) return;
    var box = document.createElement('div');
    box.className = 'card center';
    box.setAttribute('role', 'alert');
    box.innerHTML = '<h2>Accès nécessaire</h2><p></p><a class="btn btn-primary" href="compte.html">Se connecter</a>';
    box.querySelector('p').textContent = message;
    target.replaceChildren(box);
  }

  window.SPContent = {
    questions: [],
    panneaux: [],
    videos: [],
    ready: Promise.resolve()
  };

  if (!resources.length) return;
  window.SPContent.ready = Promise.all(resources.map(function (name) {
    if (!api || typeof api.getContent !== 'function') {
      return Promise.reject(new Error('Le service de contenu est indisponible.'));
    }
    return api.getContent(name).then(function (response) {
      if (!response || !response.ok) {
        var reason = response && response.data && response.data.erreur
          ? response.data.erreur
          : 'Impossible de charger les contenus.';
        var error = new Error(reason);
        error.status = response && response.status;
        throw error;
      }
      var list = response.data && response.data.results;
      if (!Array.isArray(list)) throw new Error('Réponse de contenu invalide.');
      window.SPContent[name] = list;
      if (name === 'questions') window.QUIZ_BANK = list;
      if (name === 'panneaux') window.PANNEAUX = list;
      if (name === 'videos') window.VIDEOS = list;
      if (name === 'examens') window.QUIZ_BANK = list;
      return list;
    });
  })).then(function (loaded) {
    window.dispatchEvent(new Event('sp:content-ready'));
    return loaded;
  }).catch(function (error) {
    console.error('[SunuPermis] Chargement pédagogique impossible :', error);
    showAccessError(error.message || 'Connecte-toi pour accéder aux contenus pédagogiques.');
    throw error;
  });
})();
