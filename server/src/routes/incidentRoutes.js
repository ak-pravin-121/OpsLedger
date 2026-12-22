const express = require('express');
const controller = require('../controllers/incidentController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(controller.list).post(controller.create);
router
  .route('/:id')
  .all(validateObjectId)
  .get(controller.getOne)
  .put(controller.update)
  .delete(controller.remove);

module.exports = router;
