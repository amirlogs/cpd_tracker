import mongoose from "mongoose";
import AdminCredential from "../models/AdminCredential.js";
import { hashPassword } from "../lib/passwordHash.js";

/**
 * Sets (or rotates) the admin password hash in MongoDB.
 * The password is read from the ADMIN_PASSWORD environment variable only
 * (never argv), e.g.:
 *   ADMIN_PASSWORD='new-strong-password' node scripts/set-admin-password.mjs
 * With a local env file:
 *   node --env-file=.env.local scripts/set-admin-password.mjs
 * (ADMIN_PASSWORD may come from .env.local for the first seed; remove it
 * from the env afterwards — login only reads the hash from MongoDB.)
 */

const MONGO_URI = (process.env.MONGO_URI || process.env.MONGODB_URI || "")
  .trim()
  .replace(/^["']|["']$/g, "");
if (!MONGO_URI) {
  console.error("Error: MONGO_URI environment variable is required.");
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD;
if (!password) {
  console.error("Error: ADMIN_PASSWORD environment variable is required.");
  process.exit(1);
}

await mongoose.connect(MONGO_URI);
await AdminCredential.init();
await AdminCredential.findOneAndUpdate(
  { key: "admin" },
  { $set: { passwordHash: hashPassword(password) } },
  { upsert: true, returnDocument: "after" }
);
await mongoose.disconnect();

console.log("Admin password hash saved to database.");
