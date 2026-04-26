import axios from "axios";

const BASE_URL = "";

export const summarizeCode_local = async (text) => {
  console.log("BASE_URL:", BASE_URL);
  const response = await axios.post(`${BASE_URL}/summarize`, {
    text: text.slice(0, 3000)
  });

  console.log("response from local summarize:", response.data);

  return response.data.summary.trim();
};

export const generateEmbedding_local = async (text) => {
  const response = await axios.post(`${BASE_URL}/embed`, {
    text: text.slice(0, 3000)
  });

  const data = response.data.embedding;

  if (Array.isArray(data)) {
    return data;
  }

  throw new Error("Invalid embedding response");
};

export const answerQuestion_local = async (question, context) => {
  const response = await axios.post(`${BASE_URL}/answer`, {
    question,
    context
  });

  console.log("response answer:", response.data);

  return response.data.answer.trim();
};

export const summarizeCode = async (text) => {
  const payload = {
    model: "Qwen/Qwen3-1.7B:featherless-ai",
    messages: [
      {
        role: "system",
        content: "You are a helpful developer assistant."
      },
      {
        role: "user",
        content: `Explain the following code or file content in simple terms for a developer. Keep it under 100 words.\n\n${text.slice(0, 3000)}`
      }
    ],
    temperature: 0.3
  };

  const response = await axios.post("https://router.huggingface.co/v1/chat/completions", payload, {
    headers: {
      Authorization: `Bearer ${process.env.HF_TOKEN}`,
      "Content-Type": "application/json",
    }
  });

  console.log("response from summarization api :", response);

  return response.data.choices[0].message.content.trim();
};

export const generateEmbedding = async (text) => {
  const response = await axios.post(
    "https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction",
    {
      inputs: text.slice(0, 2000)
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.HF_TOKEN}`,
        "Content-Type": "application/json"
      },
      timeout: 30000
    }
  );

  const data = response.data;

  if (Array.isArray(data) && Array.isArray(data[0])) {
    return data[0];
  }

  if (Array.isArray(data)) {
    return data;
  }

  throw new Error("Invalid embedding response");
};

export const answerQuestion = async (question, context) => {
  const payload = {
    model: "Qwen/Qwen3-1.7B:featherless-ai",
    messages: [
         {
        role: "system",
        content: "You are a helpful AI that answers questions about a GitHub repository based only on provided context."
      },
      {
        role: "user",
        content: `Context:\n${context}\n\nQuestion:\n${question}`
      }
    ],
    temperature: 0.2
  };

  const response = await axios.post("https://router.huggingface.co/v1/chat/completions", payload, {
    headers: {
      Authorization: `Bearer ${process.env.HF_TOKEN}`,
      "Content-Type": "application/json",
    }
  });

  console.log("response answer : ", response);

  return response.data.choices[0].message.content.trim();
};
