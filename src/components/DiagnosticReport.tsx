import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Download,
  RefreshCw,
  FileText,
} from 'lucide-react';
import type { DiagnosisResult } from '../types/diagnosis';

interface DiagnosticReportProps {
  diagnosis: DiagnosisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  filename: string;
  hasImage: boolean;
  onReanalyze: () => void;
  onDownloadReport: () => void;
}

export const DiagnosticReport: React.FC<DiagnosticReportProps> = ({
  diagnosis,
  isAnalyzing,
  error,
  filename,
  hasImage,
  onReanalyze,
  onDownloadReport,
}) => {
  if (error) {
    return (
      <aside
        aria-label="Diagnostic Report"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
      >
        <div className="flex items-start gap-3 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Analysis Failed</h2>
            <p className="text-xs text-rose-800 mt-1 leading-relaxed">{error}</p>
          </div>
        </div>
        {hasImage && (
          <button
            type="button"
            onClick={onReanalyze}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry Analysis</span>
          </button>
        )}
      </aside>
    );
  }

  if (isAnalyzing) {
    return (
      <aside
        aria-label="Diagnostic Report"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Diagnostic Readout</h2>
          <span className="font-mono text-xs text-blue-600">Analyzing...</span>
        </div>
        <div className="space-y-3 animate-pulse">
          <div className="h-20 bg-slate-100 rounded-lg" />
          <div className="h-28 bg-slate-100 rounded-lg" />
          <div className="h-36 bg-slate-100 rounded-lg" />
        </div>
      </aside>
    );
  }

  if (!diagnosis) {
    return (
      <aside
        aria-label="Diagnostic Report"
        className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center min-h-[420px]"
      >
        <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
          <FileText className="w-5 h-5 text-slate-500" aria-hidden="true" />
        </div>
        <h2 className="text-sm font-semibold text-slate-900">Awaiting Chest Radiograph</h2>
        <p className="text-xs text-slate-500 mt-1.5 max-w-[260px] leading-relaxed">
          Upload a patient chest X-ray or choose a clinical sample case to generate predicted
          category probabilities, Grad-CAM localization, and structured findings.
        </p>
      </aside>
    );
  }

  const getCategoryTheme = () => {
    switch (diagnosis.predictedCategory) {
      case 'Normal':
        return {
          container: 'bg-emerald-50/70 border-emerald-200',
          title: 'text-emerald-950',
          accent: 'text-emerald-700',
          bar: 'bg-emerald-600',
          Icon: CheckCircle2,
        };
      case 'Bacterial Pneumonia':
        return {
          container: 'bg-rose-50/70 border-rose-200',
          title: 'text-rose-950',
          accent: 'text-rose-700',
          bar: 'bg-rose-600',
          Icon: AlertTriangle,
        };
      case 'Viral Pneumonia':
        return {
          container: 'bg-amber-50/75 border-amber-200',
          title: 'text-amber-950',
          accent: 'text-amber-700',
          bar: 'bg-amber-600',
          Icon: AlertTriangle,
        };
      default:
        return {
          container: 'bg-slate-100 border-slate-300',
          title: 'text-slate-900',
          accent: 'text-slate-700',
          bar: 'bg-slate-600',
          Icon: AlertCircle,
        };
    }
  };

  const theme = getCategoryTheme();
  const StatusIcon = theme.Icon;

  const probabilities = [
    {
      label: 'Normal',
      value: diagnosis.classProbabilities.normal,
      color: 'bg-emerald-600',
    },
    {
      label: 'Bacterial Pneumonia',
      value: diagnosis.classProbabilities.bacterialPneumonia,
      color: 'bg-rose-600',
    },
    {
      label: 'Viral Pneumonia',
      value: diagnosis.classProbabilities.viralPneumonia,
      color: 'bg-amber-500',
    },
  ];

  return (
    <aside
      aria-label="Diagnostic Report"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
    >
      {/* Primary Predicted Category */}
      <div className={`p-4 rounded-lg border ${theme.container}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${theme.accent}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-600">Predicted Category</div>
              <h2 className={`text-lg font-bold tracking-tight mt-0.5 ${theme.title}`}>
                {diagnosis.predictedCategory}
              </h2>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs text-slate-500">Confidence</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900">
              {diagnosis.confidence.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-3 pt-2.5 border-t border-black/5">
          <span>Severity: {diagnosis.severity}</span>
          <span aria-hidden="true">·</span>
          <span>Quality: {diagnosis.imageQuality.diagnosticQuality}</span>
          {typeof diagnosis.inferenceMs === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {(diagnosis.inferenceMs / 1000).toFixed(2)}s
              </span>
            </>
          )}
        </div>
      </div>

      {/* Class Probability Distribution */}
      <div>
        <h3 className="text-xs font-semibold text-slate-900 mb-3">
          CNN Softmax Class Probabilities
        </h3>
        <div className="space-y-2.5">
          {probabilities.map((prob) => (
            <div key={prob.label}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-700 font-medium">{prob.label}</span>
                <span className="font-mono tabular-nums text-slate-900 font-semibold">
                  {prob.value.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${prob.color}`}
                  style={{ width: `${Math.max(0, Math.min(100, prob.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Radiographic Findings */}
      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-slate-900">Anatomical Assessment</h3>
          <span className="font-mono text-[11px] text-slate-500">
            {diagnosis.imageQuality.projection} · {diagnosis.imageQuality.inspiration}
          </span>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {diagnosis.radiographicFindings.map((item, idx) => {
            const isAbnormal = item.significance === 'Abnormal';
            const isEquivocal = item.significance === 'Equivocal';
            return (
              <div key={idx} className="p-2.5 bg-white text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{item.region}</span>
                  <span
                    className={`font-medium whitespace-nowrap ${
                      isAbnormal
                        ? 'text-rose-700'
                        : isEquivocal
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {isAbnormal ? '▲ Abnormal' : isEquivocal ? '◆ Equivocal' : '● Normal'}
                  </span>
                </div>
                <p className="text-slate-600 mt-1 leading-relaxed">{item.finding}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clinical Impression & Recommendations */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-900">Clinical Impression</h3>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            {diagnosis.clinicalImpression}
          </p>
        </div>

        {diagnosis.recommendedNextSteps.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-slate-900">Recommended Follow-Up</h3>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-600 list-disc pl-4">
              {diagnosis.recommendedNextSteps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={onDownloadReport}
          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Report</span>
        </button>
        <button
          type="button"
          onClick={onReanalyze}
          disabled={!hasImage}
          title={`Re-run inference on ${filename}`}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Re-analyze</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 leading-snug">
        Clinical decision support only. Findings must be correlated with physical examination and
        verified by a board-certified radiologist.
      </p>
    </aside>
  );
};
