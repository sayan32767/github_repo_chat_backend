import axios from "axios";
import RepoEmbedding from "../models/repoEmbeddingModel.js";
import { summarizeCode, generateEmbedding, summarizeCode_local, generateEmbedding_local } from "./aiService.js";

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const ALLOWED_EXTENSIONS = new Set([
  ".js", ".ts", ".jsx", ".tsx",
  ".py", ".java", ".cpp", ".c", ".cs", ".go", ".rs",
  ".dart",
  ".html", ".css", ".scss",
  ".json", ".yaml", ".yml",
  ".md",
  ".sh"
]);

const EXCLUDED_PATHS = [
  "node_modules", ".git", "dist", "build",
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml"
];

const MAX_FILE_SIZE = 100 * 1024;
const MAX_CHUNK_SIZE = 3000;

const MAX_FILE_SIZE_LOCAL = 100* 1024;
const MAX_CHUNK_SIZE_LOCAL = 5000;

const getHeaders = () => {
  const headers = { Accept: "application/vnd.github.v3+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
};

export const fetchRepoTree = async (owner, repo) => {
  const headers = getHeaders();
  const response = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/main?recursive=1`,
    { headers }
  );
  return response.data.tree;
};

export const fetchFileContent = async (owner, repo, path) => {
  const headers = getHeaders();
  const response = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
    { headers }
  );
  if (response.data.encoding === "base64" && response.data.content) {
    return Buffer.from(response.data.content, "base64").toString("utf-8");
  }
  return null;
};

export const filterFiles = (files) => {
  return files.filter((file) => {
    if (file.type !== "blob") return false;

    if (file.path.split("/").some(part => part.startsWith("."))) return false;

    const isExcluded = EXCLUDED_PATHS.some((excluded) =>
      file.path.includes(excluded)
    );
    if (isExcluded) return false;

    const lastDot = file.path.lastIndexOf(".");
    if (lastDot === -1) return false;

    const ext = file.path.slice(lastDot);

    if (ext === ".md" && !file.path.toLowerCase().includes("readme")) return false;

    if (!ALLOWED_EXTENSIONS.has(ext)) return false;

    if (file.size && file.size > MAX_FILE_SIZE) return false;

    return true;
  });
};

export const chunkText = (text) => {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    chunks.push(text.slice(start, start + MAX_CHUNK_SIZE));
    start += MAX_CHUNK_SIZE;
  }
  return chunks;
};

// export const processRepo = async (owner, repo) => {
//   const repoFullName = `${owner}/${repo}`;

//   await RepoEmbedding.deleteMany({ repoFullName });

//   const tree = await fetchRepoTree(owner, repo);
//   const filteredFiles = filterFiles(tree);

//   let totalChunks = 0;

//   // limit files
//   const limitedFiles = filteredFiles.slice(0, 2);

//   for (const file of limitedFiles) {
//     let content;
//     try {
//       content = await fetchFileContent(owner, repo, file.path);
//     } catch {
//       continue;
//     }

//     if (!content || content.trim().length === 0) continue;

//     const chunks = chunkText(content);

//     for (let i = 0; i < chunks.length; i++) {
//       try {
//         const chunk = chunks[i].slice(0, 3000);
//         const summary = await summarizeCode(chunk);
//         const embedding = await generateEmbedding(summary);

//         await RepoEmbedding.create({
//           repoFullName,
//           filePath: file.path,
//           chunkIndex: i,
//           summary,
//           embedding,
//           createdAt: new Date()
//         });

//         totalChunks++;

//         await sleep(400);
//       } catch (error) {
//         console.log("Error processing chunk:", error.message);
//         continue;
//       }
//     }
//   }

//   return totalChunks;
// };

export const processRepo = async (owner, repo) => {
  const repoFullName = `${owner}/${repo}`;

  await RepoEmbedding.deleteMany({ repoFullName });

  const tree = await fetchRepoTree(owner, repo);
  const filteredFiles = filterFiles(tree);

  let totalChunks = 0;

  // limit files
  const limitedFiles = filteredFiles.slice(0, 50);

  for (const file of limitedFiles) {
    let content;
    try {
      content = await fetchFileContent(owner, repo, file.path);
    } catch {
      continue;
    }

    if (!content || content.trim().length === 0) continue;

    const chunks = chunkText(content);

    for (let i = 0; i < chunks.length; i++) {
      try {
        const chunk = chunks[i].slice(0, MAX_CHUNK_SIZE_LOCAL);
        const summary = await summarizeCode_local(chunk);
        const embedding = await generateEmbedding_local(summary);

        await RepoEmbedding.create({
          repoFullName,
          filePath: file.path,
          chunkIndex: i,
          summary,
          embedding,
          createdAt: new Date()
        });

        totalChunks++;

        await sleep(400);
      } catch (error) {
        console.log("Error processing chunk:", error.message);
        continue;
      }
    }
  }

  return totalChunks;
};
