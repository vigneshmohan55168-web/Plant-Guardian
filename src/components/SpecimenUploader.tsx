import {
  Camera,
  Loader2,
  RotateCcw,
  ScanLine,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { type DragEvent, useEffect, useRef, useState } from 'react';
import { formatFileSize, type PreparedLeafImage } from '../utils/imagePrep';

interface SpecimenUploaderProps {
  preparedImage: PreparedLeafImage | null;
  plantHint: string;
  onPlantHintChange: (value: string) => void;
  onFileSelected: (file: File) => void;
  onAnalyze: () => void;
  onClearImage: () => void;
  isAnalyzing: boolean;
  isPreparingImage: boolean;
  uploadInputRef: React.RefObject<HTMLInputElement | null>;
}

const ANALYSIS_STAGES = [
  'Checking image focus and leaf clarity…',
  'Identifying likely plant species…',
  'Inspecting leaf spots, margins, and veins…',
  'Compiling causes and protection plan…',
];

export function SpecimenUploader({
  preparedImage,
  plantHint,
  onPlantHintChange,
  onFileSelected,
  onAnalyze,
  onClearImage,
  isAnalyzing,
  isPreparingImage,
  uploadInputRef,
}: SpecimenUploaderProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStageIndex((prev) =>
        prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 1600);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    setIsZoomed(false);
  }, [preparedImage?.previewUrl]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isAnalyzing) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      onFileSelected(droppedFile);
    }
  };

  return (
    <section
      aria-label="Leaf photograph upload and preview"
      className="flex flex-col rounded-2xl border border-[#D8E2D6] bg-white p-5 sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-lg font-semibold text-[#112117]">
          Leaf Specimen Input
        </h2>
        <span className="text-xs font-mono text-[#52695A] shrink-0">
          JPG · PNG · WebP · HEIC
        </span>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />

      {!preparedImage ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-12 text-center transition-colors ${
            isDragging
              ? 'border-[#166534] bg-[#EDF5EE]'
              : 'border-[#B8CBB9] bg-[#F7FAF6] hover:border-[#7EA684]'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E5EFE4] text-[#166534]">
            {isPreparingImage ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-6 w-6" aria-hidden="true" />
            )}
          </div>

          <p className="mt-4 text-base font-semibold text-[#112117]">
            {isPreparingImage
              ? 'Preparing your leaf photograph…'
              : 'Drop a leaf photo here, or choose from device'}
          </p>
          <p className="mt-1.5 max-w-sm text-sm text-[#4E6154]">
            Works with houseplants, vegetables, fruit trees, flowers, herbs, and field crops.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isPreparingImage}
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Choose Photo</span>
            </button>

            <button
              type="button"
              disabled={isPreparingImage}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C6D5C4] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B3324] hover:bg-[#F3F7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Take Photo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col">
          {/* Specimen Image Preview Stage */}
          <div className="relative overflow-hidden rounded-xl border border-[#D8E2D6] bg-[#EDF2EC]">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img
                src={preparedImage.previewUrl}
                alt={`Uploaded leaf preview: ${preparedImage.fileName}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-contain transition-transform duration-200 ${
                  isZoomed ? 'scale-[1.75] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
                onClick={() => !isAnalyzing && setIsZoomed((z) => !z)}
              />
            </div>

            {/* Botanical Scan Overlay During Live AI Analysis */}
            {isAnalyzing && (
              <div
                className="pointer-events-none absolute inset-0 bg-[#0D2114]/35 backdrop-blur-[1px]"
                aria-live="polite"
              >
                <div className="animate-leaf-scan h-10 w-full bg-gradient-to-b from-transparent via-[#4ADE80]/40 to-transparent border-b-2 border-[#4ADE80]" />
                <div className="absolute inset-x-3 bottom-3 rounded-lg bg-[#0D2114]/90 px-3.5 py-2.5 text-white">
                  <div className="flex items-center gap-2.5">
                    <ScanLine
                      className="h-4 w-4 shrink-0 text-[#4ADE80]"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium">
                      {ANALYSIS_STAGES[stageIndex]}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Preview Toolbar Overlay */}
            {!isAnalyzing && (
              <div className="no-print absolute right-2.5 top-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsZoomed((z) => !z)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#112117]/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#112117] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isZoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset Zoom</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect 1.75x</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Unboxed Metadata Line (Zero Pills) */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-[#4E6154]">
            <span className="truncate max-w-[260px]" title={preparedImage.fileName}>
              {preparedImage.fileName}
            </span>
            <span>
              {preparedImage.width > 0
                ? `${preparedImage.width} × ${preparedImage.height} px · `
                : ''}
              {formatFileSize(preparedImage.byteSize)}
            </span>
          </div>

          {/* Optional Plant Context Hint */}
          <div className="no-print mt-4">
            <label
              htmlFor="plant-hint-input"
              className="block text-xs font-semibold text-[#2E4235]"
            >
              Optional plant note (helps if leaf looks similar to other plants)
            </label>
            <input
              id="plant-hint-input"
              type="text"
              maxLength={200}
              disabled={isAnalyzing}
              value={plantHint}
              onChange={(e) => onPlantHintChange(e.target.value)}
              placeholder="e.g., Backyard apple tree, indoor monstera, potted basil"
              className="mt-1.5 w-full rounded-lg border border-[#CED9CC] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#112117] placeholder:text-[#7A8D80] focus:border-[#166534] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]/20 disabled:opacity-60"
            />
          </div>

          {/* Primary Action Bar */}
          <div className="no-print mt-4 flex flex-col gap-2.5 sm:flex-row">
            {preparedImage.base64 ? (
              <button
                type="button"
                disabled={isAnalyzing || isPreparingImage}
                onClick={onAnalyze}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Analyzing Leaf…</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Analyze Leaf</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={isPreparingImage}
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Upload New Leaf Photo</span>
              </button>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onClearImage}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#C6D5C4] bg-white px-4 py-2.5 text-sm font-medium text-[#2E4235] hover:bg-[#F3F7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Change Photo</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
