import type { SampleCase } from '../types/diagnosis';

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'case-01-normal',
    caseNumber: 'Case 01',
    title: 'Clear Thoracic Baseline',
    expectedCategory: 'Normal',
    projection: 'PA',
    patientSummary: '34Y · Outpatient Screening · No Fever',
    clinicalNote: 'Routine pre-employment chest radiograph; asymptomatic, clear auscultation.',
    radiographicPattern:
      'Clear bilateral lung fields, sharp costophrenic angles, normal cardiothoracic ratio.',
    imagePath: '/src/assets/images/sample_xray_normal_1797071854222.jpg',
  },
  {
    id: 'case-02-bacterial',
    caseNumber: 'Case 02',
    title: 'Right Lower Lobe Consolidation',
    expectedCategory: 'Bacterial Pneumonia',
    projection: 'PA',
    patientSummary: '58Y · Acute Productive Cough · 39.1 °C',
    clinicalNote:
      'Three-day history of rigors, pleuritic right chest pain, and purulent sputum; leukocytosis.',
    radiographicPattern:
      'Dense homogeneous airspace consolidation in the right lower lung zone with visible air bronchograms.',
    imagePath: '/src/assets/images/sample_xray_bacterial_1797071853911.jpg',
  },
  {
    id: 'case-03-viral',
    caseNumber: 'Case 03',
    title: 'Bilateral Interstitial Infiltrates',
    expectedCategory: 'Viral Pneumonia',
    projection: 'PA',
    patientSummary: '42Y · Dyspnea & Dry Cough · SpO2 93%',
    clinicalNote:
      'Progressive exertional shortness of breath, myalgias, and low-grade fever over 5 days.',
    radiographicPattern:
      'Diffuse bilateral patchy perihilar and lower-zone interstitial ground-glass opacities.',
    imagePath: '/src/assets/images/sample_xray_viral_1797071852926.jpg',
  },
];
