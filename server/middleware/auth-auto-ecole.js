'use strict';

const authService = require('../lib/auth-service');

function authAutoEcole(repo) {
  return async function authenticateAutoEcole(req, res, next) {
    const token = authService.extractBearerToken(req);
    if (!token) return res.status(401).json({ erreur: 'Connecte-toi à ton espace auto-école.' });
    let payload;
    try {
      payload = authService.verifyToken(token, authService.getJwtSecret());
    } catch (_error) {
      return res.status(503).json({ erreur: 'Service d’authentification temporairement indisponible.' });
    }
    if (!payload || !payload.sub || payload.role !== 'auto_ecole') {
      return res.status(401).json({ erreur: 'Session auto-école invalide ou expirée.' });
    }
    try {
      const school = await repo.findAutoEcoleById(payload.sub);
      if (!school) return res.status(401).json({ erreur: 'Compte auto-école introuvable.' });
      req.autoEcole = { id: school.id, status: school.status };
      return next();
    } catch (error) {
      console.error('Lecture de la session auto-école impossible :', error.message);
      return res.status(503).json({ erreur: 'Service temporairement indisponible.' });
    }
  };
}

module.exports = { authAutoEcole };
