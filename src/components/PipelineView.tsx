import React, { useState } from 'react';
import type { DiagnosisResult } from '../types/diagnosis';

interface PipelineViewProps {
  latestDiagnosis: DiagnosisResult | null;
}

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'DICOM / Image Normalization',
    spec: '224×224 · CLAHE Contrast · Min-Max Scaling',
    description:
      'Uploaded radiographs undergo aspect-preserving padding, pixel intensity normalization, and Contrast Limited Adaptive Histogram Equalization (CLAHE) to standardize exposure variance across portable and PA units.',
  },
  {
    step: '02',
    title: 'Convolutional Feature Extraction',
    spec: 'DenseNet / Residual Thoracic Backbone',
    description:
      'Multi-scale 3×3 convolutional blocks extract edge gradients, rib intersections, bronchovascular markings, and dense airspace opacities while preserving spatial topology.',
  },
  {
    step: '03',
    title: 'Global Average Pooling & Softmax',
    spec: '3-Class Thoracic Classifier Head',
    description:
      'Spatial feature maps collapse via global average pooling into a calibrated probability distribution across Normal, Bacterial Pneumonia (lobar consolidation), and Viral Pneumonia (interstitial infiltrates).',
  },
  {
    step: '04',
    title: 'Grad-CAM Spatial Attention',
    spec: 'Gradient-Weighted Class Activation',
    description:
      'Gradients flowing back into the final convolutional layer weight spatial channels to render an interpretable heatmap over the anatomical zones driving the prediction.',
  },
];

export const PipelineView: React.FC<PipelineViewProps> = ({ latestDiagnosis }) => {
  const [threshold, setThreshold] = useState(50);

  // Calibrated sensitivity / specificity curve illustration tied to threshold
  const estimatedSensitivity = Math.min(99.2, Math.max(64, 102 - threshold * 0.36));
  const estimatedSpecificity = Math.min(98.8, Math.max(68, 62 + threshold * 0.38));

  const combinedPneumoniaProb = latestDiagnosis
    ? latestDiagnosis.classProbabilities.bacterialPneumonia +
      latestDiagnosis.classProbabilities.viralPneumonia
    : null;

  const thresholdFlag =
    combinedPneumoniaProb !== null
      ? combinedPneumoniaProb >= threshold
        ? 'Positive (Above Triage Threshold)'
        : 'Negative (Below Triage Threshold)'
      : null;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          CNN Thoracic Classification Architecture
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Overview of the four-stage convolutional neural network pipeline used to classify chest
          X-ray images and localize pulmonary opacities.
        </p>
      </div>

      {/* 4-Stage Pipeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PIPELINE_STAGES.map((stage) => (
          <div
            key={stage.step}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-2.5"
          >
            <div className="font-mono text-xs text-blue-600 font-semibold">
              Stage {stage.step}
            </div>
            <h2 className="text-base font-semibold text-slate-900">{stage.title}</h2>
            <div className="font-mono text-[11px] text-slate-500">{stage.spec}</div>
            <p className="text-xs text-slate-600 leading-relaxed mt-1">{stage.description}</p>
          </div>
        ))}
      </div>

      {/* Interactive Operating Threshold Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Clinical Triage Operating Threshold
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Adjusting the pneumonia probability cutoff shifts the balance between screening
            sensitivity (minimizing missed pneumonia) and diagnostic specificity (reducing false
            positives).
          </p>

          <label className="block pt-2">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700">Pneumonia Decision Cutoff</span>
              <span className="font-mono tabular-nums font-semibold text-blue-700">
                {threshold}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={85}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>20% High Sensitivity</span>
              <span>50% Balanced</span>
              <span>85% High Specificity</span>
            </div>
          </label>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Projected Sensitivity</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
              {estimatedSensitivity.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">True positive recall</div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Projected Specificity</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
              {estimatedSpecificity.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Normal precision</div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Active Scan Evaluation</div>
            {combinedPneumoniaProb !== null ? (
              <>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                  {combinedPneumoniaProb.toFixed(1)}%
                </div>
                <div className="text-[11px] font-medium text-blue-700 mt-1">
                  {thresholdFlag}
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-500 mt-2">
                Analyze a scan in the Workbench to evaluate against this cutoff.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
