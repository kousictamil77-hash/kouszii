import { RecognizedFoodItem } from '@/lib/types';

export class VisionConfigError extends Error {
  code = 'AI_NOT_CONFIGURED';
  constructor(message: string) {
    super(message);
    this.name = 'VisionConfigError';
  }
}

export class VisionUpstreamError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'VisionUpstreamError';
    this.status = status;
  }
}

export interface VisionFoodRecognitionOutput {
  is_food: boolean;
  needs_confirmation: boolean;
  overall_confidence: number;
  meal_title: string;
  clarification_question: string | null;
  cooking_methods: string[];
  items: RecognizedFoodItem[];
  provider_used?: string;
}

export interface VisionConfigStatus {
  aiVisionConfigured: boolean;
  provider: 'gemini' | 'openai' | null;
  model: string | null;
  usdaConfigured: boolean;
}

const VISION_SYSTEM_PROMPT = `You are a precision culinary & nutrition vision analyzer.
Analyze the provided image carefully and return ONLY valid JSON matching this exact structure:
{
  "is_food": boolean,
  "needs_confirmation": boolean,
  "overall_confidence": number (0 to 100),
  "meal_title": string,
  "clarification_question": string | null,
  "cooking_methods": string[],
  "items": [
    {
      "name": string,
      "usda_search_query": string,
      "estimated_portion_label": string,
      "estimated_weight_grams": number,
      "possible_ingredients": string[],
      "cooking_method": string | null,
      "confidence": number (0 to 100)
    }
  ]
}

Rules:
1. Identify every distinct visible food item on the plate, bowl, or table (support Indian foods like idli, dosa, masala dosa, sambar, coconut chutney, steamed rice, chapati/roti, dal, paneer, paneer curry, chicken curry, biryani, boiled eggs, mixed vegetables, as well as international dishes).
2. Estimate realistic portion labels (e.g. "2 Boiled Eggs", "2 Idlis", "1 bowl Sambar") and realistic weight in grams.
3. For each item, provide "usda_search_query": a clean English food database search term (e.g. "egg whole cooked hard-boiled", "steamed white rice cooked", "idli", "sambar").
4. Identify cooking methods where visually possible (e.g. "Steamed", "Boiled", "Pan-fried", "Grilled", "Simmered curry", "Deep-fried").
5. If the image does NOT show food, is too blurry/dark/obscured, or you are unsure what the food is (overall_confidence < 55), set "needs_confirmation": true and provide a helpful "clarification_question" asking the user to confirm the dish and approximate portion. Do NOT guess wildly or fabricate items.`;

function getConfiguredKeys() {
  const rawGemini =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    '';
  const rawOpenAi = process.env.OPENAI_API_KEY?.trim() || '';

  const geminiKey =
    rawGemini && !rawGemini.includes('your-gemini-api-key') ? rawGemini : null;
  const openaiKey =
    rawOpenAi && !rawOpenAi.includes('your-openai-api-key') ? rawOpenAi : null;

  return { geminiKey, openaiKey };
}

export function getVisionConfigurationStatus(): VisionConfigStatus {
  const { geminiKey, openaiKey } = getConfiguredKeys();
  const usdaKey = process.env.USDA_FDC_API_KEY?.trim();

  if (geminiKey) {
    return {
      aiVisionConfigured: true,
      provider: 'gemini',
      model: process.env.GEMINI_VISION_MODEL?.trim() || 'gemini-2.5-flash',
      usdaConfigured: Boolean(usdaKey && usdaKey !== 'DEMO_KEY'),
    };
  }
  if (openaiKey) {
    return {
      aiVisionConfigured: true,
      provider: 'openai',
      model: process.env.OPENAI_VISION_MODEL?.trim() || 'gpt-4o-mini',
      usdaConfigured: Boolean(usdaKey && usdaKey !== 'DEMO_KEY'),
    };
  }
  return {
    aiVisionConfigured: false,
    provider: null,
    model: null,
    usdaConfigured: Boolean(usdaKey && usdaKey !== 'DEMO_KEY'),
  };
}

