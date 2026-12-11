import mongoose from "mongoose";

const helpRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Problem",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
    },
    requestedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

helpRequestSchema.index({ studentId: 1, problemId: 1 }, { unique: true });
helpRequestSchema.index({ status: 1, requestedAt: -1 });

export default mongoose.models.HelpRequest ||
  mongoose.model("HelpRequest", helpRequestSchema);
