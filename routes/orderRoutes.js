const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const router = express.Router();

// Middleware to verify token
const verifyToken = (req, res, next) => {
  try {
    const auth = req.header('Authorization') || '';
    const token = auth.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch (err) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token' 
    });
  }
};

// Create new order
router.post('/', verifyToken, async (req, res) => {
  try {
    console.log('📦 Order request received:', JSON.stringify(req.body, null, 2));

    const { items, paymentMethod, address, totalAmount, discount = 0, finalAmount } = req.body;
    
    // Validation
    const errors = [];
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      errors.push('Order must contain at least one item');
    }
    if (!paymentMethod) {
      errors.push('Payment method is required');
    }
    if (!address || !address.name || !address.house || !address.city) {
      errors.push('Complete address (name, house, city) is required');
    }
    if (typeof totalAmount !== 'number' || totalAmount <= 0) {
      errors.push('Valid total amount is required');
    }
    if (typeof finalAmount !== 'number' || finalAmount < 0) {
      errors.push('Valid final amount is required');
    }

    if (errors.length > 0) {
      console.log('❌ Validation errors:', errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    // Validate items structure
    const itemErrors = [];
    items.forEach((item, index) => {
      const issues = [];
      if (!item.name) issues.push('name required');
      if (typeof item.price !== 'number' || item.price <= 0) {
        issues.push('valid price required');
      }
      if (typeof item.qty !== 'number' || item.qty <= 0) {
        issues.push('valid quantity required');
      }
      if (issues.length > 0) {
        itemErrors.push(`Item ${index + 1}: ${issues.join(', ')}`);
      }
    });

    if (itemErrors.length > 0) {
      console.log('❌ Item validation errors:', itemErrors);
      return res.status(400).json({
        success: false,
        message: 'Item validation failed',
        errors: itemErrors
      });
    }

    // Check database connection
    if (mongoose.connection.readyState !== 1) {
      console.error('❌ MongoDB not connected');
      return res.status(500).json({
        success: false,
        message: 'Database connection error. Please try again later.'
      });
    }

    // Prepare order data
    const orderData = {
      user: req.userId,
      items: items.map(item => ({
        productId: item.productId || null,
        name: String(item.name).trim(),
        price: Number(item.price),
        qty: Number(item.qty),
        size: item.size || 'Standard',
        img: item.img || item.image_url || ''
      })),
      paymentMethod: String(paymentMethod).trim(),
      address: {
        name: String(address.name).trim(),
        house: String(address.house).trim(),
        colony: String(address.colony || '').trim(),
        city: String(address.city).trim(),
        state: String(address.state || '').trim(),
        pincode: String(address.pincode || '').trim()
      },
      totalAmount: Number(totalAmount),
      discount: Number(discount),
      finalAmount: Number(finalAmount),
      status: 'Pending'
    };

    console.log('✅ Creating order with data:', JSON.stringify(orderData, null, 2));

    // ✅ IMPROVED: Try to create and save order with retry logic
    let order = null;
    let saveAttempts = 0;
    const maxSaveAttempts = 3;
    
    while (!order && saveAttempts < maxSaveAttempts) {
      try {
        saveAttempts++;
        console.log(`🔄 Save attempt ${saveAttempts}/${maxSaveAttempts}`);
        
        const newOrder = new Order(orderData);
        await newOrder.save();
        order = newOrder;
        
        console.log('✅ Order saved successfully on attempt', saveAttempts);
      } catch (saveErr) {
        console.error(`❌ Save attempt ${saveAttempts} failed:`, {
          name: saveErr.name,
          message: saveErr.message,
          code: saveErr.code
        });
        
        // If it's a duplicate key error and we have attempts left, retry
        if (saveErr.code === 11000 && saveAttempts < maxSaveAttempts) {
          console.log('⚠️ Duplicate key, retrying with new order number...');
          orderData.orderNumber = null; // Force new generation
          await new Promise(resolve => setTimeout(resolve, 100)); // Small delay
          continue;
        }
        
        // If it's the order number generation error, retry
        if (saveErr.code === 'ORDER_NUMBER_GENERATION_FAILED' && saveAttempts < maxSaveAttempts) {
          console.log('⚠️ Order number generation failed, retrying...');
          await new Promise(resolve => setTimeout(resolve, 100));
          continue;
        }
        
        // If we've exhausted attempts or it's a different error, throw
        throw saveErr;
      }
    }

    if (!order) {
      throw new Error('Failed to create order after multiple attempts');
    }

    console.log('✅ Order created successfully:', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.status
    });

    // Return success response
    res.status(201).json({ 
      success: true, 
      message: 'Order placed successfully! 🎉',
      order: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: order.status,
        items: order.items,
        address: order.address,
        paymentMethod: order.paymentMethod,
        totalAmount: order.totalAmount,
        discount: order.discount,
        finalAmount: order.finalAmount,
        createdAt: order.createdAt
      }
    });

  } catch (err) {
    console.error('❌ Order creation error:', {
      name: err.name,
      message: err.message,
      code: err.code,
      stack: err.stack
    });

    // Handle duplicate key error
    if (err.code === 11000) {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate unique order number. Please try again in a moment.',
        error: 'DUPLICATE_ORDER_NUMBER'
      });
    }

    // Handle validation errors
    if (err.name === 'ValidationError') {
      const validationErrors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false,
        message: 'Invalid order data',
        errors: validationErrors
      });
    }

    // Handle order number generation error
    if (err.code === 'ORDER_NUMBER_GENERATION_FAILED') {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate order number. Please try again.',
        error: 'ORDER_NUMBER_GENERATION_FAILED'
      });
    }

    // Generic error
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create order. Please try again.',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

// Get orders (admin gets all, user gets their own)
router.get('/', verifyToken, async (req, res) => {
  try {
    let orders;
    
    if (req.userRole === 'admin') {
      orders = await Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 });
    } else {
      orders = await Order.find({ user: req.userId })
        .sort({ createdAt: -1 });
    }

    console.log(`✅ Fetched ${orders.length} orders for user ${req.userId}`);

    res.json({
      success: true,
      orders,
      count: orders.length
    });
  } catch (err) {
    console.error('❌ Error fetching orders:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch orders',
      error: err.message 
    });
  }
});

// Get single order by ID
router.get('/:orderId', verifyToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order or is admin
    if (order.user.toString() !== req.userId && req.userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      order
    });
  } catch (err) {
    console.error('❌ Error fetching order:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: err.message
    });
  }
});

module.exports = router;