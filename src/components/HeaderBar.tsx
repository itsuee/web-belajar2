import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clock,
  Mail,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  PomodoroPhase,
  StudyMood,
  UserStudyProfile,
} from '../types/study';
import {
  calculateDaysUntilExam,
  FOCUS_DURATION_SECONDS,
  formatExamCountdown,
  formatTimerClock,
  getNextPomodoroPhase,
  REST_DURATION_SECONDS,
  STUDY_MOOD_OPTIONS,
} from '../utils/studyLogic';
import { playGentleChime } from '../utils/chime';
import { PomodoroMusicPlayer } from './PomodoroMusicPlayer';

interface HeaderBarProps {
  profile: UserStudyProfile;
  mood: StudyMood;
  onMoodChange: (nextMood: StudyMood) => void;
  hasUnreadNote?: boolean;
  pomodoroPhase?: PomodoroPhase;
  onPomodoroPhaseChange?: (nextPhase: PomodoroPhase) => void;
  onEditProfile: () => void;
  onOpenNoteModal: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function HeaderBar({
  profile,
  mood,
  onMoodChange,
  hasUnreadNote = false,
  pomodoroPhase,
  onPomodoroPhaseChange,
  onEditProfile,
  onOpenNoteModal,
}: HeaderBarProps) {
  const daysLeft = calculateDaysUntilExam(profile.examDate);
  const countdownText = formatExamCountdown(daysLeft, profile.examDate);

  const [internalPhase, setInternalPhase] = useState<PomodoroPhase>(
    pomodoroPhase ?? 'focus'
  );
  const phase = pomodoroPhase ?? internalPhase;

  const setPhase = (nextPhase: PomodoroPhase) => {
    setInternalPhase(nextPhase);
    onPomodoroPhaseChange?.(nextPhase);
  };

  const [secondsLeft, setSecondsLeft] = useState(
    phase === 'focus' ? FOCUS_DURATION_SECONDS : REST_DURATION_SECONDS
  );
  const [isRunning, setIsRunning] = useState(false);
  const [reminder, setReminder] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const next = getNextPomodoroPhase(phase);
          playGentleChime();
          setPhase(next.phase);
          setReminder(next.reminderText);
          setIsRunning(false);
          return next.seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [isRunning, phase]);

  const handleToggleRun = () => {
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(
      phase === 'focus' ? FOCUS_DURATION_SECONDS : REST_DURATION_SECONDS
    );
  };

  const handleSwitchPhase = (targetPhase: PomodoroPhase) => {
    setIsRunning(false);
    setPhase(targetPhase);
    setSecondsLeft(
      targetPhase === 'focus' ? FOCUS_DURATION_SECONDS : REST_DURATION_SECONDS
    );
  };

  const activeMoodMeta =
    STUDY_MOOD_OPTIONS.find((item) => item.id === mood) ?? STUDY_MOOD_OPTIONS[0];

