import { useState } from 'react';
import { motion } from 'motion/react';
import { Layers, PenTool } from 'lucide-react';
import type { FlashcardItem, QuizQuestion, StudyMood } from '../types/study';
import { FlashcardsTab } from './FlashcardsTab';
import { PracticeQuizTab } from './PracticeQuizTab';

interface PracticeAndFlashcardsTabProps {
  topic: string;
  cards: FlashcardItem[];
  questions: QuizQuestion[];
  lessonKey: string;
  mood?: StudyMood;
  onRegenerateCards: () => void;
  isRegeneratingCards: boolean;
  onRegenerateQuiz: () => void;
  isRegeneratingQuiz: boolean;
  onQuizComplete?: () => void;
  onFlashcardProgress?: (masteredCount: number, totalCount: number) => void;
  onQuizProgress?: (
    answeredCount: number,
    totalCount: number,
    isComplete: boolean
  ) => void;
}

type PracticeSubMode = 'flashcards' | 'quiz';
const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function PracticeAndFlashcardsTab({
  topic,
  cards,
  questions,
  lessonKey,
  mood = 'semangat',
  onRegenerateCards,
  isRegeneratingCards,
  onRegenerateQuiz,
  isRegeneratingQuiz,
  onQuizComplete,
  onFlashcardProgress,
  onQuizProgress,
}: PracticeAndFlashcardsTabProps) {
  const [subMode, setSubMode] = useState<PracticeSubMode>('flashcards');

  return (
    <div data-testid="latihan-hafalan-tab" className="space-y-6">
      {/* Clean Sub-Tab Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Pilih mode latihan dan hafalan"
          className="inline-flex items-center gap-1 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-full p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'flashcards'}
            onClick={() => setSubMode('flashcards')}
            data-testid="subtab-flashcards"
            className={`relative inline-flex items-center gap-1.5 rounded-full px-4 min-h-[36px] text-xs font-semibold cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              subMode === 'flashcards'
                ? 'text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {subMode === 'flashcards' && (
              <motion.span
                layoutId="latihan-submode-pill"
                transition={{ duration: 1.0, ease: EASE_FLUID }}
                className="absolute inset-0 rounded-full bg-[var(--accent-matcha)]"
                aria-hidden="true"
              />
            )}
            <Layers className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
            <span className="relative z-10">
              Kartu Hafalan ({cards.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'quiz'}
            onClick={() => setSubMode('quiz')}
            data-testid="subtab-quiz"
            className={`relative inline-flex items-center gap-1.5 rounded-full px-4 min-h-[36px] text-xs font-semibold cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              subMode === 'quiz'
                ? 'text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {subMode === 'quiz' && (
              <motion.span
                layoutId="latihan-submode-pill"
                transition={{ duration: 1.0, ease: EASE_FLUID }}
                className="absolute inset-0 rounded-full bg-[var(--accent-matcha)]"
                aria-hidden="true"
              />
            )}
            <PenTool className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
            <span className="relative z-10">
              Latihan {questions.length} Soal
            </span>
          </button>
        </div>
      </div>

      {subMode === 'flashcards' ? (
        <motion.div
          key="submode-flashcards"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: EASE_FLUID }}
        >
          <FlashcardsTab
            cards={cards}
            lessonKey={lessonKey}
            onRegenerateCards={onRegenerateCards}
            isRegeneratingCards={isRegeneratingCards}
            onProgressChange={onFlashcardProgress}
          />
        </motion.div>
      ) : (
        <motion.div
          key="submode-quiz"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: EASE_FLUID }}
        >
          <PracticeQuizTab
            topic={topic}
            questions={questions}
            lessonKey={lessonKey}
            mood={mood}
            onRegenerateQuiz={onRegenerateQuiz}
            isRegeneratingQuiz={isRegeneratingQuiz}
            onQuizComplete={onQuizComplete}
            onProgressChange={onQuizProgress}
          />
        </motion.div>
      )}
    </div>
  );
}
