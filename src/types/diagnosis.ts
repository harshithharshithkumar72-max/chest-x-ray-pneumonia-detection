export type PredictedCategory =
  | 'Normal'
  | 'Bacterial Pneumonia'
  | 'Viral Pneumonia'
  | 'Non-Diagnostic';

export interface ClassProbabilities {
  normal: number;
  bacterialPneumonia: number;
  viralPneumonia: number;
}

export interface ImageQualityAssessment {
  projection: string;
  inspiration: string;
  exposure: string;
  diagnosticQuality: 'Adequate' | 'Suboptimal' | 'Non-Diagnostic';
}

export interface RadiographicFinding {
  region: string;
  finding: string;
  significance: 'Normal' | 'Abnormal' | 'Equivocal';
}

export interface AttentionRegion {
  label: string;
  xPercent: number;
  yPercent: number;
  radiusPercent: number;
  intensity: number;
}

export interface DiagnosisResult {
  predictedCategory: PredictedCategory;
  pneumoniaDetected: boolean;
  severity: 'None' | 'Mild' | 'Moderate' | 'Severe' | 'Indeterminate';
  confidence: number;
  classProbabilities: ClassProbabilities;
  imageQuality: ImageQualityAssessment;
  radiographicFindings: RadiographicFinding[];
  attentionRegions: AttentionRegion[];
  clinicalImpression: string;
  recommendedNextSteps: string[];
  inferenceMs?: number;
  analyzedAt?: string;
}

export interface SampleCase {
  id: string;
  caseNumber: string;
  title: string;
  expectedCategory: PredictedCategory;
  projection: string;
  patientSummary: string;
  clinicalNote: string;
  radiographicPattern: string;
  imagePath: string;
}

export interface ViewerSettings {
  contrast: number;
  brightness: number;
  zoom: number;
  panX: number;
  panY: number;
  invert: boolean;
  showHeatmap: boolean;
  heatmapOpacity: number;
  showLungZones: boolean;
}

export interface SessionRecord {
  id: string;
  filename: string;
  imageDataUrl: string;
  projection: string;
  clinicalNote: string;
  analyzedAt: string;
  diagnosis: DiagnosisResult;
}

export type ActiveTab = 'workbench' | 'samples' | 'pipeline' | 'history';
