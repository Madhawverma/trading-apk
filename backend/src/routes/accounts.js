const express = require('express');
const router = express.Router();
const accountsController = require('../controllers/accountsController');

router.get('/', accountsController.getAllAccounts);
router.get('/active', accountsController.getActiveAccount);
router.post('/switch', accountsController.switchAccount);
router.post('/reset', accountsController.resetAccount);

module.exports = router;
