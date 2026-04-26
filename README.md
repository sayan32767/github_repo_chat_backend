# GitHub Repo Chat — Backend

A Node.js + Express REST API that powers a GitHub repository chat system. Users authenticate with JWT, look up any public GitHub repository, trigger an indexing pipeline that chunks and summarizes files using an LLM and stores vector embeddings in MongoDB, then ask natural-language questions answered via semantic search (RAG).

---

## Features

- JWT-based authentication (register, login, protected routes)
- GitHub repository data fetching (stars, forks, languages, commits, README)
- Repository access history per user
- File tree indexing pipeline with smart filtering and chunking
- LLM-based code summarization (local Colab Flask server or HuggingFace API)
- Embedding generation and cosine-similarity semantic search
- Retrieval-Augmented Generation (RAG) for Q&A over repository content
- Persistent chat history per user per repository (capped at 50 messages)
- Source file attribution in every AI response
- Processing status tracking per repository

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (ES Modules) |
| Framework | Express.js |
| Database | MongoDB Atlas + Mongoose |
| Authentication | JSON Web Tokens (JWT) + bcrypt |
| HTTP Client | Axios |
| LLM / Embeddings | HuggingFace Inference API or local Colab Flask server |
| Dev Server | Nodemon |

---

## Project Structure

```
github_fetcher/
├── server.js                      # App entry point
├── .env                           # Environment variables
├── database/
│   └── db.js                      # MongoDB connection
├── models/
│   ├── userModel.js               # User schema
│   ├── repoEmbeddingModel.js      # Chunk + embedding storage
│   ├── repoStatusModel.js         # Processing state per repo
│   ├── repoHistoryModel.js        # Per-user repo access history
│   └── chatModel.js               # Chat history (messages array)
├── controllers/
│   ├── userController.js          # Register, login, get current user
│   ├── githubController.js        # Fetch repo details + update history
│   ├── repoProcessController.js   # Process repo, status, history, query
│   └── chatController.js          # Retrieve chat history
├── routes/
│   ├── userRoute.js               # /api/auth/*
│   ├── githubRoute.js             # /api/repo
│   ├── repoProcessRoute.js        # /api/repo/process, status, history, query
│   └── chatRoutes.js              # /api/chat
├── middlewares/
│   └── isAuthenticated.js         # JWT verification middleware
├── validators/
│   ├── userValidate.js            # Email format, password length
│   └── githubValidate.js          # owner + repo presence
└── utils/
    ├── githubService.js           # GitHub API calls
    ├── repoProcessor.js           # Indexing pipeline logic
    └── aiService.js               # Summarization + embedding functions
```

---

## Environment Variables

Create a `.env` file in the project root:

```env
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/<dbname>
JWT_SECRET=your_jwt_secret_here
GITHUB_TOKEN=ghp_your_github_token_here
PORT=5000
HF_TOKEN=hf_your_huggingface_token_here
```

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `GITHUB_TOKEN` | GitHub personal access token (increases API rate limit) |
| `PORT` | Port the server listens on (default: 5000) |
| `HF_TOKEN` | HuggingFace API token for summarization and embeddings |

---

## Installation & Setup

**Prerequisites:** Node.js 18+, a MongoDB Atlas cluster, a GitHub personal access token.

```bash
# Clone the repository
git clone https://github.com/<your-username>/github_fetcher.git
cd github_fetcher

# Install dependencies
npm install

# Create and populate the .env file
cp .env.example .env
```

---

## Running the Server

```bash
npm run dev
```

The server starts on `http://localhost:5000` with Nodemon watching for file changes.

---

## API Endpoints

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create a new user account |
| `POST` | `/api/auth/login` | No | Login and receive a JWT token |
| `GET` | `/api/auth/me` | Yes | Get the currently authenticated user |

