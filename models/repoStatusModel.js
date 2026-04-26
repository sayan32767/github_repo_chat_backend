import mongoose from "mongoose";

const repoStatusSchema = new mongoose.Schema(
    {
        repoFullName: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

        processed: {
            type: Boolean,
            default: false
        },

        processing: {
            type: Boolean,
            default: false
        },

        totalChunks: {
            type: Number,
            default: 0
        },

        lastProcessedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

export default mongoose.model("RepoStatus", repoStatusSchema);