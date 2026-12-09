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
5. If the image does NOT show food, is too blurry/dark/obscured, or you are unsure what the food is (overall_confidence < 60), set "needs_confirmation": true and provide a helpful "clarification_question" asking the user to confirm the dish and approximate portion. Do NOT guess wildly or fabricate items.`;

function stripDataUrlPrefix(base64OrDataUrl: string): { base64: string; detectedMime?: string } {
  const match = base64OrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { detectedMime: match[1], base64: match[2] };
  }
  return { base64: base64OrDataUrl };
}

function normalizeVisionResponse(raw: any): VisionFoodRecognitionOutput {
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
  };
}

async function analyzeWithGemini(
  base64Data: string,
  mimeType: string,
  apiKey: string
): Promise<VisionFoodRecognitionOutput> {
  const model = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
    throw new VisionUpstreamError(
      `Gemini Vision API error (${res.status}): ${errText.slice(0, 200)}`,
      res.status
    );
  }

  const data = await res.json();
  const textContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textContent || typeof textContent !== 'string') {
    throw new VisionUpstreamError('Gemini Vision API returned an empty response.');
  }

  const parsed = JSON.parse(textContent);
  return normalizeVisionResponse(parsed);
}

async function analyzeWithOpenAI(
  base64Data: string,
  mimeType: string,
  apiKey: string
): Promise<VisionFoodRecognitionOutput> {
  const model = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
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

  const parsed = JSON.parse(textContent);
  return normalizeVisionResponse(parsed);
}

export async function recognizeFoodFromImage(
  imageBase64Input: string,
  mimeTypeInput?: string
): Promise<VisionFoodRecognitionOutput> {
  const { base64, detectedMime } = stripDataUrlPrefix(imageBase64Input.trim());
  const mimeType = mimeTypeInput || detectedMime || 'image/jpeg';

  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey && !geminiKey.includes('your-gemini-api-key')) {
    return analyzeWithGemini(base64, mimeType, geminiKey);
  }

  if (openaiKey && !openaiKey.includes('your-openai-api-key')) {
    return analyzeWithOpenAI(base64, mimeType, openaiKey);
  }

  throw new VisionConfigError(
    'No multimodal AI API key is configured on the server. Add GEMINI_API_KEY (recommended) or OPENAI_API_KEY to your environment variables to enable AI food image recognition.'
  );
}
