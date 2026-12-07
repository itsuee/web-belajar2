import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { VisualAnalogySpec, VisualSceneKind } from '../types/study';
import cellCityImg from '../assets/images/analogy_cell_city_1796485410334.jpg';
import everydayDeskImg from '../assets/images/analogy_everyday_desk_1796485411590.jpg';
import { MathText } from './MathText';

interface VisualAnalogyCardProps {
  analogy: VisualAnalogySpec;
  sceneKind: VisualSceneKind;
}

export function VisualAnalogyCard({
  analogy,
  sceneKind,
}: VisualAnalogyCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const src = sceneKind === 'cell_city' ? cellCityImg : everydayDeskImg;

  return (
    <section
      aria-label="Kartu Visual dan Foto Analogi"
      data-testid="visual-analogy-card"
      className="spatial-card rounded-3xl p-4 sm:p-5 space-y-3.5"
    >
      <div className="pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-matcha)]">
          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Visual Biar Kebayang</span>
        </div>
        <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] leading-snug mt-0.5">
          <MathText text={analogy.title} />
        </h3>
      </div>

      {/* Editorial Still-Life / Illustration Photo */}
      <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[#FAF9F5]">
        {imageFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-xs text-[var(--text-secondary)]">
            <ImageIcon
              className="w-6 h-6 text-[var(--accent-matcha)] mb-1.5"
              aria-hidden="true"
            />
            <span>{analogy.everydayScene}</span>
          </div>
        ) : (
          <img
            src={src}
            alt={analogy.everydayScene}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        <MathText text={analogy.caption} />
      </p>

      {/* Everyday ↔ Textbook Concept Callouts */}
      <div className="space-y-2">
        {analogy.callouts.slice(0, 4).map((item) => (
          <div
            key={item.id}
            className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-3"
          >
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                <MathText text={item.everydayPart} />
              </span>
              <span className="text-[#D47259] font-semibold" aria-hidden="true">
                ↔
              </span>
              <span className="font-semibold text-[var(--accent-matcha)]">
                <MathText text={item.textbookConcept} />
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)] mt-1">
              <MathText text={item.meaning} />
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
