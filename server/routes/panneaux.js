'use strict';

const express = require('express');
const path = require('path');
const { loadContent } = require('../lib/content');
const { contentAccess, applyContentLimit } = require('../lib/content-access');

function createRoutes(repo) {
  const router = express.Router();
  const ROOT = path.resolve(__dirname, '..', '..');
  const content = loadContent(path.join(ROOT, 'js'));

  router.get('/', contentAccess(repo, 'panneaux'), (req, res) => {
    try {
      // Limiter avant les filtres évite de parcourir librement tout le catalogue.
      const allowed = applyContentLimit(content.PANNEAUX, req.contentAccess);
      const cat = req.query.cat;
      const q = String(req.query.q || '').toLowerCase().trim();
      const list = allowed.filter((p) =>
        (!cat || cat === 'tous' || p.cat === cat) &&
        (!q || (p.nom + ' ' + p.signif + ' ' + (p.code || '')).toLowerCase().indexOf(q) !== -1)
      );
      return res.status(200).json({
        count: list.length,
        access: { fullAccess: req.contentAccess.fullAccess, limit: req.contentAccess.fullAccess ? null : req.contentAccess.limit },
        results: list
      });
    } catch (err) {
      console.error('Lecture des panneaux impossible :', err.message);
      return res.status(500).json({ erreur: 'Erreur lors de la lecture des panneaux.' });
    }
  });

  return router;
}

module.exports = { createRoutes };
