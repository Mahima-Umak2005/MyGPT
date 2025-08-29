/** @format */

import express from "express";
import Thread from "../models/Thread.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = express.Router();

// ✅ Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// 🔹 Helper function for Gemini API
async function getGeminiAPIResponse(prompt) {
  try {
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (err) {
    console.error("❌ Gemini API error:", err);
    return "Sorry, Gemini API failed.";
  }
}

// ✅ Test route (insert into DB + call Gemini)
router.post("/test", async (req, res) => {
  try {
    // Save to DB
    const thread = new Thread({
      threadId: "test-123",
      title: "Testing Gemini + MongoDB",
      messages: [{ role: "user", content: "Hello Gemini!" }],
    });

    await thread.save();

    // Call Gemini API
    const reply = await getGeminiAPIResponse("Say hello from Gemini API!");

    res.json({
      db: "✅ Saved to MongoDB",
      gemini: reply,
    });
  } catch (err) {
    console.error("❌ Error in /test:", err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// ✅ Get all threads
router.get("/thread", async (req, res) => {
  try {
    const threads = await Thread.find({}).sort({ updatedAt: -1 });
    res.json(threads);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to fetch threads" });
  }
});

// ✅ Get a thread by ID
router.get("/thread/:threadId", async (req, res) => {
  const { threadId } = req.params;
  try {
    const thread = await Thread.findOne({ threadId });
    if (!thread) {
      return res.status(404).json({ error: "Thread not found" });
    }
    res.json(thread.messages);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to fetch chat" });
  }
});

// ✅ Delete a thread
router.delete("/thread/:threadId", async (req, res) => {
  const { threadId } = req.params;
  try {
    const deletedThread = await Thread.findOneAndDelete({ threadId });
    if (!deletedThread) {
      return res.status(404).json({ error: "Thread not found" });
    }
    res.status(200).json({ success: "Thread deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete thread" });
  }
});

// ✅ Chat route (Gemini)
router.post("/chat", async (req, res) => {
  const { threadId, message } = req.body;

  if (!threadId || !message) {
    return res.status(400).json({ error: "missing required fields" });
  }

  try {
    let thread = await Thread.findOne({ threadId });

    if (!thread) {
      // create a new thread in DB
      thread = new Thread({
        threadId,
        title: message,
        messages: [{ role: "user", content: message }],
      });
    } else {
      thread.messages.push({ role: "user", content: message });
    }

    // 🔹 Gemini reply
    const assistantReply = await getGeminiAPIResponse(message);

    thread.messages.push({ role: "assistant", content: assistantReply });
    thread.updatedAt = new Date();

    await thread.save();
    res.json({ reply: assistantReply });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "something went wrong" });
  }
});

export default router;
