// backend/routes/seller.js
const express = require("express");
const router = express.Router();
const Product = require("../models/Product");

// Example: get all seller products (later can add auth middleware)
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Example: seller adds a new product
router.post("/add", async (req, res) => {
  try {
    const { name, price, description, image, category } = req.body;
    const newProduct = new Product({ name, price, description, image, category });
    await newProduct.save();
    res.json({ message: "Product added successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to add product" });
  }
});

module.exports = router;
