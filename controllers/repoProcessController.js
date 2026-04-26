import { processRepo } from "../utils/repoProcessor.js";
import RepoStatus from "../models/repoStatusModel.js";
import RepoHistory from "../models/repoHistoryModel.js";
import Chat from "../models/chatModel.js";

export const processRepository = async (req, res) => {
  try {
    const { owner, repo } = req.body;

    if (!owner || !repo) {
      return res.status(400).json({ error: "owner and repo are required" });
    }

    const repoFullName = `${owner.toLowerCase()}/${repo.toLowerCase()}`;

    const existing = await RepoStatus.findOne({ repoFullName });

    if (existing?.processing) {
      return res.status(400).json({ error: "Repository is already being processed" });
    }

    if (existing?.processed) {
      return res.json({
        message: "Repository already processed",
        chunksProcessed: existing.totalChunks
      });
    }

    await RepoStatus.findOneAndUpdate(
      { repoFullName },
      { processing: true, processed: false },
      { upsert: true }
    );

    const chunksProcessed = await processRepo(owner, repo);

    if (chunksProcessed > 0) {
      await RepoStatus.findOneAndUpdate(
        { repoFullName },
        {
          processing: false,
          processed: true,
          totalChunks: chunksProcessed,
          lastProcessedAt: new Date()
        }
      );
    } else {
      await RepoStatus.findOneAndUpdate(
        { repoFullName },
        {
          processing: false,
          processed: false,
          totalChunks: 0,
          lastProcessedAt: null
        }
      );
    }

    res.json({
      message: "Repo processed successfully",
      chunksProcessed
    });

  } catch (error) {
    const { owner, repo } = req.body;
    const repoFullName = `${owner.toLowerCase()}/${repo.toLowerCase()}`;

    await RepoStatus.findOneAndUpdate(
      { repoFullName },
      { processing: false }
    );

    if (error.response && error.response.status === 404) {
      return res.status(404).json({ error: "Repository not found" });
    }

    res.status(500).json({ error: error.message });
  }
};

export const getRepoStatus = async (req, res) => {
  try {
    const { owner, repo } = req.query;

    if (!owner || !repo) {
      return res.status(400).json({ error: "owner and repo are required" });
    }

    const repoFullName = `${owner.toLowerCase()}/${repo.toLowerCase()}`;

    const repoStatus = await RepoStatus.findOne({ repoFullName });

    if (!repoStatus) {
      return res.status(404).json({ error: "No status found for this repository" });
    }

    res.json({
      repoFullName: repoStatus.repoFullName,
      processed: repoStatus.processed,
      processing: repoStatus.processing,
      totalChunks: repoStatus.totalChunks,
      lastProcessedAt: repoStatus.lastProcessedAt
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// CHanges needed to store per user history
export const getRepoHistory = async (req, res) => {
  try {
    const repos = await RepoHistory.find({ userId: req.user._id })
      .sort({ lastAccessedAt: -1 });

    res.json(repos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

import RepoEmbedding from "../models/repoEmbeddingModel.js";
import { generateEmbedding, answerQuestion, answerQuestion_local } from "../utils/aiService.js";

const cosineSimilarity = (a, b) => {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  magA = Math.sqrt(magA);
  magB = Math.sqrt(magB);

  return dot / (magA * magB);
};

export const queryRepository = async (req, res) => {
  try {
    const { repo, question } = req.body;

    if (!repo || !question) {
      return res.status(400).json({ error: "repo and question required" });
    }

    // 1. Generate embedding for question
    const queryEmbedding = await generateEmbedding(question);

    // 2. Fetch embeddings for repo
    const embeddings = await RepoEmbedding.find({ repoFullName: repo });

    if (!embeddings.length) {
      return res.status(404).json({ error: "Repository not processed" });
    }

    // 3. Compute similarity
    const scored = embeddings.map((item) => ({
      ...item.toObject(),
      score: cosineSimilarity(queryEmbedding, item.embedding)
    }));

    // 4. Sort + take top 5
    const top = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    // 5. Build context
    const context = top.map((t) => t.summary).join("\n\n");

    // 6. Ask LLM
    // const answer = await answerQuestion(question, context);
    const answer = await answerQuestion_local(question, context);

    // 7. Extract sources
    const uniqueFiles = new Map();

    top.forEach((t) => {
      if (!uniqueFiles.has(t.filePath)) {
        uniqueFiles.set(t.filePath, {
          filePath: t.filePath
        });
      }
    });

    const sources = Array.from(uniqueFiles.values());

    // 8. Update Chat
    await Chat.findOneAndUpdate(
      { userId: req.user._id, repoFullName: repo },
      {
        $push: {
          messages: {
            $each: [
              {
                role: "user",
                content: question,
                createdAt: new Date()
              },
              {
                role: "ai",
                content: answer,
                sources,
                createdAt: new Date()
              }
            ],
            $slice: -50
          }
        },
        $set: {
          lastUpdatedAt: new Date()
        }
      },
      { upsert: true }
    );

    // 9. Update history (optional but good UX)
    await RepoHistory.findOneAndUpdate(
      {
        userId: req.user._id,
        repoFullName: repo
      },
      {
        lastAccessedAt: new Date()
      },
      { upsert: true }
    );

    res.json({
      answer,
      sources
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: error.message });
  }
};