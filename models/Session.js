import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true },
    title: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Session ||
  mongoose.model("Session", sessionSchema);
