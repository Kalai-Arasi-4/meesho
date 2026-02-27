const express = require("express");
const router = express.Router();
const { 
  getAllProducts, 
  getProductsByCategory, 
  addProduct 
} = require('../controllers/productController');

// GET all products
router.get('/', getAllProducts);

// GET products by category
router.get('/:category', getProductsByCategory);

// POST new product
router.post('/add', addProduct);

module.exports = router;
