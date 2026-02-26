import { requireAuth } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api/response";

function getApiKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not configured");
  return key;
}

export async function POST(req) {
  const auth = await requireAuth(req);
  if (!auth.authorized) return auth.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Invalid request body", 400);
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    return errorResponse("Message is required", 422);
  }

  try {
    const apiKey = getApiKey();
    const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are the AI assistant for a blog dashboard. Help with blog suggestions, account support, and general user guidance. Keep answers concise and practical.",
          },
          {
            role: "user",
            content: message,
          },
        ],
        temperature: 0.6,
        max_tokens: 220,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const apiError = data?.error?.message || "AI provider error";
      return errorResponse(apiError, 502);
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return errorResponse("Empty AI response", 502);
    }

    return successResponse({ reply });
  } catch (error) {
    return errorResponse(error, 500);
  }
}
