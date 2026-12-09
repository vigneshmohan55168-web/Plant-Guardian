import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Download,
  HelpCircle,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LeafAnalysisResult } from '../types/plantDiagnosis';

interface DiagnosticReportProps {
  result: LeafAnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  onRetry: () => void;
  onUploadDifferent: () => void;
  hasImageLoaded: boolean;
}

type ReportTab = 'overview' | 'protection' | 'quality';

export function DiagnosticReport({
  result,
  isAnalyzing,
  error,
  onRetry,
  onUploadDifferent,
  hasImageLoaded,
}: DiagnosticReportProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTab('overview');
    setCheckedSteps({});
  }, [result?.analyzedAt]);

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadReport = () => {
    if (!result) return;
    const lines: string[] = [
      'PLANT GUARDIAN — DIAGNOSTIC & PROTECTION REPORT',
      `Analyzed: ${new Date(result.analyzedAt).toLocaleString()}`,
      '',
      `Status: ${result.assessmentStatus.toUpperCase()}`,
      `Plant Species: ${result.plantSpecies.commonName} (${result.plantSpecies.scientificName})`,
      `Species Confidence: ${result.plantSpecies.speciesConfidence}%`,
      '',
      `Condition: ${result.diagnosis.conditionName}`,
      `Category: ${result.diagnosis.conditionType}`,
      `Severity: ${result.diagnosis.severity}`,
      `Diagnostic Confidence: ${result.diagnosis.confidencePercent}% (${result.diagnosis.confidenceBand})`,
      `Uncertainty Notes: ${result.diagnosis.uncertaintyNotes}`,
      '',
      'OBSERVED VISUAL EVIDENCE:',
      ...result.visualObservations.map((v) => `- ${v}`),
      '',
      'SYMPTOMS:',
      result.explanation.symptoms,
      '',
      'CAUSES:',
      result.explanation.causes,
      '',
      'HOW IT SPREADS:',
      result.explanation.transmissionAndSpread,
      '',
      'IMMEDIATE ACTIONS:',
      ...result.protectionPlan.immediateActions.map((a) => `- ${a}`),
      '',
      'TREATMENT RECOMMENDATIONS:',
      ...result.protectionPlan.treatmentRecommendations.map((t) => `- ${t}`),
      '',
      'PREVENTION & PLANT PROTECTION:',
      ...result.protectionPlan.preventionMeasures.map((p) => `- ${p}`),
      '',
      'QUARANTINE & HYGIENE:',
      result.protectionPlan.quarantineAdvice,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = result.plantSpecies.commonName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `plant-guardian-${safeName || 'report'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 1. Loading Skeleton State
  if (isAnalyzing) {
    return (
      <section
        aria-label="Analysis in progress"
        aria-live="polite"
        className="flex flex-col rounded-2xl border border-[#D8E2D6] bg-white p-6"
      >
        <div className="flex items-center justify-between border-b border-[#E6ECE4] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#166534]">
              Analyzing Leaf Photograph…
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[#112117]">
              Inspecting species, leaf clarity, and symptoms
            </h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4 border-b border-[#E6ECE4] pb-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-24 rounded bg-[#EFF4EE] animate-pulse" />
              <div className="h-6 w-16 rounded bg-[#E5EDE4] animate-pulse" />
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          <div className="h-4 w-44 rounded bg-[#EBF1EA] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#F2F6F1] animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-[#F2F6F1] animate-pulse" />
          <div className="h-4 w-4/6 rounded bg-[#F2F6F1] animate-pulse" />
        </div>

        <div className="mt-6 space-y-3">
          <div className="h-4 w-52 rounded bg-[#EBF1EA] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#F2F6F1] animate-pulse" />
          <div className="h-4 w-3/4 rounded bg-[#F2F6F1] animate-pulse" />
        </div>
      </section>
    );
  }

  // 2. Error State
  if (error) {
    return (
      <section
        role="alert"
        className="flex flex-col justify-between rounded-2xl border border-[#F0C7C7] bg-white p-6"
      >
        <div>
          <div className="flex items-center gap-2.5 text-[#B91C1C]">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Analysis Could Not Be Completed
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#3F2A2A]">{error}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {hasImageLoaded && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Try Analysis Again</span>
            </button>
          )}
          <button
            type="button"
            onClick={onUploadDifferent}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C6D5C4] bg-white px-4 py-2 text-sm font-medium text-[#112117] hover:bg-[#F3F7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Choose Another Photo</span>
          </button>
        </div>
      </section>
    );
  }

  // 3. Empty Initial State
  if (!result) {
    return (
      <section
        aria-label="Diagnostic overview"
        className="flex flex-col justify-between rounded-2xl border border-[#D8E2D6] bg-white p-6 sm:p-7"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
            <Sprout className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Botanical Leaf Pathology & Protection</span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#112117] text-balance">
            {hasImageLoaded
              ? 'Ready to examine your leaf photograph'
              : 'Upload a leaf photo for an honest, AI-guided plant checkup'}
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#475C4E]">
            {hasImageLoaded
              ? 'Click "Analyze Leaf" on the left to inspect plant species, leaf clarity, disease signs, and tailored care steps.'
              : 'PLANT GUARDIAN inspects leaf color, spots, fungal coatings, and tissue patterns across vegetables, fruit trees, houseplants, herbs, and ornamentals—and tells you clearly if a photo is too blurry instead of guessing.'}
          </p>

          {/* 3-Step Workflow */}
          <div className="mt-7 grid grid-cols-1 gap-5 border-t border-[#E6ECE4] pt-6 sm:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-[#112117]">
                01. Capture clearly
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4E6154]">
                Photograph a single leaf in soft natural daylight so spots, veins, or powder are sharp.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#112117]">
                02. Species & diagnosis
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4E6154]">
                AI identifies likely species, confirms healthy leaves or diseases, and reports certainty honestly.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#112117]">
                03. Protect your plant
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4E6154]">
                Review how the issue spreads plus immediate care, treatment, and prevention checklists.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7 border-t border-[#E6ECE4] pt-5">
          <p className="text-xs font-semibold text-[#2E4235]">
            Supported plant groups
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#52695A]">
            Garden Vegetables · Fruit &amp; Citrus Trees · Houseplants &amp; Aroids · Culinary Herbs · Roses &amp; Ornamentals · Field Crops &amp; Shrubs
          </p>
        </div>
      </section>
    );
  }

  // 4. Unclear Image or Non-Plant Image State (Never Invent a Diagnosis!)
  if (
    result.assessmentStatus === 'unclear_image' ||
    result.assessmentStatus === 'not_a_plant'
  ) {
    const isNotPlant = result.assessmentStatus === 'not_a_plant';
    return (
      <section
        aria-label="Photo clarity notice"
        className="flex flex-col justify-between rounded-2xl border border-[#E5C98B] bg-white p-6 sm:p-7"
      >
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
            <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {isNotPlant
                ? 'No Plant Leaf Detected'
                : 'Photo Too Unclear for Reliable Diagnosis'}
            </span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold text-[#112117] text-balance">
            {result.diagnosis.conditionName}
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-[#475C4E]">
            {result.diagnosis.uncertaintyNotes}
          </p>

          <div className="mt-6 border-t border-[#EFE5CE] pt-5">
            <h3 className="text-xs font-semibold text-[#78350F]">
              What our inspection noticed
            </h3>
            <p className="mt-1.5 text-sm text-[#4A3B23]">
              {result.imageQuality.qualityNotes}
            </p>

            {result.imageQuality.retakeTips.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold text-[#78350F]">
                  How to get an accurate diagnosis
                </h3>
                <ul className="mt-2 space-y-2 text-sm text-[#3A2E1A]">
                  {result.imageQuality.retakeTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Camera
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                        aria-hidden="true"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3 border-t border-[#E6ECE4] pt-5">
          <button
            type="button"
            onClick={onUploadDifferent}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Upload a Clearer Leaf Photo</span>
          </button>
        </div>
      </section>
    );
  }

  // 5. Full Healthy or Diseased Report
  const isHealthy = result.assessmentStatus === 'healthy';
  const isSevere = result.diagnosis.severity === 'Severe';

  const statusTone = isHealthy
    ? {
        icon: ShieldCheck,
        label: 'Healthy Foliage Confirmed',
        textClass: 'text-[#15803D]',
        barClass: 'bg-[#15803D]',
      }
    : isSevere
    ? {
        icon: ShieldAlert,
        label: `${result.diagnosis.conditionType} Issue · Severe`,
        textClass: 'text-[#B91C1C]',
        barClass: 'bg-[#B91C1C]',
      }
    : {
        icon: AlertTriangle,
        label: `${result.diagnosis.conditionType} Condition Detected`,
        textClass: 'text-[#B45309]',
        barClass: 'bg-[#D97706]',
      };

  const StatusIcon = statusTone.icon;

  return (
    <section
      aria-label="Diagnostic results"
      className="flex flex-col rounded-2xl border border-[#D8E2D6] bg-white p-5 sm:p-7"
    >
      {/* Assessment Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div
            className={`inline-flex items-center gap-2 text-xs font-semibold ${statusTone.textClass}`}
          >
            <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusTone.label}</span>
          </div>

          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#112117] sm:text-[28px] text-balance">
            {result.diagnosis.conditionName}
          </h2>

          <p className="mt-1 text-sm text-[#475C4E]">
            <span className="font-semibold text-[#1E3526]">
              {result.plantSpecies.commonName}
            </span>
            {result.plantSpecies.scientificName &&
              result.plantSpecies.scientificName !== 'Undetermined' && (
                <>
                  {' '}
                  · <em className="text-[#52695A]">{result.plantSpecies.scientificName}</em>
                </>
              )}
          </p>
        </div>

        {/* Export Actions */}
        <div className="no-print flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C6D5C4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3526] hover:bg-[#F3F7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Save TXT</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C6D5C4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3526] hover:bg-[#F3F7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Tabular Confidence & Severity Strip */}
      <div className="mt-5 grid grid-cols-1 gap-4 border-y border-[#E6ECE4] py-4 sm:grid-cols-3">
        <div>
          <span className="block text-xs text-[#52695A]">
            Diagnostic Confidence
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#112117]">
              {result.diagnosis.confidencePercent}%
            </span>
            <span className="text-xs font-medium text-[#475C4E]">
              {result.diagnosis.confidenceBand}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EBF1EA]">
            <div
              className={`h-full rounded-full ${statusTone.barClass}`}
              style={{ width: `${result.diagnosis.confidencePercent}%` }}
            />
          </div>
        </div>

        <div>
          <span className="block text-xs text-[#52695A]">
            Species Identification
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#112117]">
              {result.plantSpecies.speciesConfidence}%
            </span>
            <span className="text-xs font-medium text-[#475C4E] truncate">
              {result.plantSpecies.commonName}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#52695A] line-clamp-2">
            {result.plantSpecies.identifyingFeatures}
          </p>
        </div>

        <div>
          <span className="block text-xs text-[#52695A]">
            Condition &amp; Severity
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-xl font-semibold text-[#112117]">
              {result.diagnosis.severity}
            </span>
            <span className="text-xs text-[#475C4E]">
              {result.diagnosis.conditionType}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#52695A]">
            Photo clarity: {result.imageQuality.clarity}
          </p>
        </div>
      </div>

      {/* Interactive Report Section Tabs */}
      <div
        role="tablist"
        aria-label="Diagnostic sections"
        className="no-print mt-5 flex flex-wrap gap-1 rounded-xl bg-[#EEF3ED] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={`flex-1 min-h-[38px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-white text-[#112117] shadow-xs'
              : 'text-[#475C4E] hover:text-[#112117]'
          }`}
        >
          Symptoms, Causes &amp; Spread
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'protection'}
          onClick={() => setActiveTab('protection')}
          className={`flex-1 min-h-[38px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'protection'
              ? 'bg-white text-[#112117] shadow-xs'
              : 'text-[#475C4E] hover:text-[#112117]'
          }`}
        >
          Treatment &amp; Protection Plan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quality'}
          onClick={() => setActiveTab('quality')}
          className={`flex-1 min-h-[38px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'quality'
              ? 'bg-white text-[#112117] shadow-xs'
              : 'text-[#475C4E] hover:text-[#112117]'
          }`}
        >
          Uncertainty &amp; Photo Notes
        </button>
      </div>

      {/* Tab 1: Symptoms, Causes & Spread */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          {result.visualObservations.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[#112117]">
                Observed in This Photograph
              </h3>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.visualObservations.map((obs, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg bg-[#F6F9F5] px-3 py-2 text-xs leading-relaxed text-[#24382B]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]"
                      aria-hidden="true"
                    />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-5 border-t border-[#E6ECE4] pt-5">
            <div>
              <h3 className="text-sm font-semibold text-[#112117]">
                {isHealthy ? 'Healthy Leaf Characteristics' : 'Symptoms'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
                {result.explanation.symptoms}
              </p>
            </div>

            <div className="border-t border-[#EFF4EE] pt-4">
              <h3 className="text-sm font-semibold text-[#112117]">
                {isHealthy ? 'Supporting Factors' : 'Root Causes'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
                {result.explanation.causes}
              </p>
            </div>

            <div className="border-t border-[#EFF4EE] pt-4">
              <h3 className="text-sm font-semibold text-[#112117]">
                {isHealthy ? 'Monitoring & Risk Awareness' : 'How It Spreads'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
                {result.explanation.transmissionAndSpread}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Treatment & Protection Plan */}
      {activeTab === 'protection' && (
        <div className="mt-6 space-y-6">
          <ActionChecklistGroup
            title={isHealthy ? 'Routine Care Today' : 'Immediate Actions'}
            items={result.protectionPlan.immediateActions}
            prefix="immediate"
            checkedMap={checkedSteps}
            onToggle={toggleStep}
          />

          <ActionChecklistGroup
            title={
              isHealthy
                ? 'Recommended Maintenance'
                : 'Treatment Recommendations'
            }
            items={result.protectionPlan.treatmentRecommendations}
            prefix="treatment"
            checkedMap={checkedSteps}
            onToggle={toggleStep}
          />

          <ActionChecklistGroup
            title="Long-Term Prevention & Protection"
            items={result.protectionPlan.preventionMeasures}
            prefix="prevention"
            checkedMap={checkedSteps}
            onToggle={toggleStep}
          />

          <div className="rounded-xl border border-[#DCE6DA] bg-[#F6F9F5] p-4">
            <h3 className="text-sm font-semibold text-[#112117]">
              Quarantine &amp; Garden Hygiene
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
              {result.protectionPlan.quarantineAdvice}
            </p>
          </div>
        </div>
      )}

      {/* Tab 3: Uncertainty, Alternatives & Photo Quality */}
      {activeTab === 'quality' && (
        <div className="mt-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#112117]">
              Confidence &amp; Uncertainty Explanation
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
              {result.diagnosis.uncertaintyNotes}
            </p>
          </div>

          {result.diagnosis.alternativePossibilities.length > 0 && (
            <div className="border-t border-[#EFF4EE] pt-4">
              <h3 className="text-sm font-semibold text-[#112117]">
                Other Possibilities to Keep in Mind
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-[#384D3F]">
                {result.diagnosis.alternativePossibilities.map((alt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#6B8573] shrink-0" />
                    <span>{alt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-[#EFF4EE] pt-4">
            <h3 className="text-sm font-semibold text-[#112117]">
              Photo Clarity Assessment ({result.imageQuality.clarity})
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#384D3F]">
              {result.imageQuality.qualityNotes}
            </p>
            {result.imageQuality.retakeTips.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-xs text-[#475C4E]">
                {result.imageQuality.retakeTips.map((tip, i) => (
                  <li key={i}>• {tip}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

interface ActionChecklistGroupProps {
  title: string;
  items: string[];
  prefix: string;
  checkedMap: Record<string, boolean>;
  onToggle: (key: string) => void;
}

function ActionChecklistGroup({
  title,
  items,
  prefix,
  checkedMap,
  onToggle,
}: ActionChecklistGroupProps) {
  if (!items || items.length === 0) return null;

  return (
    <div>
      <h3 className="text-sm font-semibold text-[#112117]">{title}</h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item, idx) => {
          const key = `${prefix}-${idx}`;
          const checked = Boolean(checkedMap[key]);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onToggle(key)}
                className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  checked
                    ? 'border-[#C2DBC4] bg-[#F2F8F2] text-[#4E6154] line-through'
                    : 'border-[#E2EAE0] bg-white text-[#1E3526] hover:bg-[#FAFBF9]'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked
                      ? 'border-[#166534] bg-[#166534] text-white'
                      : 'border-[#9BB29E] bg-white'
                  }`}
                >
                  {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span className="leading-relaxed">{item}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
