import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  HelpCircle,
  Lock,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { QuizQuestion, StudyMood } from '../types/study';
import { calculateQuizScore, lockMcqSelection } from '../utils/studyLogic';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface PracticeQuizTabProps {
  topic: string;
  questions: QuizQuestion[];
  lessonKey: string;
  mood?: StudyMood;
  onRegenerateQuiz: () => void;
  isRegeneratingQuiz: boolean;
  onQuizComplete?: () => void;
  onProgressChange?: (
    answeredCount: number,
    totalCount: number,
    isComplete: boolean
  ) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function PracticeQuizTab({
  topic,
  questions,
  lessonKey,
  mood = 'semangat',
  onRegenerateQuiz,
  isRegeneratingQuiz,
  onQuizComplete,
  onProgressChange,
}: PracticeQuizTabProps) {
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>({});
  const [shortUnderstandingMap, setShortUnderstandingMap] = useState<
    Record<string, boolean>
  >({});
  const [clarifiedMap, setClarifiedMap] = useState<Record<string, string>>({});
  const [clarifyingId, setClarifyingId] = useState<string | null>(null);
  const [clarifyErrorMap, setClarifyErrorMap] = useState<
    Record<string, string>
  >({});

  const clarifyAbortRef = useRef<AbortController | null>(null);
  const scoreCelebratedRef = useRef(false);

  useEffect(() => {
    setMcqSelections({});
    setShortUnderstandingMap({});
    setClarifiedMap({});
    setClarifyErrorMap({});
    setClarifyingId(null);
    scoreCelebratedRef.current = false;

    return () => {
      clarifyAbortRef.current?.abort();
      clarifyAbortRef.current = null;
    };
  }, [lessonKey, questions]);

  const {
    correctCount,
    totalQuestions,
    answeredCount,
    scoreOutOf100,
    isComplete,
    isPerfect,
  } = calculateQuizScore({
    questions,
    mcqSelections,
    shortUnderstandingMap,
  });

  useEffect(() => {
    onProgressChange?.(answeredCount, totalQuestions, isComplete);
  }, [answeredCount, totalQuestions, isComplete, onProgressChange]);

  useEffect(() => {
    if (isComplete && !scoreCelebratedRef.current) {
      scoreCelebratedRef.current = true;
      onQuizComplete?.();
    }
  }, [isComplete, onQuizComplete]);

  if (!questions || questions.length === 0) {
    return (
      <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-3xl p-8 text-center text-sm text-[var(--text-secondary)]">
        Belum ada latihan soal untuk materi ini.
      </div>
    );
  }

  const handleSelectOption = (qId: string, optIdx: number) => {
    setMcqSelections((prev) => lockMcqSelection(prev, qId, optIdx));
  };

  const handleResetQuiz = () => {
    setMcqSelections({});
    setShortUnderstandingMap({});
    setClarifiedMap({});
    setClarifyErrorMap({});
    scoreCelebratedRef.current = false;
  };

  const handleExplainDeeper = async (q: QuizQuestion) => {
    clarifyAbortRef.current?.abort();
    const controller = new AbortController();
    clarifyAbortRef.current = controller;

    setClarifyingId(q.id);
    setClarifyErrorMap((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const correctOptionText =
        q.type === 'mcq' && q.options && typeof q.correctIndex === 'number'
          ? q.options[q.correctIndex] ?? ''
          : q.sampleAnswer ?? '';

      const data = await postStudyApi<{
        simplifiedText?: string;
        simplifiedExplanation?: string;
      }>(
        '/api/study/simplify',
        {
          topic,
          question: q.question,
          correctAnswer: correctOptionText,
          previousExplanation: q.explanation,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      const text = (data.simplifiedText ?? data.simplifiedExplanation ?? '').trim();
      if (!text) {
        throw new Error('Belum bisa membuat penjelasan tambahan.');
      }

      setClarifiedMap((prev) => ({
        ...prev,
        [q.id]: text,
      }));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setClarifyErrorMap((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat penjelasan lebih pelan.',
      }));
    } finally {
      if (clarifyAbortRef.current === controller) {
        clarifyAbortRef.current = null;
        setClarifyingId(null);
      }
    }
  };

  const scoreMessage = isPerfect
    ? 'Luar biasa! Nilai sempurna 100 — kamu benar-benar menguasai konsep ini!'
    : scoreOutOf100 >= 80
    ? 'Hebat sekali! Pemahamanmu sudah sangat kuat dan siap menghadapi ujian.'
    : scoreOutOf100 >= 60
    ? 'Bagus! Tinggal ulas sebentar bagian yang masih kurang tepat ya.'
    : 'Tidak apa-apa, belajar itu pelan-pelan. Yuk baca lagi pembahasan di atas lalu coba ulang!';

  return (
    <div className="space-y-6">
      {/* Sticky Progress Header */}
      <div className="lg:sticky lg:top-4 z-20 bg-[#FAF9F5]/95 backdrop-blur-sm border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_6px_18px_-8px_rgba(31,36,33,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-serif text-lg font-medium text-[var(--text-primary)]">
              Latihan Pemahaman ({totalQuestions} Soal)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Jawaban yang sudah dipilih terkunci agar melatih ketelitian sebelum ujian.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="quiz-progress-counter"
              className="font-mono text-xs font-semibold text-[#3D684A] bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full px-3 py-1 tabular-nums"
            >
              {answeredCount} / {totalQuestions} terjawab
            </span>

            {answeredCount > 0 && (
              <button
                type="button"
                onClick={handleResetQuiz}
                className="btn-spatial inline-flex items-center gap-1.5 bg-white border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] min-h-[38px] px-3.5 py-1.5 rounded-full cursor-pointer"
              >
                <RotateCcw
                  className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                  aria-hidden="true"
                />
                <span>Ulangi</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRegenerateQuiz}
              disabled={isRegeneratingQuiz}
              className="btn-spatial inline-flex items-center gap-1.5 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs font-semibold min-h-[38px] px-4 py-1.5 rounded-full cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRegeneratingQuiz ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isRegeneratingQuiz ? 'Menyusun Soal Baru...' : 'Buat Ulang 25 Soal'}
              </span>
            </button>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-[var(--border-hairline)]">
          <div
            className="h-full bg-[var(--accent-matcha)] rounded-full transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              width: `${
                totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* Questions List */}
      <ol className="space-y-4">
        {questions.map((q, qIdx) => {
          const pickedIdx = mcqSelections[q.id];
          const isMcq = q.type === 'mcq' && Array.isArray(q.options);
          const isLocked = isMcq
            ? typeof pickedIdx === 'number'
            : Object.prototype.hasOwnProperty.call(shortUnderstandingMap, q.id);
          const isRight = isMcq
            ? isLocked && pickedIdx === q.correctIndex
            : Boolean(shortUnderstandingMap[q.id]);

          const clarifiedText = clarifiedMap[q.id];
          const isClarifying = clarifyingId === q.id;
          const errMsg = clarifyErrorMap[q.id];
          const correctIndex = typeof q.correctIndex === 'number' ? q.correctIndex : 0;

          return (
            <li
              key={q.id || `${lessonKey}-q-${qIdx}`}
              data-testid={`quiz-question-${qIdx}`}
              className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-matcha)] tabular-nums shrink-0 mt-1">
                    {String(qIdx + 1).padStart(2, '0')}.
                  </span>
                  <div className="text-[16px] leading-[1.6] font-medium text-[var(--text-primary)]">
                    <MathText text={q.question} />
                  </div>
                </div>

                {isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[var(--border-hairline)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] shrink-0">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Terkunci</span>
                  </span>
                )}
              </div>

              {isMcq && q.options ? (
                <div
                  className="grid grid-cols-1 gap-2.5"
                  role="group"
                  aria-label={`Pilihan soal ${qIdx + 1}`}
                >
                  {q.options.map((opt, optIdx) => {
                    const isPicked = pickedIdx === optIdx;
                    const isCorrectOption = correctIndex === optIdx;

                    let cardClass =
                      'bg-white hover:bg-[#E8F0EA]/45 border-[var(--border-hairline)] text-[var(--text-primary)] cursor-pointer';

                    if (isLocked) {
                      if (isCorrectOption) {
                        cardClass =
                          'bg-[#E8F0EA] border-[#4A7C59]/45 text-[#1F2421] cursor-default font-medium';
                      } else if (isPicked) {
                        cardClass =
                          'bg-[#F5EAE6] border-[#D47259]/55 text-[#A64D37] cursor-default';
                      } else {
                        cardClass =
                          'bg-white/60 border-[var(--border-hairline)]/70 text-[var(--text-secondary)] opacity-75 cursor-default';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        aria-pressed={isPicked}
                        className={`btn-spatial w-full text-left flex items-start gap-3 border rounded-2xl px-4 py-3 min-h-[46px] text-[15px] leading-relaxed ${cardClass}`}
                      >
                        <span
                          className={`font-mono text-xs font-semibold shrink-0 mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border ${
                            isLocked && isCorrectOption
                              ? 'bg-[var(--accent-matcha)] border-[var(--accent-matcha)] text-white'
                              : isLocked && isPicked
                              ? 'bg-[#D47259] border-[#D47259] text-white'
                              : 'bg-[#FAF9F5] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                        </span>

                        <span className="flex-1 min-w-0">
                          <MathText text={opt} />
                        </span>

                        {isLocked && isCorrectOption && (
                          <CheckCircle2
                            className="w-4 h-4 text-[var(--accent-matcha)] shrink-0 mt-1"
                            aria-hidden="true"
                          />
                        )}
                        {isLocked && isPicked && !isCorrectOption && (
                          <XCircle
                            className="w-4 h-4 text-[#D47259] shrink-0 mt-1"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {q.sampleAnswer && (
                    <div className="bg-white border border-[var(--border-hairline)] rounded-2xl p-4 text-sm text-[var(--text-primary)]">
                      <span className="text-xs font-semibold text-[var(--accent-matcha)] block mb-1">
                        Poin Kunci Jawaban:
                      </span>
                      <MathText text={q.sampleAnswer} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        setShortUnderstandingMap((prev) => ({
                          ...prev,
                          [q.id]: true,
                        }))
                      }
                      className="btn-spatial inline-flex items-center gap-1.5 bg-[var(--accent-matcha)] text-white text-xs font-semibold min-h-[40px] px-4 rounded-full cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sudah Paham</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        setShortUnderstandingMap((prev) => ({
                          ...prev,
                          [q.id]: false,
                        }))
                      }
                      className="btn-spatial inline-flex items-center gap-1.5 bg-[#F5EAE6] border border-[#D47259]/30 text-xs font-semibold text-[#A64D37] min-h-[40px] px-4 rounded-full cursor-pointer disabled:opacity-60"
                    >
                      <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Perlu Ulas Lagi</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 1.0s Fluid Accordion Feedback Explanation */}
              <AnimatePresence initial={false}>
                {isLocked && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 1.0, ease: EASE_FLUID }}
                    className="overflow-hidden"
                  >
                    <div
                      className={`rounded-2xl border p-4 space-y-2.5 text-sm leading-relaxed ${
                        isRight
                          ? 'bg-[#E8F0EA] border-[#4A7C59]/30'
                          : 'bg-[#F5EAE6] border-[#D47259]/35'
                      }`}
                    >
                      <p
                        className={`text-xs font-semibold ${
                          isRight ? 'text-[#3D684A]' : 'text-[#A64D37]'
                        }`}
                      >
                        {isRight
                          ? 'Tepat sekali!'
                          : isMcq
                          ? `Jawaban yang benar: ${
                              OPTION_LETTERS[correctIndex] ?? correctIndex + 1
                            }`
                          : 'Perlu diulas pelan-pelan'}
                      </p>
                      <div className="text-[14.5px] text-[var(--text-primary)]">
                        <MathText text={q.explanation} />
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => void handleExplainDeeper(q)}
                          disabled={isClarifying}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-matcha)] hover:text-[var(--accent-matcha-hover)] underline underline-offset-4 cursor-pointer disabled:opacity-60"
                        >
                          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isClarifying
                              ? 'Menyusun penjelasan...'
                              : 'Belum paham pembahasannya? Jelaskan lebih pelan'}
                          </span>
                        </button>
                      </div>

                      {errMsg && (
                        <p role="alert" className="text-xs text-[#A64D37]">
                          {errMsg}
                        </p>
                      )}

                      {clarifiedText && (
                        <div className="pt-2 border-t border-[var(--border-hairline)] text-[14px] text-[var(--text-primary)]">
                          <MathText text={clarifiedText} />
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>

      {/* Final Score Output Card (/100) */}
      <AnimatePresence>
        {isComplete && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            data-testid="quiz-final-score-card"
            className="spatial-matcha-callout p-6 sm:p-8 text-center space-y-3"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#3D684A]">
              Hasil Latihan Pemahaman
            </p>
            <p className="font-mono text-4xl sm:text-5xl font-semibold text-[var(--text-primary)] tabular-nums">
              {scoreOutOf100}
              <span className="text-lg text-[var(--text-secondary)] font-normal">
                {' '}
                / 100
              </span>
            </p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Benar {correctCount} dari {totalQuestions} soal
            </p>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              {scoreMessage}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetQuiz}
                className="btn-spatial inline-flex items-center gap-2 bg-white border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] min-h-[42px] px-4 rounded-full cursor-pointer"
              >
                <RotateCcw
                  className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                  aria-hidden="true"
                />
                <span>Coba Jawab Lagi</span>
              </button>
              <button
                type="button"
                onClick={onRegenerateQuiz}
                disabled={isRegeneratingQuiz}
                className="btn-spatial inline-flex items-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs font-semibold min-h-[42px] px-5 rounded-full cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRegeneratingQuiz ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Buat 25 Soal Baru</span>
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
