import axios from "axios";

export const fetchGithubData = async (owner, repo) => {
  const token = process.env.GITHUB_TOKEN;
  const headers = {
    Accept: "application/vnd.github.v3+json"
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const [repoRes, langsRes, readmeRes, commitsRes] = await Promise.all([
    axios.get(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
    axios.get(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers }),
    axios.get(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers }).catch(() => null),
    axios.get(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=5`, { headers })
  ]);

  let readme = "";
  if (readmeRes && readmeRes.data && readmeRes.data.content) {
    readme = Buffer.from(readmeRes.data.content, "base64").toString("utf-8");
  }

  const commits = commitsRes.data.map((c) => ({
    message: c.commit.message,
    author: c.commit.author.name,
    date: c.commit.author.date
  }));

  return {
    repo: {
      name: repoRes.data.name,
      description: repoRes.data.description || "",
      stars: repoRes.data.stargazers_count,
      forks: repoRes.data.forks_count,
      issues: repoRes.data.open_issues_count,
      language: repoRes.data.language || "",
      languages: langsRes.data,
      url: repoRes.data.html_url,
      owner: {
        username: repoRes.data.owner.login,
        avatar: repoRes.data.owner.avatar_url
      }
    },
    readme,
    commits
  };
};
