const { firebaseAuth } = require('../middlewares');
const controller = require('../controllers/support.controller');

/**
 * Words of support on a campaign.
 * Reading is public (optional token only decides which messages the viewer may delete).
 */
module.exports = function (app) {
  app.get('/api/campaigns/:id/support', [firebaseAuth.optionalFirebaseToken], controller.listSupport);

  app.post('/api/campaigns/:id/support', [firebaseAuth.verifyFirebaseToken], controller.addSupport);

  app.delete('/api/campaigns/:id/support/:supportId', [firebaseAuth.verifyFirebaseToken], controller.deleteSupport);
};