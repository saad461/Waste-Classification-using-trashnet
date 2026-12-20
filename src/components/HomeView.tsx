import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import heroImage from '../assets/images/hero_waste_sorting_1797765653399.jpg';
import { CATEGORY_SUMMARY, WASTE_CATEGORIES, type ViewRoute } from '../types';

interface HomeViewProps {
  onNavigate: (view: ViewRoute) => void;
}

export default function HomeView({ onNavigate }: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Hero Split */}
      <section className="py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-xs font-medium text-forest">
            EfficientNetB3 · Six-category sorting
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.12]">
            Automated waste classification for cleaner recycling.
          </h1>
          <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl">
            Upload a photo to identify cardboard, glass, metal, paper, plastic, or general waste
            with confidence scoring and practical disposal instructions.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('classifier')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-forest rounded-lg hover:bg-forest-hover transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span>Open classifier</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('metrics')}
              className="inline-flex items-center px-4 py-3 text-sm font-medium text-ink hover:text-forest transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              View model metrics
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-line bg-surface">
            {imgFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-forest-soft">
                <p className="text-sm font-semibold text-ink">Sorted recyclable materials</p>
                <p className="text-xs text-muted mt-1">
                  Cardboard · Glass · Metal · Paper · Plastic · Trash
                </p>
              </div>
            ) : (
              <img
                src={heroImage}
                alt="Sorted recyclable items including a clear glass bottle, crushed aluminum can, folded cardboard, paper stack, and plastic bottle on a clean stone surface"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        </div>
      </section>

      {/* Full-width Metric Strip */}
      <section className="py-8 border-y border-line grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">97.1%</p>
          <p className="text-sm text-muted mt-1">Training accuracy</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">96.9%</p>
          <p className="text-sm text-muted mt-1">Validation accuracy</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">2,111</p>
          <p className="text-sm text-muted mt-1">Evaluation samples</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">14,000+</p>
          <p className="text-sm text-muted mt-1">Dataset images</p>
        </div>
      </section>

      {/* Three Concise Workflow Columns */}
      <section className="py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-2.5">
          <p className="font-mono text-xs font-medium text-muted">01</p>
          <h2 className="text-lg font-semibold text-ink">Image upload &amp; preprocessing</h2>
          <p className="text-sm text-muted leading-relaxed">
            Accepts PNG, JPG, and JPEG images. Inputs are resized to 300×300 pixels and normalized
            to match the EfficientNetB3 training pipeline.
          </p>
        </div>
        <div className="space-y-2.5">
          <p className="font-mono text-xs font-medium text-muted">02</p>
          <h2 className="text-lg font-semibold text-ink">Confidence-gated prediction</h2>
          <p className="text-sm text-muted leading-relaxed">
            Returns full class probabilities across all six categories and applies a 50% minimum
            threshold to flag ambiguous or non-waste uploads.
          </p>
        </div>
        <div className="space-y-2.5">
          <p className="font-mono text-xs font-medium text-muted">03</p>
          <h2 className="text-lg font-semibold text-ink">Audit trail &amp; feedback loop</h2>
          <p className="text-sm text-muted leading-relaxed">
            Every classification is logged for personal tracking. Administrators can verify
            predictions and export records to CSV for review.
          </p>
        </div>
      </section>

      {/* Supported Categories */}
      <section className="pb-16 pt-4 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pt-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">Supported categories</h2>
            <p className="text-sm text-muted mt-1">
              Trained on the TrashNet standard directory structure.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('classifier')}
            className="text-sm font-medium text-forest hover:text-forest-hover transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Test a sample item →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-line">
          {WASTE_CATEGORIES.map((category) => (
            <div
              key={category}
              className="p-6 bg-surface border-r border-b border-line flex flex-col justify-between gap-1.5"
            >
              <h3 className="text-base font-semibold text-ink">{category}</h3>
              <p className="text-sm text-muted">{CATEGORY_SUMMARY[category]}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
