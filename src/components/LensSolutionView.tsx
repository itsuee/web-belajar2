import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';
import type { LensSolution, LensStep, StudyMood } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface LensSolutionViewProps {
  solution: LensSolution;
  mood?: StudyMood;
  onPracticeTopic: (topic: string) => void;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

function ensureFormulaMathDelimiters(rawFormula: string): string {
  const trimmed = rawFormula.trim();
  if (!trimmed || trimmed.includes('$')) return trimmed;
  if (
    /\\(?:frac|rightarrow|Rightarrow|Delta|sum|int|sqrt|cdot|times|ce)\b/.test(
      trimmed
    )
  ) {
    return `$$${trimmed}$$`;
  }
  return trimmed;
}

export function LensSolutionView({
  solution,
  mood = 'semangat',
  onPracticeTopic,
}: LensSolutionViewProps) {
  const [clarifiedMap, setClarifiedMap] = useState<Record<string, string>>({});
  const [clarifyingId, setClarifyingId] = useState<string | null>(null);
  const [clarifyErrors, setClarifyErrors] = useState<Record<string, string>>({});

  const lensSignature = `${solution.recognizedQuestion}::${solution.finalAnswer}`;
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setClarifiedMap({});
    setClarifyErrors({});
    setClarifyingId(null);

    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [lensSignature]);

  const handleClarifyStep = async (step: LensStep) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setClarifyingId(step.id);
    setClarifyErrors((prev) => {
      const next = { ...prev };
      delete next[step.id];
      return next;
    });

    try {
      const data = await postStudyApi<{ clearerLogic?: string }>(
        '/api/study/lens-clarify',
        {
          recognizedQuestion: solution.recognizedQuestion,
          stepTitle: step.stepTitle,
          currentLogic: clarifiedMap[step.id] ?? step.whyThisStep,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      if (!data.clearerLogic || !data.clearerLogic.trim()) {
        throw new Error('Belum bisa menyederhanakan logika langkah ini.');
      }

      setClarifiedMap((prev) => ({
        ...prev,
        [step.id]: data.clearerLogic!.trim(),
      }));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setClarifyErrors((prev) => ({
        ...prev,
        [step.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat penjelasan tambahan.',
      }));
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setClarifyingId(null);
      }
    }
  };

  return (
    <article className="space-y-6">
      {/* Header + Photo + Recognized Question */}
      <section className="spatial-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[var(--border-hairline)]">
          <p className="text-xs font-semibold tracking-wide text-[var(--accent-matcha)]">
            <MathText text={solution.subjectTag} />
          </p>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Hasil Lensa Soal
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {solution.imagePreviewUrl && (
            <div className="md:col-span-5 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-2.5">
              <img
                src={solution.imagePreviewUrl}
                alt="Foto soal yang sedang dibahas"
                className="w-full max-h-60 object-contain rounded-xl"
              />
            </div>
          )}

          <div
            className={`${
              solution.imagePreviewUrl ? 'md:col-span-7' : 'md:col-span-12'
            } space-y-2.5`}
          >
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Soal yang terbaca dari foto:
            </p>
            <div className="text-[16px] leading-[1.68] text-[var(--text-primary)] font-medium">
              <MathText text={solution.recognizedQuestion} />
            </div>
          </div>
        </div>

        {/* Final Answer Banner */}
        <div className="spatial-matcha-callout p-5 sm:p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3D684A]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jawaban Akhir</span>
          </div>
          <div className="font-serif text-lg sm:text-xl text-[var(--text-primary)] leading-relaxed">
            <MathText text={solution.finalAnswer} />
          </div>
        </div>
      </section>

      {/* Big-Picture Mental Logic BEFORE Formulas */}
      <section className="spatial-card rounded-3xl p-6 sm:p-7 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Peta Berpikir: Logika Inti Sebelum Mulai Menghitung</span>
        </div>
        <div className="max-w-[66ch] text-[15.5px] leading-[1.72] text-[var(--text-primary)]">
          <MathText text={solution.bigPictureLogic} />
        </div>
      </section>

      {/* Step-by-step Digestible Reasoning */}
      <section className="space-y-4">
        <h3 className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] tracking-[-0.015em]">
          Alur Pengerjaan Pelan-Pelan
        </h3>

        <div className="space-y-4">
          {(solution.steps ?? []).map((step, index) => {
            const clarified = clarifiedMap[step.id];
            const isClarifying = clarifyingId === step.id;
            const errMsg = clarifyErrors[step.id];

            return (
              <div
                key={step.id || index}
                className="spatial-card rounded-3xl p-5 sm:p-6 space-y-3.5"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-matcha)] tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h4 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                    <MathText text={step.stepTitle} />
                  </h4>
                </div>

                {step.formulaOrWork && step.formulaOrWork.trim().length > 0 && (
                  <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl px-4 py-3 text-[15px] text-[var(--text-primary)] overflow-x-auto">
                    <MathText
                      text={ensureFormulaMathDelimiters(step.formulaOrWork)}
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Kenapa langkah ini dilakukan?
                  </p>
                  <div className="max-w-[66ch] text-[15px] leading-[1.72] text-[var(--text-primary)]">
                    <MathText text={step.whyThisStep} />
                  </div>
                </div>

                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => void handleClarifyStep(step)}
                    disabled={isClarifying}
                    className="btn-spatial inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D684A] hover:text-[var(--text-primary)] bg-[#E8F0EA] hover:bg-[#DCE9DF] border border-[#4A7C59]/20 rounded-full min-h-[36px] px-4 py-1 cursor-pointer disabled:opacity-60"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {isClarifying
                        ? 'Menyusun penjelasan yang lebih pelan...'
                        : 'Masih bingung? Jelaskan logika bagian ini lebih pelan'}
                    </span>
                  </button>
                </div>

                {errMsg && (
                  <p role="alert" className="text-xs text-[#A64D37]">
                    {errMsg}
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {clarified && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 1.0, ease: EASE_FLUID }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 border-t border-[var(--border-hairline)] text-sm leading-relaxed text-[var(--text-primary)] max-w-[66ch]">
                        <p className="text-xs font-semibold text-[var(--accent-matcha)] mb-1">
                          Penjelasan versi lebih pelan:
                        </p>
                        <MathText text={clarified} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Analogy & Common Exam Pitfall */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="spatial-butter-callout p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6D22]">
            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Biar Nempel di Ingatan (Analogi)</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[var(--text-primary)]">
            <MathText text={solution.everydayAnalogy} />
          </div>
        </section>

        <section className="glass-warm-callout p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A64D37]">
            <AlertCircle
              className="w-4 h-4 shrink-0 text-[#D47259]"
              aria-hidden="true"
            />
            <span>Hati-hati Jebakan Soal Ini</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[var(--text-primary)]">
            <MathText text={solution.commonMistake} />
          </div>
        </section>
      </div>

      {/* Follow-up CTA */}
      {solution.studyTopicSuggestion && (
        <div className="spatial-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Mau sekalian latihan soal &amp; kartu hafalan tentang materi ini?
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Topik lanjutan: <MathText text={solution.studyTopicSuggestion} />
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPracticeTopic(solution.studyTopicSuggestion)}
            className="btn-spatial inline-flex items-center justify-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-full cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Pelajari &amp; Latihan Topik Ini</span>
          </button>
        </div>
      )}
    </article>
  );
}
