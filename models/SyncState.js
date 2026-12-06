import mongoose from "mongoose";

const syncStateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    running: { type: Boolean, default: false },
    lastRunAt: { type: Date, default: null },
    lastFinishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.SyncState ||
  mongoose.model("SyncState", syncStateSchema);
