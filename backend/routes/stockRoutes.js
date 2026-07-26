const express = require('express');
const router = express.Router();
const { stockIn, stockOut, updateQuantity, getStockHistory } = require('../controllers/stockController');
const protect = require('../middleware/authMiddleware');

router.use(protect);

router.post('/in', stockIn);
router.post('/out', stockOut);
router.put('/quantity', updateQuantity);
router.get('/history/:productId', getStockHistory);

module.exports = router;
