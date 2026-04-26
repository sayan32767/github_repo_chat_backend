import Chat from "../models/chatModel.js";

export const getChat = async (req, res) => {
  try {
    const { repo } = req.query;
    const { owner } = req.query;


    console.log(repo);

    if (!repo || !owner) {
      return res.status(400).json({ error: "repo and owner are required" });
    }

    const normalizedRepo = repo.toLowerCase();
    const normalizedOwner = owner.toLowerCase();

    const chat = await Chat.findOne({
      userId: req.user._id,
      repoFullName: normalizedOwner + "/" +  normalizedRepo
    });

    if (!chat) {
      return res.json({ messages: [] }); // empty state
    }

    // ensure correct order (old → new)
    const messages = chat.messages.sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    res.json({
      messages
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Server error" });
  }
};
