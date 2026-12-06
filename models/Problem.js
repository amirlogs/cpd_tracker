import mongoose from "mongoose";

const problemSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ["codeforces", "leetcode"],
      required: true,
    },
    problemId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

problemSchema.index({ platform: 1, problemId: 1 }, { unique: true });

export default mongoose.models.Problem ||
  mongoose.model("Problem", problemSchema);
