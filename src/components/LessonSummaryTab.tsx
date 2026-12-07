import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  Calculator,
  CheckCircle2,
  Compass,
  FileText,
  Lightbulb,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  LessonSection,
  StudyMood,
  StudyPackage,
  WorkedExampleItem,
} from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface LessonSummaryTabProps {
  studyPackage: StudyPackage;
  mood?: StudyMood;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

function formatFormulaLatex(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('$')) return trimmed;
  return `$$${trimmed}$$`;
}

export function LessonSummaryTab({
  studyPackage,
  mood = 'semangat',
}: LessonSummaryTabProps) {
  const [simplifiedMap, setSimplifiedMap] = useState<Record<number, string>>({});
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [errorMap, setErrorMap] = useState<Record<number, string>>({});

  const [extraExample, setExtraExample] = useState<string | null>(null);
  const [isLoadingExample, setIsLoadingExample] = useState(false);
  const [exampleError, setExampleError] = useState<string | null>(null);

  const [extraWorkedExamples, setExtraWorkedExamples] = useState<
    WorkedExampleItem[]
  >([]);
  const [isLoadingWorkedExample, setIsLoadingWorkedExample] = useState(false);
  const [workedExampleError, setWorkedExampleError] = useState<string | null>(
    null
  );

  const simplifyAbortRef = useRef<AbortController | null>(null);
  const exampleAbortRef = useRef<AbortController | null>(null);
  const workedAbortRef = useRef<AbortController | null>(null);

  const lessonSignature = `${studyPackage.title}::${studyPackage.topic}`;

  useEffect(() => {
    setSimplifiedMap({});
    setErrorMap({});
    setLoadingIndex(null);
    setExtraExample(null);
    setExampleError(null);
    setIsLoadingExample(false);
    setExtraWorkedExamples([]);
    setWorkedExampleError(null);
    setIsLoadingWorkedExample(false);

    return () => {
      simplifyAbortRef.current?.abort();
      simplifyAbortRef.current = null;
      exampleAbortRef.current?.abort();
      exampleAbortRef.current = null;
      workedAbortRef.current?.abort();
      workedAbortRef.current = null;
    };
  }, [lessonSignature]);

  const handleSimplify = async (section: LessonSection, idx: number) => {
    simplifyAbortRef.current?.abort();
    const controller = new AbortController();
    simplifyAbortRef.current = controller;

    setLoadingIndex(idx);
    setErrorMap((prev) => {
      const next = { ...prev };
      delete next[idx];
      return next;
    });

    try {
      const baseExplanation = [
        `Bagian: ${section.heading}`,
        section.paragraphs.join('\n\n'),
        section.analogy ? `Contoh Analogi: ${section.analogy}` : '',
        section.keyTakeaway ? `Inti Bagian: ${section.keyTakeaway}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const data = await postStudyApi<{
        simplifiedText?: string;
        simplifiedExplanation?: string;
      }>(
        '/api/study/simplify',
        {
          topic: studyPackage.topic || studyPackage.title,
          currentSummary: baseExplanation,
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

      setSimplifiedMap((prev) => ({
        ...prev,
        [idx]: text,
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
        [idx]:
          err instanceof Error
            ? err.message
            : 'Gagal menyederhanakan penjelasan. Coba sebentar lagi.',
      }));
    } finally {
      if (simplifyAbortRef.current === controller) {
        simplifyAbortRef.current = null;
        setLoadingIndex(null);
      }
    }
  };

  const firstExampleItem = studyPackage.concreteExamples?.[0];
  const baseFeaturedExample = firstExampleItem
    ? `${firstExampleItem.title}: ${firstExampleItem.scenario} — ${firstExampleItem.connection}`
    : studyPackage.sections.find((s) => s.analogy?.trim())?.analogy ||
      studyPackage.visualAnalogy?.caption;

  const featuredExample = extraExample || baseFeaturedExample;

  const handleAnotherExample = async () => {
    if (isLoadingExample) return;
    exampleAbortRef.current?.abort();
    const controller = new AbortController();
    exampleAbortRef.current = controller;

    setIsLoadingExample(true);
    setExampleError(null);

    try {
      const data = await postStudyApi<{
        simplifiedText?: string;
        simplifiedExplanation?: string;
      }>(
        '/api/study/simplify',
        {
          topic: studyPackage.topic || studyPackage.title,
          currentSummary: `Berikan SATU analogi atau contoh kehidupan sehari-hari yang baru dan berbeda untuk topik "${studyPackage.title}". Jangan mengulang contoh ini: ${featuredExample ?? studyPackage.introWarm}`,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      const text = (data.simplifiedText ?? data.simplifiedExplanation ?? '').trim();
      if (!text) {
        throw new Error('Belum bisa membuat contoh baru.');
      }
      setExtraExample(text);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setExampleError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat contoh tambahan. Coba lagi sebentar ya.'
      );
    } finally {
      if (exampleAbortRef.current === controller) {
        exampleAbortRef.current = null;
        setIsLoadingExample(false);
      }
    }
  };

  const allWorkedExamples = [
    ...(studyPackage.workedExamples ?? []),
    ...extraWorkedExamples,
  ];

  const handleMoreWorkedExample = async () => {
    if (isLoadingWorkedExample) return;
    workedAbortRef.current?.abort();
    const controller = new AbortController();
    workedAbortRef.current = controller;

    setIsLoadingWorkedExample(true);
    setWorkedExampleError(null);

    const hasDasar = allWorkedExamples.some((w) => w.tier === 'Level Dasar');
    const preferredTier = hasDasar ? 'Level Ujian' : 'Level Dasar';

    const lessonSummary = [
      studyPackage.overview?.bigPicture ?? studyPackage.introWarm,
      ...studyPackage.sections
        .slice(0, 4)
        .map((s) => `${s.heading}: ${s.keyTakeaway || s.paragraphs[0] || ''}`),
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const data = await postStudyApi<{ workedExample?: WorkedExampleItem }>(
        '/api/study/worked-example',
        {
          topic: studyPackage.title || studyPackage.topic,
          lessonSummary,
          existingProblems: allWorkedExamples.map((w) => w.problem),
          preferredTier,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      if (!data.workedExample) {
        throw new Error('Contoh soal hitungan baru belum berhasil disusun.');
      }

      setExtraWorkedExamples((prev) => [...prev, data.workedExample!]);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setWorkedExampleError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat contoh soal hitungan baru. Coba sebentar lagi ya.'
      );
    } finally {
      if (workedAbortRef.current === controller) {
        workedAbortRef.current = null;
        setIsLoadingWorkedExample(false);
      }
    }
  };

  const overview = studyPackage.overview;
  const studyNotes = studyPackage.studyNotes ?? [];
  const examKeyPoints = studyPackage.examKeyPoints ?? [];
  const references = studyPackage.references ?? [];

  return (
    <article className="space-y-8">
      {/* Lesson Header */}
      <header className="space-y-2.5 pb-5 border-b border-[var(--border-hairline)]">
        <p className="text-xs font-semibold tracking-wide text-[var(--accent-matcha)]">
          <MathText text={studyPackage.subjectContext} />
        </p>

        <h1 className="font-serif text-2xl sm:text-[32px] font-medium text-[var(--text-primary)] leading-[1.2] tracking-[-0.015em] text-balance">
          <MathText text={studyPackage.title} />
        </h1>

        <div className="max-w-[66ch] text-[16px] leading-[1.68] text-[var(--text-secondary)]">
          <MathText text={studyPackage.introWarm} />
        </div>
      </header>

      {/* Featured "Contoh Nyata Biar Kebayang" */}
      {featuredExample && (
        <section
          aria-labelledby="featured-example-heading"
          data-testid="real-world-example-box"
          className="glass-warm-callout p-5 sm:p-6 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A64D37]">
              <Lightbulb
                className="w-4 h-4 shrink-0 text-[#D47259]"
                aria-hidden="true"
              />
              <span id="featured-example-heading">
                Contoh Nyata Biar Kebayang
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleAnotherExample()}
              disabled={isLoadingExample}
              data-testid="another-example-btn"
              className="btn-spatial inline-flex items-center gap-1.5 text-xs font-semibold text-[#A64D37] hover:text-[var(--text-primary)] bg-white border border-[#D47259]/25 rounded-full min-h-[34px] px-3.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingExample ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isLoadingExample ? 'Mencari Contoh Baru...' : 'Beri Contoh Lain'}
              </span>
            </button>
          </div>

          <motion.div
            key={featuredExample}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            className="max-w-[66ch] text-[15.5px] leading-[1.7] text-[var(--text-primary)]"
          >
            <MathText text={featuredExample} />
          </motion.div>

          {exampleError && (
            <p role="alert" className="text-xs text-[#A64D37]">
              {exampleError}
            </p>
          )}
        </section>
      )}

      {/* Tiered Worked Examples ("Contoh Soal & Cara Hitungnya") */}
      <section
        aria-labelledby="worked-examples-heading"
        data-testid="worked-examples-section"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[220px] space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
              <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h2 id="worked-examples-heading">
                Contoh Soal &amp; Cara Hitungnya
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Pengerjaan langkah demi langkah lengkap dengan diketahui, rumus, dan penjelasan.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleMoreWorkedExample()}
            disabled={isLoadingWorkedExample}
            data-testid="more-worked-example-btn"
            className="btn-spatial inline-flex items-center gap-1.5 bg-[#E6EFF5] hover:bg-[#DCE9F2] border border-[#3F6885]/25 text-xs font-semibold text-[#1F2421] min-h-[38px] px-4 rounded-full cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {isLoadingWorkedExample ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#3B6984]" aria-hidden="true" />
            ) : (
              <Plus className="w-3.5 h-3.5 text-[#3B6984]" aria-hidden="true" />
            )}
            <span>
              {isLoadingWorkedExample
                ? 'Menyusun Soal Hitungan...'
                : 'Beri Contoh Soal Hitungan Lain'}
            </span>
          </button>
        </div>

        {workedExampleError && (
          <p
            role="alert"
            className="text-xs text-[#A64D37] bg-[#F5EAE6] border border-[#D47259]/35 rounded-2xl px-4 py-2.5"
          >
            {workedExampleError}
          </p>
        )}

        {allWorkedExamples.length === 0 ? (
          <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 text-sm text-[var(--text-secondary)]">
            Materi ini berfokus pada pemahaman konsep. Klik{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              &ldquo;Beri Contoh Soal Hitungan Lain&rdquo;
            </span>{' '}
            di atas jika ingin dibuatkan contoh soal terapan langkah demi langkah.
          </div>
        ) : (
          <div className="space-y-4">
            {allWorkedExamples.map((example, exIdx) => {
              const isExamTier = example.tier === 'Level Ujian';
              return (
                <motion.div
                  key={example.id || `we-${exIdx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.0, ease: EASE_FLUID }}
                  data-testid={`worked-example-card-${exIdx}`}
                  className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  {/* Header + Tier Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                    <h3 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                      <MathText text={example.title} />
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-semibold border ${
                        isExamTier
                          ? 'bg-[#F5EAE6] text-[#A64D37] border-[#D47259]/30'
                          : 'bg-[#E8F0EA] text-[#3D684A] border-[#4A7C59]/25'
                      }`}
                    >
                      {example.tier}
                    </span>
                  </div>

                  {/* Problem */}
                  <div className="bg-white border border-[var(--border-hairline)] rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-matcha)]">
                      Soal
                    </p>
                    <div className="text-[15px] leading-relaxed font-medium text-[var(--text-primary)]">
                      <MathText text={example.problem} />
                    </div>
                  </div>

                  {/* Diketahui & Ditanya */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-[#E6EFF5]/65 border border-[#3F6885]/18 rounded-2xl p-3.5 space-y-1.5">
                      <p className="text-xs font-semibold text-[#3B6984]">
                        Diketahui
                      </p>
                      <ul className="space-y-1 text-xs sm:text-[13px] text-[var(--text-primary)] list-disc pl-4 marker:text-[#3B6984]">
                        {example.givenAndAsked.given.map((item, gIdx) => (
                          <li key={gIdx}>
                            <MathText text={item} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#F7F1DF]/75 border border-[#967E36]/18 rounded-2xl p-3.5 space-y-1.5">
                      <p className="text-xs font-semibold text-[#8A6D22]">
                        Ditanya
                      </p>
                      <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] font-medium">
                        <MathText text={example.givenAndAsked.asked} />
                      </div>
                    </div>
                  </div>

                  {/* Rumus & Konsep Inti */}
                  <div className="bg-white border border-[var(--border-hairline)] rounded-2xl p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--accent-matcha)]">
                      Rumus &amp; Konsep Inti
                    </p>
                    <div className="text-[15.5px] text-[var(--text-primary)] overflow-x-auto py-0.5">
                      <MathText
                        text={formatFormulaLatex(
                          example.formulaConcept.formulaLatex
                        )}
                      />
                    </div>
                    {example.formulaConcept.symbolMeanings && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        <MathText text={example.formulaConcept.symbolMeanings} />
                      </p>
                    )}
                  </div>

                  {/* Numbered Step-by-Step Calculation */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      Cara Hitung Langkah demi Langkah
                    </p>
                    <ol className="space-y-2.5">
                      {example.steps.map((step, sIdx) => (
                        <li
                          key={sIdx}
                          className="bg-white border border-[var(--border-hairline)] rounded-2xl p-3.5 flex items-start gap-3"
                        >
                          <span className="font-mono text-xs font-semibold text-white bg-[var(--accent-matcha)] rounded-lg w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {step.stepNumber || sIdx + 1}
                          </span>
                          <div className="flex-1 min-w-0 space-y-1">
                            {step.expression && (
                              <div className="font-mono text-sm text-[var(--text-primary)] overflow-x-auto">
                                <MathText text={step.expression} />
                              </div>
                            )}
                            <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                              <MathText text={step.why} />
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Boxed Final Answer */}
                  <div className="bg-[#E8F0EA] border border-[#4A7C59]/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D684A]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Jawaban Akhir</span>
                    </span>
                    <div className="font-serif text-base sm:text-lg font-medium text-[var(--text-primary)]">
                      <MathText text={example.finalAnswer} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Gambaran Umum */}
      {overview && (
        <section
          aria-labelledby="overview-heading"
          className="spatial-sky-callout p-5 sm:p-6 space-y-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3B6984]">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span id="overview-heading">Gambaran Umum</span>
          </div>

          <div className="max-w-[66ch] text-[15.5px] leading-[1.7] text-[var(--text-primary)]">
            <MathText text={overview.bigPicture} />
          </div>

          {overview.learningGoals.length > 0 && (
            <div className="bg-white/90 border border-[#E6E7E1] rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Target Pemahaman Utama
              </p>
              <ul className="space-y-1.5 text-[14px] leading-relaxed text-[var(--text-primary)] list-disc pl-4 marker:text-[var(--accent-matcha)]">
                {overview.learningGoals.map((goal, idx) => (
                  <li key={idx}>
                    <MathText text={goal} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {overview.prerequisiteHint && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <span className="font-semibold text-[#3B6984]">Modal awal:</span>{' '}
              <MathText text={overview.prerequisiteHint} />
            </p>
          )}
        </section>
      )}

      {/* Isi Catatan Inti */}
      {studyNotes.length > 0 && (
        <section aria-labelledby="study-notes-heading" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-matcha)]">
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 id="study-notes-heading">Isi Catatan Inti</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {studyNotes.map((note) => (
              <div
                key={note.id}
                className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-1.5"
              >
                <p className="font-serif text-base font-medium text-[var(--text-primary)]">
                  <MathText text={note.label} />
                </p>
                <div className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  <MathText text={note.content} />
                </div>
                {note.highlight && (
                  <p className="text-xs font-semibold text-[var(--accent-matcha)] pt-0.5">
                    <MathText text={note.highlight} />
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Deep Narrative Study Sections */}
      <div className="space-y-8">
        {studyPackage.sections.map((section, idx) => {
          const simplifiedText = simplifiedMap[idx];
          const isLoadingSection = loadingIndex === idx;
          const errMsg = errorMap[idx];

          return (
            <section
              key={section.id || `${section.heading}-${idx}`}
              className="space-y-4 pt-6 border-t border-[var(--border-hairline)] first:pt-2 first:border-t-0"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent-matcha)] tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] leading-snug tracking-[-0.01em]">
                  <MathText text={section.heading} />
                </h2>
              </div>

              <div className="space-y-3.5 max-w-[66ch]">
                {section.paragraphs.map((para, pIdx) => (
                  <div
                    key={pIdx}
                    className="text-[16px] leading-[1.68] text-[var(--text-primary)]"
                  >
                    <MathText text={para} />
                  </div>
                ))}
              </div>

              {section.analogy && (
                <div className="spatial-butter-callout p-4 max-w-[66ch]">
                  <p className="text-xs font-semibold text-[#8A6D22] mb-1">
                    Biar Kebayang (Analogi)
                  </p>
                  <div className="text-[15px] leading-relaxed text-[var(--text-primary)]">
                    <MathText text={section.analogy} />
                  </div>
                </div>
              )}

              {section.keyTakeaway && (
                <div className="max-w-[66ch] spatial-matcha-callout p-4">
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    <span className="font-semibold text-[#3D684A]">
                      Inti bagian ini:{' '}
                    </span>
                    <MathText text={section.keyTakeaway} />
                  </p>
                </div>
              )}

              {/* Adaptive Clarification Trigger */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleSimplify(section, idx)}
                  disabled={isLoadingSection}
                  data-testid={`simplify-section-btn-${idx}`}
                  className="btn-spatial inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D684A] hover:text-[var(--text-primary)] bg-[#E8F0EA] hover:bg-[#DCE9DF] border border-[#4A7C59]/20 rounded-full min-h-[38px] px-4 py-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isLoadingSection
                      ? 'Menyederhanakan penjelasan...'
                      : 'Jelaskan Lebih Sederhana Lagi'}
                  </span>
                </button>
              </div>

              {errMsg && (
                <p role="alert" className="text-xs text-[#A64D37]">
                  {errMsg}
                </p>
              )}

              <AnimatePresence initial={false}>
                {simplifiedText && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 1.0, ease: EASE_FLUID }}
                    className="overflow-hidden"
                  >
                    <div className="max-w-[66ch] bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-4 text-[15px] leading-[1.68] text-[var(--text-primary)] space-y-1">
                      <p className="text-xs font-semibold text-[var(--accent-matcha)]">
                        Versi Lebih Sederhana:
                      </p>
                      <MathText text={simplifiedText} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {/* Matcha Highlight: Poin Penting yang Sering Keluar di Ujian */}
      {examKeyPoints.length > 0 && (
        <section
          aria-labelledby="exam-keypoints-heading"
          className="spatial-matcha-callout p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3D684A]">
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 id="exam-keypoints-heading">
              Poin Penting yang Sering Keluar di Ujian
            </h2>
          </div>
          <ul className="space-y-2 text-[15px] leading-relaxed text-[var(--text-primary)] list-disc pl-5 marker:text-[var(--accent-matcha)]">
            {examKeyPoints.map((pt, idx) => (
              <li key={idx}>
                <MathText text={pt} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Multi-Source Synthesis References */}
      {references.length > 0 && (
        <section
          aria-labelledby="sources-heading"
          className="pt-5 border-t border-[var(--border-hairline)] space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            <BookMarked
              className="w-4 h-4 text-[var(--accent-matcha)] shrink-0"
              aria-hidden="true"
            />
            <h2 id="sources-heading">Sumber Rujukan Pembelajaran</h2>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {references.map((src) => (
              <li
                key={src.id}
                className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl px-3.5 py-2.5 space-y-0.5"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  [{src.sourceType}] <MathText text={src.title} />
                </p>
                {src.authorOrPublisher && (
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {src.authorOrPublisher}
                  </p>
                )}
                {src.insight && (
                  <p className="text-[var(--text-secondary)] leading-relaxed pt-0.5">
                    <MathText text={src.insight} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
