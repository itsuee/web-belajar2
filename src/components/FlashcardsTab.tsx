import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  HelpCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { FlashcardDeckState, FlashcardItem } from '../types/study';
import {
  createFlashcardDeckState,
  getFlashcardProgressPercent,
  markFlashcardDoubtful,
  markFlashcardMastered,
} from '../utils/studyLogic';
import { MathText } from './MathText';

interface FlashcardsTabProps {
  cards: FlashcardItem[];
  lessonKey: string;
  onRegenerateCards: () => void;
  isRegeneratingCards: boolean;
  onProgressChange?: (masteredCount: number, totalCount: number) => void;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function FlashcardsTab({
  cards,
  lessonKey,
  onRegenerateCards,
  isRegeneratingCards,
  onProgressChange,
}: FlashcardsTabProps) {
  const [deck, setDeck] = useState<FlashcardDeckState>(() =>
    createFlashcardDeckState(cards)
  );
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setDeck(createFlashcardDeckState(cards));
    setIsFlipped(false);
  }, [lessonKey, cards]);

  useEffect(() => {
    onProgressChange?.(deck.masteredIds.length, deck.allCards.length);
  }, [deck.masteredIds.length, deck.allCards.length, onProgressChange]);

  if (!cards || cards.length === 0) {
    return (
      <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-3xl p-8 text-center text-sm text-[var(--text-secondary)]">
        Belum ada kartu hafalan untuk materi ini.
      </div>
    );
  }

  const currentCard = deck.queue[0];
  const progressPct = getFlashcardProgressPercent(deck);
  const masteredCount = deck.masteredIds.length;
  const totalCount = deck.allCards.length;

  const handleMark = (kind: 'paham' | 'ragu') => {
    setIsFlipped(false);
    setDeck((prev) =>
      kind === 'paham'
        ? markFlashcardMastered(prev)
        : markFlashcardDoubtful(prev)
    );
  };

  const handleRestart = () => {
    setIsFlipped(false);
    setDeck(createFlashcardDeckState(cards));
  };

  return (
    <div className="space-y-6">
      {/* Header + Matcha Understanding Progress Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="font-serif text-xl font-medium text-[var(--text-primary)]">
            Kartu Hafalan Santai ({totalCount} Kartu)
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Ketuk kartu untuk melihat inti jawabannya, lalu tandai pemahamanmu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            data-testid="flashcard-mastery-pill"
            className="inline-flex items-center gap-2 rounded-full bg-[#E8F0EA] border border-[#4A7C59]/25 px-3 py-1.5 text-xs font-semibold text-[#3D684A] tabular-nums"
          >
            <span>
              {masteredCount}/{totalCount} Sudah Paham
            </span>
            <span className="font-mono text-[11px] opacity-85">
              ({progressPct}%)
            </span>
          </div>

          <button
            type="button"
            onClick={onRegenerateCards}
            disabled={isRegeneratingCards}
            className="btn-spatial inline-flex items-center gap-1.5 bg-[#FAF9F5] hover:bg-white border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] min-h-[38px] px-3.5 py-1.5 rounded-full cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[var(--accent-matcha)] ${
                isRegeneratingCards ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            <span>
              {isRegeneratingCards ? 'Menyusun Kartu Baru...' : 'Buat Ulang Kartu'}
            </span>
          </button>
        </div>
      </div>

      {/* Smooth Matcha Progress Bar */}
      <div className="h-2 w-full rounded-full bg-[#FAF9F5] overflow-hidden border border-[var(--border-hairline)]">
        <div
          className="h-full bg-[var(--accent-matcha)] rounded-full transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {!currentCard ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: EASE_FLUID }}
          className="spatial-matcha-callout p-7 sm:p-9 text-center space-y-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#3D684A]">
            Sesi Kartu Selesai
          </p>
          <h3 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
            Semua {totalCount} kartu sudah kamu kuasai dengan tenang.
          </h3>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Kamu bisa ulangi sesi kartu hafalan ini atau buat rangkaian kartu baru dengan sudut pandang soal yang berbeda.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRestart}
              className="btn-spatial inline-flex items-center gap-2 bg-white border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] min-h-[42px] px-4 rounded-full cursor-pointer"
            >
              <RotateCcw
                className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                aria-hidden="true"
              />
              <span>Ulangi Dek Kartu</span>
            </button>
            <button
              type="button"
              onClick={onRegenerateCards}
              disabled={isRegeneratingCards}
              className="btn-spatial inline-flex items-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-xs font-semibold min-h-[42px] px-5 rounded-full cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRegeneratingCards ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Buat Ulang Kartu Baru</span>
            </button>
          </div>
        </motion.div>
      ) : (
        <>
          {/* 1.1s 3D Liquid Flip Card + 1.0s Card Slide */}
          <motion.div
            key={`${lessonKey}-card-${currentCard.id}-${deck.reviewedIds.length}`}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            className="perspective-1000"
          >
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              data-testid="flashcard-flip-surface"
              aria-label={
                isFlipped
                  ? 'Kartu menghadap belakang. Ketuk untuk kembali ke pertanyaan.'
                  : 'Kartu menghadap depan. Ketuk untuk melihat jawaban.'
              }
              className="relative w-full min-h-[260px] sm:min-h-[280px] text-left preserve-3d flip-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] rounded-3xl"
              style={{
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
            >
              {/* Front Face */}
              <div className="backface-hidden absolute inset-0 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-3xl p-6 sm:p-9 flex flex-col justify-between shadow-[0_8px_28px_-6px_rgba(31,36,33,0.05)]">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-mono font-semibold text-[var(--accent-matcha)] tabular-nums">
                    Sisa Antrean: {deck.queue.length} Kartu
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ketuk untuk balik</span>
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] leading-snug">
                    <MathText text={currentCard.front} />
                  </p>
                </div>

                <div className="text-center text-xs text-[var(--text-secondary)]">
                  Coba ingat jawabannya dulu pelan-pelan...
                </div>
              </div>

              {/* Back Face (Matcha Mist) */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-3xl p-6 sm:p-9 flex flex-col justify-between shadow-[0_8px_28px_-6px_rgba(31,36,33,0.06)]">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[#3D684A]">
                    Jawaban Inti
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ketuk untuk balik lagi</span>
                  </span>
                </div>

                <div className="my-auto py-3 space-y-2.5 text-center">
                  <p className="text-[16px] sm:text-[17px] leading-[1.68] text-[var(--text-primary)] font-medium">
                    <MathText text={currentCard.back} />
                  </p>
                  {currentCard.hint && (
                    <p className="text-xs italic text-[var(--text-secondary)]">
                      Catatan ingat: <MathText text={currentCard.hint} />
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-[var(--text-secondary)]">
                  Tandai apakah bagian ini sudah nempel di kepala
                </div>
              </div>
            </button>
          </motion.div>

          {/* Self-Check Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 sm:flex-initial items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleMark('ragu')}
                data-testid="flashcard-mark-ragu"
                className="btn-spatial flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full text-xs font-semibold cursor-pointer bg-[#F5EAE6] hover:bg-[#EFE0DA] border border-[#D47259]/25 text-[#A64D37]"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Masih Ragu (Ulangi Lagi)</span>
              </button>

              <button
                type="button"
                onClick={() => handleMark('paham')}
                data-testid="flashcard-mark-paham"
                className="btn-spatial flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full text-xs font-semibold cursor-pointer bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sudah Paham</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleRestart}
              className="btn-spatial inline-flex items-center gap-1.5 bg-[#FAF9F5] hover:bg-white border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[44px] px-4 rounded-full cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mulai Ulang</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
