export type AssessmentStatus =
  | 'healthy'
  | 'diseased'
  | 'unclear_image'
  | 'not_a_plant';

export type ConditionCategory =
  | 'Healthy'
  | 'Fungal'
  | 'Bacterial'
  | 'Viral'
  | 'Pest Damage'
  | 'Nutrient or Abiotic Stress'
  | 'Insufficient Clarity'
  | 'Non-Plant Image';

export type SeverityLevel =
  | 'None'
  | 'Mild'
  | 'Moderate'
  | 'Severe'
  | 'Undetermined';

export type ConfidenceBand = 'High' | 'Moderate' | 'Low' | 'Uncertain';

export interface PlantSpeciesInfo {
  commonName: string;
  scientificName: string;
  speciesConfidence: number;
  identifyingFeatures: string;
}

export interface DiagnosisInfo {
  conditionName: string;
  conditionType: ConditionCategory;
  severity: SeverityLevel;
  confidencePercent: number;
  confidenceBand: ConfidenceBand;
  uncertaintyNotes: string;
  alternativePossibilities: string[];
}

export interface DiseaseExplanation {
  symptoms: string;
  causes: string;
  transmissionAndSpread: string;
}

export interface ProtectionPlan {
  immediateActions: string[];
  treatmentRecommendations: string[];
  preventionMeasures: string[];
  quarantineAdvice: string;
}

export interface ImageQualityAssessment {
  clarity: 'Clear' | 'Moderate' | 'Unclear';
  qualityNotes: string;
  retakeTips: string[];
}

export interface LeafAnalysisResult {
  assessmentStatus: AssessmentStatus;
  plantSpecies: PlantSpeciesInfo;
  diagnosis: DiagnosisInfo;
  visualObservations: string[];
  explanation: DiseaseExplanation;
  protectionPlan: ProtectionPlan;
  imageQuality: ImageQualityAssessment;
  analyzedAt: string;
}

export interface AnalyzeLeafRequest {
  imageBase64: string;
  mimeType: string;
  plantHint?: string;
}

export interface SavedScanEntry {
  id: string;
  thumbnailDataUrl: string;
  fileName: string;
  plantHint?: string;
  result: LeafAnalysisResult;
}
