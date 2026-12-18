import mongoose from "mongoose";

const cached = globalThis.mongooseCache ??= { connection: null, promise: null };

export async function connectDB() {
  if (cached.connection) return cached.connection;

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .then(async (connection) => {
        await connection.connection.db.createCollection("users");
        console.log("MongoDB connected: gmail-app (users collection)");
        return connection;
      })
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.connection = await cached.promise;
  return cached.connection;
}
