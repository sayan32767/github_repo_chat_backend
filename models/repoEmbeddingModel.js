import mongoose from "mongoose";

const repoEmbeddingSchema = new mongoose.Schema({
  repoFullName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  chunkIndex: {
    type: Number,
    required: true
  },
  summary: {
    type: String,
    required: true
  },
  embedding: {
    type: [Number],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const RepoEmbedding = mongoose.model("RepoEmbedding", repoEmbeddingSchema);

export default RepoEmbedding;
