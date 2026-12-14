import mongoose from "mongoose";

const adminCredentialSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "admin" },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.AdminCredential ||
  mongoose.model("AdminCredential", adminCredentialSchema);
