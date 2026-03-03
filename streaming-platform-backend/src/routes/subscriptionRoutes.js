const express = require('express');
const { body } = require('express-validator');
const subscriptionController = require('../controllers/subscriptionController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.get('/plans', subscriptionController.getPlans);
router.get('/me', authenticate, subscriptionController.getMySubscription);
router.get('/payments', authenticate, subscriptionController.getPaymentHistory);
router.post(
  '/upgrade',
  authenticate,
  [body('planId').isInt().withMessage('Valid planId is required')],
  validate,
  subscriptionController.upgrade
);
router.post('/cancel', authenticate, subscriptionController.cancel);

module.exports = router;
