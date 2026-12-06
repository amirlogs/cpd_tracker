import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
    deadline: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Assignment ||
  mongoose.model("Assignment", assignmentSchema);
