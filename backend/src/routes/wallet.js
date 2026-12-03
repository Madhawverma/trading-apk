const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');

router.get('/methods', walletController.getMethods);
router.get('/balance', walletController.getBalance);
router.post('/deposit', walletController.deposit);
router.post('/withdraw', walletController.withdraw);
router.get('/transactions', walletController.getTransactions);

module.exports = router;
