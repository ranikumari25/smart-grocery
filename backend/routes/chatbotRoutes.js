
const express = require("express");

const router = express.Router();


// Gemini AI Chatbot API
router.post("/", async (req, res) => {

    try {

        const { question } = req.body;

        // Check question
        if (!question || !question.trim()) {

            return res.status(400).json({
                message: "Please enter a grocery item or question."
            });

        }


        // Check API Key
        if (!process.env.GEMINI_API_KEY) {

            return res.status(500).json({
                message: "Gemini API key is not configured in backend .env"
            });

        }


        // Gemini Prompt
        const prompt = `
            You are a helpful grocery and nutrition assistant.

            Answer the user's grocery and nutrition questions.

            Include:
            1. Approximate nutrition information.
            2. Health benefits.
            3. Storage tips.

            Give 3 to 4 short bullet points.
            Use simple English.
            Do not diagnose medical conditions or prescribe treatments.

            User Question: ${question}
        `;


        // Gemini API Request
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": process.env.GEMINI_API_KEY
                },

                body: JSON.stringify({

                    contents: [
                        {
                            parts: [
                                {
                                    text: prompt
                                }
                            ]
                        }
                    ]

                })

            }
        );


        const data = await response.json();


        // Gemini Error
        if (!response.ok) {

            console.error("Gemini API Error:", data);

            return res.status(response.status).json({

                message:
                    data.error?.message ||
                    "Gemini API request failed."

            });

        }


        // Get Answer
        const answer = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("\n");


        if (!answer) {

            return res.status(500).json({
                message: "Gemini did not return an answer."
            });

        }


        // Send Response
        res.json({
            answer: answer
        });


    } catch (error) {

        console.error("Chatbot Server Error:", error);

        res.status(500).json({

            message: error.message || "Internal server error."

        });

    }

});


module.exports = router;
