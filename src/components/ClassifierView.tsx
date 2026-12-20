import React, { useState, useRef, useEffect } from 'react';
import { Upload, X, Check, AlertCircle } from 'lucide-react';
import {
  WASTE_CATEGORIES,
  type AuthUser,
  type ClassificationResult,
  type WasteCategory,
} from '../types';

interface ClassifierViewProps {
  user: AuthUser | null;
  onClassified: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const SAMPLE_ITEMS: Array<{ category: WasteCategory; file: string; hint: string }> = [
  { category: 'Cardboard', file: 'cardboard_box_sample.jpg', hint: 'Flattened box' },
  { category: 'Glass', file: 'glass_bottle_sample.jpg', hint: 'Clear jar' },
  { category: 'Metal', file: 'aluminum_can_sample.jpg', hint: 'Soda can' },
  { category: 'Paper', file: 'paper_sheet_sample.jpg', hint: 'Office sheet' },
  { category: 'Plastic', file: 'plastic_bottle_sample.jpg', hint: 'PET bottle' },
  { category: 'Trash', file: 'foam_trash_sample.jpg', hint: 'Foam lid' },
];

export default function ClassifierView({ user, onClassified, onNotify }: ClassifierViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sampleSelection, setSampleSelection] = useState<{
    category: WasteCategory;
    file: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [feedbackSent, setFeedbackSent] = useState<'Correct' | 'Incorrect' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndLoadFile = (file: File) => {
    setErrorMsg(null);
    const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowed.includes(file.type) && !/\.(png|jpe?g)$/i.test(file.name)) {
      setErrorMsg('Please upload a PNG, JPG, or JPEG image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image size must be 10 MB or smaller.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setSampleSelection(null);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setFeedbackSent(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const handleSelectSample = (sample: { category: WasteCategory; file: string }) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setErrorMsg(null);
    setSampleSelection(sample);
    setResult(null);
    setFeedbackSent(null);
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setSampleSelection(null);
    setResult(null);
    setFeedbackSent(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!selectedFile && !sampleSelection) {
      setErrorMsg('Select an image file or choose a sample item first.');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    setFeedbackSent(null);

    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: selectedFile ? selectedFile.name : sampleSelection?.file,
          sampleCategory: sampleSelection?.category,
          user_id: user?.id ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Classification failed.');
      }
      setResult(data as ClassificationResult);
      onClassified();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to classify image.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFeedback = async (value: 'Correct' | 'Incorrect') => {
    if (!result) return;
    try {
      const res = await fetch(`/api/admin/feedback/${result.log_id}/${value}`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to record feedback.');
      setFeedbackSent(value);
      onClassified();
      onNotify(`Marked prediction as ${value.toLowerCase()}.`, 'success');
    } catch {
      onNotify('Could not save feedback.', 'error');
    }
  };

  const hasSelection = Boolean(selectedFile || sampleSelection);

  const sortedScores = result
    ? [...WASTE_CATEGORIES]
        .map((label) => ({ label, score: Number(result.all_scores[label] ?? 0) }))
        .sort((a, b) => b.score - a.score)
    : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Waste classifier</h1>
        <p className="text-base text-muted">
          Upload an image or test a sample material to inspect class probabilities and recycling
          instructions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input Panel */}
        <section className="lg:col-span-6 bg-surface border border-line rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Image input</h2>
            {hasSelection && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload waste image"
            className={`relative rounded-lg border border-dashed transition-colors duration-150 cursor-pointer min-h-[240px] flex flex-col items-center justify-center p-6 text-center ${
              isDragging
                ? 'border-forest bg-forest-soft'
                : 'border-line bg-canvas hover:border-forest/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3 w-full">
                <img
                  src={previewUrl}
                  alt="Selected waste upload preview"
                  className="max-h-52 mx-auto rounded-md object-contain"
                />
                <p className="text-xs text-muted font-mono truncate max-w-full px-2">
                  {selectedFile?.name}
                </p>
              </div>
            ) : sampleSelection ? (
              <div className="space-y-2 py-4">
                <p className="text-xs font-medium text-forest">Sample selected</p>
                <p className="text-xl font-semibold text-ink">{sampleSelection.category}</p>
                <p className="text-xs text-muted font-mono">{sampleSelection.file}</p>
                <p className="text-xs text-muted pt-2">Click to upload your own photo instead</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <Upload className="w-6 h-6 text-muted mx-auto" />
                <p className="text-sm font-medium text-ink">
                  Drop an image here, or click to browse
                </p>
                <p className="text-xs text-muted">PNG, JPG, or JPEG · Maximum 10 MB</p>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!hasSelection || isAnalyzing}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover disabled:bg-line disabled:text-muted disabled:cursor-not-allowed transition-colors duration-150"
          >
            {isAnalyzing ? 'Classifying…' : 'Classify image'}
          </button>

          {/* Sample Selector */}
          <div className="pt-5 border-t border-line space-y-3">
            <p className="text-xs font-medium text-muted">Quick test samples</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SAMPLE_ITEMS.map((sample) => {
                const isSelected = sampleSelection?.category === sample.category;
                return (
                  <button
                    key={sample.category}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`px-3 py-2 rounded-lg text-left border transition-colors duration-150 ${
                      isSelected
                        ? 'border-forest bg-forest-soft text-ink'
                        : 'border-line bg-surface hover:bg-canvas text-ink'
                    }`}
                  >
                    <p className="text-xs font-semibold">{sample.category}</p>
                    <p className="text-[11px] text-muted truncate">{sample.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Results Panel */}
        <section className="lg:col-span-6 bg-surface border border-line rounded-xl p-6 flex flex-col min-h-[420px]">
          <div className="flex items-center justify-between pb-4 border-b border-line">
            <h2 className="text-sm font-semibold text-ink">Classification output</h2>
            {result && (
              <span className="text-xs text-muted font-mono tabular-nums">
                Log #{result.log_id}
              </span>
            )}
          </div>

          {isAnalyzing ? (
            <div className="flex-1 flex flex-col justify-center space-y-5 py-8">
              <div className="h-8 w-40 bg-canvas rounded animate-pulse" />
              <div className="h-16 w-full bg-canvas rounded animate-pulse" />
              <div className="space-y-3 pt-2">
                {WASTE_CATEGORIES.map((c) => (
                  <div key={c} className="h-3 w-full bg-canvas rounded animate-pulse" />
                ))}
              </div>
            </div>
          ) : result ? (
            <div className="flex-1 flex flex-col justify-between pt-5 space-y-6">
              <div className="space-y-6">
                {/* Primary prediction */}
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-xs text-muted">Predicted category</p>
                    <p className="text-3xl font-bold tracking-tight text-ink mt-1">
                      {result.label}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Confidence</p>
                    <p className="font-mono text-2xl font-semibold text-forest tabular-nums mt-1">
                      {result.confidence_label}
                    </p>
                  </div>
                </div>

                {/* Disposal guidance */}
                <div className="py-4 border-y border-line space-y-1.5">
                  <p className="text-xs font-medium text-muted">Disposal guidance</p>
                  <p className="text-sm text-ink leading-relaxed">{result.tip}</p>
                </div>

                {/* Class probabilities */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted">Class probability breakdown</p>
                  <div className="space-y-2.5">
                    {sortedScores.map(({ label, score }) => {
                      const pct = Math.max(0, Math.min(100, score * 100));
                      const isTop = label === result.label;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className={isTop ? 'font-semibold text-ink' : 'text-muted'}>
                              {label}
                            </span>
                            <span className="font-mono tabular-nums text-ink">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isTop ? 'bg-forest' : 'bg-line'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Feedback confirmation */}
              <div className="pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  {feedbackSent
                    ? `Feedback recorded: ${feedbackSent}`
                    : 'Was this classification accurate?'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback('Correct')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      feedbackSent === 'Correct'
                        ? 'border-forest bg-forest-soft text-forest'
                        : 'border-line bg-surface text-ink hover:bg-canvas'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Correct</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback('Incorrect')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      feedbackSent === 'Incorrect'
                        ? 'border-red-600 bg-red-50 text-red-700'
                        : 'border-line bg-surface text-ink hover:bg-canvas'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Incorrect</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-6 space-y-2">
              <p className="text-sm font-medium text-ink">No prediction yet</p>
              <p className="text-xs text-muted max-w-xs leading-relaxed">
                Upload a photo or select a sample item on the left, then click Classify image to
                view results.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
