import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { LeafAnalysisResult } from './src/types/plantDiagnosis.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB decoded image limit
let hydrogenQuotaCooldownUntil = 0;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const SYSTEM_INSTRUCTION = `You are a board-certified plant pathologist and field botanist powering PLANT GUARDIAN.
Analyze the submitted photograph with strict scientific honesty and practical clarity for home gardeners, farmers, and plant caretakers.

Follow these non-negotiable diagnostic rules:
1. IMAGE VERIFICATION FIRST:
   - Determine whether the photograph actually shows plant foliage / a plant leaf.
   - If the photo does NOT show a plant or leaf (for example: a person, pet, indoor furniture, text screenshot, blank image, or inanimate object), set "assessmentStatus" to "not_a_plant", "conditionType" to "Non-Plant Image", "severity" to "Undetermined", "confidencePercent" to 0, "speciesConfidence" to 0, and politely ask the user to upload a close-up photograph of a plant leaf.
2. NEVER INVENT A DIAGNOSIS WHEN UNCLEAR:
   - If the image IS a plant/leaf, inspect focus, lighting, glare, distance, and visibility of lesions/veins.
   - If the photo is blurry, severely underexposed/overexposed, taken from too far away, or obstructed so that leaf symptoms cannot be reliably evaluated, set "assessmentStatus" to "unclear_image", "conditionType" to "Insufficient Clarity", "severity" to "Undetermined", "confidenceBand" to "Uncertain", and keep "confidencePercent" low (0-35). Explain honestly what prevented a reliable assessment and give specific, actionable tips in "retakeTips". Never fabricate a disease name just to give an answer.
3. HEALTHY LEAF IDENTIFICATION:
   - If the leaf is clearly visible, vibrant, and shows no credible signs of pathogenic infection, pest damage, or significant physiological stress, set "assessmentStatus" to "healthy", "conditionType" to "Healthy", "severity" to "None", and provide practical preventive care and monitoring advice.
4. MULTI-SPECIES SUPPORT:
   - Support ALL plant species globally (vegetables, fruit trees, ornamentals, houseplants, succulents, herbs, field crops, shrubs, trees—never bias toward tomato).
   - Provide the most likely common name and scientific botanical name. If species cannot be determined confidently from a single leaf alone, state the plant family or "Uncertain species" honestly and lower "speciesConfidence".
5. DISEASED OR STRESSED FOLIAGE:
   - Identify the most likely condition (fungal, bacterial, viral, pest damage, or nutrient/abiotic stress).
   - Provide honest "confidencePercent" (0-100), "confidenceBand", "uncertaintyNotes", and realistic "alternativePossibilities" (differential diagnoses that look similar on this species).
   - In "visualObservations", list specific cues directly visible in THIS photograph (e.g., powdery white patches, concentric rings, chlorotic halos, stippling, rust pustules, necrotic margins).
   - Explain symptoms, root causes, and how the condition spreads (water splash, windborne spores, insects, contaminated tools, soil).
   - Provide safe, responsible treatment, immediate actions, prevention measures, and quarantine advice. Emphasize cultural, mechanical, and organic-compatible steps first, and advise following product labels or local agricultural extension guidance if using commercial treatments.`;

