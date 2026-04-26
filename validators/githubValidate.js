export const validateGithubParams = (req, res, next) => {
  const { owner, repo } = req.query;
  if (!owner || !repo) {
    return res.status(400).json({ error: "Both owner and repo query parameters are required" });
  }
  next();
};
