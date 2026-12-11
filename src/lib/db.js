import mongoose from "mongoose";
import { isMongoConfigured } from "@/lib/env";

const globalForMongoose = globalThis;
const DB_CONNECT_TIMEOUT_MS = 5000;

if (!globalForMongoose.__mongooseCache) {
  globalForMongoose.__mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase() {
  if (!isMongoConfigured()) {
    return null;
  }

  const cached = globalForMongoose.__mongooseCache;
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI.trim();
    const dbName = process.env.MONGODB_DB?.trim() || "portfolio";

    cached.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: DB_CONNECT_TIMEOUT_MS,
        connectTimeoutMS: DB_CONNECT_TIMEOUT_MS,
        socketTimeoutMS: DB_CONNECT_TIMEOUT_MS,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  try {
    const timeoutGuard = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database connection timeout")), DB_CONNECT_TIMEOUT_MS + 500)
    );
    cached.conn = await Promise.race([cached.promise, timeoutGuard]);
    return cached.conn;
  } catch {
    cached.conn = null;
    cached.promise = null;
    return null;
  }
}
