const express = require('express');
const router = express.Router();
const { createProduct, getProducts, getProductById, updateProduct, deleteProduct, getDashboardStats } = require('../controllers/productController');
const protect = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createProduct);
router.get('/dashboard', getDashboardStats);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
