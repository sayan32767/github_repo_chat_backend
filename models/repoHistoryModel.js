import mongoose from "mongoose";

const repoHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    repoFullName: {
      type: String,
      required: true
    },

    owner: {
      type: String,
      required: true
    },

    repo: {
      type: String,
      required: true
    },

    lastAccessedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

repoHistorySchema.index({ userId: 1, repoFullName: 1 }, { unique: true });

export default mongoose.model("RepoHistory", repoHistorySchema);
