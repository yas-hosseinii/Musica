import mongoose from "mongoose";

const schema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  codeHash: { type: String, required: true },
  purpose: { type: String, enum: ["user", "admin"], default: "user" },
  attempts: { type: Number, default: 0 },
  sentAt: { type: Date, default: Date.now },
  // بعد از این زمان، MongoDB خودش رکورد را پاک می‌کند
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const LoginCode = mongoose.model("LoginCode", schema);