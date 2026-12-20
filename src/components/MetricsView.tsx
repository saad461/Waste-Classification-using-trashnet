import React, { useState } from 'react';
import { CLASSIFICATION_REPORT } from '../types';

export default function MetricsView() {
  const [historyImgError, setHistoryImgError] = useState(false);
  const [matrixImgError, setMatrixImgError] = useState(false);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Model performance &amp; methodology</h1>
        <p className="text-base text-muted leading-relaxed">
          Evaluation metrics from the EfficientNetB3 transfer learning model trained across 50
          epochs in two stages (warmup and fine-tuning) on 14,000+ labeled waste images.
        </p>
      </div>

      {/* Headline Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-8 py-7 border-y border-line">
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">97.1%</p>
          <p className="text-sm text-muted mt-1">Training accuracy</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">96.9%</p>
          <p className="text-sm text-muted mt-1">Validation accuracy</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">0.96</p>
          <p className="text-sm text-muted mt-1">Macro F1-score</p>
        </div>
        <div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">300×300</p>
          <p className="text-sm text-muted mt-1">Input resolution (px)</p>
        </div>
      </section>

      {/* Real Evaluation Plots from /static/images/ */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <figure className="bg-surface border border-line rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Training history</h2>
            <p className="text-xs text-muted mt-0.5">
              Accuracy and loss curves across warmup and fine-tuning epochs.
            </p>
          </div>
          <div className="p-4 bg-white flex-1 flex items-center justify-center min-h-[260px]">
            {historyImgError ? (
              <p className="text-sm text-muted text-center px-6">
                Training history plot unavailable. Ensure static assets are present.
              </p>
            ) : (
              <img
                src="/static/images/training_history.png"
                alt="Training and validation accuracy and loss curves over 50 epochs"
                referrerPolicy="no-referrer"
                onError={() => setHistoryImgError(true)}
                className="w-full h-auto rounded object-contain"
              />
            )}
          </div>
        </figure>

        <figure className="bg-surface border border-line rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Confusion matrix</h2>
            <p className="text-xs text-muted mt-0.5">
              Predicted versus true labels across the 2,111-image test split.
            </p>
          </div>
          <div className="p-4 bg-white flex-1 flex items-center justify-center min-h-[260px]">
            {matrixImgError ? (
              <p className="text-sm text-muted text-center px-6">
                Confusion matrix plot unavailable. Ensure static assets are present.
              </p>
            ) : (
              <img
                src="/static/images/confusion_matrix.png"
                alt="Confusion matrix showing strong diagonal accuracy across all six waste classes"
                referrerPolicy="no-referrer"
                onError={() => setMatrixImgError(true)}
                className="w-full h-auto rounded object-contain"
              />
            )}
          </div>
        </figure>
      </section>

      {/* Classification Report Table */}
      <section className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">Classification report</h2>
            <p className="text-xs text-muted mt-0.5">
              Per-class precision, recall, F1-score, and sample support.
            </p>
          </div>
          <p className="text-xs text-muted font-mono tabular-nums">n = 2,111 test images</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-xs font-semibold text-muted">
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6 text-right">Precision</th>
                <th className="py-3 px-6 text-right">Recall</th>
                <th className="py-3 px-6 text-right">F1-score</th>
                <th className="py-3 px-6 text-right">Support</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {CLASSIFICATION_REPORT.map((row) => (
                <tr key={row.category} className="hover:bg-canvas/60 transition-colors">
                  <td className="py-3 px-6 font-medium text-ink">{row.category}</td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-ink">
                    {row.precision}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-ink">
                    {row.recall}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-ink">{row.f1}</td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-muted">
                    {row.support}
                  </td>
                </tr>
              ))}
              <tr className="bg-forest-soft/60 font-semibold">
                <td className="py-3 px-6 text-ink">Overall accuracy</td>
                <td className="py-3 px-6 text-right text-muted">—</td>
                <td className="py-3 px-6 text-right text-muted">—</td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-forest">0.96</td>
                <td className="py-3 px-6 text-right font-mono tabular-nums text-ink">2111</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Architecture Specs */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-2">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">Training specification</h2>
          <dl className="divide-y divide-line text-sm border-y border-line">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-muted">Backbone architecture</dt>
              <dd className="font-medium text-ink text-right">EfficientNetB3 (Transfer Learning)</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-muted">Classification head</dt>
              <dd className="font-medium text-ink text-right">Dense 512 → 256 → 6 (Softmax)</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-muted">Optimization</dt>
              <dd className="font-medium text-ink text-right">Adam with label smoothing</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-muted">Preprocessing</dt>
              <dd className="font-medium text-ink text-right">300×300 resize &amp; normalization</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">Project objectives</h2>
          <ul className="space-y-3 text-sm text-muted leading-relaxed border-y border-line py-3">
            <li className="flex gap-3">
              <span className="font-mono text-xs text-forest mt-0.5">01</span>
              <span>Automate material identification to reduce sorting errors and contamination.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs text-forest mt-0.5">02</span>
              <span>Apply data augmentation and regularization for reliable generalization.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs text-forest mt-0.5">03</span>
              <span>Deliver a responsive web interface with user history and admin verification.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs text-forest mt-0.5">04</span>
              <span>Provide actionable recycling tips paired with every predicted category.</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
