import mongoose from "mongoose";

const solveSchema = new mongoose.Schema(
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
    solvedAt: { type: Date, default: null },
    source: {
      type: String,
      enum: ["auto", "manual"],
      required: true,
    },
    manualState: {
      type: String,
      enum: ["solved", "unsolved", null],
      default: null,
    },
  },
  { timestamps: true }
);

solveSchema.index({ studentId: 1, problemId: 1 }, { unique: true });
solveSchema.index({ problemId: 1 });

export default mongoose.models.Solve || mongoose.model("Solve", solveSchema);
