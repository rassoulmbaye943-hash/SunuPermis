'use strict';

const express = require('express');
const path = require('path');
const { loadContent } = require('../lib/content');
const { contentAccess, applyContentLimit } = require('../lib/content-access');

function createRoutes(repo) {
  const router = express.Router();
  const ROOT = path.resolve(__dirname, '..', '..');
  const content = loadContent(path.join(ROOT, 'js'));

  router.get('/', contentAccess(repo, 'videos'), (_req, res) => {
    try {
      const list = applyContentLimit(content.VIDEOS, _req.contentAccess);
      return res.status(200).json({
        count: list.length,
        access: { fullAccess: _req.contentAccess.fullAccess, limit: _req.contentAccess.fullAccess ? null : _req.contentAccess.limit },
        results: list
      });
    } catch (err) {
      console.error('Lecture des vidéos impossible :', err.message);
      return res.status(500).json({ erreur: 'Erreur lors de la lecture des vidéos.' });
    }
  });

  return router;
}

module.exports = { createRoutes };
