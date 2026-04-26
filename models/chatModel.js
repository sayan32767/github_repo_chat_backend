import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "ai"],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    sources: [
      {
        filePath: String
      }
    ],
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    repoFullName: {
      type: String,
      required: true,
      index: true
    },

    messages: {
      type: [messageSchema],
      default: []
    },

    lastUpdatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// prevent duplicate chat per user+repo
chatSchema.index({ userId: 1, repoFullName: 1 }, { unique: true });

export default mongoose.model("Chat", chatSchema);