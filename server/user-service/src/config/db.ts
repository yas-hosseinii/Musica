import mongoose from "mongoose";

// اتصال MongoDB بین درخواست‌ها نگه داشته می‌شه (برای ورسل / سرورلس)
let connecting: Promise<typeof mongoose> | null = null;

const connectDB = async (): Promise<void> => {
  // 1 = connected
  if (mongoose.connection.readyState === 1) return;

  const mongoUrl = process.env.MONGODB_URL;

  if (!mongoUrl) {
    throw new Error("MONGODB_URL is not defined in .env");
  }

  if (!connecting) {
    connecting = mongoose
      .connect(mongoUrl, {
        dbName: process.env.MONGODB_DB_NAME || "spotifyDB",
        serverSelectionTimeoutMS: 10000,
      })
      .then((m) => {
        console.log("MongoDB connected successfully!");
        return m;
      })
      .catch((error) => {
        connecting = null;
        console.error("MongoDB connection failed:", error);
        throw error;
      });
  }

  await connecting;
};

export default connectDB;
