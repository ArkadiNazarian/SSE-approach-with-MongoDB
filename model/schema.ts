// models/User.ts
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: String,
  name: String,
  image: String,
  friends: [String]
}, {
  timestamps: true  // This adds createdAt and updatedAt automatically
});

// Use the exact collection name "users" from your database
export const User = mongoose.models.users || mongoose.model("users", userSchema, "users");