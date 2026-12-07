import { motion } from 'motion/react';
import {
  BookOpen,
  CloudMoon,
  Coffee,
  Mail,
  Pencil,
  Sparkles,
} from 'lucide-react';
import type { StudyMood, UserStudyProfile } from '../types/study';
import {
  calculateDaysUntilExam,
  formatShortExamCountdown,
  STUDY_MOOD_OPTIONS,
} from '../utils/studyLogic';

interface HeaderBarProps {
  profile: UserStudyProfile;
  mood: StudyMood;
  onMoodChange: (nextMood: StudyMood) => void;
  onEditProfile: () => void;
  hasUnreadLetter: boolean;
  onOpenLetter: () => void;
}

const MOOD_ICONS: Record<StudyMood, typeof Sparkles> = {
  semangat: Sparkles,
  agak_capek: CloudMoon,
  pelan_aja: Coffee,
};

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function HeaderBar({
  profile,
  mood,
  onMoodChange,
  onEditProfile,
  hasUnreadLetter,
  onOpenLetter,
}: HeaderBarProps) {
  const daysLeft = calculateDaysUntilExam(profile.examDate);
  const shortCountdown = formatShortExamCountdown(daysLeft);
  const isUrgent = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;

  const activeMoodMeta =
    STUDY_MOOD_OPTIONS.find((item) => item.id === mood) ?? STUDY_MOOD_OPTIONS[0];

  return (
    <header className="relative z-20 pt-4 sm:pt-5 pb-2 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)]">
        {/* Left Zone: Calm Editorial Greeting + H-X Ujian + Ubah jadwal */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight text-[var(--accent-matcha)]">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Lembar Belajar</span>
          </span>

          <span className="text-[var(--border-hairline)]" aria-hidden="true">
            ·
          </span>

          <h1 className="font-serif text-[17px] sm:text-lg font-medium text-[var(--text-primary)] tracking-[-0.01em] truncate">
            Semangat belajarnya, {profile.name}
          </h1>

          <span
            data-testid="exam-countdown-badge"
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-mono font-medium tabular-nums border ${
              isUrgent
                ? 'bg-[#F5EAE6] border-[#D47259]/45 text-[#9F4E34] font-semibold'
                : 'bg-[#E8F0EA] border-[#4A7C59]/20 text-[#3D684A]'
            }`}
          >
            {shortCountdown}
          </span>

          <button
            type="button"
            onClick={onEditProfile}
            aria-label="Ubah nama atau tanggal ujian"
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-matcha)] underline underline-offset-4 decoration-[var(--border-hairline)] hover:decoration-[var(--accent-matcha)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer whitespace-nowrap min-h-[30px]"
          >
            <Pencil className="w-3 h-3" aria-hidden="true" />
            <span>Ubah jadwal</span>
          </button>
        </div>

        {/* Right Zone: Compact 3-State Daily Mood Pills + Catatan Kecil */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          <div
            role="group"
            aria-label="Suasana Hari Ini"
            title={activeMoodMeta.helperText}
            data-testid="daily-mood-selector"
            className="inline-flex items-center gap-0.5 bg-white border border-[var(--border-hairline)] rounded-full p-0.5 shadow-[0_4px_14px_-6px_rgba(31,36,33,0.06)]"
          >
            {STUDY_MOOD_OPTIONS.map((option) => {
              const isActive = option.id === mood;
              const Icon = MOOD_ICONS[option.id];
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onMoodChange(option.id)}
                  aria-pressed={isActive}
                  title={option.helperText}
                  data-testid={`mood-option-${option.id}`}
                  className={`relative inline-flex items-center justify-center gap-1 rounded-full px-2.5 sm:px-3 min-h-[32px] text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive
                      ? 'text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="header-mood-pill"
                      transition={{ duration: 1.0, ease: EASE_FLUID }}
                      className="absolute inset-0 rounded-full bg-[var(--accent-matcha)]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-3 h-3 shrink-0 ${
                      isActive ? 'text-white' : 'text-[var(--accent-matcha)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{option.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenLetter}
            data-testid="header-catatan-btn"
            aria-label="Buka Catatan Kecil"
            className="btn-spatial relative inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-full px-3.5 min-h-[34px] text-xs font-medium text-[var(--text-primary)] cursor-pointer shadow-[0_4px_14px_-6px_rgba(31,36,33,0.06)] whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5 text-[#D47259]" aria-hidden="true" />
            <span>Catatan Kecil</span>
            {hasUnreadLetter && (
              <span
                data-testid="catatan-unread-dot"
                className="w-2 h-2 rounded-full bg-[#D47259] animate-pulse shrink-0"
                aria-label="Ada catatan belum dibaca"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
