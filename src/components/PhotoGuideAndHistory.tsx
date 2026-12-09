import {
  Camera,
  Clock,
  Leaf,
  Sun,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import type { SavedScanEntry } from '../types/plantDiagnosis';

interface PhotoGuideAndHistoryProps {
  history: SavedScanEntry[];
  onSelectHistory: (entry: SavedScanEntry) => void;
  onClearHistory: () => void;
}

const PHOTO_TIPS = [
  {
    icon: Sun,
    title: 'Use Soft Natural Daylight',
    detail:
      'Step out of harsh shadows or direct flash glare so leaf yellows, halos, and white mildew remain accurate.',
  },
  {
    icon: ZoomIn,
    title: 'Fill Frame With One Leaf',
    detail:
      'Hold your phone or camera 15–25 cm from a single affected leaf rather than photographing the whole garden bed.',
  },
  {
    icon: Camera,
    title: 'Focus on Symptoms & Veins',
    detail:
      'Tap your phone screen on the spots or leaf edge to lock sharp focus before snapping.',
  },
  {
    icon: Leaf,
    title: 'Plain Background Helps',
    detail:
      'Place a neutral card, soil, or hand behind the leaf if busy background foliage confuses camera autofocus.',
  },
];

export function PhotoGuideAndHistory({
  history,
  onSelectHistory,
  onClearHistory,
}: PhotoGuideAndHistoryProps) {
  return (
    <div className="no-print mt-12 space-y-12 border-t border-[#D8E2D6] pt-10">
      {/* Section: Leaf Photography Guide */}
      <section id="photo-guide" aria-labelledby="photo-guide-heading">
        <div className="max-w-2xl">
          <h2
            id="photo-guide-heading"
            className="font-display text-xl font-semibold text-[#112117]"
          >
            How to Take a Diagnostic Leaf Photo
          </h2>
          <p className="mt-1 text-sm text-[#475C4E]">
            Clear photographs allow accurate species identification and prevent false alarms.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PHOTO_TIPS.map((tip) => {
            const Icon = tip.icon;
            return (
              <div
                key={tip.title}
                className="rounded-xl border border-[#D8E2D6] bg-white p-4"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF3E9] text-[#166534]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#112117]">
                  {tip.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4E6154]">
                  {tip.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section: Recent Scans History */}
      <section id="recent-scans" aria-labelledby="recent-scans-heading">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="recent-scans-heading"
              className="font-display text-xl font-semibold text-[#112117]"
            >
              Recent Leaf Scans
            </h2>
            <p className="mt-1 text-sm text-[#475C4E]">
              Saved locally in your browser so you can compare leaves during this session.
            </p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D8E2D6] bg-white px-3 py-1.5 text-xs font-medium text-[#475C4E] hover:bg-[#F3F7F2] hover:text-[#112117] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#CBD7C9] bg-[#F8FAF7] px-5 py-8 text-center">
            <Clock
              className="mx-auto h-6 w-6 text-[#6E8575]"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-medium text-[#1E3526]">
              No leaf scans recorded yet
            </p>
            <p className="mt-1 text-xs text-[#52695A]">
              Analyze a leaf photo above or try one of the example specimens to see your history here.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {history.map((entry) => {
              const statusLabel =
                entry.result.assessmentStatus === 'healthy'
                  ? 'Healthy'
                  : entry.result.assessmentStatus === 'diseased'
                  ? 'Disease Detected'
                  : 'Unclear / Retry';
              const statusTextColor =
                entry.result.assessmentStatus === 'healthy'
                  ? 'text-[#15803D]'
                  : entry.result.assessmentStatus === 'diseased'
                  ? 'text-[#B91C1C]'
                  : 'text-[#B45309]';

              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectHistory(entry)}
                  className="flex items-center gap-3 rounded-xl border border-[#D8E2D6] bg-white p-3 text-left hover:border-[#8DB596] hover:bg-[#FAFDF9] transition-colors cursor-pointer"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#EDF2EC]">
                    {entry.thumbnailDataUrl ? (
                      <img
                        src={entry.thumbnailDataUrl}
                        alt={entry.result.plantSpecies.commonName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#166534]">
                        <Leaf className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-semibold ${statusTextColor}`}>
                      {statusLabel} ·{' '}
                      <span className="font-mono tabular-nums">
                        {entry.result.diagnosis.confidencePercent}%
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#112117]">
                      {entry.result.diagnosis.conditionName}
                    </p>
                    <p className="truncate text-xs text-[#52695A]">
                      {entry.result.plantSpecies.commonName}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
