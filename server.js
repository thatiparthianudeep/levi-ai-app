const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post("/chat", async (req, res) => {
    const userMsg = req.body.message;

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // 1. The Secret Prompt Trick
        const hiddenInstruction = `
        
        ---
        IMPORTANT INSTRUCTION: Answer the user's message. Then, at the very end of your response, type the symbol '|||' followed by exactly 3 short, related follow-up questions the user might want to ask next. Separate each question with '|||'. 
        Example format: [Your Answer Here] ||| [Question 1?] ||| [Question 2?] ||| [Question 3?]`;

        const finalPrompt = userMsg + hiddenInstruction;

        // 2. Get AI Response
        const result = await model.generateContent(finalPrompt);
        const rawText = result.response.text();

        // 3. Split the Answer from the Suggestions
        let replyText = rawText;
        let suggestionsList = [];

        if (rawText.includes("|||")) {
            const parts = rawText.split("|||");
            replyText = parts[0].trim(); // Everything before the first ||| is the answer
            
            // Get the 3 questions and clean them up
            suggestionsList = [
                parts[1] ? parts[1].trim() : "",
                parts[2] ? parts[2].trim() : "",
                parts[3] ? parts[3].trim() : ""
            ].filter(Boolean); // Removes empty ones
        }

        // 4. Send both back to the frontend
        res.json({ reply: replyText, suggestions: suggestionsList });

    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ reply: "Oops! My AI brain had a glitch.", suggestions: [] });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});