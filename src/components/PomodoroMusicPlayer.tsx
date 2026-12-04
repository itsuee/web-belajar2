import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Disc3,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import type { PomodoroPhase } from '../types/study';
import {
  AMBIENT_TRACKS,
  AmbientStudyPlayer,
  formatTrackClock,
  getAdjacentTrackIndex,
} from '../utils/ambientAudio';

interface PomodoroMusicPlayerProps {
  pomodoroPhase: PomodoroPhase;
  isPomodoroRunning: boolean;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function PomodoroMusicPlayer({
  pomodoroPhase,
  isPomodoroRunning,
}: PomodoroMusicPlayerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [volume, setVolume] = useState(0.45);
  const [syncWithTimer, setSyncWithTimer] = useState(false);

  const playerRef = useRef<AmbientStudyPlayer | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const currentTrack = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];

  useEffect(() => {
    playerRef.current = new AmbientStudyPlayer();
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    playerRef.current?.setVolume(volume);
  }, [volume]);

  // Audio playback lifecycle
  useEffect(() => {
    if (isPlaying) {
      playerRef.current?.startTrack(trackIndex);
    } else {
      playerRef.current?.stop();
    }
  }, [isPlaying, trackIndex]);

  // Sync automatically with Pomodoro Fokus phase when enabled
  useEffect(() => {
    if (!syncWithTimer) return;
    if (isPomodoroRunning && pomodoroPhase === 'focus') {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [syncWithTimer, isPomodoroRunning, pomodoroPhase]);

  // Track elapsed timer
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          setTrackIndex((idx) => getAdjacentTrackIndex(idx, 1));
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrack.durationSec]);

  // Close popover on outside click / Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handlePointer = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handlePointer);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handlePointer);
    };
  }, [isOpen]);

  const handleSelectTrack = (idx: number) => {
    setTrackIndex(idx);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const progressPct =
    currentTrack.durationSec > 0
      ? Math.min(100, Math.round((elapsedSec / currentTrack.durationSec) * 100))
      : 0;

  return (
    <div ref={panelRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Pemutar musik fokus Pomodoro"
        className={`btn-editorial inline-flex items-center gap-2 border text-xs sm:text-sm font-medium min-h-[44px] px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap ${
          isPlaying
            ? 'bg-[#F8ECEF] border-[#B85D74] text-[#2E2327]'
            : 'bg-[#FFFBFB] hover:bg-[#F8ECEF] border-[#EAD8DD] text-[#2E2327]'
        }`}
      >
        <Music
          className={`w-4 h-4 ${isPlaying ? 'text-[#B85D74]' : 'text-[#6E5B61]'}`}
          aria-hidden="true"
        />
        <span>{isPlaying ? currentTrack.title : 'Musik Fokus'}</span>
        {isPlaying && (
          <span
            aria-hidden="true"
            className="animate-pulse-soft-dot w-1.5 h-1.5 rounded-full bg-[#B85D74]"
          />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE_CALM }}
            role="dialog"
            aria-label="Daftar putar musik fokus belajar"
            className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full sm:mt-2 z-50 sm:w-[340px] bg-[#FFFBFB] border border-[#EAD8DD] rounded-xl p-4 sm:p-5 space-y-4 shadow-lg"
          >
            {/* Now Playing Header */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAD8DD]">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full bg-[#F8ECEF] border border-[#B85D74]/40 flex items-center justify-center shrink-0 ${
                    isPlaying ? 'animate-vinyl-spin' : ''
                  }`}
                >
                  <Disc3 className="w-5 h-5 text-[#B85D74]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#B85D74]">
                    {isPlaying ? 'Sedang Diputar' : 'Siap Menemani Fokus'}
                  </p>
                  <p className="font-serif text-base font-medium text-[#2E2327] truncate">
                    {currentTrack.title}
                  </p>
                  <p className="text-[11px] text-[#6E5B61] truncate">
                    {currentTrack.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup pemutar musik"
                className="btn-editorial inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-[#6E5B61] hover:text-[#2E2327] rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Track Scrubber Bar & Transport Controls */}
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="h-1.5 w-full bg-[#EAD8DD] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#B85D74] transition-[width] duration-700 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[#6E5B61] tabular-nums">
                  <span>{formatTrackClock(elapsedSec)}</span>
                  <span>{formatTrackClock(currentTrack.durationSec)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    handleSelectTrack(getAdjacentTrackIndex(trackIndex, -1))
                  }
                  aria-label="Lagu sebelumnya"
                  className="btn-editorial inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-[#6E5B61] hover:text-[#2E2327] hover:bg-[#F8ECEF] cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Jeda musik fokus' : 'Putar musik fokus'}
                  className="btn-editorial inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleSelectTrack(getAdjacentTrackIndex(trackIndex, 1))
                  }
                  aria-label="Lagu berikutnya"
                  className="btn-editorial inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-[#6E5B61] hover:text-[#2E2327] hover:bg-[#F8ECEF] cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Volume & Sync Controls */}
              <div className="flex items-center gap-2.5 pt-1">
                <Volume2
                  className="w-3.5 h-3.5 text-[#6E5B61] shrink-0"
                  aria-hidden="true"
                />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  aria-label="Volume musik fokus"
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full accent-[#B85D74] cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-[#6E5B61] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={syncWithTimer}
                  onChange={(e) => setSyncWithTimer(e.target.checked)}
                  className="accent-[#B85D74] rounded cursor-pointer"
                />
                <span>Otomatis putar saat timer Fokus berjalan</span>
              </label>
            </div>

            {/* Playlist Queue */}
            <div className="border-t border-[#EAD8DD] pt-3 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#6E5B61]">
                Daftar Putar Fokus
              </p>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                {AMBIENT_TRACKS.map((track, idx) => {
                  const active = idx === trackIndex;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => handleSelectTrack(idx)}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F8ECEF] text-[#2E2327] font-medium'
                          : 'text-[#6E5B61] hover:bg-[#FDF7F8] hover:text-[#2E2327]'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {track.title}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums shrink-0">
                        {formatTrackClock(track.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
