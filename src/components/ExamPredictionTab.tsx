import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  ExamKisiKisiItem,
  ExamPredictedQuestion,
  ExamPredictionData,
  StudyMood,
} from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface ExamPredictionTabProps {
  topic: string;
  lessonTitle: string;
  prediction: ExamPredictionData;
  mood?: StudyMood;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

function getPriorityBadgeStyle(priority: ExamKisiKisiItem['priority']): string {
  switch (priority) {
    case 'Wajib Keluar':
      return 'bg-[#E8F0EA] text-[#3D684A] border-[#4A7C59]/25';
    case 'Sering Jadi Jebakan':
      return 'bg-[#F5EAE6] text-[#A64D37] border-[#D47259]/30';
    case 'Konsep Kunci':
    default:
      return 'bg-[#E6EFF5] text-[#3B6984] border-[#3F6885]/25';
  }
}

export function ExamPredictionTab({
  topic,
  lessonTitle,
  prediction,
  mood = 'semangat',
}: ExamPredictionTabProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [simplifiedMap, setSimplifiedMap] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMap, setErrorMap] = useState<Record<string, string>>({});

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setExpandedIds({});
    setSimplifiedMap({});
    setErrorMap({});
    setLoadingId(null);

    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [topic, lessonTitle, prediction]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleSimplifyQuestion = async (q: ExamPredictedQuestion) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingId(q.id);
    setErrorMap((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const previousExplanation = [
        ...q.steps,
        q.coreTip ? `Tips Inti: ${q.coreTip}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const data = await postStudyApi<{
        simplifiedText?: string;
        simplifiedExplanation?: string;
      }>(
        '/api/study/simplify',
        {
          topic: lessonTitle || topic,
          question: q.question,
          correctAnswer: q.finalAnswer,
          previousExplanation,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      const text = (data.simplifiedText ?? data.simplifiedExplanation ?? '').trim();
      if (!text) {
        throw new Error('Belum bisa membuat penjelasan yang lebih pelan.');
      }

      setSimplifiedMap((prev) => ({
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
      setErrorMap((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat penjelasan yang lebih pelan. Coba lagi sebentar ya.',
      }));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoadingId(null);
      }
    }
  };

  const { kisiKisi, commonTraps, predictedQuestions } = prediction;

  return (
    <div data-testid="exam-prediction-tab" className="space-y-8">
      {/* Header */}
      <header className="space-y-2 pb-4 border-b border-[var(--border-hairline)]">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-matcha)]">
          <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Prediksi &amp; Kisi-Kisi Ujian</span>
        </div>
        <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-[var(--text-primary)] leading-tight">
          Fokus Keluar Ulangan: <MathText text={lessonTitle} />
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Prioritas materi yang sering diujikan, jebakan yang harus diwaspadai, dan paket soal prediksi lengkap dengan pembahasan.
        </p>
      </header>

      {/* 1. Kisi-Kisi Paling Sering Keluar */}
      {kisiKisi.length > 0 && (
        <section aria-labelledby="kisi-kisi-heading" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
            <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3 id="kisi-kisi-heading">Kisi-Kisi Paling Sering Keluar</h3>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {kisiKisi.map((item) => (
              <div
                key={item.id}
                className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-serif text-base font-medium text-[var(--text-primary)]">
                    <MathText text={item.subTopic} />
                  </p>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getPriorityBadgeStyle(
                      item.priority
                    )}`}
                  >
                    {item.priority}
                  </span>
                </div>
                <p className="text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  <MathText text={item.reason} />
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Pola Soal & Jebakan Umum */}
      {commonTraps.length > 0 && (
        <section aria-labelledby="common-traps-heading" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A64D37]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#D47259]" aria-hidden="true" />
            <h3 id="common-traps-heading">Pola Soal &amp; Jebakan Umum</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {commonTraps.map((trap) => (
              <div
                key={trap.id}
                className="glass-warm-callout p-4 space-y-2.5"
              >
                <p className="font-serif text-base font-medium text-[#1F2421]">
                  <MathText text={trap.trapTitle} />
                </p>
                <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  <span className="font-semibold text-[#A64D37]">Pola jebakan: </span>
                  <MathText text={trap.twistPattern} />
                </div>
                <div className="bg-white/85 border border-[#D47259]/20 rounded-xl p-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  <span className="font-semibold text-[#3D684A]">Cara aman: </span>
                  <MathText text={trap.howToAvoid} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Paket Soal Prediksi Ulangan */}
      {predictedQuestions.length > 0 && (
        <section aria-labelledby="predicted-questions-heading" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 id="predicted-questions-heading">
                Paket Soal Prediksi Ulangan ({predictedQuestions.length} Soal)
              </h3>
            </div>
            <span className="text-xs text-[var(--text-secondary)]">
              Coba pikirkan jawabannya dulu sebelum membuka pembahasan
            </span>
          </div>

          <div className="space-y-4">
            {predictedQuestions.map((q, idx) => {
              const isExpanded = Boolean(expandedIds[q.id]);
              const simplified = simplifiedMap[q.id];
              const isSimplifying = loadingId === q.id;
              const errMsg = errorMap[q.id];

              return (
                <div
                  key={q.id || idx}
                  data-testid={`predicted-question-${idx}`}
                  className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--accent-matcha)] tabular-nums">
                      PREDIKSI #{String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-[#E6EFF5] border border-[#3F6885]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#3B6984]">
                        {q.kind}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          q.difficulty === 'Level Ujian'
                            ? 'bg-[#F5EAE6] text-[#A64D37] border-[#D47259]/30'
                            : 'bg-[#E8F0EA] text-[#3D684A] border-[#4A7C59]/25'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </div>
                  </div>

                  <div className="text-[15.5px] leading-relaxed font-medium text-[var(--text-primary)]">
                    <MathText text={q.question} />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => toggleExpanded(q.id)}
                      aria-expanded={isExpanded}
                      data-testid={`toggle-prediction-solution-${idx}`}
                      className="btn-spatial inline-flex items-center gap-1.5 bg-white hover:bg-[#E8F0EA] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] min-h-[38px] px-4 rounded-full cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5 text-[var(--accent-matcha)]" aria-hidden="true" />
                          <span>Tutup Pembahasan</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-matcha)]" aria-hidden="true" />
                          <span>Lihat Pembahasan Langkah demi Langkah</span>
                        </>
                      )}
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 1.0, ease: EASE_FLUID }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 space-y-3 border-t border-[var(--border-hairline)]">
                          <ol className="space-y-2">
                            {q.steps.map((stepText, sIdx) => (
                              <li
                                key={sIdx}
                                className="bg-white border border-[var(--border-hairline)] rounded-xl p-3 flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                              >
                                <span className="font-mono text-[11px] font-semibold text-white bg-[var(--accent-matcha)] rounded-md w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                  {sIdx + 1}
                                </span>
                                <div className="flex-1 min-w-0 leading-relaxed">
                                  <MathText text={stepText} />
                                </div>
                              </li>
                            ))}
                          </ol>

                          <div className="bg-[#E8F0EA] border border-[#4A7C59]/30 rounded-xl px-4 py-3 space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3D684A]">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Jawaban Akhir</span>
                            </div>
                            <div className="text-sm sm:text-[15px] font-medium text-[var(--text-primary)]">
                              <MathText text={q.finalAnswer} />
                            </div>
                          </div>

                          {q.coreTip && (
                            <div className="bg-[#F7F1DF] border border-[#967E36]/20 rounded-xl px-4 py-2.5 text-xs text-[var(--text-primary)]">
                              <span className="font-semibold text-[#8A6D22]">
                                Tips Inti:{' '}
                              </span>
                              <MathText text={q.coreTip} />
                            </div>
                          )}

                          <div className="pt-0.5">
                            <button
                              type="button"
                              onClick={() => void handleSimplifyQuestion(q)}
                              disabled={isSimplifying}
                              data-testid={`simplify-prediction-btn-${idx}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-matcha)] hover:text-[var(--accent-matcha-hover)] underline underline-offset-4 cursor-pointer disabled:opacity-60"
                            >
                              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isSimplifying
                                  ? 'Menyusun penjelasan pelan...'
                                  : 'Jelaskan Lebih Sederhana Lagi'}
                              </span>
                            </button>
                          </div>

                          {errMsg && (
                            <p role="alert" className="text-xs text-[#A64D37]">
                              {errMsg}
                            </p>
                          )}

                          {simplified && (
                            <div className="bg-white border border-[var(--border-hairline)] rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] space-y-1">
                              <p className="text-xs font-semibold text-[var(--accent-matcha)]">
                                Versi Lebih Sederhana:
                              </p>
                              <MathText text={simplified} />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
