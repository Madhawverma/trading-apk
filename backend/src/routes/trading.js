const express = require('express');
const router = express.Router();
const tradingController = require('../controllers/tradingController');

router.get('/positions', tradingController.getPositions);
router.post('/order', tradingController.createOrder);
router.post('/positions/:id/close', tradingController.closePosition);
router.patch('/positions/:id', tradingController.updatePosition);
router.get('/history', tradingController.getHistory);
router.get('/performance', tradingController.getPerformance);

module.exports = router;
