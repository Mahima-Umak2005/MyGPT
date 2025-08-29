/** @format */

import express from "express";
import "dotenv/config"; // loads environment variables from .env
import cors from "cors";
import mongoose from "mongoose";
import chatRoutes from "./routes/chat.js";

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cors());

// Routes
app.use("/api", chatRoutes);

// Database connection function
const connectDB = async () => {
  try {
    // ✅ Correct way, no deprecated options needed in Mongoose v7+
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected with Database!");

    // ✅ Start server only if DB connection is successful
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to connect with Database", err);
    process.exit(1); // Exit if DB connection fails
  }
};

// Call DB connect
connectDB();
