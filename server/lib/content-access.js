'use strict';

const { authUser } = require('../middleware/auth-user');

const FREE_LIMITS = Object.freeze({ questions: 5, panneaux: 10, videos: 3, examens: 0 });

function contentAccess(repo, resource) {
  if (!Object.prototype.hasOwnProperty.call(FREE_LIMITS, resource)) {
    throw new Error('Ressource pédagogique inconnue.');
  }
  const authenticate = authUser(repo);

  return async function authorizeContent(req, res, next) {
    res.set('Cache-Control', 'private, no-store, max-age=0');
    res.set('Vary', 'Authorization');

    return authenticate(req, res, async (authError) => {
      if (authError) return next(authError);
      try {
        if (req.user && req.user.role === 'admin') {
          req.contentAccess = { fullAccess: true, limit: Infinity, resource };
          return next();
        }

        if (!repo || typeof repo.getUserEntitlements !== 'function') {
          return res.status(503).json({ erreur: 'Vérification des droits temporairement indisponible.' });
        }

        const entitlements = await repo.getUserEntitlements(req.user.id);
        const fullAccess = Boolean(entitlements && entitlements.fullAccess === true);
        if (!fullAccess && resource === 'examens') {
          return res.status(403).json({ erreur: 'Les examens blancs sont réservés aux apprenants ayant un accès complet.' });
        }

        req.contentAccess = {
          fullAccess,
          limit: fullAccess ? Infinity : FREE_LIMITS[resource],
          resource,
          enrollmentStatus: entitlements && entitlements.enrollment
            ? entitlements.enrollment.status
            : null
        };
        return next();
      } catch (error) {
        console.error('Vérification des droits pédagogiques impossible :', error.message);
        return res.status(503).json({ erreur: 'Vérification des droits temporairement indisponible.' });
      }
    });
  };
}

function applyContentLimit(list, access) {
  if (!Array.isArray(list)) return [];
  return access && access.fullAccess ? list : list.slice(0, access.limit);
}

module.exports = { FREE_LIMITS, contentAccess, applyContentLimit };
