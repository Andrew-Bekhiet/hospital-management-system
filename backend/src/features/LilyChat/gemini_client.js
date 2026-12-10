const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function toContent({ role, text }) {
  return { role: role === "lily" ? "model" : "user", parts: [{ text }] };
}

export async function askGemini(instructions, messages) {
  const response = await fetch(`${URL_BASE}/${MODEL}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: messages.map(toContent),
      generationConfig: { responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(
      `Gemini error ${response.status}: ${await response.text()}`,
    );
  }
  const body = await response.json();
  return JSON.parse(body.candidates[0].content.parts[0].text);
}
