import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { SampleCase } from '../types/diagnosis';

interface SampleCasesViewProps {
  sampleCases: SampleCase[];
  onSelectSample: (sample: SampleCase) => void;
}

export const SampleCasesView: React.FC<SampleCasesViewProps> = ({
  sampleCases,
  onSelectSample,
}) => {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="max-w-2xl mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Curated Reference Chest Radiographs
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Select any reference DICOM radiograph below to load it into the diagnostic workbench and
          execute live CNN classification with Grad-CAM spatial attention mapping.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {sampleCases.map((sample) => (
          <article
            key={sample.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
          >
            <div className="aspect-square bg-[#07090E] overflow-hidden">
              <img
                src={sample.imagePath}
                alt={`${sample.caseNumber} — ${sample.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>{sample.caseNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{sample.projection} View</span>
                  <span aria-hidden="true">·</span>
                  <span>{sample.expectedCategory}</span>
                </div>

                <h2 className="text-base font-semibold text-slate-900 mt-1.5">{sample.title}</h2>
                <p className="text-xs text-slate-500 mt-1">{sample.patientSummary}</p>
                <p className="text-xs text-slate-700 mt-3 leading-relaxed">
                  {sample.radiographicPattern}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectSample(sample)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <span>Analyze in Workbench</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