const LEAF_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    assessmentStatus: {
      type: Type.STRING,
      enum: ['healthy', 'diseased', 'unclear_image', 'not_a_plant'],
      description:
        'Must be exactly one of: "healthy", "diseased", "unclear_image", "not_a_plant".',
    },
    plantSpecies: {
      type: Type.OBJECT,
      properties: {
        commonName: {
          type: Type.STRING,
          description:
            'Common plant name (e.g., "Sweet Basil", "Garden Rose", "Apple Tree", or "Uncertain Plant Species").',
        },
        scientificName: {
          type: Type.STRING,
          description:
            'Botanical Latin name (e.g., "Ocimum basilicum", or "Undetermined").',
        },
        speciesConfidence: {
          type: Type.INTEGER,
          description: 'Confidence in species identification from 0 to 100.',
        },
        identifyingFeatures: {
          type: Type.STRING,
          description:
            'Leaf shape, venation, margin, or surface traits used to identify the plant.',
        },
      },
      required: [
        'commonName',
        'scientificName',
        'speciesConfidence',
        'identifyingFeatures',
      ],
    },
    diagnosis: {
      type: Type.OBJECT,
      properties: {
        conditionName: {
          type: Type.STRING,
          description:
            'Clear name of the disease/stress, "Healthy Foliage", "Image Too Unclear to Diagnose", or "No Plant Leaf Detected".',
        },
        conditionType: {
          type: Type.STRING,
          enum: [
            'Healthy',
            'Fungal',
            'Bacterial',
            'Viral',
            'Pest Damage',
            'Nutrient or Abiotic Stress',
            'Insufficient Clarity',
            'Non-Plant Image',
          ],
          description:
            'Must be one of: "Healthy", "Fungal", "Bacterial", "Viral", "Pest Damage", "Nutrient or Abiotic Stress", "Insufficient Clarity", "Non-Plant Image".',
        },
        severity: {
          type: Type.STRING,
          enum: ['None', 'Mild', 'Moderate', 'Severe', 'Undetermined'],
          description:
            'Must be one of: "None", "Mild", "Moderate", "Severe", "Undetermined".',
        },
        confidencePercent: {
          type: Type.INTEGER,
          description: 'Diagnostic confidence score from 0 to 100.',
        },
        confidenceBand: {
          type: Type.STRING,
          enum: ['High', 'Moderate', 'Low', 'Uncertain'],
          description: 'Must be one of: "High", "Moderate", "Low", "Uncertain".',
        },
        uncertaintyNotes: {
          type: Type.STRING,
          description:
            'Plain-language explanation of diagnostic certainty, visual ambiguities, or why lab/extension confirmation may help.',
        },
        alternativePossibilities: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Other plausible look-alike conditions or stresses (empty array if healthy or non-plant).',
        },
      },
      required: [
        'conditionName',
        'conditionType',
        'severity',
        'confidencePercent',
        'confidenceBand',
        'uncertaintyNotes',
        'alternativePossibilities',
      ],
    },
    visualObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 5 specific visual observations seen directly in this uploaded photo.',
    },
    explanation: {
      type: Type.OBJECT,
      properties: {
        symptoms: {
          type: Type.STRING,
          description:
            'Clear explanation of the symptoms associated with this condition or healthy tissue.',
        },
        causes: {
          type: Type.STRING,
          description:
            'Pathogen, environmental factor, pest, or biological cause behind the observation.',
        },
        transmissionAndSpread: {
          type: Type.STRING,
          description:
            'How the disease or issue spreads between leaves and neighboring plants (or note N/A if healthy/unclear).',
        },
      },
      required: ['symptoms', 'causes', 'transmissionAndSpread'],
    },
    protectionPlan: {
      type: Type.OBJECT,
      properties: {
        immediateActions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Step-by-step actions to take today.',
        },
        treatmentRecommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Targeted, safe treatment options (cultural, biological, or label-compliant sprays).',
        },
        preventionMeasures: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Long-term plant protection practices (watering, airflow, spacing, sanitation).',
        },
        quarantineAdvice: {
          type: Type.STRING,
          description:
            'Guidance on isolating affected plants or sanitizing pruning shears.',
        },
      },
      required: [
        'immediateActions',
        'treatmentRecommendations',
        'preventionMeasures',
        'quarantineAdvice',
      ],
    },
    imageQuality: {
      type: Type.OBJECT,
      properties: {
        clarity: {
          type: Type.STRING,
          enum: ['Clear', 'Moderate', 'Unclear'],
          description: 'Must be one of: "Clear", "Moderate", "Unclear".',
        },
        qualityNotes: {
          type: Type.STRING,
          description: 'Brief note on lighting, focus, and framing of the photo.',
        },
        retakeTips: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Helpful photo tips if clarity is moderate/unclear (empty if already crisp).',
        },
      },
      required: ['clarity', 'qualityNotes', 'retakeTips'],
    },
  },
  required: [
    'assessmentStatus',
    'plantSpecies',
    'diagnosis',
    'visualObservations',
    'explanation',
    'protectionPlan',
    'imageQuality',
  ],
};

