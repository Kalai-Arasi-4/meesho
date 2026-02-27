// Save this as: backend/scripts/cleanupOrders.js
// Run with: node scripts/cleanupOrders.js

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const cleanupOrders = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const Order = mongoose.connection.collection('orders');
    
    // Option 1: Delete all orders (use with caution!)
    console.log('🗑️  Deleting all orders...');
    const result = await Order.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} orders`);

    // Option 2: Delete orders with null/empty orderNumber
    // const result = await Order.deleteMany({ 
    //   $or: [
    //     { orderNumber: null },
    //     { orderNumber: '' },
    //     { orderNumber: { $exists: false } }
    //   ]
    // });
    // console.log(`✅ Deleted ${result.deletedCount} orders with invalid orderNumber`);

    // Drop the unique index and recreate it
    console.log('🔄 Recreating indexes...');
    await Order.dropIndexes();
    await Order.createIndex({ orderNumber: 1 }, { unique: true, sparse: true });
    console.log('✅ Indexes recreated');

    console.log('✅ Cleanup completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Cleanup failed:', err);
    process.exit(1);
  }
};

cleanupOrders();