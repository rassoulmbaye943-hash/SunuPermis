'use strict';

const express = require('express');
const { loadContent } = require('../lib/content');
const { contentAccess } = require('../lib/content-access');

function createRoutes(repo) {
  const router = express.Router();
  const content = loadContent();

  router.get('/', contentAccess(repo, 'examens'), (_req, res) => {
    res.set('Cache-Control', 'private, no-store, max-age=0');
    return res.status(200).json({
      count: content.QUIZ_BANK.length,
      access: { fullAccess: true },
      results: content.QUIZ_BANK
    });
  });

  return router;
}

module.exports = { createRoutes };
