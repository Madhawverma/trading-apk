const express = require('express');
const router = express.Router();
const insightsController = require('../controllers/insightsController');

router.get('/calendar', insightsController.getCalendar);
router.get('/news', insightsController.getNews);
router.get('/signals', insightsController.getSignals);
router.get('/overview', insightsController.getOverview);

module.exports = router;
