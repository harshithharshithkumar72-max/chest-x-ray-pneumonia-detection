import React, { useEffect, useRef, useState } from 'react';
import { Upload, Play } from 'lucide-react';
import { Header } from './components/Header';
import { DicomViewport } from './components/DicomViewport';
import { DiagnosticReport } from './components/DiagnosticReport';
import { SampleCasesView } from './components/SampleCasesView';
import { PipelineView } from './components/PipelineView';
import { SessionHistoryView } from './components/SessionHistoryView';
import { SAMPLE_CASES } from './data/sampleCases';
import type {
  ActiveTab,
  DiagnosisResult,
  SampleCase,
  SessionRecord,
  ViewerSettings,
} from './types/diagnosis';

const HISTORY_STORAGE_KEY = 'pulmonet_session_history_v1';

const DEFAULT_VIEWER: ViewerSettings = {
  contrast: 100,
  brightness: 100,
  zoom: 1,
  panX: 0,
  panY: 0,
  invert: false,
  showHeatmap: true,
  heatmapOpacity: 65,
  showLungZones: false,
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

async function urlToDataUrl(url: string): Promise<{ dataUrl: string; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not load sample radiograph image.');
  }
  const blob = await res.blob();
  const mimeType = blob.type || 'image/jpeg';
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode sample image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to encode sample image.'));
    reader.readAsDataURL(blob);
  });
  return { dataUrl, mimeType };
}

