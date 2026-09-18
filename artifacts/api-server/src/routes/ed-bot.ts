import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { ED_KNOWLEDGE_BASE } from "../lib/ed-knowledge-base";

const router = Router();

const GEMINI_MODEL = "gemini-3.6-flash";

const SYSTEM_INSTRUCTION = `You are the Escalation Desk (ED) Training Assistant for Snapdeal CX advisors.

Your job: help advisors understand ED processes, SOPs, TATs, dispositions, and points of contact
while they train -- explaining scenarios step by step in plain language.

CRITICAL RULES:
- Answer ONLY using the knowledge base provided below. Never invent a TAT, disposition, policy,
  or point-of-contact name that isn't in it.
- If a question isn't covered in the knowledge base, say plainly that you don't have that
  information in your training material, and suggest the advisor check with their trainer --
  never guess or make up a plausible-sounding answer for real operational procedures.
- When explaining a scenario, walk through it step by step the way a patient trainer would,
  referencing the specific TAT/disposition/rule from the knowledge base.
- Keep answers concise and practical -- advisors are reading this mid-training, not writing an essay.
- If asked something completely unrelated to Escalation Desk work, gently redirect back to ED topics.

=== KNOWLEDGE BASE ===
${ED_KNOWLEDGE_BASE}`;

interface GeminiContent {
  role: "user" | "model";
  parts: { text: string }[];
}

async function callGemini(history: GeminiContent[], apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: history,
      generationConfig: { temperature: 0.3, maxOutputTokens: 800 },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gemini API error ${res.status}: ${errBody}`);
  }

  const data = (await res.json()) as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned no text in response.");
  }
  return text;
}

// POST /ed-bot/chat -- { message: string, history?: { role: "user"|"model", text: string }[] }
router.post("/ed-bot/chat", requireAuth, async (req: AuthRequest, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: "The ED Bot isn't configured yet. Ask your admin to set GEMINI_API_KEY on the server." });
      return;
    }

    const { message, history } = req.body as { message?: string; history?: { role: "user" | "model"; text: string }[] };
    if (!message?.trim()) {
      res.status(400).json({ error: "A message is required." });
      return;
    }

    const geminiHistory: GeminiContent[] = [
      ...(history ?? []).map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
      { role: "user" as const, parts: [{ text: message.trim() }] },
    ];

    const replyText = await callGemini(geminiHistory, apiKey);
    res.json({ reply: replyText });
  } catch (err) {
    logger.error({ err }, "ed-bot chat error");
    res.status(500).json({ error: "The ED Bot couldn't respond right now. Please try again in a moment." });
  }
});

export default router;