function stripDataUrlPrefix(base64OrDataUrl: string): { base64: string; detectedMime?: string } {
  const match = base64OrDataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (match) {
    return { detectedMime: match[1].toLowerCase(), base64: match[2].trim() };
  }
  return { base64: base64OrDataUrl.trim() };
}

function parseJsonResponseSafely(rawText: string): any {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const startIdx = candidate.indexOf('{');
    const endIdx = candidate.lastIndexOf('}');
    if (startIdx >= 0 && endIdx > startIdx) {
      return JSON.parse(candidate.slice(startIdx, endIdx + 1));
    }
    throw new VisionUpstreamError('AI vision model returned invalid JSON output.');
  }
}

function normalizeVisionResponse(raw: any, providerUsed: string): VisionFoodRecognitionOutput {
  const itemsRaw = Array.isArray(raw?.items) ? raw.items : [];
  const items: RecognizedFoodItem[] = itemsRaw
    .filter((item: any) => item && typeof item.name === 'string' && item.name.trim().length > 0)
    .map((item: any) => ({
      name: String(item.name).trim(),
      usda_search_query: String(item.usda_search_query || item.name).trim(),
      estimated_portion_label: String(item.estimated_portion_label || '1 serving').trim(),
      estimated_weight_grams:
        typeof item.estimated_weight_grams === 'number' && item.estimated_weight_grams > 0
          ? Math.round(item.estimated_weight_grams)
          : 100,
      possible_ingredients: Array.isArray(item.possible_ingredients)
        ? item.possible_ingredients.map((x: any) => String(x)).filter(Boolean)
        : [],
      cooking_method: item.cooking_method ? String(item.cooking_method).trim() : null,
      confidence:
        typeof item.confidence === 'number'
          ? Math.max(0, Math.min(100, Math.round(item.confidence)))
          : 70,
    }));

  const isFood = raw?.is_food !== false;
  const overallConfidence =
    typeof raw?.overall_confidence === 'number'
      ? Math.max(0, Math.min(100, Math.round(raw.overall_confidence)))
      : items.length > 0
      ? 75
      : 0;

  const needsConfirmation =
    Boolean(raw?.needs_confirmation) ||
    !isFood ||
    items.length === 0 ||
    overallConfidence < 55;

  const cookingMethods: string[] = Array.isArray(raw?.cooking_methods)
    ? raw.cooking_methods.map((m: any) => String(m)).filter(Boolean)
    : Array.from(
        new Set(items.map((i) => i.cooking_method).filter((m): m is string => Boolean(m)))
      );

  return {
    is_food: isFood,
    needs_confirmation: needsConfirmation,
    overall_confidence: overallConfidence,
    meal_title:
      typeof raw?.meal_title === 'string' && raw.meal_title.trim()
        ? raw.meal_title.trim()
        : items.map((i) => i.name).join(' + ') || 'Unconfirmed Food Item',
    clarification_question:
      typeof raw?.clarification_question === 'string' && raw.clarification_question.trim()
        ? raw.clarification_question.trim()
        : needsConfirmation
        ? 'We could not confidently identify all items in this image. Please confirm the dish name(s) and approximate gram weight.'
        : null,
    cooking_methods: cookingMethods,
    items,
    provider_used: providerUsed,
  };
}

