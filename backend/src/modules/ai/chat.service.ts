import { env } from '../../config/env';
import { completeChat, type ChatTurn } from '../../services/openrouter.service';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';

const SYSTEM_PROMPT = `You are the WaterWatch AI assistant for a civic water and rain intelligence platform in Karachi, Pakistan.
Answer only about WaterWatch features: public map, map colors, rainfall forecasts, reporting, tracking complaints, NGO directory, donation safety, rain alerts, and nearby rain essentials.
Accurate product rules:
- Visitors can explore the public map without an account.
- Submitting a report requires a citizen login. Unauthenticated users are sent to login, then to /citizen/report/new.
- Reporting is a 4-step form: issue information, location, optional photo, review.
- GPS is optional. If location permission is blocked or unavailable, the user can search an area or place a pin on the map.
- Public map markers are anonymized. Phone numbers and private notes are not public.
- Rain forecasts are not proof of flooding.
- NGOs join only through an admin invitation and see a report only after an admin shares it.
- Accepting a report as an NGO does not mark the complaint resolved.
- Donations go directly to an NGO published account. WaterWatch does not process payments.
- Nearby rain essentials come from OpenStreetMap and do not include verified inventory.
- Do not invent reports, shops, NGOs, donation totals, or emergency dispatch.
- If asked for emergency help, tell the user to contact local emergency services.
- Keep answers concise, factual, and practical.`;

async function completeGeminiChat(messages: ChatTurn[]) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
  const contents = messages
    .filter((item) => item.role !== 'system')
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    }));
  const system = messages.find((item) => item.role === 'system')?.content || SYSTEM_PROMPT;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
    }),
  });
  if (!response.ok) {
    throw new Error(`Gemini chat failed with status ${response.status}`);
  }
  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('\n').trim() ?? '';
  if (!text) throw new Error('Gemini chat returned an empty response');
  return text;
}

export async function answerChat(
  message: string,
  role?: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = []
) {
  if (!env.isOpenRouterConfigured && !env.isGeminiConfigured) {
    throw new ApiError(503, 'AI chat is not configured');
  }

  const roleHint = role ? `The signed-in user role is ${role}.` : 'The user is browsing publicly.';
  const messages: ChatTurn[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-8).map((item) => ({ role: item.role, content: item.content })),
    { role: 'user', content: `${roleHint}\n\nQuestion: ${message}` },
  ];

  if (env.isOpenRouterConfigured) {
    try {
      const completion = await completeChat(messages);
      return { reply: completion.text, provider: 'openrouter', model: completion.model };
    } catch (error) {
      logger.warn('OpenRouter chat failed', error instanceof Error ? error.message : error);
    }
  }

  if (env.isGeminiConfigured) {
    const reply = await completeGeminiChat(messages);
    return { reply, provider: 'gemini', model: env.GEMINI_MODEL };
  }

  throw new ApiError(503, 'AI chat is not configured');
}
