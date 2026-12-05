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

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

function ensureFormulaMathDelimiters(rawFormula: string): string {
  const trimmed = rawFormula.trim();
  if (!trimmed || trimmed.includes('$')) return trimmed;
  if (/\\(?:frac|rightarrow|Rightarrow|Delta|sum|int|sqrt|cdot|times|ce)\b/.test(trimmed)) {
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
    <article className="space-y-7">
      {/* Header + Photo + Recognized Question */}
      <section className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5D6D3]">
          <p className="text-xs font-semibold tracking-wide text-[#B36274]">
            <MathText text={solution.subjectTag} />
          </p>
          <span className="text-xs text-[#756769]">
            Hasil Lensa Soal
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {solution.imagePreviewUrl && (
            <div className="md:col-span-5 bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-2.5">
              <img
                src={solution.imagePreviewUrl}
                alt="Foto soal yang sedang dibahas"
                className="w-full max-h-60 object-contain rounded-lg"
              />
            </div>
          )}

          <div
            className={`${
              solution.imagePreviewUrl ? 'md:col-span-7' : 'md:col-span-12'
            } space-y-3`}
          >
            <p className="text-xs font-medium text-[#756769]">
              Soal yang terbaca dari foto:
            </p>
            <div className="text-[15.5px] sm:text-base leading-relaxed text-[#2D2627] font-medium">
              <MathText text={solution.recognizedQuestion} />
            </div>
          </div>
        </div>

        {/* Final Answer Banner */}
        <div className="bg-[#FFFDFB] border border-[#B36274]/45 rounded-xl p-5 sm:p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B36274]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jawaban Akhir</span>
          </div>
          <div className="font-serif text-lg sm:text-xl text-[#2D2627] leading-relaxed">
            <MathText text={solution.finalAnswer} />
          </div>
        </div>
      </section>

      {/* Big-Picture Mental Logic BEFORE Formulas */}
      <section className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-6 sm:p-7 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#B36274]">
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Peta Berpikir: Logika Inti Sebelum Mulai Menghitung</span>
        </div>
        <div className="max-w-prose text-[15px] sm:text-[15.5px] leading-[1.78] text-[#2D2627]">
          <MathText text={solution.bigPictureLogic} />
        </div>
      </section>

      {/* Step-by-step Digestible Reasoning */}
      <section className="space-y-4">
        <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#2D2627]">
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
                className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-3.5"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#B36274] tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h4 className="font-serif text-lg font-medium text-[#2D2627]">
                    <MathText text={step.stepTitle} />
                  </h4>
                </div>

                {step.formulaOrWork && step.formulaOrWork.trim().length > 0 && (
                  <div className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-4 py-3 text-[15px] text-[#2D2627] overflow-x-auto">
                    <MathText text={ensureFormulaMathDelimiters(step.formulaOrWork)} />
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#756769]">
                    Kenapa langkah ini dilakukan?
                  </p>
                  <div className="text-[14.5px] sm:text-[15px] leading-[1.75] text-[#2D2627]">
                    <MathText text={step.whyThisStep} />
                  </div>
                </div>

                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleClarifyStep(step)}
                    disabled={isClarifying}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B36274] hover:text-[#9E5162] underline underline-offset-4 decoration-[#B36274]/40 transition-colors duration-250 cursor-pointer disabled:opacity-60"
                  >
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isClarifying
                        ? 'Menyusun penjelasan yang lebih pelan...'
                        : 'Masih bingung? Jelaskan logika bagian ini lebih pelan'}
                    </span>
                  </button>
                </div>

                {errMsg && (
                  <p role="alert" className="text-xs text-[#9E5162]">
                    {errMsg}
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {clarified && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, ease: EASE_CALM }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 border-t border-[#E5D6D3] text-sm leading-relaxed text-[#2D2627]">
                        <p className="text-xs font-semibold text-[#B36274] mb-1">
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
        <section className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B36274]">
            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Biar Nempel di Ingatan (Analogi)</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[#2D2627]">
            <MathText text={solution.everydayAnalogy} />
          </div>
        </section>

        <section className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9E5162]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Hati-hati Jebakan Soal Ini</span>
          </div>
          <div className="text-[14.5px] leading-relaxed text-[#2D2627]">
            <MathText text={solution.commonMistake} />
          </div>
        </section>
      </div>

      {/* Follow-up CTA to turn scanned problem into full study deck */}
      {solution.studyTopicSuggestion && (
        <div className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#2D2627]">
              Mau sekalian latihan soal &amp; kartu hafalan tentang materi ini?
            </p>
            <p className="text-xs text-[#756769]">
              Topik lanjutan: <MathText text={solution.studyTopicSuggestion} />
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPracticeTopic(solution.studyTopicSuggestion)}
            className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Pelajari &amp; Latihan Topik Ini</span>
          </button>
        </div>
      )}
    </article>
  );
}
