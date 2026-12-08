import "dotenv/config";
import mongoose from "mongoose";
import { User } from "./model.js";

const email = (process.argv[2] || "").trim().toLowerCase();

if (!email) {
  console.error("استفاده: npx tsx src/makeAdmin.ts you@example.com");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URL as string, {
  dbName: process.env.MONGODB_DB_NAME || "spotifyDB",
});

const user = await User.findOneAndUpdate(
  { email },
  { role: "admin", $inc: { tokenVersion: 1 } },
  { new: true }
);

console.log(
  user
    ? `✅ ${user.email} حالا مدیر است.`
    : "❌ کاربری با این ایمیل پیدا نشد. اول ثبت‌نام کن."
);

await mongoose.disconnect();
process.exit(0);