const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  orderNumber: {
    type: String,
    require: true,
    sparse: true
  },
  items: [{
    productId: mongoose.Schema.Types.Mixed,
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, default: 1 },
    size: String,
    img: String
  }],
  address: {
    name: { type: String, required: true },
    house: { type: String, required: true },
    colony: String,
    city: { type: String, required: true },
    state: String,
    pincode: String
  },
  paymentMethod: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  finalAmount: { type: Number, required: true },
  status: {
    type: String,
    default: 'Pending',
    enum: ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']
  }
}, { 
  timestamps: true
});

// ✅ FIXED: Better unique order number generation
orderSchema.pre('save', async function(next) {
  // Only generate if orderNumber doesn't exist
  if (!this.orderNumber || this.orderNumber === '') {
    let unique = false;
    let attempts = 0;
    const maxAttempts = 10; // Increased attempts
    
    while (!unique && attempts < maxAttempts) {
      try {
        // Generate highly unique number
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
        const microRandom = Math.floor(Math.random() * 999).toString().padStart(3, '0');
        
        // Format: ORD-1730000000000-123456-789
        this.orderNumber = `ORD-${timestamp}-${random}-${microRandom}`;
        
        console.log(`🔄 Attempt ${attempts + 1}: Generated orderNumber: ${this.orderNumber}`);
        
        // Check if this orderNumber already exists
        const existing = await mongoose.models.Order.findOne({ 
          orderNumber: this.orderNumber 
        }).lean();
        
        if (!existing) {
          unique = true;
          console.log(`✅ Unique orderNumber generated: ${this.orderNumber}`);
        } else {
          console.log(`⚠️ Collision detected, retrying...`);
        }
      } catch (checkError) {
        console.error('❌ Error checking orderNumber uniqueness:', checkError);
        // If check fails, still try to proceed (db might be empty)
        unique = true;
      }
      
      attempts++;
      
      // Add small delay to prevent rapid collisions
      if (!unique && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }
    
    if (!unique) {
      console.error('❌ Failed to generate unique order number after all attempts');
      const error = new Error('Failed to generate unique order number after multiple attempts. Please try again.');
      error.code = 'ORDER_NUMBER_GENERATION_FAILED';
      return next(error);
    }
  }
  
  next();
});

// Add index for better query performance
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Order', orderSchema);