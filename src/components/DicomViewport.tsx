import React, { useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
  Grid,
  Contrast,
  Upload,
  ScanLine,
} from 'lucide-react';
import type {
  AttentionRegion,
  DiagnosisResult,
  SampleCase,
  ViewerSettings,
} from '../types/diagnosis';

interface DicomViewportProps {
  imageSrc: string | null;
  filename: string;
  isAnalyzing: boolean;
  diagnosis: DiagnosisResult | null;
  viewer: ViewerSettings;
  onUpdateViewer: (patch: Partial<ViewerSettings>) => void;
  onResetViewer: () => void;
  onFileSelected: (file: File) => void;
  onQuickLoadSample: (sample: SampleCase) => void;
  sampleCases: SampleCase[];
}

export const DicomViewport: React.FC<DicomViewportProps> = ({
  imageSrc,
  filename,
  isAnalyzing,
  diagnosis,
  viewer,
  onUpdateViewer,
  onResetViewer,
  onFileSelected,
  onQuickLoadSample,
  sampleCases,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panOrigin, setPanOrigin] = useState<{ x: number; y: number; startPanX: number; startPanY: number } | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<AttentionRegion | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelected(file);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!imageSrc || viewer.zoom <= 1) return;
    setIsPanning(true);
    setPanOrigin({
      x: e.clientX,
      y: e.clientY,
      startPanX: viewer.panX,
      startPanY: viewer.panY,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      setCursorCoords({ x: xPct, y: yPct });
    }

    if (isPanning && panOrigin) {
      const dx = e.clientX - panOrigin.x;
      const dy = e.clientY - panOrigin.y;
      onUpdateViewer({
        panX: Math.max(-220, Math.min(220, panOrigin.startPanX + dx)),
        panY: Math.max(-220, Math.min(220, panOrigin.startPanY + dy)),
      });
    }
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    setPanOrigin(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!imageSrc) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    const nextZoom = Math.max(1, Math.min(3, Number((viewer.zoom + delta).toFixed(2))));
    onUpdateViewer({
      zoom: nextZoom,
      ...(nextZoom === 1 ? { panX: 0, panY: 0 } : {}),
    });
  };

  const regions = diagnosis?.attentionRegions ?? [];
  const isPositive = diagnosis?.pneumoniaDetected ?? false;

  return (
    <section
      aria-label="Radiograph DICOM Viewport"
      className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Top Viewport Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
          <span className="font-mono font-medium text-slate-900 truncate max-w-[220px]">
            {imageSrc ? filename : 'No scan loaded'}
          </span>
          {diagnosis?.imageQuality?.projection && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono whitespace-nowrap">
                {diagnosis.imageQuality.projection} View
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums whitespace-nowrap">
            {viewer.zoom.toFixed(2)}x
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!imageSrc}
            onClick={() => onUpdateViewer({ showHeatmap: !viewer.showHeatmap })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              viewer.showHeatmap && imageSrc
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {viewer.showHeatmap ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Grad-CAM</span>
          </button>

          <button
            type="button"
            disabled={!imageSrc}
            onClick={() => onUpdateViewer({ showLungZones: !viewer.showLungZones })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              viewer.showLungZones && imageSrc
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Grid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zones</span>
          </button>

          <button
            type="button"
            disabled={!imageSrc}
            onClick={() => onUpdateViewer({ invert: !viewer.invert })}
            title="Invert X-ray polarity"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              viewer.invert && imageSrc
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Contrast className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Invert</span>
          </button>

          <div className="h-4 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            disabled={!imageSrc || viewer.zoom <= 1}
            onClick={() => {
              const nextZoom = Math.max(1, Number((viewer.zoom - 0.25).toFixed(2)));
              onUpdateViewer({
                zoom: nextZoom,
                ...(nextZoom === 1 ? { panX: 0, panY: 0 } : {}),
              });
            }}
            aria-label="Zoom out"
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={!imageSrc || viewer.zoom >= 3}
            onClick={() =>
              onUpdateViewer({ zoom: Math.min(3, Number((viewer.zoom + 0.25).toFixed(2))) })
            }
            aria-label="Zoom in"
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={!imageSrc}
            onClick={onResetViewer}
            aria-label="Reset viewport"
            title="Reset viewport"
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Obsidian Radiograph Lightbox Stage */}
      <div
        ref={stageRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setCursorCoords(null);
        }}
        onWheel={handleWheel}
        className={`relative w-full aspect-square max-h-[600px] bg-[#07090E] overflow-hidden select-none flex items-center justify-center ${
          imageSrc
            ? viewer.zoom > 1
              ? isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-crosshair'
            : ''
        }`}
      >
        {imageSrc ? (
          <>
            {/* Transform Wrapper */}
            <div
              className="relative w-full h-full flex items-center justify-center transition-transform duration-75 ease-out"
              style={{
                transform: `translate(${viewer.panX}px, ${viewer.panY}px) scale(${viewer.zoom})`,
              }}
            >
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={imageSrc}
                  alt={filename || 'Uploaded chest radiograph'}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-w-full max-h-full w-full h-full object-contain"
                  style={{
                    filter: `contrast(${viewer.contrast}%) brightness(${viewer.brightness}%) ${
                      viewer.invert ? 'invert(1)' : ''
                    }`,
                  }}
                />

                {/* CNN Grad-CAM Attention Heatmap SVG Overlay */}
                {viewer.showHeatmap && regions.length > 0 && !isAnalyzing && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    style={{ opacity: viewer.heatmapOpacity / 100 }}
                  >
                    <defs>
                      {regions.map((reg, idx) => {
                        const coreColor = isPositive
                          ? 'rgba(244, 63, 94, 0.85)'
                          : 'rgba(6, 182, 212, 0.6)';
                        const midColor = isPositive
                          ? 'rgba(245, 158, 11, 0.52)'
                          : 'rgba(59, 130, 246, 0.28)';
                        const outerColor = 'rgba(6, 182, 212, 0)';
                        return (
                          <radialGradient
                            key={idx}
                            id={`gradcam-${idx}`}
                            cx="50%"
                            cy="50%"
                            r="50%"
                          >
                            <stop offset="0%" stopColor={coreColor} stopOpacity={reg.intensity} />
                            <stop
                              offset="52%"
                              stopColor={midColor}
                              stopOpacity={reg.intensity * 0.7}
                            />
                            <stop offset="100%" stopColor={outerColor} stopOpacity={0} />
                          </radialGradient>
                        );
                      })}
                    </defs>

                    {regions.map((reg, idx) => (
                      <circle
                        key={idx}
                        cx={reg.xPercent}
                        cy={reg.yPercent}
                        r={reg.radiusPercent}
                        fill={`url(#gradcam-${idx})`}
                      />
                    ))}
                  </svg>
                )}

                {/* Interactive Region Focus Markers */}
                {viewer.showHeatmap && regions.length > 0 && !isAnalyzing && (
                  <div className="absolute inset-0 pointer-events-none">
                    {regions.map((reg, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseEnter={() => setHoveredRegion(reg)}
                        onMouseLeave={() => setHoveredRegion(null)}
                        onFocus={() => setHoveredRegion(reg)}
                        onBlur={() => setHoveredRegion(null)}
                        style={{
                          left: `${reg.xPercent}%`,
                          top: `${reg.yPercent}%`,
                        }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-white/80 bg-slate-950/60 flex items-center justify-center hover:scale-125 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
                        aria-label={`${reg.label} activation ${Math.round(reg.intensity * 100)}%`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isPositive ? 'bg-rose-400' : 'bg-cyan-400'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Anatomical Lung Zone Grid Overlay */}
                {viewer.showLungZones && (
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-2 grid-rows-3 border border-cyan-400/20">
                    {[
                      'RUL (Right Upper)',
                      'LUL (Left Upper)',
                      'RML (Right Mid)',
                      'LML (Left Mid)',
                      'RLL (Right Lower)',
                      'LLL (Left Lower)',
                    ].map((zone) => (
                      <div
                        key={zone}
                        className="border border-cyan-400/20 p-2 flex items-start justify-start"
                      >
                        <span className="font-mono text-[10px] tracking-wider text-cyan-300/80 bg-slate-950/65 px-1.5 py-0.5 rounded">
                          {zone}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* DICOM Corner Telemetry HUD */}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-0.5 font-mono text-[11px] text-slate-300/85 bg-slate-950/70 px-2 py-1 rounded">
              <span>R (Patient Right)</span>
            </div>
            <div className="pointer-events-none absolute top-3 right-3 flex flex-col items-end gap-0.5 font-mono text-[11px] text-slate-300/85 bg-slate-950/70 px-2 py-1 rounded">
              <span>L (Patient Left)</span>
            </div>

            {cursorCoords && (
              <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] tabular-nums text-cyan-300 bg-slate-950/75 px-2 py-1 rounded">
                X {cursorCoords.x.toFixed(1)}% · Y {cursorCoords.y.toFixed(1)}%
              </div>
            )}

            {/* Hovered Grad-CAM Region Callout */}
            {hoveredRegion && (
              <div className="pointer-events-none absolute bottom-3 right-3 bg-slate-950/85 border border-slate-700 text-white px-3 py-2 rounded-lg text-xs">
                <div className="font-semibold">{hoveredRegion.label}</div>
                <div className="font-mono tabular-nums text-slate-300 mt-0.5">
                  Activation {(hoveredRegion.intensity * 100).toFixed(0)}% · Radius{' '}
                  {hoveredRegion.radiusPercent.toFixed(0)}%
                </div>
              </div>
            )}

            {/* Heatmap Intensity Legend */}
            {viewer.showHeatmap && regions.length > 0 && !hoveredRegion && !isAnalyzing && (
              <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2 bg-slate-950/80 px-2.5 py-1.5 rounded text-[11px] font-mono text-slate-200">
                <span>Low</span>
                <div
                  className="w-20 h-2 rounded-sm"
                  style={{
                    background: isPositive
                      ? 'linear-gradient(90deg, #06b6d4 0%, #f59e0b 55%, #f43f5e 100%)'
                      : 'linear-gradient(90deg, #1e293b 0%, #3b82f6 55%, #06b6d4 100%)',
                  }}
                />
                <span>High</span>
              </div>
            )}

            {/* Active Inference Sweep Overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px] flex flex-col items-center justify-center z-20">
                <div className="animate-scan-sweep absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_24px_rgba(6,182,212,0.9)]" />
                <div className="flex items-center gap-2.5 bg-slate-950/90 border border-slate-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium">
                  <ScanLine className="w-4 h-4 text-cyan-400 animate-pulse" aria-hidden="true" />
                  <span>Running CNN thoracic classification...</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-center px-6 py-10 max-w-md">
            <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4">
              <Upload className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Drop Chest X-Ray Radiograph Here
            </h2>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Supports PA or AP thoracic X-rays in PNG, JPEG, or WebP format. Select a sample
              case below to test instant pneumonia detection.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
              {sampleCases.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onQuickLoadSample(sample)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 border border-slate-700 rounded-md hover:bg-slate-800 hover:border-slate-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {sample.caseNumber}: {sample.expectedCategory}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drag-and-drop highlight overlay */}
        {isDraggingFile && (
          <div className="absolute inset-0 bg-blue-950/75 border-2 border-dashed border-cyan-400 flex items-center justify-center z-30 pointer-events-none">
            <div className="text-sm font-semibold text-white bg-slate-950/85 px-4 py-2 rounded-lg">
              Release to load chest X-ray scan
            </div>
          </div>
        )}
      </div>

      {/* Bottom Contrast / Windowing Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs">
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Window / Contrast</span>
            <span className="font-mono tabular-nums text-slate-900">{viewer.contrast}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={200}
            value={viewer.contrast}
            disabled={!imageSrc}
            onChange={(e) => onUpdateViewer({ contrast: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer disabled:opacity-40"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Brightness</span>
            <span className="font-mono tabular-nums text-slate-900">{viewer.brightness}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={180}
            value={viewer.brightness}
            disabled={!imageSrc}
            onChange={(e) => onUpdateViewer({ brightness: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer disabled:opacity-40"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="font-medium">Heatmap Opacity</span>
            <span className="font-mono tabular-nums text-slate-900">{viewer.heatmapOpacity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={viewer.heatmapOpacity}
            disabled={!imageSrc || !viewer.showHeatmap}
            onChange={(e) => onUpdateViewer({ heatmapOpacity: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer disabled:opacity-40"
          />
        </label>
      </div>
    </section>
  );
};