  return (
    <header className="border-b border-[#EAD8DD] bg-[#FDF7F8]/95">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
          {/* Warm Greeting, Countdown & Daily Mood Selector */}
          <div className="min-w-0 space-y-1.5">
            <h1 className="font-serif text-xl sm:text-[22px] font-medium text-[#2E2327] leading-snug lg:whitespace-nowrap">
              Semangat belajarnya hari ini, {profile.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs sm:text-[13px] text-[#6E5B61]">
              <span
                className={
                  daysLeft !== null && daysLeft <= 3 && daysLeft >= 0
                    ? 'text-[#B85D74] font-medium tabular-nums'
                    : 'text-[#6E5B61] tabular-nums'
                }
              >
                {countdownText}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <button
                type="button"
                onClick={onEditProfile}
                aria-label="Ubah nama atau tanggal ujian"
                className="inline-flex items-center gap-1 text-[#6E5B61] hover:text-[#2E2327] underline underline-offset-4 decoration-[#EAD8DD] hover:decoration-[#B85D74] transition-colors duration-300 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Ubah jadwal</span>
              </button>

              {/* Compact 3-Emoji Daily Mood Toggle */}
              <div
                role="group"
                aria-label="Suasana hati belajar hari ini"
                title={activeMoodMeta.helperText}
                data-testid="daily-mood-selector"
                className="inline-flex flex-wrap items-center gap-1 bg-[#F8ECEF] border border-[#EAD8DD] rounded-full p-0.5 max-w-full"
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
                      className={`sticker-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#FFFBFB] text-[#2E2327] border border-[#B85D74]/45 shadow-xs'
                          : 'text-[#6E5B61] hover:text-[#2E2327] border border-transparent'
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

          {/* Right Tools: Gentle Pomodoro + Musik Fokus + Catatan Kecil */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto max-w-full shrink-0">
            {/* Minimalist Pomodoro Control */}
            <div
              className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start gap-1 sm:gap-1.5 bg-[#F8ECEF] border border-[#EAD8DD] rounded-lg px-2 py-1 w-full sm:w-auto max-w-full"
              aria-label="Pengatur waktu belajar Pomodoro"
            >
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Clock
                  className={`w-3.5 h-3.5 ${
                    phase === 'rest' ? 'text-[#4F7365]' : 'text-[#B85D74]'
                  }`}
                  aria-hidden="true"
                />
                {isRunning && (
                  <span
                    aria-hidden="true"
                    className="animate-pulse-soft-dot absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#B85D74]"
                  />
                )}
              </span>

              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => handleSwitchPhase('focus')}
                  aria-pressed={phase === 'focus'}
                  className={`btn-editorial min-h-[36px] px-2 sm:px-2.5 py-1 rounded cursor-pointer whitespace-nowrap ${
                    phase === 'focus'
                      ? 'text-[#2E2327] font-semibold bg-[#FFFBFB] border border-[#EAD8DD]'
                      : 'text-[#6E5B61] hover:text-[#2E2327]'
                  }`}
                >
                  Fokus
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchPhase('rest')}
                  aria-pressed={phase === 'rest'}
                  className={`btn-editorial min-h-[36px] px-2 sm:px-2.5 py-1 rounded cursor-pointer whitespace-nowrap ${
                    phase === 'rest'
                      ? 'text-[#4F7365] font-semibold bg-[#FFFBFB] border border-[#EAD8DD]'
                      : 'text-[#6E5B61] hover:text-[#2E2327]'
                  }`}
                >
                  Istirahat
                </button>
              </div>

              <span
                data-testid="pomodoro-clock"
                className={`font-mono text-xs sm:text-sm font-medium tabular-nums pl-0.5 sm:pl-1 ${
                  phase === 'rest' ? 'text-[#4F7365]' : 'text-[#2E2327]'
                }`}
              >
                {formatTimerClock(secondsLeft)}
              </span>

              <button
                type="button"
                onClick={handleToggleRun}
                aria-label={isRunning ? 'Jeda timer belajar' : 'Mulai timer belajar'}
                className="btn-editorial inline-flex items-center justify-center min-w-[34px] min-h-[36px] rounded-md text-[#2E2327] hover:bg-[#FFFBFB] cursor-pointer"
              >
                {isRunning ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Atur ulang timer belajar"
                className="btn-editorial inline-flex items-center justify-center min-w-[34px] min-h-[36px] rounded-md text-[#6E5B61] hover:text-[#2E2327] hover:bg-[#FFFBFB] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Spotify-style Focus Playlist Popover */}
            <PomodoroMusicPlayer
              pomodoroPhase={phase}
              isPomodoroRunning={isRunning}
            />

            {/* Envelope Button: Catatan Kecil with Soft Unread Pulsing Dot */}
            <button
              type="button"
              onClick={onOpenNoteModal}
              data-testid="catatan-kecil-button"
              className="relative btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFBFB] hover:bg-[#F8ECEF] border border-[#EAD8DD] text-[#2E2327] text-xs sm:text-sm font-medium min-h-[42px] px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4 text-[#B85D74]" aria-hidden="true" />
              <span>Catatan Kecil</span>
              {hasUnreadNote && (
                <span
                  data-testid="unread-note-dot"
                  aria-label="Ada catatan kecil yang belum dibaca"
                  className="absolute -top-1 -right-1 flex h-3 w-3"
                >
                  <span className="animate-pulse-soft-dot absolute inline-flex h-full w-full rounded-full bg-[#C97A7E]/60" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[#B85D74] border-2 border-[#FDF7F8]" />
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Gentle Pomodoro hydration / rest reminder banner */}
        <AnimatePresence initial={false}>
          {reminder && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.48, ease: EASE_CALM }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex items-center justify-between gap-3 bg-[#F8ECEF] border border-[#B85D74]/40 rounded-lg px-4 py-2.5 text-sm text-[#2E2327]">
                <p className="leading-relaxed">
                  <span className="font-medium text-[#B85D74] mr-1.5">
                    Pengingat lembut:
                  </span>
                  {reminder}
                </p>
                <button
                  type="button"
                  onClick={() => setReminder(null)}
                  aria-label="Tutup pengingat istirahat"
                  className="btn-editorial inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[#6E5B61] hover:text-[#2E2327] rounded-md cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

