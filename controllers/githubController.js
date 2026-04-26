import { fetchGithubData } from "../utils/githubService.js";
import RepoHistory from "../models/repoHistoryModel.js";

export const getRepoDetails = async (req, res) => {
  try {
    const { owner, repo } = req.query;
    const data = await fetchGithubData(owner, repo);
    const repoFullName = `${owner.toLowerCase()}/${repo.toLowerCase()}`;
    
    console.log("req.user", req.user);
    console.log("repoFullName", repoFullName);

    // UPDATE HISTORY
    await RepoHistory.findOneAndUpdate(
      {
        userId: req.user._id,
        repoFullName
      },
      {
        owner,
        repo,
        lastAccessedAt: new Date()
      },
      { upsert: true }
    );

    res.json(data);
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return res.status(404).json({ error: "Repository not found" });
    }
    res.status(500).json({ error: "Server error" });
  }
};
