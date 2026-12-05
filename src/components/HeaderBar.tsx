import { Pencil } from 'lucide-react';
import type { StudyMood, UserStudyProfile } from '../types/study';
import {
  calculateDaysUntilExam,
  formatExamCountdown,
  STUDY_MOOD_OPTIONS,
} from '../utils/studyLogic';

interface HeaderBarProps {
  profile: UserStudyProfile;
  mood: StudyMood;
  onMoodChange: (nextMood: StudyMood) => void;
  onEditProfile: () => void;
}

export function HeaderBar({
  profile,
  mood,
  onMoodChange,
  onEditProfile,
}: HeaderBarProps) {
  const daysLeft = calculateDaysUntilExam(profile.examDate);
  const countdownText = formatExamCountdown(daysLeft, profile.examDate);
  const isUrgent = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;

  const activeMoodMeta =
    STUDY_MOOD_OPTIONS.find((item) => item.id === mood) ?? STUDY_MOOD_OPTIONS[0];

  return (
    <header className="border-b border-[#E5D6D3] bg-[#FAF5F4]/95">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          {/* Editorial Serif Greeting & Exam Countdown Pill */}
          <div className="min-w-0 space-y-2">
            <h1 className="font-serif text-2xl sm:text-[28px] font-medium text-[#2D2627] leading-tight tracking-[-0.01em]">
              Semangat belajarnya hari ini, {profile.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-medium tabular-nums ${
                  isUrgent
                    ? 'bg-[#F4E6E8] border-[#B36274]/45 text-[#B36274]'
                    : 'bg-[#F7EFEF] border-[#E5D6D3] text-[#756769]'
                }`}
              >
                {countdownText}
              </span>

              <button
                type="button"
                onClick={onEditProfile}
                aria-label="Ubah nama atau tanggal ujian"
                className="inline-flex items-center gap-1 text-[#756769] hover:text-[#2D2627] underline underline-offset-4 decoration-[#E5D6D3] hover:decoration-[#B36274] transition-colors duration-250 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Ubah jadwal</span>
              </button>
            </div>
          </div>

          {/* Compact 3-Emoji Daily Mood Toggle */}
          <div
            role="group"
            aria-label="Suasana hati belajar hari ini"
            title={activeMoodMeta.helperText}
            data-testid="daily-mood-selector"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-0.5 sm:gap-1 bg-[#F7EFEF] border border-[#E5D6D3] rounded-2xl sm:rounded-full p-1 self-start md:self-auto shrink-0 max-w-full"
          >
            {STUDY_MOOD_OPTIONS.map((option) => {
              const isActive = option.id === mood;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onMoodChange(option.id)}
                  aria-pressed={isActive}
                  title={option.helperText}
                  data-testid={`mood-option-${option.id}`}
                  className={`sticker-pill inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FFFDFB] text-[#2D2627] border border-[#B36274]/45'
                      : 'text-[#756769] hover:text-[#2D2627] border border-transparent'
                  }`}
                >
                  <span aria-hidden="true">{option.emoji}</span>
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