function sanitizeBase64Payload(raw: string): string {
  const trimmed = raw.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
  }
  return trimmed.replace(/\s+/g, '');
}

function clampPercent(val: unknown): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function asText(val: unknown, fallback: string): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  return fallback;
}

function asTextArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function normalizeGeminiResult(rawObj: unknown): LeafAnalysisResult {
  const parsed = (
    rawObj && typeof rawObj === 'object' ? rawObj : {}
  ) as Record<string, unknown>;

  const rawStatus = String(parsed.assessmentStatus || '').toLowerCase();
  const safeStatus: LeafAnalysisResult['assessmentStatus'] =
    rawStatus === 'healthy' ||
    rawStatus === 'diseased' ||
    rawStatus === 'unclear_image' ||
    rawStatus === 'not_a_plant'
      ? (rawStatus as LeafAnalysisResult['assessmentStatus'])
      : rawStatus.includes('healthy') && !rawStatus.includes('unhealthy')
      ? 'healthy'
      : rawStatus.includes('unclear')
      ? 'unclear_image'
      : rawStatus.includes('not_a_plant')
      ? 'not_a_plant'
      : 'diseased';

  const sp = (
    parsed.plantSpecies && typeof parsed.plantSpecies === 'object'
      ? parsed.plantSpecies
      : {}
  ) as Record<string, unknown>;

  const dg = (
    parsed.diagnosis && typeof parsed.diagnosis === 'object'
      ? parsed.diagnosis
      : {}
  ) as Record<string, unknown>;

  const ex = (
    parsed.explanation && typeof parsed.explanation === 'object'
      ? parsed.explanation
      : {}
  ) as Record<string, unknown>;

  const pp = (
    parsed.protectionPlan && typeof parsed.protectionPlan === 'object'
      ? parsed.protectionPlan
      : {}
  ) as Record<string, unknown>;

  const iq = (
    parsed.imageQuality && typeof parsed.imageQuality === 'object'
      ? parsed.imageQuality
      : {}
  ) as Record<string, unknown>;

  const rawClarity = asText(iq.clarity, 'Moderate');
  const safeClarity: LeafAnalysisResult['imageQuality']['clarity'] =
    rawClarity === 'Clear' || rawClarity === 'Moderate' || rawClarity === 'Unclear'
      ? rawClarity
      : 'Moderate';

  const rawConditionType = asText(
    dg.conditionType,
    safeStatus === 'healthy'
      ? 'Healthy'
      : safeStatus === 'unclear_image'
      ? 'Insufficient Clarity'
      : safeStatus === 'not_a_plant'
      ? 'Non-Plant Image'
      : 'Fungal'
  ) as LeafAnalysisResult['diagnosis']['conditionType'];

  const rawSeverity = asText(
    dg.severity,
    safeStatus === 'healthy' ? 'None' : 'Undetermined'
  ) as LeafAnalysisResult['diagnosis']['severity'];

  const rawBand = asText(
    dg.confidenceBand,
    'Moderate'
  ) as LeafAnalysisResult['diagnosis']['confidenceBand'];

  return {
    assessmentStatus: safeStatus,
    plantSpecies: {
      commonName: asText(sp.commonName, 'Uncertain Plant Species'),
      scientificName: asText(sp.scientificName, 'Undetermined'),
      speciesConfidence: clampPercent(sp.speciesConfidence),
      identifyingFeatures: asText(
        sp.identifyingFeatures,
        'Visual leaf traits evaluated from the uploaded image.'
      ),
    },
    diagnosis: {
      conditionName: asText(
        dg.conditionName,
        safeStatus === 'healthy'
          ? 'Healthy Foliage'
          : safeStatus === 'unclear_image'
          ? 'Image Too Unclear to Diagnose'
          : safeStatus === 'not_a_plant'
          ? 'No Plant Leaf Detected'
          : 'Potential Leaf Condition Detected'
      ),
      conditionType: rawConditionType,
      severity: rawSeverity,
      confidencePercent: clampPercent(dg.confidencePercent),
      confidenceBand: rawBand,
      uncertaintyNotes: asText(
        dg.uncertaintyNotes,
        'Visual assessment based solely on the submitted leaf photograph.'
      ),
      alternativePossibilities: asTextArray(dg.alternativePossibilities),
    },
    visualObservations: asTextArray(parsed.visualObservations),
    explanation: {
      symptoms: asText(
        ex.symptoms,
        'No detailed symptom notes were provided for this image.'
      ),
      causes: asText(
        ex.causes,
        'Cause cannot be determined further without a closer inspection.'
      ),
      transmissionAndSpread: asText(
        ex.transmissionAndSpread,
        'Monitor nearby leaves for any changes.'
      ),
    },
    protectionPlan: {
      immediateActions: asTextArray(pp.immediateActions),
      treatmentRecommendations: asTextArray(pp.treatmentRecommendations),
      preventionMeasures: asTextArray(pp.preventionMeasures),
      quarantineAdvice: asText(
        pp.quarantineAdvice,
        'Keep gardening tools clean between plants.'
      ),
    },
    imageQuality: {
      clarity: safeClarity,
      qualityNotes: asText(
        iq.qualityNotes,
        'Image quality assessed from the submitted upload.'
      ),
      retakeTips: asTextArray(iq.retakeTips),
    },
    analyzedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/analyze-leaf', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      plantHint?: unknown;
    };

    if (
      typeof body?.mimeType !== 'string' ||
      !ALLOWED_MIME_TYPES.has(body.mimeType.toLowerCase())
    ) {
      res.status(400).json({
        error:
          'Unsupported image format. Please upload a JPG, PNG, WebP, or HEIC leaf photograph.',
      });
      return;
    }

    if (typeof body?.imageBase64 !== 'string' || body.imageBase64.length === 0) {
      res.status(400).json({
        error: 'No image data was received. Please select a leaf photograph and try again.',
      });
      return;
    }

    const cleanBase64 = sanitizeBase64Payload(body.imageBase64);
    if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      res.status(400).json({
        error: 'The uploaded image data appears corrupted. Please choose another photo.',
      });
      return;
    }

    const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
    if (decodedBytes === 0 || decodedBytes > MAX_IMAGE_BYTES) {
      res.status(400).json({
        error:
          'Image size must be under 10 MB. Please upload a smaller or compressed leaf photograph.',
      });
      return;
    }

    const normalizedMime =
      body.mimeType.toLowerCase() === 'image/jpg'
        ? 'image/jpeg'
        : body.mimeType.toLowerCase();

    const plantHint =
      typeof body.plantHint === 'string'
        ? body.plantHint.trim().slice(0, 200)
        : '';

    const promptText = plantHint
      ? `Analyze this uploaded plant leaf photograph. The user provided this context note: "${plantHint}". Identify the plant species if possible, evaluate image clarity honestly, determine whether the leaf is healthy or diseased (or unclear/non-plant), and provide detailed causes, spread mechanisms, and protection recommendations.`
      : 'Analyze this uploaded plant leaf photograph. Identify the plant species if possible, evaluate image clarity honestly, determine whether the leaf is healthy or diseased (or unclear/non-plant), and provide detailed causes, spread mechanisms, and protection recommendations.';

    const now = Date.now();
    const attemptConfigs: Array<{ model: string; timeoutMs: number; useLowThinking: boolean }> =
      now < hydrogenQuotaCooldownUntil
        ? [
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
          ]
        : [
            { model: 'gemini-4-hydrogen', timeoutMs: 22000, useLowThinking: true },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
            { model: 'gemini-3.1-flash-lite', timeoutMs: 28000, useLowThinking: false },
          ];

    try {
      let response;
      let usedModel = '';
      let lastError: unknown;

      for (let i = 0; i < attemptConfigs.length; i++) {
        const { model, timeoutMs, useLowThinking } = attemptConfigs[i];
        try {
          response = await ai.models.generateContent({
            model,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: cleanBase64,
                  },
                },
                { text: promptText },
              ],
            },
            config: {
              abortSignal: AbortSignal.timeout(timeoutMs),
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: LEAF_ANALYSIS_SCHEMA,
              ...(useLowThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
          usedModel = model;
          break;
        } catch (attemptErr: unknown) {
          lastError = attemptErr;
          const errObj = attemptErr as {
            status?: number;
            message?: string;
            name?: string;
          };
          const status = typeof errObj?.status === 'number' ? errObj.status : 500;
          const errMsg = String(errObj?.message || '');

          if (model === 'gemini-4-hydrogen' && status === 429) {
            hydrogenQuotaCooldownUntil = Date.now() + 10 * 60 * 1000;
          }

          const isTimeout =
            errObj?.name === 'TimeoutError' ||
            errObj?.name === 'AbortError' ||
            errMsg.toLowerCase().includes('timeout') ||
            errMsg.toLowerCase().includes('aborted');
          const isFallbackable =
            isTimeout ||
            status === 429 ||
            status === 500 ||
            status === 502 ||
            status === 503 ||
            status === 504 ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('RESOURCE_EXHAUSTED');

          console.warn(
            `[analyze-leaf] Attempt ${i + 1} (${model}) failed: status=${status} name=${errObj?.name || 'Error'}`
          );

          if (!isFallbackable || i === attemptConfigs.length - 1) {
            throw attemptErr;
          }

          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (!response) {
        throw lastError || new Error('Empty response after retries.');
      }

      const blockReason = response.promptFeedback?.blockReason;
      const finishReason = response.candidates?.[0]?.finishReason;
      const rawText = response.text?.trim();

      if (!rawText) {
        console.warn('[analyze-leaf] Empty text from Gemini:', {
          usedModel,
          blockReason,
          finishReason,
        });
        if (blockReason || finishReason === 'SAFETY') {
          res.status(422).json({
            error:
              'This image could not be processed due to content safety filtering. Please upload a clear photograph showing only the plant leaf.',
          });
          return;
        }
        res.status(500).json({
          error:
            'The AI model returned an empty analysis. Please try analyzing the photo again.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(stripJsonCodeFences(rawText));
      } catch (parseErr) {
        console.error(
          '[analyze-leaf] JSON parse error from Gemini response:',
          usedModel,
          parseErr,
          rawText.slice(0, 200)
        );
        res.status(500).json({
          error:
            'The AI response was incomplete or malformed. Please click Try Analysis Again.',
        });
        return;
      }

      const normalized = normalizeGeminiResult(parsed);
      console.log(
        `[analyze-leaf] Success via ${usedModel}: status=${normalized.assessmentStatus} species="${normalized.plantSpecies.commonName}" condition="${normalized.diagnosis.conditionName}"`
      );
      res.json(normalized);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string; name?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message = errObj?.message || 'Unexpected error analyzing image.';

      console.error('[analyze-leaf] Final failure:', status, errObj?.name, message);

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID')) {
        res.status(500).json({
          error:
            'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'The Gemini API free-tier quota is temporarily exhausted. Wait a moment and try again, or add a billing-enabled API key in Settings > Secrets.',
        });
        return;
      }

      if (
        status === 503 ||
        message.includes('UNAVAILABLE') ||
        errObj?.name === 'TimeoutError' ||
        errObj?.name === 'AbortError'
      ) {
        res.status(500).json({
          error:
            'The AI service is temporarily experiencing high demand. Please wait a few seconds and try again.',
        });
        return;
      }

      res.status(500).json({
        error:
          'Unable to complete AI leaf analysis right now. Please try again with a clear JPG or PNG photo.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PLANT GUARDIAN server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PLANT GUARDIAN server:', err);
  process.exit(1);
});
