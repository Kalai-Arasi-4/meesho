// config/db.js
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // Check if the environment variable exists
    if (!process.env.MONGO_URI) {
      throw new Error("❌ Missing MONGO_URI in .env file");
    }

    console.log("🔄 Connecting to MongoDB...");
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (err) {
    console.error("❌ MongoDB Connection Failed:", err.message);
    console.error("👉 Make sure your .env file has a valid MONGO_URI value");
    process.exit(1); // Stop the server if connection fails
  }
};

module.exports = connectDB;