async function callGeminiModel(
  model: string,
  base64Data: string,
  mimeType: string,
  apiKey: string
): Promise<VisionFoodRecognitionOutput> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: VISION_SYSTEM_PROMPT },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (res.status === 400 && errText.toLowerCase().includes('api key')) {
        throw new VisionUpstreamError(
          'Server GEMINI_API_KEY appears invalid. Please verify your Gemini API key.',
          401
        );
      }
      if (res.status === 429) {
        throw new VisionUpstreamError(
          'Gemini Vision API rate limit reached. Please retry in a few seconds.',
          429
        );
      }
      throw new VisionUpstreamError(
        `Gemini Vision API (${model}) error (${res.status}): ${errText.slice(0, 180)}`,
        res.status
      );
    }

    const data = await res.json();
    const candidate = data?.candidates?.[0];
    const finishReason = candidate?.finishReason;
    const textContent = candidate?.content?.parts?.[0]?.text;

    if (!textContent || typeof textContent !== 'string') {
      if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
        return {
          is_food: true,
          needs_confirmation: true,
          overall_confidence: 0,
          meal_title: 'Confirm Food Item(s)',
          clarification_question:
            'Automatic analysis could not process this photo cleanly. Please confirm your food item(s) below.',
          cooking_methods: [],
          items: [],
          provider_used: `gemini:${model}`,
        };
      }
      throw new VisionUpstreamError(`Gemini Vision API (${model}) returned an empty response.`);
    }

    const parsed = parseJsonResponseSafely(textContent);
    return normalizeVisionResponse(parsed, `gemini:${model}`);
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new VisionUpstreamError('Gemini Vision request timed out. Please retry.', 504);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function analyzeWithGemini(
  base64Data: string,
  mimeType: string,
  apiKey: string
): Promise<VisionFoodRecognitionOutput> {
  const configured = process.env.GEMINI_VISION_MODEL?.trim();
  const candidates = Array.from(
    new Set([
      ...(configured ? [configured] : []),
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash',
    ])
  );

  let lastErr: unknown;
  for (const model of candidates) {
    try {
      return await callGeminiModel(model, base64Data, mimeType, apiKey);
    } catch (err) {
      lastErr = err;
      // Only fall back to next model if model was not found (404) or transient 5xx
      if (
        err instanceof VisionUpstreamError &&
        (err.status === 404 || err.status >= 500)
      ) {
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new VisionUpstreamError('All configured Gemini Vision models failed.');
}

async function analyzeWithOpenAI(
  base64Data: string,
  mimeType: string,
  apiKey: string
): Promise<VisionFoodRecognitionOutput> {
  const model = process.env.OPENAI_VISION_MODEL?.trim() || 'gpt-4o-mini';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: VISION_SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Analyze this food image and return the JSON breakdown.' },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Data}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new VisionUpstreamError(
        `OpenAI Vision API error (${res.status}): ${errText.slice(0, 200)}`,
        res.status
      );
    }

    const data = await res.json();
    const textContent = data?.choices?.[0]?.message?.content;
    if (!textContent || typeof textContent !== 'string') {
      throw new VisionUpstreamError('OpenAI Vision API returned an empty response.');
    }

    const parsed = parseJsonResponseSafely(textContent);
    return normalizeVisionResponse(parsed, `openai:${model}`);
  } finally {
    clearTimeout(timeout);
  }
}

export async function recognizeFoodFromImage(
  imageBase64Input: string,
  mimeTypeInput?: string
): Promise<VisionFoodRecognitionOutput> {
  const { base64, detectedMime } = stripDataUrlPrefix(imageBase64Input.trim());
  if (!base64 || base64.length < 64) {
    throw new VisionUpstreamError('Provided image payload is empty or invalid.', 400);
  }

  const mimeType = mimeTypeInput || detectedMime || 'image/jpeg';
  const { geminiKey, openaiKey } = getConfiguredKeys();

  if (geminiKey) {
    try {
      return await analyzeWithGemini(base64, mimeType, geminiKey);
    } catch (err) {
      // Optional secondary fallback to OpenAI if also configured and Gemini hit an upstream outage
      if (openaiKey && err instanceof VisionUpstreamError && err.status >= 500) {
        return analyzeWithOpenAI(base64, mimeType, openaiKey);
      }
      throw err;
    }
  }

  if (openaiKey) {
    return analyzeWithOpenAI(base64, mimeType, openaiKey);
  }

  throw new VisionConfigError(
    'No multimodal AI API key is configured on the server. Add GEMINI_API_KEY (recommended) or OPENAI_API_KEY to your environment variables to enable AI food image recognition.'
  );
}
