const express = require('express');
const router = express.Router();
const marketController = require('../controllers/marketController');

router.get('/symbols', marketController.getSymbols);
router.get('/symbols/:id', marketController.getSymbolById);
router.get('/candles/:symbol', marketController.getCandles);
router.get('/top-movers', marketController.getTopMovers);
router.post('/refresh', marketController.refreshQuotes);

module.exports = router;
