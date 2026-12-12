const { firebaseAuth } = require('../middlewares');
const controller = require('../controllers/tag.controller');

/**
 * Private campaign tags (Phase 5). All routes require sign-in, and every query
 * is scoped to req.userId, so a user can only ever see or change their own tags.
 */
module.exports = function (app) {
  app.get('/api/tags/mine', [firebaseAuth.verifyFirebaseToken], controller.getMyTags);

  app.put('/api/campaigns/:id/tag', [firebaseAuth.verifyFirebaseToken], controller.setTag);

  app.delete('/api/campaigns/:id/tag', [firebaseAuth.verifyFirebaseToken], controller.removeTag);
};