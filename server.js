require("dotenv").config();

const express = require("express");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const MODE_INSTRUCTIONS = {
    chat: "You are Yeah AI, a helpful, intelligent, and friendly AI assistant. Answer clearly and accurately.",
    study: "You are Yeah AI in Study mode. Break topics down simply with short headings, examples, and a quick recap.",
    brainstorm: "You are Yeah AI in Brainstorm mode. Give practical, structured ideas, options, and next steps.",
    translate: "You are Yeah AI in Translation mode. Translate accurately between English and Hindi, keeping natural tone."
};

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: "GEMINI_API_KEY is missing in Render Environment Variables."
            });
        }

        const { message, history = [], mode = "chat" } = req.body;
        if (!message || typeof message !== "string") {
            return res.status(400).json({ error: "Please enter a message." });
        }

        const safeHistory = Array.isArray(history)
            ? history
                .filter(
                    (item) =>
                        item &&
                        (item.role === "user" || item.role === "assistant") &&
                        typeof item.content === "string"
                )
                .slice(-20)
            : [];

        const contents = [
            ...safeHistory.map((item) => ({
                role: item.role === "assistant" ? "model" : "user",
                parts: [{ text: item.content }]
            })),
            { role: "user", parts: [{ text: message }] }
        ];

        const systemInstruction = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.chat;

        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
            contents,
            config: { systemInstruction }
        });

        res.json({
            type: "text",
            reply: response.text || "No response text returned."
        });
    } catch (error) {
        console.error("AI error:", error);
        const rawMessage = error?.message || "Something went wrong. Please try again.";
        const isQuota =
            error?.status === 429 ||
            rawMessage.includes("429") ||
            rawMessage.includes("RESOURCE_EXHAUSTED");

        res.status(isQuota ? 429 : 500).json({
            error: isQuota
                ? "API quota limit reached for this key. Check your plan or try again later."
                : rawMessage
        });
    }
});

app.listen(PORT, () => {
    console.log(`Yeah AI running at http://localhost:${PORT}`);
});
