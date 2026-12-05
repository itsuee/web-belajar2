import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  Compass,
  FileText,
  Library,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  ConcreteExampleItem,
  StudyMood,
  StudyPackage,
} from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface LessonSummaryTabProps {
  studyPackage: StudyPackage;
  mood?: StudyMood;
}

interface ExtraAnalogy {
  analogyTitle: string;
  analogyText: string;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function LessonSummaryTab({
  studyPackage,
  mood = 'semangat',
}: LessonSummaryTabProps) {
  const [extraAnalogies, setExtraAnalogies] = useState<
    Record<string, ExtraAnalogy>
  >({});
  const [extraConcreteList, setExtraConcreteList] = useState<
    ConcreteExampleItem[]
  >([]);
  const [loadingAnalogyId, setLoadingAnalogyId] = useState<string | null>(null);
  const [analogyError, setAnalogyError] = useState<Record<string, string>>({});

  const [simplifiedRecap, setSimplifiedRecap] = useState<string | null>(null);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [simplifyError, setSimplifyError] = useState<string | null>(null);

  const lessonSignature = `${studyPackage.title}::${studyPackage.sections?.length ?? 0}`;
  const analogyAbortRef = useRef<AbortController | null>(null);
  const simplifyAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setExtraAnalogies({});
    setExtraConcreteList([]);
    setAnalogyError({});
    setLoadingAnalogyId(null);
    setSimplifiedRecap(null);
    setSimplifyError(null);
    setIsSimplifying(false);

    return () => {
      analogyAbortRef.current?.abort();
      analogyAbortRef.current = null;
      simplifyAbortRef.current?.abort();
      simplifyAbortRef.current = null;
    };
  }, [lessonSignature]);

  const overview = studyPackage.overview;
  const studyNotes = studyPackage.studyNotes ?? [];
  const concreteExamples = [
    ...(studyPackage.concreteExamples ?? []),
    ...extraConcreteList,
  ];
  const references = studyPackage.references ?? [];
  const sections = studyPackage.sections ?? [];
  const examKeyPoints = studyPackage.examKeyPoints ?? [];

  const handleRequestAnalogy = async (
    sectionId: string,
    heading: string,
    paragraphs: string[],
    previousAnalogy?: string
  ) => {
    analogyAbortRef.current?.abort();
    const controller = new AbortController();
    analogyAbortRef.current = controller;

    setLoadingAnalogyId(sectionId);
    setAnalogyError((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });

    try {
      const data = await postStudyApi<Partial<ExtraAnalogy>>(
        '/api/study/analogy',
        {
          topic: studyPackage.title || studyPackage.topic,
          sectionHeading: heading,
          sectionSummary: (paragraphs ?? []).join(' ').slice(0, 800),
          previousAnalogy:
            extraAnalogies[sectionId]?.analogyText ?? previousAnalogy,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (!data.analogyText || !data.analogyText.trim()) {
        throw new Error('Maaf, belum bisa membuat contoh baru saat ini.');
      }

      if (sectionId === 'concrete-block') {
        setExtraConcreteList((prev) => [
          ...prev,
          {
            id: `extra-example-${Date.now()}`,
            title: data.analogyTitle?.trim() || 'Contoh Nyata Tambahan',
            scenario: data.analogyText!.trim(),
            connection: `Nyambung langsung ke inti materi ${studyPackage.title}.`,
          },
        ]);
      } else {
        setExtraAnalogies((prev) => ({
          ...prev,
          [sectionId]: {
            analogyTitle:
              data.analogyTitle?.trim() || 'Contoh Sehari-hari Lainnya',
            analogyText: data.analogyText!.trim(),
          },
        }));
      }
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setAnalogyError((prev) => ({
        ...prev,
        [sectionId]:
          err instanceof Error
            ? err.message
            : 'Gagal memuat contoh sehari-hari.',
      }));
    } finally {
      if (analogyAbortRef.current === controller) {
        analogyAbortRef.current = null;
        setLoadingAnalogyId(null);
      }
    }
  };

  const handleSimplifyExamSummary = async () => {
    if (isSimplifying) return;
    simplifyAbortRef.current?.abort();
    const controller = new AbortController();
    simplifyAbortRef.current = controller;

    setIsSimplifying(true);
    setSimplifyError(null);

    try {
      const data = await postStudyApi<{ simplifiedText?: string }>(
        '/api/study/simplify',
        {
          topic: studyPackage.title || studyPackage.topic,
          currentSummary:
            simplifiedRecap ??
            [
              studyPackage.introWarm,
              ...examKeyPoints.map((pt, i) => `${i + 1}. ${pt}`),
            ].join('\n'),
          mood,
        },
        undefined,
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (!data.simplifiedText || !data.simplifiedText.trim()) {
        throw new Error('Maaf, ringkasan sederhana belum berhasil disusun.');
      }
      setSimplifiedRecap(data.simplifiedText.trim());
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setSimplifyError(
        err instanceof Error
          ? err.message
          : 'Gagal menyusun versi yang lebih sederhana.'
      );
    } finally {
      if (simplifyAbortRef.current === controller) {
        simplifyAbortRef.current = null;
        setIsSimplifying(false);
      }
    }
  };

  return (
    <article className="space-y-8">
      {/* Editorial Article Header */}
      <header className="pb-5 border-b border-[#F0E6E4]">
        <p className="text-xs font-medium tracking-wide text-[#756769]">
          {studyPackage.subjectContext}
          {studyPackage.focus ? ` · Fokus: ${studyPackage.focus}` : ''}
        </p>
        <h2 className="mt-2 font-serif text-2xl sm:text-[30px] font-medium text-[#2D2627] leading-tight text-balance">
          <MathText text={studyPackage.title} />
        </h2>
        <p className="mt-3 max-w-prose text-[15px] sm:text-base leading-relaxed text-[#756769]">
          <MathText text={studyPackage.introWarm} />
        </p>
      </header>

      {/* Gambaran Umum (Big Picture Overview) */}
      {overview && (
        <section
          aria-labelledby="lesson-overview-title"
          className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
            <h3
              id="lesson-overview-title"
              className="font-serif text-lg sm:text-xl font-medium text-[#2D2627]"
            >
              Gambaran Umum Materi
            </h3>
          </div>

          <p className="max-w-prose text-[15px] leading-relaxed text-[#2D2627]">
            <MathText text={overview.bigPicture} />
          </p>

          {overview.learningGoals.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-[#B36274]">
                Setelah selesai membaca, kamu bakal paham:
              </p>
              <ul className="space-y-2 text-sm leading-relaxed text-[#2D2627]">
                {overview.learningGoals.map((goal, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="font-mono text-xs font-semibold text-[#B36274] mt-0.5 tabular-nums shrink-0"
                    >
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>
                      <MathText text={goal} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {overview.prerequisiteHint && (
            <p className="text-xs sm:text-[13px] text-[#756769] border-t border-[#E5D6D3] pt-3">
              <span className="font-semibold text-[#2D2627]">Modal awal: </span>
              <MathText text={overview.prerequisiteHint} />
            </p>
          )}
        </section>
      )}

      {/* Isi Catatan (Structured Study Notes) */}
      {studyNotes.length > 0 && (
        <section
          aria-labelledby="study-notes-title"
          className="bg-[#FAF5F4]/85 border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
            <h3
              id="study-notes-title"
              className="font-serif text-lg sm:text-xl font-medium text-[#2D2627]"
            >
              Isi Catatan Inti
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#756769]">
            Rangkuman catatan padat yang siap kamu baca ulang cepat sebelum kuis
            atau ujian.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {studyNotes.map((note, idx) => (
              <div
                key={note.id}
                className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-4 sm:p-5 space-y-2"
              >
                <p className="text-xs font-semibold text-[#B36274]">
                  Catatan {String(idx + 1).padStart(2, '0')} · <MathText text={note.label} />
                </p>
                <p className="text-sm leading-relaxed text-[#2D2627]">
                  <MathText text={note.content} />
                </p>
                {note.highlight && (
                  <p className="text-xs text-[#756769] border-t border-[#F0E6E4] pt-2">
                    <span className="font-semibold text-[#2D2627]">
                      Sorotan:{' '}
                    </span>
                    <MathText text={note.highlight} />
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dedicated Contoh Nyata Biar Kebayang Callout Block */}
      {concreteExamples.length > 0 && (
        <section
          aria-labelledby="concrete-examples-title"
          data-testid="concrete-examples-block"
          className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
              <h3
                id="concrete-examples-title"
                className="font-serif text-lg sm:text-xl font-medium text-[#2D2627]"
              >
                Contoh Nyata Biar Kebayang
              </h3>
            </div>

            <button
              type="button"
              data-testid="beri-contoh-lain-btn"
              onClick={() =>
                void handleRequestAnalogy(
                  'concrete-block',
                  studyPackage.title,
                  [
                    studyPackage.overview?.bigPicture ?? studyPackage.introWarm,
                    ...concreteExamples.map((ex) => ex.scenario),
                  ],
                  concreteExamples[concreteExamples.length - 1]?.scenario
                )
              }
              disabled={loadingAnalogyId === 'concrete-block'}
              className="btn-editorial inline-flex items-center gap-1.5 bg-[#FFFDFB] hover:bg-[#F4E6E8] border border-[#E5D6D3] text-xs font-medium text-[#B36274] hover:text-[#9E5162] min-h-[36px] px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingAnalogyId === 'concrete-block' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {loadingAnalogyId === 'concrete-block'
                  ? 'Mencari contoh...'
                  : 'Beri Contoh Lain'}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {concreteExamples.map((example, idx) => (
                <motion.div
                  key={example.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: EASE_CALM }}
                  className="overflow-hidden"
                >
                  <div className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-[#5C7A6B]">
                      Skenario {String(idx + 1).padStart(2, '0')} · <MathText text={example.title} />
                    </p>
                    <p className="text-sm leading-relaxed text-[#2D2627]">
                      <MathText text={example.scenario} />
                    </p>
                    <p className="text-xs text-[#756769] border-t border-[#F0E6E4] pt-2">
                      <span className="font-semibold text-[#B36274]">
                        Nyambungnya ke materi:{' '}
                      </span>
                      <MathText text={example.connection} />
                    </p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {analogyError['concrete-block'] && (
            <p role="alert" className="text-xs text-[#9E5162]">
              {analogyError['concrete-block']}
            </p>
          )}
        </section>
      )}

      {/* Lesson Sections */}
      <div className="space-y-8">
        {sections.map((section) => {
          const extra = extraAnalogies[section.id];
          const isFetching = loadingAnalogyId === section.id;
          const errMsg = analogyError[section.id];
          const paragraphs = section.paragraphs ?? [];

          return (
            <section
              key={section.id}
              className="space-y-4 pb-7 border-b border-[#F0E6E4] last:border-b-0 last:pb-0"
            >
              <h3 className="font-serif text-xl sm:text-[22px] font-medium text-[#2D2627] leading-snug">
                <MathText text={section.heading} />
              </h3>

              <div className="max-w-prose space-y-3.5 text-[15px] sm:text-[15.5px] leading-[1.78] text-[#2D2627]">
                {paragraphs.map((para, idx) => (
                  <p key={idx}>
                    <MathText text={para} />
                  </p>
                ))}
              </div>

              {/* Everyday Analogy Box (Clean Hairline Frame, Zero Thick Left Bar) */}
              {section.analogy && (
                <div className="max-w-prose bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#B36274]">
                    <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Analogi Sehari-hari</span>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#2D2627]">
                    <MathText text={section.analogy} />
                  </p>
                </div>
              )}

              {section.keyTakeaway && (
                <p className="max-w-prose text-sm text-[#756769]">
                  <span className="font-semibold text-[#2D2627]">
                    Intinya:{' '}
                  </span>
                  <MathText text={section.keyTakeaway} />
                </p>
              )}

              {/* Action: Beri Contoh Lain */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    handleRequestAnalogy(
                      section.id,
                      section.heading,
                      section.paragraphs,
                      section.analogy
                    )
                  }
                  disabled={isFetching}
                  className="btn-editorial inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[#B36274] hover:text-[#9E5162] bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] min-h-[40px] px-4 py-2 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isFetching ? 'Mencari contoh lain...' : 'Beri Contoh Lain'}
                  </span>
                </button>
              </div>

              {errMsg && (
                <p role="alert" className="text-xs text-[#9E5162]">
                  {errMsg}
                </p>
              )}

              <AnimatePresence initial={false}>
                {extra && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: EASE_CALM }}
                    className="overflow-hidden max-w-prose"
                  >
                    <div className="bg-[#FAF5F4] border border-[#B36274]/35 rounded-xl p-5 space-y-1.5">
                      <p className="text-xs font-semibold text-[#B36274]">
                        <MathText text={extra.analogyTitle} />
                      </p>
                      <p className="text-[14.5px] leading-relaxed text-[#2D2627]">
                        <MathText text={extra.analogyText} />
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {/* Sumber Rujukan Lintas Bacaan (Buku, Jurnal, & Majalah) */}
      {references.length > 0 && (
        <aside
          aria-labelledby="cross-sources-title"
          className="bg-[#FAF5F4]/85 border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Library className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
            <h3
              id="cross-sources-title"
              className="font-serif text-lg sm:text-xl font-medium text-[#2D2627]"
            >
              Sumber Rujukan Lintas Bacaan (Buku, Jurnal, &amp; Majalah)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-[#756769]">
            Materi di atas dirangkum dengan memadukan sudut pandang buku teks,
            riset jurnal ilmiah, dan liputan majalah populer supaya tetap akurat
            namun gampang dicerna.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {references.map((ref) => (
              <div
                key={ref.id}
                className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-4 space-y-1.5"
              >
                <p className="text-[11px] font-semibold tracking-wide uppercase text-[#B36274]">
                  {ref.sourceType} · {ref.authorOrPublisher}
                </p>
                <h4 className="font-serif text-base font-medium text-[#2D2627] leading-snug">
                  <MathText text={ref.title} />
                </h4>
                <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#756769]">
                  <MathText text={ref.insight} />
                </p>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Poin Penting yang Sering Keluar di Ujian Callout Box + Jelaskan Lebih Sederhana Lagi */}
      {examKeyPoints.length > 0 && (
        <aside
          aria-labelledby="exam-key-points-title"
          className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <BookMarked
                className="w-4 h-4 text-[#B36274]"
                aria-hidden="true"
              />
              <h3
                id="exam-key-points-title"
                className="font-serif text-lg sm:text-xl font-medium text-[#2D2627]"
              >
                Poin Penting yang Sering Keluar di Ujian
              </h3>
            </div>

            <button
              type="button"
              data-testid="simplify-summary-btn"
              onClick={() => void handleSimplifyExamSummary()}
              disabled={isSimplifying}
              className="btn-editorial inline-flex items-center gap-1.5 bg-[#FFFDFB] hover:bg-[#F4E6E8] border border-[#E5D6D3] text-xs font-medium text-[#B36274] hover:text-[#9E5162] min-h-[36px] px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isSimplifying
                  ? 'Menyederhanakan...'
                  : 'Jelaskan Lebih Sederhana Lagi'}
              </span>
            </button>
          </div>

          <ul className="space-y-2.5 text-[14.5px] leading-relaxed text-[#2D2627]">
            {examKeyPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="font-mono text-xs text-[#B36274] font-semibold mt-1 tabular-nums shrink-0"
                >
                  {String(index + 1).padStart(2, '0')}.
                </span>
                <span>
                  <MathText text={point} />
                </span>
              </li>
            ))}
          </ul>

          {simplifyError && (
            <p role="alert" className="text-xs text-[#9E5162]">
              {simplifyError}
            </p>
          )}

          <AnimatePresence initial={false}>
            {simplifiedRecap && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EASE_CALM }}
                data-testid="simplified-summary-box"
                className="overflow-hidden"
              >
                <div className="bg-[#FFFDFB] border border-[#5C7A6B]/40 rounded-lg p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#5C7A6B]">
                    Versi Lebih Sederhana Biar Langsung Klik
                  </p>
                  <div className="text-sm leading-relaxed text-[#2D2627] whitespace-pre-line">
                    <MathText text={simplifiedRecap} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      )}
    </article>
  );
}
