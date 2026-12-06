import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    cfHandle: { type: String, trim: true, default: "" },
    lcUsername: { type: String, trim: true, default: "" },
    active: { type: Boolean, default: true, index: true },
    lastSyncAt: { type: Date, default: null },
    syncError: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Student ||
  mongoose.model("Student", studentSchema);
