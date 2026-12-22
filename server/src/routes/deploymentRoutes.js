const express = require('express');
const controller = require('../controllers/deploymentController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(controller.list).post(controller.create);
router.route('/:id').all(validateObjectId).delete(controller.remove);

module.exports = router;