**Register / Login body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123"
}
```

**Response (login / register):**
```json
{
  "_id": "...",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "token": "<jwt>"
}
```

---

### GitHub Repository — `/api/repo`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/repo?owner=<owner>&repo=<repo>` | Yes | Fetch repo details, languages, README, last 5 commits |

**Response:**
```json
{
  "repo": {
    "name": "react",
    "description": "...",
    "stars": 230000,
    "forks": 47000,
    "issues": 900,
    "language": "JavaScript",
    "languages": { "JavaScript": 1200000, "TypeScript": 300000 },
    "url": "https://github.com/facebook/react",
    "owner": { "username": "facebook", "avatar": "https://..." }
  },
  "readme": "# React\n...",
  "commits": [
    { "message": "fix: ...", "author": "Jane", "date": "2024-01-01T..." }
  ]
}
```

---

### Repository Processing — `/api/repo`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/repo/process` | Yes | Index a repository (fetch, chunk, summarize, embed, store) |
| `GET` | `/api/repo/status?owner=<o>&repo=<r>` | Yes | Get processing status for a repository |
| `GET` | `/api/repo/history` | Yes | Get the authenticated user's recently accessed repositories |
| `POST` | `/api/repo/query` | Yes | Ask a natural-language question about a processed repository |

**Process body:**
```json
{ "owner": "facebook", "repo": "react" }
```

**Process response:**
```json
{ "message": "Repo processed successfully", "chunksProcessed": 120 }
```

**Query body:**
```json
{ "repo": "facebook/react", "question": "How does the reconciler work?" }
```

**Query response:**
```json
{
  "answer": "The reconciler is responsible for...",
  "sources": [
    { "filePath": "packages/react-reconciler/src/ReactFiber.js" }
  ]
}
```

---

### Chat History — `/api/chat`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/chat?owner=<o>&repo=<r>` | Yes | Retrieve stored chat messages for a repo |

**Response:**
```json
{
  "messages": [
    { "role": "user", "content": "How does this work?", "createdAt": "..." },
    { "role": "ai", "content": "...", "sources": [...], "createdAt": "..." }
  ]
}
```

---

## How the RAG Pipeline Works

```
POST /api/repo/process
        │
        ▼
1. Fetch file tree via GitHub API (recursive)
        │
        ▼
2. Filter files
   - Allowed: .js .ts .jsx .tsx .py .go .rs .java .cpp .cs .dart
              .html .css .scss .json .yaml .yml .md .sh
   - Excluded: node_modules / .git / dist / build / lock files
              / binary files / files > 100 KB / hidden directories
   - Only README.md is kept from .md files
        │
        ▼
3. Fetch file contents from GitHub contents API (base64 decoded)
        │
        ▼
4. Chunk each file (max 3 000 characters per chunk, up to 50 files)
        │
        ▼
5. Summarize each chunk with an LLM
   Prompt: "Explain the following code in simple terms. Keep it under 100 words."
        │
        ▼
6. Generate a 384-dimensional embedding from the summary
   Model: sentence-transformers/all-MiniLM-L6-v2
        │
        ▼
7. Store { repoFullName, filePath, chunkIndex, summary, embedding } in MongoDB

POST /api/repo/query
        │
        ▼
1. Generate embedding for the user question
2. Load all stored embeddings for the repository
3. Compute cosine similarity between question and each chunk
4. Select the top 5 most relevant chunks
5. Build context string from their summaries
6. Send context + question to LLM for a grounded answer
7. Return answer + source file paths
8. Persist the exchange to the Chat collection (capped at last 50 messages)
```

---

## Future Improvements

- Stream LLM responses via Server-Sent Events
- Support private repositories using OAuth tokens
- Add vector database (e.g., Pinecone, Qdrant) for scalable similarity search
- Implement branch selection (currently defaults to `main`)
- Add rate limiting and request queuing for the indexing pipeline
- Expose a webhook to auto-reindex on new commits
- Multi-turn conversation context window for the chat

---

## License

MIT
