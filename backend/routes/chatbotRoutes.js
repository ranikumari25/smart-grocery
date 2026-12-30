const express = require("express");
const {
    getGeminiModel,
    getGeminiApiKey,
    logGeminiDiagnostics
} = require("../config/geminiConfig");

const router = express.Router();

const SYSTEM_PROMPT = `
You are the Smart Grocery Gemini AI Nutrition Assistant.
Help users with:
- Food nutrition and nutrients (calories, protein, carbohydrates, fats, fiber, vitamins, and minerals)
- Healthy meal and snack ideas using everyday groceries
- Grocery ingredients and their health benefits
- Food storage, shelf-life, and grocery management tips
- General nutrition questions

Guidelines:
- Keep answers clear, friendly, practical, and easy to understand.
- Use concise bullet points or short paragraphs.
- Maintain context across follow-up questions in the conversation.
- Do not diagnose medical conditions or prescribe medical treatments.
`.trim();

function formatGeminiError(status, data) {
    const rawMessage = data?.error?.message || "";
    const reason = data?.error?.details?.find(detail => detail.reason)?.reason || "";

    if (
        status === 401 ||
        status === 403 ||
        reason === "API_KEY_INVALID" ||
        reason === "CONSUMER_SUSPENDED" ||
        /api key|permission denied|suspended/i.test(rawMessage)
    ) {
        return {
            status: 502,
            message:
                "Gemini AI cannot respond right now because the configured GEMINI_API_KEY is invalid or its Google Cloud project is suspended. Please update GEMINI_API_KEY in backend/.env."
        };
    }

    if (status === 404) {
        return {
            status: 502,
            message: `Configured Gemini model (${getGeminiModel()}) is unavailable. Please check the model name.`
        };
    }

    if (status === 429) {
        return {
            status: 429,
            message: "Gemini AI quota or rate limit was reached. Please wait a moment and try again."
        };
    }

    return {
        status: status >= 400 && status < 600 ? status : 502,
        message: rawMessage || "Gemini AI request failed. Please try again."
    };
}

// Gemini AI Chatbot API
router.post("/", async (req, res) => {
    try {
        const model = getGeminiModel();
        logGeminiDiagnostics("chatbot_request");

        const { question, message, history } = req.body || {};
        const userMessage = typeof message === "string"
            ? message.trim()
            : typeof question === "string"
                ? question.trim()
                : "";

        if (!userMessage) {
            return res.status(400).json({
                message: "Please enter a nutrition or grocery question."
            });
        }

        const apiKey = getGeminiApiKey();

        if (!apiKey) {
            console.error("Chatbot Error: GEMINI_API_KEY is missing in environment configuration");
            return res.status(500).json({
                message: "Gemini API key is not configured on the server."
            });
        }

        // Build multi-turn conversation contents
        const contents = [];

        if (Array.isArray(history)) {
            const recentHistory = history.slice(-10);

            for (const entry of recentHistory) {
                if (!entry || typeof entry.text !== "string" || !entry.text.trim()) {
                    continue;
                }

                const role = entry.role === "model" ? "model" : "user";
                contents.push({
                    role,
                    parts: [{ text: entry.text.trim() }]
                });
            }
        }

        contents.push({
            role: "user",
            parts: [{ text: userMessage }]
        });

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{ text: SYSTEM_PROMPT }]
                },
                contents
            })
        });

        let data = {};
        try {
            data = await response.json();
        } catch (parseError) {
            console.error("Gemini Response Parse Error:", parseError);
        }

        if (!response.ok) {
            console.error("Gemini API Error:", {
                status: response.status,
                model,
                error: data.error || data
            });

            const formatted = formatGeminiError(response.status, data);
            return res.status(formatted.status).json({
                message: formatted.message
            });
        }

        const answer = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("\n")
            .trim();

        if (!answer) {
            console.error("Gemini Empty Answer:", JSON.stringify(data));
            return res.status(502).json({
                message: "Gemini did not return a response. Please try rephrasing your question."
            });
        }

        return res.json({ answer });
    } catch (error) {
        console.error("Chatbot Server Error:", error);

        const isNetworkError =
            error?.cause?.code === "ENOTFOUND" ||
            error?.cause?.code === "ECONNREFUSED" ||
            error?.name === "TypeError";

        return res.status(isNetworkError ? 503 : 500).json({
            message: isNetworkError
                ? "Could not connect to Gemini AI service. Check your internet connection and try again."
                : error.message || "Internal server error while contacting Gemini AI."
        });
    }
});

module.exports = router;
