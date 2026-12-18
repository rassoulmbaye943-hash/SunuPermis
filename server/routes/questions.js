'use strict';

const express = require('express');
const path = require('path');
const { loadContent } = require('../lib/content');
const { contentAccess, applyContentLimit } = require('../lib/content-access');

function createRoutes(repo) {
  const router = express.Router();
  const ROOT = path.resolve(__dirname, '..', '..');
  const content = loadContent(path.join(ROOT, 'js'));
  const bankQuestions = content.QUIZ_BANK.map((q, i) =>
    Object.assign({ id: 'b' + (i + 1), custom: false }, q)
  );

  async function allQuestions() {
    const customQuestions = await repo.listQuestions();
    return bankQuestions.concat(customQuestions.map((q) => Object.assign({ custom: true }, q)));
  }

  router.get('/', contentAccess(repo, 'questions'), async (req, res) => {
    try {
      // Le quota est appliqué AVANT les filtres pour empêcher la recherche
      // par thème de contourner la limite gratuite.
      let list = applyContentLimit(await allQuestions(), req.contentAccess);
      const theme = req.query.theme;
      list = list.filter((q) => !theme || theme === 'tous' || q.theme === theme);

      if (req.query.random === '1') {
        list = list.slice();
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
      }

      const requested = Number.parseInt(req.query.limit, 10);
      const max = req.contentAccess.fullAccess ? 200 : req.contentAccess.limit;
      if (requested > 0) list = list.slice(0, Math.min(requested, max));
      else list = list.slice(0, max);

      return res.status(200).json({
        count: list.length,
        total: req.contentAccess.fullAccess ? list.length : list.length,
        access: { fullAccess: req.contentAccess.fullAccess, limit: req.contentAccess.fullAccess ? null : req.contentAccess.limit },
        results: list
      });
    } catch (err) {
      console.error('Lecture des questions impossible :', err.message);
      return res.status(500).json({ erreur: 'Erreur lors de la lecture des questions.' });
    }
  });

  return router;
}

module.exports = { createRoutes };
