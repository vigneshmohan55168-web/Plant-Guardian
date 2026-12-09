import type {
  AssessmentStatus,
  LeafAnalysisResult,
  SavedScanEntry,
} from '../types/plantDiagnosis';

function asString(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  return fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

function asPercent(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function normalizeStatus(value: unknown): AssessmentStatus {
  const s = typeof value === 'string' ? value.toLowerCase().trim() : '';
  if (
    s === 'healthy' ||
    s === 'diseased' ||
    s === 'unclear_image' ||
    s === 'not_a_plant'
  ) {
    return s;
  }
  if (s.includes('healthy') && !s.includes('unhealthy')) return 'healthy';
  if (s.includes('unclear')) return 'unclear_image';
  if (s.includes('not_a_plant')) return 'not_a_plant';
  return 'diseased';
}

export function sanitizeAnalysisResult(raw: unknown): LeafAnalysisResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(
      'The server returned an empty or unreadable diagnostic response. Please try again.'
    );
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.error === 'string' && obj.error.trim().length > 0) {
    throw new Error(obj.error.trim());
  }

  if (!obj.diagnosis && !obj.plantSpecies && !obj.assessmentStatus) {
    throw new Error(
      'The analysis response was incomplete. Please try analyzing the photo again.'
    );
  }

  const status = normalizeStatus(obj.assessmentStatus);
  const sp = (
    obj.plantSpecies && typeof obj.plantSpecies === 'object' ? obj.plantSpecies : {}
  ) as Record<string, unknown>;
  const dg = (
    obj.diagnosis && typeof obj.diagnosis === 'object' ? obj.diagnosis : {}
  ) as Record<string, unknown>;
  const ex = (
    obj.explanation && typeof obj.explanation === 'object' ? obj.explanation : {}
  ) as Record<string, unknown>;
  const pp = (
    obj.protectionPlan && typeof obj.protectionPlan === 'object'
      ? obj.protectionPlan
      : {}
  ) as Record<string, unknown>;
  const iq = (
    obj.imageQuality && typeof obj.imageQuality === 'object' ? obj.imageQuality : {}
  ) as Record<string, unknown>;

  const rawClarity = asString(iq.clarity, 'Moderate');
  const clarity: LeafAnalysisResult['imageQuality']['clarity'] =
    rawClarity === 'Clear' || rawClarity === 'Moderate' || rawClarity === 'Unclear'
      ? rawClarity
      : 'Moderate';

  return {
    assessmentStatus: status,
    plantSpecies: {
      commonName: asString(sp.commonName, 'Uncertain Plant Species'),
      scientificName: asString(sp.scientificName, 'Undetermined'),
      speciesConfidence: asPercent(sp.speciesConfidence),
      identifyingFeatures: asString(
        sp.identifyingFeatures,
        'Visual leaf traits inspected from the uploaded photograph.'
      ),
    },
    diagnosis: {
      conditionName: asString(
        dg.conditionName,
        status === 'healthy'
          ? 'Healthy Foliage'
          : status === 'unclear_image'
          ? 'Image Too Unclear to Diagnose'
          : status === 'not_a_plant'
          ? 'No Plant Leaf Detected'
          : 'Potential Leaf Condition Detected'
      ),
      conditionType: asString(
        dg.conditionType,
        status === 'healthy' ? 'Healthy' : 'Fungal'
      ) as LeafAnalysisResult['diagnosis']['conditionType'],
      severity: asString(
        dg.severity,
        status === 'healthy' ? 'None' : 'Undetermined'
      ) as LeafAnalysisResult['diagnosis']['severity'],
      confidencePercent: asPercent(dg.confidencePercent),
      confidenceBand: asString(
        dg.confidenceBand,
        'Moderate'
      ) as LeafAnalysisResult['diagnosis']['confidenceBand'],
      uncertaintyNotes: asString(
        dg.uncertaintyNotes,
        'Confidence reflects visual evidence visible in the uploaded photograph.'
      ),
      alternativePossibilities: asStringArray(dg.alternativePossibilities),
    },
    visualObservations: asStringArray(obj.visualObservations),
    explanation: {
      symptoms: asString(
        ex.symptoms,
        'Symptom details were not available for this photograph.'
      ),
      causes: asString(
        ex.causes,
        'Cause details require closer visual inspection.'
      ),
      transmissionAndSpread: asString(
        ex.transmissionAndSpread,
        'Monitor nearby foliage for spreading spots or discoloration.'
      ),
    },
    protectionPlan: {
      immediateActions: asStringArray(pp.immediateActions),
      treatmentRecommendations: asStringArray(pp.treatmentRecommendations),
      preventionMeasures: asStringArray(pp.preventionMeasures),
      quarantineAdvice: asString(
        pp.quarantineAdvice,
        'Clean pruning shears and keep affected leaves away from healthy plants.'
      ),
    },
    imageQuality: {
      clarity,
      qualityNotes: asString(
        iq.qualityNotes,
        'Photo clarity evaluated during analysis.'
      ),
      retakeTips: asStringArray(iq.retakeTips),
    },
    analyzedAt: asString(obj.analyzedAt, new Date().toISOString()),
  };
}

export function filterValidSavedHistory(raw: unknown): SavedScanEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: SavedScanEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    if (typeof entry.id !== 'string' || typeof entry.fileName !== 'string') {
      continue;
    }
    try {
      const sanitized = sanitizeAnalysisResult(entry.result);
      valid.push({
        id: entry.id,
        thumbnailDataUrl:
          typeof entry.thumbnailDataUrl === 'string' ? entry.thumbnailDataUrl : '',
        fileName: entry.fileName,
        plantHint: typeof entry.plantHint === 'string' ? entry.plantHint : undefined,
        result: sanitized,
      });
    } catch {
      // Skip corrupted localStorage entries safely
    }
  }
  return valid;
}
