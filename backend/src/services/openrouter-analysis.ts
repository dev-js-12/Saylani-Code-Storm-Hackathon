import { ReportCategory } from '../types/enums';
import { GeminiAnalysisInput, GeminiAnalysisResult, parseGeminiResult } from './gemini.service';
import { completeChat } from './openrouter.service';

export async function analyzeReportWithOpenRouter(input: GeminiAnalysisInput): Promise<GeminiAnalysisResult> {
  const prompt = `You are assisting a municipal water-issue triage prototype called WaterWatch AI.
Analyze the citizen report and return ONLY valid JSON. Do not claim certainty beyond the evidence.
Do not mark anything resolved and do not recommend emergency dispatch.

Citizen selected category: ${input.category}
Description: ${input.description}
Landmark: ${input.landmark ?? 'not provided'}
Weather context: ${input.weatherHint ?? 'unavailable'}
Image attached: ${input.image ? 'yes, but you cannot see the pixels in this text-only analysis' : 'no'}

Allowed categories: WATER_LEAKAGE, WATER_SHORTAGE, BLOCKED_DRAIN, WATERLOGGING, OTHER
Allowed priorities: LOW, MEDIUM, HIGH

Return JSON with this shape:
{
  "suggestedCategory": "WATERLOGGING",
  "summary": "short factual summary",
  "suggestedPriority": "MEDIUM",
  "confidence": 0.0,
  "reviewRequired": true,
  "visibleEvidence": ["..."],
  "extractedDetails": { "duration": "", "landmarks": "", "impact": "" }
}

Rules:
- If the image cannot be inspected, rely on text and lower confidence.
- If evidence is weak or conflicting, set reviewRequired true.
- confidence is an uncalibrated helper score, not a probability.
- Never invent facts that are not in the text.
- Rain forecasts are not proof of flooding.`;

  const completion = await completeChat([{ role: 'user', content: prompt }], { json: true, maxTokens: 600 });
  return parseGeminiResult(completion.text);
}

export function isSupportedCategory(value: string): value is ReportCategory {
  return Object.values(ReportCategory).includes(value as ReportCategory);
}
