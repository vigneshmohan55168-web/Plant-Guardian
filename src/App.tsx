/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { DiagnosticReport } from './components/DiagnosticReport';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  type ExampleLeafSpecimen,
  ExampleLeavesStrip,
} from './components/ExampleLeavesStrip';
import { PhotoGuideAndHistory } from './components/PhotoGuideAndHistory';
import { SpecimenUploader } from './components/SpecimenUploader';
import { TopBar } from './components/TopBar';
import type {
  LeafAnalysisResult,
  SavedScanEntry,
} from './types/plantDiagnosis';
import {
  prepareLeafFile,
  prepareSampleImageFromUrl,
  type PreparedLeafImage,
} from './utils/imagePrep';
import {
  filterValidSavedHistory,
  sanitizeAnalysisResult,
} from './utils/validateResult';

const HISTORY_STORAGE_KEY = 'plant_guardian_recent_scans_v1';
const MAX_HISTORY_ITEMS = 8;
const CLIENT_TIMEOUT_MS = 95000;

function loadSavedHistory(): SavedScanEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return filterValidSavedHistory(parsed);
  } catch {
    return [];
  }
}

export default function App() {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [preparedImage, setPreparedImage] = useState<PreparedLeafImage | null>(
    null
  );
  const [plantHint, setPlantHint] = useState('');
  const [activeExampleId, setActiveExampleId] = useState<string | null>(null);

  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LeafAnalysisResult | null>(null);
  const [history, setHistory] = useState<SavedScanEntry[]>(() =>
    loadSavedHistory()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  const runLiveAnalysis = useCallback(
    async (imageToAnalyze: PreparedLeafImage, hintText: string) => {
      if (!imageToAnalyze?.base64) {
        setError('No encoded leaf image was found. Please re-upload your photo.');
        setResult(null);
        return;
      }

      setIsAnalyzing(true);
      setError(null);
      setResult(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        CLIENT_TIMEOUT_MS
      );

      try {
        const response = await fetch('/api/analyze-leaf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          signal: controller.signal,
          body: JSON.stringify({
            imageBase64: imageToAnalyze.base64,
            mimeType: imageToAnalyze.mimeType,
            plantHint: hintText.trim() || undefined,
          }),
        });

        const rawText = await response.text();
        let payload: unknown = null;
        if (rawText.trim().length > 0) {
          try {
            payload = JSON.parse(rawText);
          } catch {
            payload = null;
          }
        }

        if (!response.ok) {
          const serverError =
            payload &&
            typeof payload === 'object' &&
            'error' in payload &&
            typeof (payload as { error?: unknown }).error === 'string'
              ? (payload as { error: string }).error
              : `Analysis request failed (HTTP ${response.status}). Please try again.`;
          throw new Error(serverError);
        }

        if (payload === null) {
          const trimmed = rawText.trim();
          if (trimmed.startsWith('<')) {
            throw new Error(
              `The backend API route returned an HTML page (HTTP ${response.status}) instead of JSON. Please refresh and try again.`
            );
          }
          throw new Error(
            `The server returned an empty response (HTTP ${response.status}). Please try again.`
          );
        }

        const analysis = sanitizeAnalysisResult(payload);
        setResult(analysis);
        setError(null);

        const newEntry: SavedScanEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          thumbnailDataUrl: imageToAnalyze.thumbnailDataUrl,
          fileName: imageToAnalyze.fileName,
          plantHint: hintText.trim() || undefined,
          result: analysis,
        };

        setHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      } catch (err: unknown) {
        const isAbort =
          err instanceof DOMException && err.name === 'AbortError';
        const message = isAbort
          ? 'The analysis request timed out while waiting for the server. Please try again.'
          : err instanceof Error && err.message
          ? err.message
          : 'Failed to connect to the plant analysis service. Please try again.';
        setError(message);
        setResult(null);
      } finally {
        window.clearTimeout(timeoutId);
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleFileSelected = async (file: File) => {
    setError(null);
    setResult(null);
    setActiveExampleId(null);
    setIsPreparingImage(true);

    try {
      const prepared = await prepareLeafFile(file);
      setPreparedImage(prepared);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not load that image file. Please try a JPG or PNG photo.';
      setError(message);
      setPreparedImage(null);
    } finally {
      setIsPreparingImage(false);
    }
  };

  const handleSelectExample = async (specimen: ExampleLeafSpecimen) => {
    if (isAnalyzing || isPreparingImage) return;

    setError(null);
    setResult(null);
    setActiveExampleId(specimen.id);
    setPlantHint(specimen.speciesHint);
    setIsPreparingImage(true);

    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      const prepared = await prepareSampleImageFromUrl(
        specimen.imageUrl,
        specimen.fileName
      );
      setPreparedImage(prepared);
      setIsPreparingImage(false);
      await runLiveAnalysis(prepared, specimen.speciesHint);
    } catch (err: unknown) {
      setIsPreparingImage(false);
      const message =
        err instanceof Error
          ? err.message
          : 'Could not load the example leaf image.';
      setError(message);
    }
  };

  const handleAnalyzeClick = () => {
    if (!preparedImage || isAnalyzing) return;
    runLiveAnalysis(preparedImage, plantHint);
  };

  const handleClearImage = () => {
    setPreparedImage(null);
    setResult(null);
    setError(null);
    setActiveExampleId(null);
    setPlantHint('');
  };

  const handleUploadTrigger = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    uploadInputRef.current?.click();
  };

  const handleSelectHistory = (entry: SavedScanEntry) => {
    setError(null);
    setResult(entry.result);
    setPlantHint(entry.plantHint || '');
    setActiveExampleId(null);
    if (entry.thumbnailDataUrl) {
      setPreparedImage({
        previewUrl: entry.thumbnailDataUrl,
        base64: '',
        mimeType: 'image/jpeg',
        fileName: entry.fileName,
        width: 0,
        height: 0,
        byteSize: 0,
        thumbnailDataUrl: entry.thumbnailDataUrl,
      });
    }
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <ErrorBoundary
      title="PLANT GUARDIAN Display Recovery"
      onReset={handleClearImage}
    >
      <div id="top" className="min-h-screen flex flex-col bg-[#F5F7F4] text-[#112117]">
        <TopBar onUploadClick={handleUploadTrigger} recentCount={history.length} />

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          {/* Botanical Diagnostic Header */}
          <div id="diagnose" className="no-print mb-7 max-w-3xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#112117] sm:text-4xl text-balance">
              Identify leaf diseases and protect your plants
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-[#475C4E]">
              Upload a clear leaf photograph from your laptop or phone. Gemini AI inspects species traits, healthy or diseased tissue, and gives practical care recommendations without guessing on blurry images.
            </p>
          </div>

          {/* Main 2-Column Botanical Diagnostic Workspace */}
          <div
            ref={workspaceRef}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <SpecimenUploader
                preparedImage={preparedImage}
                plantHint={plantHint}
                onPlantHintChange={setPlantHint}
                onFileSelected={handleFileSelected}
                onAnalyze={handleAnalyzeClick}
                onClearImage={handleClearImage}
                isAnalyzing={isAnalyzing}
                isPreparingImage={isPreparingImage}
                uploadInputRef={uploadInputRef}
              />
            </div>

            <div className="lg:col-span-7">
              <ErrorBoundary
                key={result?.analyzedAt || error || 'empty'}
                title="Unable to Render Diagnostic Report"
                onReset={() => {
                  setResult(null);
                  setError('The result panel encountered an issue. Please click Try Analysis Again.');
                }}
              >
                <DiagnosticReport
                  result={result}
                  isAnalyzing={isAnalyzing}
                  error={error}
                  onRetry={handleAnalyzeClick}
                  onUploadDifferent={handleUploadTrigger}
                  hasImageLoaded={Boolean(preparedImage?.base64)}
                />
              </ErrorBoundary>
            </div>
          </div>

          <ExampleLeavesStrip
            onSelectExample={handleSelectExample}
            disabled={isAnalyzing || isPreparingImage}
            activeExampleId={activeExampleId}
          />

          <PhotoGuideAndHistory
            history={history}
            onSelectHistory={handleSelectHistory}
            onClearHistory={() => setHistory([])}
          />
        </main>

        <footer className="no-print border-t border-[#D8E2D6] bg-white">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-5 text-xs text-[#52695A] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span className="font-semibold text-[#1E3526]">PLANT GUARDIAN</span>
            <span>
              AI-assisted leaf pathology guidance. For severe crop outbreaks or commercial treatments, consult your local agricultural extension service.
            </span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
