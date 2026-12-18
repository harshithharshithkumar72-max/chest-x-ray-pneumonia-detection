import React, { useState } from 'react';
import { Trash2, ArrowUpRight, Search } from 'lucide-react';
import type { SessionRecord } from '../types/diagnosis';

interface SessionHistoryViewProps {
  records: SessionRecord[];
  onOpenRecord: (record: SessionRecord) => void;
  onClearHistory: () => void;
}

export const SessionHistoryView: React.FC<SessionHistoryViewProps> = ({
  records,
  onOpenRecord,
  onClearHistory,
}) => {
  const [filter, setFilter] = useState<'all' | 'pneumonia' | 'normal'>('all');
  const [query, setQuery] = useState('');

  const filtered = records.filter((rec) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'pneumonia' && rec.diagnosis.pneumoniaDetected) ||
      (filter === 'normal' && rec.diagnosis.predictedCategory === 'Normal');

    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      rec.filename.toLowerCase().includes(q) ||
      rec.diagnosis.predictedCategory.toLowerCase().includes(q) ||
      rec.diagnosis.clinicalImpression.toLowerCase().includes(q);

    return matchesFilter && matchesQuery;
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Session Scan History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Locally stored radiograph analyses from this browser session.
          </p>
        </div>

        {records.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {[
            { id: 'all', label: 'All Scans' },
            { id: 'pneumonia', label: 'Pneumonia Positive' },
            { id: 'normal', label: 'Normal' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as 'all' | 'pneumonia' | 'normal')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by filename or finding..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No matching radiograph records</p>
          <p className="text-xs text-slate-500 mt-1">
            Analyzed scans from the Workbench will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Scan</th>
                  <th className="py-3 px-4 font-semibold">Predicted Category</th>
                  <th className="py-3 px-4 font-semibold">Confidence</th>
                  <th className="py-3 px-4 font-semibold">Severity</th>
                  <th className="py-3 px-4 font-semibold">Analyzed</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={rec.imageDataUrl}
                          alt={rec.filename}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded object-cover bg-slate-950 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate max-w-[200px]">
                            {rec.filename}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {rec.projection} View
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {rec.diagnosis.predictedCategory}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-900">
                      {rec.diagnosis.confidence.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-slate-600">{rec.diagnosis.severity}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {new Date(rec.analyzedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenRecord(rec)}
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
