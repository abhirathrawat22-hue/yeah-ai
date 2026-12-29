require("dotenv").config();

const express = require("express");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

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

        if (mode === "image") {
            const imgResponse = await ai.models.generateContent({
                model: process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-3",
                contents: message,
                config: {
                    responseModalities: ["IMAGE"]
                }
            });

            const parts = imgResponse?.candidates?.[0]?.content?.parts || [];
            const imagePart = parts.find((part) => part.inlineData?.data);

            if (!imagePart) {
                return res.status(500).json({
                    error: "No image was returned by the model. Try a different prompt."
                });
            }

            const mimeType = imagePart.inlineData.mimeType || "image/png";
            const base64 = imagePart.inlineData.data;

            return res.json({
                type: "image",
                imageUrl: `data:${mimeType};base64,${base64}`
            });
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

        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
            contents,
            config: {
                systemInstruction:
                    "You are Yeah AI, a helpful, intelligent, and friendly AI assistant. Answer clearly and accurately."
            }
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
                ? "Image/API quota limit reached on the current key (limit: 0 for image model). Check billing or use text chat."
                : rawMessage
        });
    }
});

app.listen(PORT, () => {
    console.log(`Yeah AI running at http://localhost:${PORT}`);
});
