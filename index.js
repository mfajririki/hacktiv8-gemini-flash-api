import "dotenv/config";
import express from "express";
import multer from "multer";
import fs from "fs/promises";
import { GoogleGenAI } from "@google/genai";

const app = express();
const upload = multer();
const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(express.json());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

function extractText(resp) {
  try {
    const text =
      resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.response?.candidates?.[0]?.content?.text;
    return text ?? JSON.stringify(resp, null, 2);
  } catch (error) {
    console.error("Error extracting text:", error);
    return JSON.stringify(resp, null, 2);
  }
}

app.post("/generate-text", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent(prompt);

    const text = extractText(result);
    res.json({ text });
  } catch (error) {
    console.error("Error generating text:", error);
    res.status(500).json({ error: "Failed to generate text" });
  }
});

app.post("/generate-image-text", upload.single("image"), async (req, res) => {
  try {
    const { prompt } = req.body;
    const imageFile = req.file;

    if (!prompt || !imageFile) {
      return res.status(400).json({ error: "Prompt and image are required" });
    }

    const imageBuffer = imageFile.buffer;
    const imageBase64 = imageBuffer.toString("base64");

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: prompt },
      {
        inlineData: {
          mimeType: imageFile.mimetype,
          data: imageBase64,
        },
      },
    ]);

    const text = extractText(result);
    res.json({ text });
  } catch (error) {
    console.error("Error generating text from image:", error);
    res.status(500).json({ error: "Failed to generate text from image" });
  }
});

app.post("/generate-doc-text", upload.single("document"), async (req, res) => {
  try {
    const { prompt } = req.body;
    const docFile = req.file;

    if (!prompt || !docFile) {
      return res
        .status(400)
        .json({ error: "Prompt and document are required" });
    }

    // Read document content as text
    const docText = docFile.buffer.toString("utf-8");

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });
    const result = await model.generateContent([
      { text: prompt },
      { text: docText },
    ]);

    const text = extractText(result);
    res.json({ text });
  } catch (error) {
    console.error("Error generating text from document:", error);
    res.status(500).json({ error: "Failed to generate text from document" });
  }
});
