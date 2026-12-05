import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  HelpCircle,
  Lock,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { QuizQuestion, StudyMood } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { calculateQuizScore, lockMcqSelection } from '../utils/studyLogic';
import { CozyStudyBuddy } from './CozyStudyBuddy';
import { MathText } from './MathText';

interface PracticeQuizTabProps {
  topic: string;
  questions: QuizQuestion[];
  lessonKey: string;
  mood?: StudyMood;
  onRegenerateQuiz?: () => void;
  isRegeneratingQuiz?: boolean;
  onQuizComplete?: (scoreOutOf100: number) => void;
}

interface ShortFeedback {
  userAnswer: string;
  isUnderstandingStrong: boolean;
  supportiveFeedback: string;
}

type QuizFilterMode = 'all' | 'unanswered' | 'wrong';

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function PracticeQuizTab({
  topic,
  questions,
  lessonKey,
  mood = 'semangat',
  onRegenerateQuiz,
  isRegeneratingQuiz = false,
  onQuizComplete,
}: PracticeQuizTabProps) {
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>(
    {}
  );
  const [shortDrafts, setShortDrafts] = useState<Record<string, string>>({});
  const [shortFeedbacks, setShortFeedbacks] = useState<
    Record<string, ShortFeedback>
  >({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [shortErrors, setShortErrors] = useState<Record<string, string>>({});

  const [simplifiedMap, setSimplifiedMap] = useState<Record<string, string>>(
    {}
  );
  const [simplifyingId, setSimplifyingId] = useState<string | null>(null);
  const [simplifyErrors, setSimplifyErrors] = useState<Record<string, string>>(
    {}
  );
  const [filterMode, setFilterMode] = useState<QuizFilterMode>('all');
  const activeControllersRef = useRef<Set<AbortController>>(new Set());
  const notifiedCompleteRef = useRef(false);

  const cancelQuizRequests = () => {
    for (const controller of activeControllersRef.current) {
      controller.abort();
    }
    activeControllersRef.current.clear();
  };

  const resetQuiz = () => {
    cancelQuizRequests();
    notifiedCompleteRef.current = false;
    setMcqSelections({});
    setShortDrafts({});
    setShortFeedbacks({});
    setSimplifiedMap({});
    setShortErrors({});
    setSimplifyErrors({});
    setEvaluatingId(null);
    setSimplifyingId(null);
    setFilterMode('all');
  };

  useEffect(() => {
    resetQuiz();
    return () => {
      cancelQuizRequests();
    };
  }, [lessonKey, questions]);

  const handleSelectMcq = (questionId: string, optionIdx: number) => {
    setMcqSelections((prev) => lockMcqSelection(prev, questionId, optionIdx));
  };

  const handleSubmitShort = async (q: QuizQuestion) => {
    if (shortFeedbacks[q.id]) return;
    const draft = (shortDrafts[q.id] ?? '').trim();
    if (!draft) {
      setShortErrors((prev) => ({
        ...prev,
        [q.id]: 'Tulis dulu pendapat singkatmu di kotak jawaban ya.',
      }));
      return;
    }

    const controller = new AbortController();
    activeControllersRef.current.add(controller);
    const reqLessonKey = lessonKey;

    setEvaluatingId(q.id);
    setShortErrors((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const data = await postStudyApi<{
        isUnderstandingStrong?: boolean;
        supportiveFeedback?: string;
      }>(
        '/api/study/evaluate-short',
        {
          topic,
          question: q.question,
          sampleAnswer: q.sampleAnswer,
          userAnswer: draft,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || reqLessonKey !== lessonKey) return;
      if (!data.supportiveFeedback || !data.supportiveFeedback.trim()) {
        throw new Error('Belum bisa memeriksa jawabanmu saat ini.');
      }

      setShortFeedbacks((prev) => ({
        ...prev,
        [q.id]: {
          userAnswer: draft,
          isUnderstandingStrong: Boolean(data.isUnderstandingStrong),
          supportiveFeedback: data.supportiveFeedback!.trim(),
        },
      }));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setShortErrors((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal memeriksa jawaban singkat.',
      }));
    } finally {
      activeControllersRef.current.delete(controller);
      if (!controller.signal.aborted) {
        setEvaluatingId((curr) => (curr === q.id ? null : curr));
      }
    }
  };

  const handleSimplify = async (q: QuizQuestion) => {
    const controller = new AbortController();
    activeControllersRef.current.add(controller);
    const reqLessonKey = lessonKey;

    setSimplifyingId(q.id);
    setSimplifyErrors((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    const correctAnswerText =
      q.type === 'mcq' && q.options && typeof q.correctIndex === 'number'
        ? q.options[q.correctIndex]
        : q.sampleAnswer;

    try {
      const data = await postStudyApi<{ simplifiedExplanation?: string }>(
        '/api/study/simplify',
        {
          topic,
          question: q.question,
          correctAnswer: correctAnswerText,
          previousExplanation: simplifiedMap[q.id] ?? q.explanation,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || reqLessonKey !== lessonKey) return;
      if (!data.simplifiedExplanation || !data.simplifiedExplanation.trim()) {
        throw new Error('Belum bisa menyederhanakan penjelasan saat ini.');
      }
      setSimplifiedMap((prev) => ({
        ...prev,
        [q.id]: data.simplifiedExplanation!.trim(),
      }));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setSimplifyErrors((prev) => ({
        ...prev,
        [q.id]:
          err instanceof Error
            ? err.message
            : 'Gagal membuat penjelasan lebih sederhana.',
      }));
    } finally {
      activeControllersRef.current.delete(controller);
      if (!controller.signal.aborted) {
        setSimplifyingId((curr) => (curr === q.id ? null : curr));
      }
    }
  };

  const shortUnderstandingMap: Record<string, boolean> = {};
  for (const [qId, fb] of Object.entries(shortFeedbacks)) {
    shortUnderstandingMap[qId] = fb.isUnderstandingStrong;
  }

  const safeQuestions = questions ?? [];
  const score = calculateQuizScore({
    questions: safeQuestions,
    mcqSelections,
    shortUnderstandingMap,
  });

  useEffect(() => {
    if (score.isComplete && !notifiedCompleteRef.current) {
      notifiedCompleteRef.current = true;
      onQuizComplete?.(score.scoreOutOf100);
    }
  }, [score.isComplete, score.scoreOutOf100, onQuizComplete]);

  const unansweredCount = Math.max(0, score.totalQuestions - score.answeredCount);
  const progressPercent =
    score.totalQuestions > 0
      ? Math.round((score.answeredCount / score.totalQuestions) * 100)
      : 0;

  const indexedQuestions = safeQuestions.map((q, index) => ({ q, originalIndex: index }));
  const visibleQuestions = indexedQuestions.filter(({ q }) => {
    const isAnswered =
      q.type === 'mcq'
        ? mcqSelections[q.id] !== undefined
        : shortFeedbacks[q.id] !== undefined;
    if (filterMode === 'unanswered') return !isAnswered;
    if (filterMode === 'wrong') {
      if (!isAnswered) return false;
      return q.type === 'mcq'
        ? mcqSelections[q.id] !== q.correctIndex
        : !shortFeedbacks[q.id]?.isUnderstandingStrong;
    }
    return true;
  });

  const renderFinalScorecard = () => (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.52, ease: EASE_CALM }}
      role="status"
      aria-live="polite"
      className={`border rounded-xl p-6 sm:p-8 space-y-4 ${
        score.isPerfect
          ? 'bg-[#4F7365]/10 border-[#4F7365]/45'
          : 'bg-[#FFFBFB] border-[#B85D74]/40'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="hidden xs:block sm:block shrink-0">
            <CozyStudyBuddy mode="celebrate" compact showLabel={false} />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5C7A6B]">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Hasil Akhir Latihan Soal</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#2D2627]">
              {score.isPerfect
                ? 'Sempurna! Semua Soal Benar!'
                : score.scoreOutOf100 >= 80
                ? 'Hasil yang sangat bagus!'
                : 'Latihan selesai, langkah yang mantap!'}
            </h3>
            <p className="text-sm text-[#756769] max-w-xl leading-relaxed">
              {score.isPerfect
                ? `Selamat! Kamu berhasil menjawab benar semua ${score.totalQuestions} dari ${score.totalQuestions} soal dengan nilai sempurna 100.`
                : `Kamu menjawab tepat ${score.correctCount} dari ${score.totalQuestions} soal (${score.wrongCount} soal perlu ditinjau ulang). Baca lagi penjelasan di nomor yang masih meleset ya.`}
            </p>
          </div>
        </div>

        <div className="bg-[#FAF5F4] border border-[#E5D6D3] rounded-xl px-6 py-4 text-center shrink-0">
          <p className="text-xs font-medium text-[#756769]">Nilai Akhir</p>
          <p
            data-testid="quiz-final-score"
            className={`font-serif text-4xl font-semibold tabular-nums mt-0.5 ${
              score.isPerfect ? 'text-[#5C7A6B]' : 'text-[#B36274]'
            }`}
          >
            {score.scoreOutOf100}
            <span className="text-lg font-normal text-[#756769]"> / 100</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        {score.wrongCount > 0 && (
          <button
            type="button"
            onClick={() => setFilterMode('wrong')}
            className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-[#2D2627] text-xs sm:text-sm font-medium min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <span>Lihat Soal Perlu Diulang ({score.wrongCount})</span>
          </button>
        )}
        <button
          type="button"
          onClick={resetQuiz}
          className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ulangi Semua {score.totalQuestions} Soal</span>
        </button>
        {onRegenerateQuiz && (
          <button
            type="button"
            onClick={onRegenerateQuiz}
            disabled={isRegeneratingQuiz}
            className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-[#2D2627] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#B36274] ${isRegeneratingQuiz ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isRegeneratingQuiz ? 'Menyiapkan Soal Baru...' : 'Buat Ulang 25 Soal'}
            </span>
          </button>
        )}
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* Header & Live 100-Point Scoreboard */}
      <div className="space-y-4 pb-5 border-b border-[#F0E6E4]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2D2627]">
              Latihan Soal ({score.totalQuestions} Soal)
            </h2>
            <p className="text-sm text-[#756769] mt-0.5">
              Sekali memilih jawaban (benar atau salah), jawaban langsung terkunci
              agar evaluasimu jujur hingga nilai akhir 100.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl px-4 py-2.5 tabular-nums">
              <p className="text-[11px] font-medium text-[#756769] whitespace-nowrap">
                Skor Saat Ini
              </p>
              <p
                data-testid="quiz-live-score"
                className={`font-serif text-2xl font-semibold ${
                  score.isPerfect ? 'text-[#5C7A6B]' : 'text-[#2D2627]'
                }`}
              >
                {score.scoreOutOf100}
                <span className="text-sm font-normal text-[#756769]"> / 100</span>
              </p>
            </div>

            <div className="text-xs sm:text-sm text-[#756769] tabular-nums space-y-0.5">
              <div>
                Terjawab:{' '}
                <strong className="text-[#2D2627]">{score.answeredCount}</strong>/
                {score.totalQuestions}
              </div>
              <div>
                Benar:{' '}
                <strong className="text-[#5C7A6B]">{score.correctCount}</strong> ·
                Salah:{' '}
                <strong className="text-[#9E5162]">{score.wrongCount}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progres pengerjaan latihan soal"
          className="h-1.5 w-full bg-[#E5D6D3] rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-[#B36274] transition-[width] duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Filter, Reset & Regenerate Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Semua (${score.totalQuestions})` },
                { id: 'unanswered', label: `Belum Dijawab (${unansweredCount})` },
                { id: 'wrong', label: `Perlu Diulang (${score.wrongCount})` },
              ] as const
            ).map((item) => {
              const active = filterMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilterMode(item.id)}
                  className={`btn-editorial min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#B36274] border-[#B36274] text-[#FFFDFB]'
                      : 'bg-[#FFFDFB] border-[#E5D6D3] text-[#756769] hover:text-[#2D2627]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {score.answeredCount > 0 && (
              <button
                type="button"
                onClick={resetQuiz}
                className="btn-editorial inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ulangi Latihan</span>
              </button>
            )}
            {onRegenerateQuiz && (
              <button
                type="button"
                onClick={onRegenerateQuiz}
                disabled={isRegeneratingQuiz}
                className="btn-editorial inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-[#B36274] hover:text-[#9E5162] cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRegeneratingQuiz ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isRegeneratingQuiz ? 'Menyiapkan Soal Baru...' : 'Buat Ulang 25 Soal'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Top Final Scorecard when Complete */}
      {score.isComplete && renderFinalScorecard()}

      {/* Filtered Empty Notice */}
      {visibleQuestions.length === 0 ? (
        <div className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-[#756769]">
            {filterMode === 'unanswered'
              ? 'Semua soal sudah terjawab.'
              : 'Belum ada soal yang perlu diulang di kategori ini.'}
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="btn-editorial inline-flex items-center justify-center bg-[#FFFDFB] border border-[#E5D6D3] text-[#2D2627] text-xs font-medium min-h-[44px] px-4 py-2 rounded-lg cursor-pointer"
          >
            Tampilkan Semua Soal
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleQuestions.map(({ q, originalIndex }) => {
            const selectedOption = mcqSelections[q.id];
            const hasMcqAnswered =
              q.type === 'mcq' && selectedOption !== undefined;
            const isMcqCorrect =
              hasMcqAnswered && selectedOption === q.correctIndex;

            const shortFeedback = shortFeedbacks[q.id];
            const isAnswered =
              q.type === 'mcq' ? hasMcqAnswered : Boolean(shortFeedback);

            const simplified = simplifiedMap[q.id];
            const isSimplifying = simplifyingId === q.id;

            return (
              <section
                key={q.id}
                className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#756769] tabular-nums">
                    Soal {originalIndex + 1} dari {questions.length} ·{' '}
                    {q.type === 'mcq' ? 'Pilihan Ganda' : 'Konsep Singkat'}
                  </span>
                  {isAnswered && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#756769]">
                      <Lock className="w-3 h-3 text-[#B36274]" aria-hidden="true" />
                      <span>Jawaban terkunci</span>
                    </span>
                  )}
                </div>

                <h3 className="text-[15.5px] sm:text-base font-medium text-[#2D2627] leading-relaxed">
                  <MathText text={q.question} />
                </h3>

                {/* Multiple Choice Options */}
                {q.type === 'mcq' && q.options && (
                  <div className="space-y-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = selectedOption === optIdx;
                      const isCorrectOption = optIdx === q.correctIndex;

                      let optionStyle =
                        'bg-[#FFFDFB] border-[#E5D6D3] text-[#2D2627] hover:border-[#B36274]/60';
                      if (hasMcqAnswered) {
                        if (isCorrectOption) {
                          optionStyle =
                            'bg-[#5C7A6B]/12 border-[#5C7A6B] text-[#2D2627]';
                        } else if (isSelected && !isCorrectOption) {
                          optionStyle =
                            'bg-[#C97A7E]/15 border-[#C97A7E] text-[#2D2627]';
                        } else {
                          optionStyle =
                            'bg-[#FFFDFB]/60 border-[#E5D6D3] text-[#756769]';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={hasMcqAnswered}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectMcq(q.id, optIdx)}
                          className={`btn-editorial w-full text-left flex items-start gap-3 border rounded-lg min-h-[44px] px-4 py-3 text-sm ${
                            hasMcqAnswered ? 'cursor-default' : 'cursor-pointer'
                          } ${optionStyle}`}
                        >
                          <span className="font-mono text-xs font-semibold mt-0.5 text-[#756769] shrink-0">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span className="leading-relaxed flex-1">
                            <MathText text={opt} />
                          </span>
                          {hasMcqAnswered && isCorrectOption && (
                            <CheckCircle2
                              className="w-4 h-4 text-[#5C7A6B] shrink-0 mt-0.5"
                              aria-label="Pilihan tepat"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Short Conceptual Question */}
                {q.type === 'short' && (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={shortDrafts[q.id] ?? ''}
                      disabled={Boolean(shortFeedback)}
                      onChange={(e) =>
                        setShortDrafts((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Tulis pemahamanmu dengan bahasamu sendiri di sini..."
                      className="w-full bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-4 py-3 text-sm text-[#2D2627] placeholder:text-[#756769]/70 focus:border-[#B36274] transition-colors duration-250 disabled:opacity-75"
                    />

                    {shortErrors[q.id] && (
                      <p role="alert" className="text-xs text-[#9E5162]">
                        {shortErrors[q.id]}
                      </p>
                    )}

                    {!shortFeedback && (
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleSubmitShort(q)}
                          disabled={evaluatingId === q.id}
                          className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] disabled:opacity-60 text-[#FFFDFB] text-xs sm:text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {evaluatingId === q.id
                              ? 'Lagi menyimak jawabanmu...'
                              : 'Cek Pemahamanku'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Supportive Explanation Accordion (300ms Fluid Expansion) */}
                <AnimatePresence initial={false}>
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: EASE_CALM }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2 space-y-3">
                        <div
                          className={`bg-[#FFFDFB] border rounded-xl p-5 space-y-2.5 ${
                            q.type === 'mcq'
                              ? isMcqCorrect
                                ? 'border-[#5C7A6B]/45'
                                : 'border-[#C97A7E]/55'
                              : shortFeedback?.isUnderstandingStrong
                              ? 'border-[#5C7A6B]/45'
                              : 'border-[#C97A7E]/55'
                          }`}
                        >
                          {q.type === 'mcq' ? (
                            <div className="flex items-center gap-2 text-xs font-semibold">
                              {isMcqCorrect ? (
                                <>
                                  <CheckCircle2
                                    className="w-4 h-4 text-[#5C7A6B]"
                                    aria-hidden="true"
                                  />
                                  <span className="text-[#5C7A6B]">
                                    Tepat sekali!
                                  </span>
                                </>
                              ) : (
                                <>
                                  <HelpCircle
                                    className="w-4 h-4 text-[#9E5162]"
                                    aria-hidden="true"
                                  />
                                  <span className="text-[#9E5162]">
                                    Belum pas, tapi tidak apa-apa—yuk lihat alasannya:
                                  </span>
                                </>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div
                                className={`flex items-center gap-2 text-xs font-semibold ${
                                  shortFeedback?.isUnderstandingStrong
                                    ? 'text-[#5C7A6B]'
                                    : 'text-[#B36274]'
                                }`}
                              >
                                <MessageCircle
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                                <span>
                                  {shortFeedback?.isUnderstandingStrong
                                    ? 'Pemahamanmu sudah mengarah tepat!'
                                    : 'Langkah bagus, yuk kita lengkapi bareng:'}
                                </span>
                              </div>
                              <p className="text-sm text-[#2D2627] leading-relaxed">
                                <MathText
                                  text={shortFeedback?.supportiveFeedback ?? ''}
                                />
                              </p>
                            </div>
                          )}

                          <p className="text-sm leading-relaxed text-[#2D2627]">
                            <MathText text={q.explanation} />
                          </p>

                          {q.type === 'short' && q.sampleAnswer && (
                            <p className="text-xs text-[#756769] pt-1">
                              <span className="font-medium text-[#2D2627]">
                                Gambaran jawaban ringkas:{' '}
                              </span>
                              <MathText text={q.sampleAnswer} />
                            </p>
                          )}

                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => handleSimplify(q)}
                              disabled={isSimplifying}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B36274] hover:text-[#9E5162] underline underline-offset-4 decoration-[#B36274]/40 transition-colors duration-250 cursor-pointer disabled:opacity-60"
                            >
                              <span>
                                {isSimplifying
                                  ? 'Menyederhanakan penjelasan...'
                                  : 'Jelaskan Lebih Sederhana Lagi'}
                              </span>
                            </button>
                          </div>

                          {simplifyErrors[q.id] && (
                            <p role="alert" className="text-xs text-[#9E5162]">
                              {simplifyErrors[q.id]}
                            </p>
                          )}

                          <AnimatePresence initial={false}>
                            {simplified && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{
                                  duration: 0.3,
                                  ease: EASE_CALM,
                                }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 pt-3 border-t border-[#F0E6E4] text-sm text-[#2D2627] leading-relaxed">
                                  <p className="text-xs font-semibold text-[#B36274] mb-1">
                                    Versi paling simpelnya:
                                  </p>
                                  <p>
                                    <MathText text={simplified} />
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            );
          })}
        </div>
      )}

      {/* Bottom Final Scorecard when Complete */}
      {score.isComplete && renderFinalScorecard()}
    </div>
  );
}