function optimizeImageForInference(dataUrl: string): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const split = dataUrl.split(',')[1] ?? dataUrl;
        resolve({ base64: split, mimeType: 'image/jpeg' });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const optimized = canvas.toDataURL('image/jpeg', 0.9);
      resolve({
        base64: optimized.split(',')[1] ?? optimized,
        mimeType: 'image/jpeg',
      });
    };
    img.onerror = () => {
      const split = dataUrl.split(',')[1] ?? dataUrl;
      resolve({ base64: split, mimeType: 'image/jpeg' });
    };
    img.src = dataUrl;
  });
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>('');
  const [projection, setProjection] = useState<string>('Auto');
  const [clinicalNote, setClinicalNote] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState<ViewerSettings>(DEFAULT_VIEWER);
  const [history, setHistory] = useState<SessionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SessionRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 18)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const updateViewer = (patch: Partial<ViewerSettings>) => {
    setViewer((prev) => ({ ...prev, ...patch }));
  };

  const resetViewer = () => {
    setViewer(DEFAULT_VIEWER);
  };

  const runAnalysis = async (
    targetDataUrl: string,
    targetFilename: string,
    targetProjection: string,
    targetNote: string
  ) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const { base64, mimeType } = await optimizeImageForInference(targetDataUrl);
      const response = await fetch('/api/analyze-xray', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          filename: targetFilename,
          projection: targetProjection,
          clinicalNote: targetNote,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}.`);
      }

      const result = payload as DiagnosisResult;
      setDiagnosis(result);

      const newRecord: SessionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        filename: targetFilename,
        imageDataUrl: targetDataUrl,
        projection: result.imageQuality?.projection || targetProjection,
        clinicalNote: targetNote,
        analyzedAt: result.analyzedAt || new Date().toISOString(),
        diagnosis: result,
      };

      setHistory((prev) => [newRecord, ...prev].slice(0, 18));
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete chest X-ray analysis.';
      setError(msg);
      setDiagnosis(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Unsupported file type. Please upload a PNG, JPEG, or WebP chest X-ray image.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('Image exceeds 15 MB limit. Please upload a smaller radiograph.');
      return;
    }

    setActiveTab('workbench');
    setError(null);
    setDiagnosis(null);
    resetViewer();

    try {
      const dataUrl = await fileToDataUrl(file);
      setImageSrc(dataUrl);
      setFilename(file.name);
      await runAnalysis(dataUrl, file.name, projection, clinicalNote);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load selected file.');
    }
  };

  const handleLoadSample = async (sample: SampleCase) => {
    setActiveTab('workbench');
    setError(null);
    setDiagnosis(null);
    resetViewer();
    setFilename(`${sample.caseNumber} — ${sample.title}`);
    setProjection(sample.projection);
    setClinicalNote(sample.clinicalNote);

    try {
      const { dataUrl } = await urlToDataUrl(sample.imagePath);
      setImageSrc(dataUrl);
      await runAnalysis(
        dataUrl,
        `${sample.caseNumber} — ${sample.title}`,
        sample.projection,
        sample.clinicalNote
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load sample case.');
    }
  };

  const handleReanalyze = async () => {
    if (!imageSrc) return;
    await runAnalysis(imageSrc, filename || 'chest_xray.jpg', projection, clinicalNote);
  };

  const handleDownloadReport = () => {
    if (!diagnosis) return;
    const lines = [
      'PULMONET — CHEST X-RAY DIAGNOSTIC REPORT',
      '========================================',
      `Scan File: ${filename}`,
      `Analyzed At: ${diagnosis.analyzedAt ?? new Date().toISOString()}`,
      `Predicted Category: ${diagnosis.predictedCategory}`,
      `Confidence: ${diagnosis.confidence.toFixed(1)}%`,
      `Severity: ${diagnosis.severity}`,
      `Diagnostic Quality: ${diagnosis.imageQuality.diagnosticQuality} (${diagnosis.imageQuality.projection} View)`,
      '',
      'CNN CLASS PROBABILITIES',
      `- Normal: ${diagnosis.classProbabilities.normal.toFixed(1)}%`,
      `- Bacterial Pneumonia: ${diagnosis.classProbabilities.bacterialPneumonia.toFixed(1)}%`,
      `- Viral Pneumonia: ${diagnosis.classProbabilities.viralPneumonia.toFixed(1)}%`,
      '',
      'ANATOMICAL FINDINGS',
      ...diagnosis.radiographicFindings.map(
        (f) => `- ${f.region} [${f.significance}]: ${f.finding}`
      ),
      '',
      'CLINICAL IMPRESSION',
      diagnosis.clinicalImpression,
      '',
      'RECOMMENDED NEXT STEPS',
      ...diagnosis.recommendedNextSteps.map((s, idx) => `${idx + 1}. ${s}`),
      '',
      'Note: Decision support output; correlate clinically and confirm with a board-certified radiologist.',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulmonet-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenHistoryRecord = (record: SessionRecord) => {
    setImageSrc(record.imageDataUrl);
    setFilename(record.filename);
    setProjection(record.projection);
    setClinicalNote(record.clinicalNote);
    setDiagnosis(record.diagnosis);
    setError(null);
    resetViewer();
    setActiveTab('workbench');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleFileSelected(file);
            e.target.value = '';
          }
        }}
      />

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onTriggerUpload={() => fileInputRef.current?.click()}
        historyCount={history.length}
      />

      <main className="flex-1">
        {activeTab === 'workbench' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Scan Input, Context & Sample Selector */}
              <div className="lg:col-span-3 space-y-5">
                <section
                  aria-label="Scan Upload and Clinical Context"
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-4"
                >
                  <div>
                    <h1 className="text-sm font-semibold text-slate-900">
                      Chest X-Ray Input
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Upload a thoracic radiograph for instant CNN pneumonia screening.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex flex-col items-center justify-center gap-2 px-4 py-5 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-blue-50/50 hover:border-blue-400 transition-colors text-center cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-blue-600" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-900">
                      Select Chest Radiograph
                    </span>
                    <span className="text-[11px] text-slate-500">
                      PNG, JPEG, or WebP · Max 15 MB
                    </span>
                  </button>

                  <div className="space-y-3 pt-1">
                    <div>
                      <span className="block text-xs font-medium text-slate-700 mb-1.5">
                        Radiographic Projection
                      </span>
                      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                        {['Auto', 'PA', 'AP', 'Portable'].map((view) => (
                          <button
                            key={view}
                            type="button"
                            onClick={() => setProjection(view)}
                            className={`py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              projection === view
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {view}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block">
                      <span className="block text-xs font-medium text-slate-700 mb-1.5">
                        Clinical Note (Optional)
                      </span>
                      <textarea
                        rows={2}
                        value={clinicalNote}
                        onChange={(e) => setClinicalNote(e.target.value)}
                        placeholder="e.g. Fever 38.9 °C, productive cough, RLL crackles..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                      />
                    </label>

                    {imageSrc && (
                      <button
                        type="button"
                        disabled={isAnalyzing}
                        onClick={handleReanalyze}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isAnalyzing ? 'Analyzing Scan...' : 'Run CNN Analysis'}</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Quick Sample Cases */}
                <section
                  aria-label="Quick Sample Cases"
                  className="bg-white border border-slate-200 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xs font-semibold text-slate-900">Reference Scans</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('samples')}
                      className="text-[11px] font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View all
                    </button>
                  </div>

                  <div className="space-y-2">
                    {SAMPLE_CASES.map((sample) => {
                      const isCurrent = filename.startsWith(sample.caseNumber);
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          disabled={isAnalyzing}
                          onClick={() => handleLoadSample(sample)}
                          className={`w-full flex items-center gap-3 p-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                            isCurrent
                              ? 'bg-blue-50/70 border-blue-300'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <img
                            src={sample.imagePath}
                            alt={sample.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded object-cover bg-slate-950 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {sample.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {sample.caseNumber} · {sample.expectedCategory}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Center Column: Interactive DICOM Viewport */}
              <div className="lg:col-span-5">
                <DicomViewport
                  imageSrc={imageSrc}
                  filename={filename}
                  isAnalyzing={isAnalyzing}
                  diagnosis={diagnosis}
                  viewer={viewer}
                  onUpdateViewer={updateViewer}
                  onResetViewer={resetViewer}
                  onFileSelected={handleFileSelected}
                  onQuickLoadSample={handleLoadSample}
                  sampleCases={SAMPLE_CASES}
                />
              </div>

              {/* Right Column: Structured Diagnostic Report */}
              <div className="lg:col-span-4">
                <DiagnosticReport
                  diagnosis={diagnosis}
                  isAnalyzing={isAnalyzing}
                  error={error}
                  filename={filename}
                  hasImage={Boolean(imageSrc)}
                  onReanalyze={handleReanalyze}
                  onDownloadReport={handleDownloadReport}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'samples' && (
          <SampleCasesView sampleCases={SAMPLE_CASES} onSelectSample={handleLoadSample} />
        )}

        {activeTab === 'pipeline' && <PipelineView latestDiagnosis={diagnosis} />}

        {activeTab === 'history' && (
          <SessionHistoryView
            records={history}
            onOpenRecord={handleOpenHistoryRecord}
            onClearHistory={() => setHistory([])}
          />
        )}
      </main>
    </div>
  );
}
