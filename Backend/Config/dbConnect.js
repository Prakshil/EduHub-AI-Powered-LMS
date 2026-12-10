import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const ConnectDB = async () => {
  try {
    const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
    if (!mongoUrl) {
      throw new Error('MONGODB_URL or MONGODB_URI is not defined in environment variables');
    }
    
    
    await mongoose.connect(mongoUrl, {
      dbName: process.env.DB_NAME,
      serverSelectionTimeoutMS: 15000,
      family: 4,
    });

    // Basic connection event logging
    const conn = mongoose.connection;
    conn.on('connected', () => console.log('✅ MongoDB connected'));
    conn.on('error', (err) => console.error('❌ MongoDB connection error:', err.message));
    conn.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));
    
    console.log("✅ Connected to MongoDB");
    return true;
  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error.message);
    throw error; // Re-throw so app.js can handle it
  }
};

export default ConnectDB;
