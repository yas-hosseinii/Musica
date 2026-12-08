import "dotenv/config";
import mongoose from "mongoose";
import { User } from "./model.js";

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URL as string, {
    dbName: process.env.MONGODB_DB_NAME || "spotifyDB",
  });

  const total = await User.countDocuments();

  const cloudinary = await User.countDocuments({
    profileImage: /^https:\/\/res\.cloudinary\.com\//,
  });

  const other = await User.countDocuments({
    profileImage: {
      $exists: true,
      $ne: "",
      $not: /^https:\/\/res\.cloudinary\.com\//,
    },
  });

  const empty = await User.countDocuments({
    $or: [
      { profileImage: { $exists: false } },
      { profileImage: "" },
    ],
  });

  console.table({
    "کل کاربران": total,
    "عکس در Cloudinary": cloudinary,
    "آدرس غیر Cloudinary": other,
    "بدون عکس پروفایل": empty,
  });

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
