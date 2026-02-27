const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    default: 0
  },
  review: {
    type: String,
    default: "0 Reviews"
  },
  description: {
    type: String,
    default: ""
  }
});

module.exports = mongoose.model("Product", productSchema);
