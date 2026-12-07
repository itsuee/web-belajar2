import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  MessageCircle,
  Music,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { InputWorkspaceMode, StudyBuddyMode } from '../types/study';
import type { StudyDeskControls } from '../hooks/useStudyDeskControls';
import { AMBIENT_TRACKS } from '../utils/ambientAudio';
import { CozyStudyBuddy } from './CozyStudyBuddy';

interface FloatingBottomDockProps {
  activeMode: InputWorkspaceMode;
  onSelectMode: (mode: InputWorkspaceMode) => void;
  desk: StudyDeskControls;
  buddyMode: StudyBuddyMode;
}

type DockPopover = 'pomodoro' | 'music' | null;

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function FloatingBottomDock({
  activeMode,
  onSelectMode,
  desk,
  buddyMode,
}: FloatingBottomDockProps) {
  const [openPopover, setOpenPopover] = useState<DockPopover>(null);
  const [prevVolume, setPrevVolume] = useState(0.45);
  const dockRef = useRef<HTMLDivElement | null>(null);

  const { timer, music } = desk;
  const isMuted = music.volume <= 0.01;

  useEffect(() => {
    if (!openPopover) return;
    const handleOutside = (event: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPopover(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openPopover]);

  const handleToggleMute = () => {
    if (isMuted) {
      music.setVolume(prevVolume > 0.05 ? prevVolume : 0.45);
    } else {
      setPrevVolume(music.volume);
      music.setVolume(0);
    }
  };

  const navItems: Array<{
    id: InputWorkspaceMode;
    label: string;
    shortLabel: string;
    icon: typeof BookOpen;
  }> = [
    {
      id: 'materi',
      label: 'Rangkum Materi',
      shortLabel: 'Materi',
      icon: BookOpen,
    },
    {
      id: 'lensa',
      label: 'Lensa Soal',
      shortLabel: 'Lensa',
      icon: ScanLine,
    },
    {
      id: 'chat',
      label: 'Chat AI',
      shortLabel: 'Chat AI',
      icon: MessageCircle,
    },
  ];

  // SVG Ring for Pomodoro popover
  const ringR = 26;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - timer.progressRatio);

  return (
    <div
      ref={dockRef}
      data-testid="floating-bottom-dock"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-20px)] flex flex-col items-center"
    >
      {/* Expandable Popovers above the Floating Dock (1.0s fluid ease) */}
      <AnimatePresence>
        {openPopover === 'pomodoro' && (
          <motion.div
            key="dock-popover-pomodoro"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            data-testid="pomodoro-popover"
            className="mb-3 w-[312px] sm:w-[348px] spatial-card rounded-3xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <Timer
                  className="w-4 h-4 text-[var(--accent-matcha)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Timer Fokus Pomodoro
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpenPopover(null)}
                aria-label="Tutup panel Pomodoro"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg
                    viewBox="0 0 64 64"
                    className="w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="#FAF9F5"
                      stroke="#E6E7E1"
                      strokeWidth="4"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringR}
                      fill="none"
                      stroke={timer.phase === 'focus' ? '#4A7C59' : '#D47259'}
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                  </svg>
                  <span className="absolute font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                    {timer.formattedTime}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {timer.phase === 'focus' ? 'Sesi Fokus (25 mnt)' : 'Rehat Sejenak (5 mnt)'}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                    {buddyMode === 'celebrate'
                      ? 'Hebat, progres belajarmu makin mantap!'
                      : timer.phase === 'focus'
                      ? 'Pelan-pelan, satu bagian dulu.'
                      : 'Tarik napas dan minum air hangat dulu ya.'}
                  </p>
                </div>
              </div>

              <CozyStudyBuddy mode={buddyMode} compact />
            </div>

            {timer.reminder && (
              <div className="bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-2xl px-3 py-2 text-[11.5px] text-[var(--text-primary)] flex items-center justify-between gap-2">
                <span>{timer.reminder}</span>
                <button
                  type="button"
                  onClick={timer.dismissReminder}
                  className="text-[11px] font-semibold text-[var(--accent-matcha)] shrink-0 cursor-pointer"
                >
                  Oke
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="inline-flex bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => timer.switchPhase('focus')}
                  className={`rounded-full px-3 min-h-[30px] text-[11px] font-medium cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    timer.phase === 'focus'
                      ? 'bg-[var(--accent-matcha)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Fokus
                </button>
                <button
                  type="button"
                  onClick={() => timer.switchPhase('rest')}
                  className={`rounded-full px-3 min-h-[30px] text-[11px] font-medium cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    timer.phase === 'rest'
                      ? 'bg-[#D47259] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Istirahat
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={timer.toggleRun}
                  className="btn-spatial inline-flex items-center gap-1.5 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white rounded-full px-3.5 min-h-[34px] text-xs font-medium cursor-pointer"
                >
                  {timer.isRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mulai</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={timer.reset}
                  aria-label="Reset timer Pomodoro"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF9F5] hover:bg-[#E8F0EA] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {openPopover === 'music' && (
          <motion.div
            key="dock-popover-music"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            data-testid="music-popover"
            className="mb-3 w-[312px] sm:w-[348px] spatial-card rounded-3xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <Music
                  className="w-4 h-4 text-[var(--accent-matcha)]"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Musik Fokus Belajar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpenPopover(null)}
                aria-label="Tutup pemutar musik"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {music.currentTrack.title}
              </p>
              <p className="text-[11.5px] text-[var(--text-secondary)] truncate">
                {music.currentTrack.subtitle}
              </p>
            </div>

            {/* Track Switcher */}
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {AMBIENT_TRACKS.map((track, idx) => {
                const isSelected = idx === music.trackIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => music.selectTrack(idx)}
                    className={`w-full text-left rounded-2xl px-3 py-2 text-xs flex items-center justify-between gap-2 border cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isSelected
                        ? 'bg-[#E8F0EA] border-[#4A7C59]/30 text-[var(--text-primary)] font-semibold'
                        : 'bg-[#FAF9F5] border-transparent text-[var(--text-secondary)] hover:border-[var(--border-hairline)]'
                    }`}
                  >
                    <span className="truncate">{track.title}</span>
                    <span className="font-mono text-[10.5px] shrink-0">
                      {isSelected && music.isPlaying ? 'Aktif' : 'Pilih'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Playback & Volume Controls */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={music.prevTrack}
                  aria-label="Lagu sebelumnya"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF9F5] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={music.togglePlay}
                  aria-label={music.isPlaying ? 'Jeda musik' : 'Putar musik'}
                  className="btn-spatial inline-flex items-center gap-1.5 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white rounded-full px-3.5 min-h-[34px] text-xs font-medium cursor-pointer"
                >
                  {music.isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Putar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={music.nextTrack}
                  aria-label="Lagu berikutnya"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF9F5] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF9F5] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#D47259]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent-matcha)]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Bottom Floating Capsule Pill Dock */}
      <nav
        aria-label="Navigasi & Kontrol Cepat Belajar"
        className="spatial-dock rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5 flex items-center gap-0.5 sm:gap-1.5 overflow-x-auto max-w-full"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setOpenPopover(null);
                onSelectMode(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              data-testid={`dock-mode-${item.id}`}
              className={`relative inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 min-h-[36px] sm:min-h-[38px] text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isActive
                  ? 'text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="floating-dock-mode"
                  transition={{ duration: 1.0, ease: EASE_FLUID }}
                  className="absolute inset-0 rounded-full bg-[var(--accent-matcha)]"
                  aria-hidden="true"
                />
              )}
              <Icon
                className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-white' : 'text-[var(--accent-matcha)]'
                }`}
                aria-hidden="true"
              />
              <span className="relative z-10 hidden sm:inline">{item.label}</span>
              <span className="relative z-10 sm:hidden">{item.shortLabel}</span>
            </button>
          );
        })}

        <span
          className="w-px h-5 bg-[var(--border-hairline)] mx-0 sm:mx-0.5 shrink-0"
          aria-hidden="true"
        />

        {/* Compact Pomodoro Dock Pill */}
        <button
          type="button"
          onClick={() =>
            setOpenPopover((prev) => (prev === 'pomodoro' ? null : 'pomodoro'))
          }
          aria-expanded={openPopover === 'pomodoro'}
          data-testid="dock-pomodoro-btn"
          className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-3 min-h-[36px] sm:min-h-[38px] text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            openPopover === 'pomodoro' || timer.isRunning
              ? 'bg-[#E8F0EA] text-[#3D684A] border border-[#4A7C59]/25'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5]'
          }`}
        >
          <Timer
            className={`w-3.5 h-3.5 shrink-0 ${
              timer.phase === 'rest' ? 'text-[#D47259]' : 'text-[var(--accent-matcha)]'
            }`}
            aria-hidden="true"
          />
          <span className="hidden md:inline">
            {timer.phase === 'focus' ? 'Fokus' : 'Rehat'}
          </span>
          <span className="font-mono font-semibold tabular-nums">
            {timer.formattedTime}
          </span>
        </button>

        {/* Compact Music Focus Dock Pill */}
        <button
          type="button"
          onClick={() =>
            setOpenPopover((prev) => (prev === 'music' ? null : 'music'))
          }
          aria-label="Musik fokus belajar"
          aria-expanded={openPopover === 'music'}
          data-testid="dock-music-btn"
          className={`inline-flex items-center gap-1.5 rounded-full px-2 sm:px-3 min-h-[36px] sm:min-h-[38px] text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            openPopover === 'music' || music.isPlaying
              ? 'bg-[#E6EFF5] text-[#1F2421] border border-[#4A7C59]/20'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5]'
          }`}
        >
          {music.isPlaying ? (
            <span aria-hidden="true" className="flex items-end gap-[2px] h-3 shrink-0">
              <span className="animate-eq-bar w-[2px] h-3 rounded-full bg-[var(--accent-matcha)]" />
              <span
                className="animate-eq-bar w-[2px] h-3 rounded-full bg-[var(--accent-matcha)]"
                style={{ animationDelay: '200ms' }}
              />
              <span
                className="animate-eq-bar w-[2px] h-3 rounded-full bg-[var(--accent-matcha)]"
                style={{ animationDelay: '400ms' }}
              />
            </span>
          ) : (
            <Music
              className="w-3.5 h-3.5 text-[var(--accent-matcha)] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="hidden sm:inline">Musik</span>
        </button>
      </nav>
    </div>
  );
}
